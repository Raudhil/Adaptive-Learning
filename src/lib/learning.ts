import { db, id, json, transaction, type DB } from "./db";
import { getConfig, getExercises, getKCs } from "./content";
import { updateBKT, predictCorrect } from "./adaptive/bkt";
import { simulatedReference, seed } from "./adaptive/simulated-pretest";
import { classify } from "./adaptive/knn";
import { prerequisiteReadiness } from "./adaptive/prerequisites";
import { observedStep, practiceReference } from "./adaptive/practice";
import { SIMULATED_BKT_VERSION, simulatedBKT, simulatedPractice } from "./adaptive/simulated-practice";
import { FUSION_VERSION } from "./adaptive/fusion";
import { recommend } from "./adaptive/recommender";
import { pretestQuestions, PRETEST_INSTRUMENT_VERSION } from "./seed-data";
import { effectiveTraining, pilotPractice } from "./pilot";
import { HttpError } from "./auth";
import type { Code, KC, TestResult, ModelConfig } from "./types";
import { H01_SIMULATION_PREFIX, ACTIVE_MODULES, PRETEST_MODULES, CURRICULUM_VERSION } from "./curriculum";
import { isAnswered } from "./assessment/analysis";
import { gradeHtml } from "./assessment/grade-html";
import { isHtmlKC } from "./assessment/html-rubrics";
import { getRubricConfig } from "./assessment/rubric-config";
export async function studentContext(userId:string,tx:DB=db) {
 const {rows}=await tx.query("SELECT c.* FROM classes c JOIN enrollments e ON e.class_id=c.id WHERE e.user_id=$1",[userId]);
 if (!rows[0]) throw new HttpError(409,"Gabung kelas sebelum mengerjakan pretest atau latihan.");
 return rows[0];
}
export async function hasPretest(userId:string,tx:DB=db) {
 return !!(await tx.query("SELECT user_id FROM current_pretests WHERE user_id=$1",[userId])).rows.length;
}
/** The same reference students place a newcomer and guide practice. Dummy students never reach a real class. */
async function referenceStudents(userId:string,course:Record<string,unknown>,config:ModelConfig,tx:DB) {
 const builtIn=course.mode==="adaptive" && course.data_kind==="simulation" && !config.training.length;
 const synthetic=config.dataset?.kind==="simulation" || config.training.some(r=>r.id.startsWith(H01_SIMULATION_PREFIX));
 const configured=course.data_kind==="real" && synthetic ? [] : config.training;
 return {builtIn,training:await effectiveTraining(builtIn?simulatedReference:configured,tx,userId)};
}
async function place(userId:string,features:number[],course:Record<string,unknown>,config:ModelConfig,tx:DB) {
 const {builtIn,training}=await referenceStudents(userId,course,config,tx);
 const fallbackThresholds=config.fallbackThresholds??{intermediate:.4,advanced:.75};
 const result=classify(features,training,config.k,config.minTraining,fallbackThresholds);
 const dataset=builtIn?{source:"built-in",kind:"simulation",seed,rubricVersions:[]}
   :training.length&&config.dataset?config.dataset:{source:"manual",kind:"unverified",rubricVersions:[]};
 const audit={k:config.k,minTraining:config.minTraining,fallbackThresholds,dataset,effectiveTrainingIds:training.map(r=>r.id),initialProbability:config.initialByLevel[result.label]};
 return {result,audit};
}

/**
 * Simulation classes track mastery with the BKT values fitted on the same dummy students, for adaptive and control alike.
 * Real classes keep the active version until a pilot calibration fills bktByKc.
 */
async function classConfig(course:Record<string,unknown>,tx:DB) {
 const params=await getConfig(tx),{bktByKc}=params.values;
 if(course.data_kind!=="simulation"||Object.keys(simulatedBKT).every(kc=>bktByKc[kc]))return params;
 return {...params,version:params.version+"+"+SIMULATED_BKT_VERSION,values:{...params.values,bktByKc:{...simulatedBKT,...bktByKc}}};
}

// Upgrade earlier score-only profiles once, retaining the original decision and all observed BKT states.
export async function refreshPlacement(userId:string,tx:DB) {
 const previous=(await tx.query("SELECT * FROM current_pretests WHERE user_id=$1 AND method='score-fallback' FOR UPDATE",[userId])).rows[0];
 if(!previous?.features.raw)return;
 const course=await studentContext(userId,tx);
 if(course.mode!=="adaptive")return;
 const params=await getConfig(tx);
 const {result,audit}=await place(userId,previous.features.raw,course,params.values,tx);
 if(result.method!=="distance-weighted-knn")return;
 await tx.query(`UPDATE mastery_states s SET p_learned=$2,updated_at=now() WHERE s.user_id=$1
   AND s.kc_id=ANY($3::text[]) AND s.p_learned=$4
   AND NOT EXISTS (SELECT 1 FROM mastery_log l WHERE l.user_id=s.user_id AND l.kc_id=s.kc_id)`,
   [userId,audit.initialProbability,(await getKCs(tx)).map(k=>k.id),previous.audit.initialProbability]);
 const states=(await tx.query("SELECT kc_id,p_learned FROM mastery_states WHERE user_id=$1",[userId])).rows;
 const initialMastery=Object.fromEntries(states.map(s=>[s.kc_id,s.p_learned]));
 const original={method:previous.method,label:previous.knn_label,model:previous.model_version,audit:previous.audit};
 await tx.query(`UPDATE pretest_results SET method=$2,knn_label=$3,neighbors=$4,model_version=$5,audit=$6
   WHERE user_id=$1 AND instrument_version=$7`,[userId,result.method,result.label,json(result.neighbors),params.version,
   json({...previous.audit,...audit,initialMastery,original,reclassifiedAt:new Date().toISOString()}),PRETEST_INSTRUMENT_VERSION]);
}

export async function submitPretest(userId:string,answers:Record<string,number>,times:number[],experience:number,prerequisite:number|null) {
 return transaction(async tx=> {
  const course=await studentContext(userId,tx);
  if (await hasPretest(userId,tx)) throw new HttpError(409,"Pretest hanya dapat dikirim sekali.");
  if (Object.keys(answers).length!==pretestQuestions.length || pretestQuestions.some(q=>answers[q.id]===undefined || answers[q.id]<0 || answers[q.id]>=q.options.length)) throw new HttpError(400,"Lengkapi seluruh jawaban pretest.");
  if(times.length!==PRETEST_MODULES.length||times.some(t=>!Number.isFinite(t)||t<0||t>1800))throw new HttpError(400,`Waktu pretest harus berisi ${PRETEST_MODULES.length} modul (detik).`);
  const modules=PRETEST_MODULES;
  const scores=modules.map(m=> {const qs=pretestQuestions.filter(q=>q.module===m);return qs.filter(q=>answers[q.id]===q.answer).length/qs.length;});
  // Missing prerequisite mark uses neutral midpoint; never silently interpreted as zero.
  const features=[...scores,...times,experience,prerequisite??50];
  const params=await getConfig(tx), nodes=await getKCs(tx);
  if(!nodes.length||nodes.some(k=>k.curriculum_version!==CURRICULUM_VERSION))throw new HttpError(503,"Kurikulum belum dimigrasikan; jalankan db:migrate:kc25 atau db:seed sebelum pretest baru.");
  const {result,audit:placement}=await place(userId,features,course,params.values,tx);
  const existing=(await tx.query("SELECT kc_id,p_learned FROM mastery_states WHERE user_id=$1",[userId])).rows;
  const mastery=Object.fromEntries(nodes.map(k=>[k.id,existing.find(s=>s.kc_id===k.id)?.p_learned??params.values.initialByLevel[result.label]]));
  const audit={scope:ACTIVE_MODULES.join(","),curriculum_version:CURRICULUM_VERSION,modules:PRETEST_MODULES,...placement,initialMastery:mastery,questions:pretestQuestions};
  await tx.query("INSERT INTO pretest_results(user_id,features,answers,knn_label,neighbors,model_version,method,instrument_version,audit) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",[userId,json({raw:features,scores,prerequisiteMissing:prerequisite===null}),json(answers),result.label,json(result.neighbors),params.version,result.method,PRETEST_INSTRUMENT_VERSION,json(audit)]);
  const readiness=prerequisiteReadiness(nodes,mastery);
  // A new pretest instrument must not reset existing KC evidence or duplicate state rows.
  for (const node of nodes) await tx.query("INSERT INTO mastery_states(user_id,kc_id,p_learned,readiness) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,kc_id) DO NOTHING",[userId,node.id,mastery[node.id],readiness[node.id]]);
  return {...result,scores,next:await buildRecommendation(userId,tx)};
 });
}
export async function buildRecommendation(userId:string,tx:DB=db,requestedKc?:string) {
 const course=await studentContext(userId,tx);
 await refreshPlacement(userId,tx);
 const profile=(await tx.query("SELECT knn_label,method,model_version FROM current_pretests WHERE user_id=$1",[userId])).rows[0];
 if(!profile)throw new HttpError(409,"Selesaikan pretest terlebih dahulu.");
 if(course.mode==="adaptive" && profile.method!=="distance-weighted-knn")
   return {id:null,kc_id:null,exercise_id:null,predicted:null,repeat:false,reason:"Referensi KNN belum cukup. Hubungi dosen untuk mengaktifkan data referensi yang sesuai.",materials:[],param_version:profile.model_version};
 const params=await classConfig(course,tx), nodes=await getKCs(tx), exercises=(await getExercises(tx)).filter(e=>e.assessment_ready!==false);
 const {rows:states}=await tx.query("SELECT * FROM mastery_states WHERE user_id=$1",[userId]);
 const mastery=Object.fromEntries(nodes.map(k=>[k.id,states.find(s=>s.kc_id===k.id)?.p_learned??params.values.bkt.initial]));
 const readiness=prerequisiteReadiness(nodes,mastery);
 for (const k of nodes) await tx.query("INSERT INTO mastery_states(user_id,kc_id,p_learned,readiness) VALUES($1,$2,$3,$4) ON CONFLICT(user_id,kc_id) DO UPDATE SET readiness=$4",[userId,k.id,mastery[k.id],readiness[k.id]]);
 const {rows:history}=await tx.query("SELECT a.exercise_id FROM attempts a WHERE user_id=$1 ORDER BY created_at DESC,id DESC",[userId]);
 const activeExerciseIds=new Set(exercises.map(e=>e.id)),attempts=history.filter(a=>activeExerciseIds.has(a.exercise_id));
 const {steps,reference}=await practiceEvidence(userId,course,params,nodes,tx);
 const input={steps,reference,requestedKc,initialLevel:profile.knn_label,nodes,exercises,mastery,config:params.values,mode:course.mode,recent:[...new Set(attempts.map(a=>a.exercise_id))].slice(0,params.values.recentSessions),attempted:[...new Set(attempts.map(a=>a.exercise_id))]};
 const {fusion,...next}=recommend(input),recId=id();
 // Store complete effective model inputs, including version, for audit and replay.
 await tx.query("INSERT INTO recommendations(id,user_id,kc_id,exercise_id,reason,inputs) VALUES($1,$2,$3,$4,$5,$6)",[recId,userId,next.kc_id,next.exercise_id,next.reason,json({curriculum_version:CURRICULUM_VERSION,instrument_version:PRETEST_INSTRUMENT_VERSION,active_modules:ACTIVE_MODULES,mastery,readiness,mode:course.mode,recent:input.recent,attempted:input.attempted,param_version:params.version,exerciseSnapshot:exercises.map(e=>({id:e.id,kcs:e.kcs,difficulty:e.difficulty,activity_type:e.activity_type})),kcSnapshot:nodes,fusion:fusion&&{...fusion,reference:{students:reference?.students??0,until:params.created_at}},algorithm:course.mode==="control"?"guided-v3":FUSION_VERSION,classId:course.id,requestedKc,initialLevel:input.initialLevel,placementModel:profile.model_version,placementMethod:profile.method})]);
 // Neighbor evidence stays on the server. The student only sees the reason and, when needed, the material.
 const materials=next.review?(await tx.query("SELECT title,type,content,url FROM materials WHERE kc_id=$1 ORDER BY type DESC,title",[next.kc_id])).rows:[];
 return {...next,materials,id:recId,param_version:params.version};
}

/** Own answers and those of the reference students. A control class never uses them. */
async function practiceEvidence(userId:string,course:Record<string,unknown>,params:Awaited<ReturnType<typeof getConfig>>,nodes:KC[],tx:DB) {
 if(course.mode!=="adaptive")return {steps:[]};
 const {rows}=await tx.query("SELECT m.kc_id,a.exercise_id,m.observed_correct,a.duration_ms,a.is_first FROM mastery_log m JOIN attempts a ON a.id=m.attempt_id WHERE m.user_id=$1 ORDER BY m.created_at,m.id",[userId]);
 const steps=rows.map(observedStep);
 const {training}=await referenceStudents(userId,course,params.values,tx),ids=new Set(training.map(r=>r.id));
 const students=[...simulatedPractice.filter(s=>ids.has(s.id)),...await pilotPractice(training,params.created_at,tx)];
 return {steps,reference:students.length?practiceReference(students,nodes,params.values):undefined};
}
// Only server-issued exercises from the current class can be opened or retried.
export async function assignment(userId:string,exerciseId?:string,tx:DB=db,recId?:string){
 const {rows}=await tx.query(`SELECT r.id,r.exercise_id FROM recommendations r
   JOIN enrollments e ON e.user_id=r.user_id AND e.class_id=r.inputs->>'classId'
   JOIN classes c ON c.id=e.class_id AND c.mode=r.inputs->>'mode'
   JOIN current_pretests p ON p.user_id=r.user_id AND p.instrument_version=r.inputs->>'instrument_version'
   WHERE r.user_id=$1 AND r.inputs->>'algorithm' IN ('guided-v2','guided-v3','fusion-v1','fusion-v2') AND r.exercise_id IS NOT NULL
   AND ($2::text IS NULL OR r.exercise_id=$2) AND ($3::text IS NULL OR r.id=$3)
   ORDER BY r.created_at DESC,r.id DESC LIMIT 1`,[userId,exerciseId??null,recId??null]);
 return rows[0];
}
export async function requireAssignment(userId:string,exerciseId:string,tx:DB=db,recId?:string) {
 const issued=await assignment(userId,exerciseId,tx,recId);
 if(!issued)throw new HttpError(403,"Buka halaman KC dan pilih Kerjakan latihan untuk mendapatkan soal.");
 return issued;
}

export async function recordAttempt(userId:string,input:{exercise_id:string;code:Code;tests_result:TestResult[];selection:string;recommendation_id?:string}) {
 return transaction(async tx=> {
  const course=await studentContext(userId,tx);
  if (!await hasPretest(userId,tx)) throw new HttpError(409,"Selesaikan pretest dahulu.");
  const exercises=await getExercises(tx),exercise=exercises.find(e=>e.id===input.exercise_id);
  if (!exercise) throw new HttpError(404,"Latihan tidak ditemukan pada kurikulum aktif.");
  if(exercise.assessment_ready===false)throw new HttpError(409,exercise.assessment_note||"Latihan ini belum siap dinilai otomatis; tidak memperbarui BKT.");
  const nodes=await getKCs(tx);
  if(exercise.kcs.some(k=>!nodes.some(n=>n.id===k.id&&n.assessment_ready!==false)))throw new HttpError(409,"Evaluator KC belum siap atau KC tidak termasuk kurikulum aktif.");
  if(exercise.tests.length<2)throw new HttpError(409,"Instrumen otomatis belum memiliki beberapa test case yang valid.");
  const recommendation=await requireAssignment(userId,exercise.id,tx,input.recommendation_id);
  const ids=input.tests_result.map(t=>t.id);
  if(exercise.analysis && (!isAnswered(exercise.analysis.questions,input.code.html)||input.code.css||input.code.js))
    throw new HttpError(400,"Pilih satu jawaban untuk setiap pertanyaan analisis.");
  if (!exercise.analysis && (new Set(ids).size!==exercise.tests.length || ids.length!==exercise.tests.length || exercise.tests.some(t=>!ids.includes(t.id)))) throw new HttpError(400,"Hasil tes tidak sesuai latihan.");
  const {rows:drafts}=await tx.query("SELECT * FROM drafts WHERE user_id=$1 AND exercise_id=$2",[userId,exercise.id]);
  if (!drafts[0]) throw new HttpError(409,"Buka latihan terlebih dahulu.");
  const targetKc=exercise.kcs.length===1?exercise.kcs[0].id:null;
  const rubric=targetKc&&isHtmlKC(targetKc)?await getRubricConfig(targetKc,tx):undefined;
  const assessment=gradeHtml(exercise,input.code,rubric);
  if(rubric&&!assessment)throw new HttpError(409,"Soal belum memiliki kontrak rubrik untuk versi indikator aktif. Dosen perlu mengonfigurasi atau memilih soal bawaan yang sesuai.");
  const tests=exercise.analysis ? assessment!.components[0].indicators.map((item,i)=>({
   id:exercise.id+"-t"+(i+1),passed:item.score===1
  })) : input.tests_result;
  const hints=drafts[0].hints_used,passed=tests.every(t=>t.passed)&&(!assessment||assessment.components.find(c=>c.key==="correctness")?.score===1);
  const fullHint=exercise.hints.length>0&&hints>=exercise.hints.length;
  const {rows:earlier}=await tx.query("SELECT id FROM attempts WHERE user_id=$1 AND exercise_id=$2 LIMIT 1",[userId,exercise.id]);
  const first=!earlier.length, attemptId=id(),params=await classConfig(course,tx);
  // A wrong first answer stays in the log. Fixing it without any hint adds one correct observation, once per exercise.
  const {rows:observations}=await tx.query("SELECT m.observed_correct FROM mastery_log m JOIN attempts a ON a.id=m.attempt_id WHERE a.user_id=$1 AND a.exercise_id=$2",[userId,exercise.id]);
  const fixable=hints===0&&(first||observations.length>0&&observations.every(o=>!o.observed_correct));
  const correction=!first&&fixable&&passed;
  const duration=Math.max(0,Math.min(2147483647,Date.now()-new Date(drafts[0].started_at).getTime()));
  const selection="recommended";
  await tx.query("INSERT INTO attempts(id,user_id,exercise_id,code,passed,tests_result,hints_used,duration_ms,is_first,selection,context) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",[attemptId,userId,exercise.id,json(input.code),passed,json(tests),hints,duration,first,selection,json({param_version:params.version,curriculum_version:CURRICULUM_VERSION,instrument_version:PRETEST_INSTRUMENT_VERSION,active_modules:ACTIVE_MODULES,evaluator:exercise.evaluator,exerciseSnapshot:exercise,assessment,fullHint,correction,source:exercise.analysis?"server-analysis":"client-reported",recommendation_id:recommendation?.id??null})]);
  const updates=[];
  if (first||correction) for (const kc of exercise.kcs) {
   const {rows}=await tx.query("SELECT p_learned FROM mastery_states WHERE user_id=$1 AND kc_id=$2",[userId,kc.id]);
   const before=rows[0]?.p_learned??params.values.bkt.initial,bkt=params.values.bktByKc[kc.id]??params.values.bkt;
   const observed=passed&&!fullHint,after=updateBKT(before,observed,bkt,kc.weight);
   await tx.query("INSERT INTO mastery_states(user_id,kc_id,p_learned,readiness) VALUES($1,$2,$3,0) ON CONFLICT(user_id,kc_id) DO UPDATE SET p_learned=$3,updated_at=now()",[userId,kc.id,after]);
   await tx.query("INSERT INTO mastery_log(id,user_id,kc_id,attempt_id,p_before,p_after,predicted_correct,observed_correct,param_version) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",[id(),userId,kc.id,attemptId,before,after,predictCorrect(before,bkt),observed,params.version]);
   updates.push({kc:kc.id,p_before:before,p_after:after});
  }
  await tx.query("UPDATE recommendations SET accepted=true WHERE id=$1 AND user_id=$2",[recommendation.id,userId]);
  const next=await buildRecommendation(userId,tx);
  return {id:attemptId,analysisResults:exercise.analysis?tests:undefined,passed,is_first:first,correction,can_correct:fixable&&!passed,full_hint:fullHint,mastery:updates,next,assessment,param_version:params.version};
 });
}
