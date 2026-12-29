import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { randomUUID } from "node:crypto";
process.env.LOCAL_DB_PATH=path.join(process.cwd(),".tmp","html-migration-"+randomUUID(),"postgres");
process.env.DATABASE_URL="";
import { db,transaction,json,closeDB } from "../src/lib/db";
import { installCurriculum } from "../src/lib/curriculum-install";
import { curriculumExercises } from "../src/lib/curriculum-exercises";
import { CURRICULUM_VERSION } from "../src/lib/curriculum";
import { installHtmlAssessment } from "../src/lib/assessment/install-html";
import { getRubricConfig,saveRubric } from "../src/lib/assessment/rubric-config";
import { getExercises } from "../src/lib/content";

test("HTML rubric migration retires old tasks without changing historical attempts, mastery or rubric snapshots",async()=>{
 try{
  await transaction(async tx=>{
   await installCurriculum(tx);
   await tx.query("INSERT INTO users(id,email,name,role,password_hash) VALUES('teacher','teacher@html.local','Teacher','lecturer','test'),('student','student@html.local','Student','student','test')");
   for(const ex of curriculumExercises.filter(e=>e.kcs[0].id.startsWith("H"))){
    await tx.query("INSERT INTO exercises(id,title,instructions,starter_code,difficulty,hints,curriculum_version,evaluator,assessment_ready) VALUES($1,$2,$3,$4,$5,$6,$7,$8,true)",[ex.id,ex.title,ex.instructions,json(ex.starter_code),ex.difficulty,json(ex.hints),CURRICULUM_VERSION,ex.evaluator]);
    await tx.query("INSERT INTO exercise_kc(exercise_id,kc_id,weight) VALUES($1,$2,1)",[ex.id,ex.kcs[0].id]);
   }
   await tx.query("INSERT INTO attempts(id,user_id,exercise_id,code,passed,tests_result,hints_used,duration_ms,is_first,selection,context) VALUES('old-html','student','simpus-h05-1-v1','{}',true,'[]',0,100,true,'manual',$1)",[json({assessment:{version:"h05-weights-old",total:95,components:[{key:"correctness",weight:80}]}})]);
   await tx.query("INSERT INTO mastery_states(user_id,kc_id,p_learned,readiness) VALUES('student','H05',.87,.65)");
   await tx.query("INSERT INTO mastery_log(id,user_id,kc_id,attempt_id,p_before,p_after,predicted_correct,observed_correct,param_version) VALUES('old-html-log','student','H05','old-html',.7,.87,.72,true,'old')");
   await tx.query("INSERT INTO kc_assessment_rubrics(version,kc_id,criteria_version,weights,created_by) VALUES('h05-weights-old','H05','h05-60-20-20-v1',$1,'teacher')",[json({correctness:80,efficiency:10,quality:10})]);
   for (const n of [1,2,3]) {
    const id=`simpus-h01-${n}-v2`;
    await tx.query("INSERT INTO exercises(id,title,instructions,starter_code,difficulty,curriculum_version) VALUES($1,'Old H01','Original instructions','{}',0.5,$2)",[id,CURRICULUM_VERSION]);
    await tx.query("INSERT INTO exercise_kc(exercise_id,kc_id,weight) VALUES($1,'H01',1)",[id]);
   }
   await tx.query("INSERT INTO drafts(user_id,exercise_id,code) VALUES('student','simpus-h01-2-v2',$1)",[json({html:"<p>Buku</p>"})]);
   await tx.query("INSERT INTO attempts(id,user_id,exercise_id,code,passed,tests_result,hints_used,duration_ms,is_first,selection,context) VALUES('prev-h01','student','simpus-h01-2-v2','{}',false,'[]',0,100,true,'manual',$1)",[json({assessment:{total:42.5}})]);
  });
  const snapshot=async()=>({attempts:(await db.query("SELECT * FROM attempts")).rows,states:(await db.query("SELECT * FROM mastery_states")).rows,logs:(await db.query("SELECT * FROM mastery_log")).rows});
  const before=await snapshot();
  await transaction(installHtmlAssessment);
  await transaction(installHtmlAssessment);
  assert.deepEqual(await snapshot(),before);
  const active=await getExercises();
  assert.equal(active.length,90);assert.ok(active.every(e=>e.id.endsWith(e.kcs[0].id==="H01"?"-v3":"-v2")&&e.kcs.length===1));
  for(const [kc,questions] of [["H01",4],["H02",3],["H03",3],["H04",4],["H05",4]] as const){
   const bank=active.filter(e=>e.kcs[0].id===kc);
   assert.equal(bank.length,18);
   for(const difficulty of [.3,.5,.7]){
    const group=bank.filter(e=>e.difficulty===difficulty);
    assert.equal(new Set(group.map(e=>e.activity_type)).size,6);
    assert.equal(group.find(e=>e.activity_type==="analysis")?.analysis?.questions.length,questions);
   }
  }
  assert.equal((await db.query("SELECT code FROM drafts WHERE exercise_id='simpus-h01-2-v2'")).rows[0].code.html,"<p>Buku</p>");
  const retired=(await db.query("SELECT id,superseded_by FROM exercises WHERE superseded_by IS NOT NULL ORDER BY id")).rows;
  assert.equal(retired.length,18);
  assert.ok(retired.every(e=>e.superseded_by===e.id.replace(/-v[12]$/,e.id.startsWith("simpus-h01-")?"-v3":"-v2")));
  const old=(await db.query("SELECT active,weights FROM kc_assessment_rubrics WHERE version='h05-weights-old'")).rows[0];
  assert.equal(old.active,false);assert.deepEqual(old.weights,{correctness:80,efficiency:10,quality:10});
  assert.deepEqual((await getRubricConfig("H05")).weights,{correctness:60,efficiency:20,quality:20});
  const h02=await getRubricConfig("H02");
  const custom=await transaction(tx=>saveRubric("H02",{correctness:70,efficiency:15,quality:15},h02.version,"teacher",tx));
  await transaction(installHtmlAssessment);
  assert.deepEqual(await getRubricConfig("H02"),custom,"restarting preserves weights saved for the current criteria");
  assert.deepEqual((await getRubricConfig("H01")).weights,{correctness:60,efficiency:20,quality:20},"weights are independent for each KC");
  const h01=active.find(e=>e.id==="simpus-h01-1-v3")!;
  const oldScript="sourceFacts.html.doctype==='html' && ['html','head','body'].every(n=>sourceFacts.html.tags[n]?.length===1 && sourceFacts.html.tags[n][0].explicit && sourceFacts.html.tags[n][0].closed)";
  await db.query("UPDATE test_cases SET script=$1 WHERE id=$2",[oldScript,h01.tests[0].id]);
  await db.query("UPDATE test_cases SET script='customCheck' WHERE id=$1",[h01.tests[1].id]);
  await db.query("INSERT INTO kc_assessment_rubrics(version,kc_id,criteria_version,weights,created_by) VALUES('custom-h01','H01','h01-criteria-v2',$1,'teacher')",[json({correctness:70,efficiency:20,quality:10})]);
  await db.query("UPDATE kc_assessment_rubrics SET criteria_version='h02-criteria-v2' WHERE version=$1",[custom.version]);
  for (const kc of ["H03","H04","H05"]) {
   await db.query("INSERT INTO kc_assessment_rubrics(version,kc_id,criteria_version,weights,created_by) VALUES($1,$2,$3,$4,'teacher')",
    ["custom-"+kc,kc,kc.toLowerCase()+"-criteria-v2",json({correctness:75,efficiency:10,quality:15})]);
  }
  await transaction(installHtmlAssessment);
  await transaction(installHtmlAssessment);
  const upgraded=(await getExercises()).find(e=>e.id===h01.id)!;
  assert.equal(upgraded.tests[0].script,"sourceFacts.html.h01.structure");
  assert.equal(upgraded.tests[1].script,"customCheck");
  const config=await getRubricConfig("H01");
  assert.equal(config.criteria_version,"h01-criteria-v4");
  assert.equal(config.version,"custom-h01");
  assert.deepEqual(config.weights,{correctness:70,efficiency:20,quality:10});
  assert.deepEqual(await getRubricConfig("H02"),custom);
  for (const kc of ["H03","H04","H05"]) {
   const active=await getRubricConfig(kc);
   assert.equal(active.criteria_version,kc.toLowerCase()+"-criteria-v3");
   assert.equal(active.version,"custom-"+kc);
   assert.deepEqual(active.weights,{correctness:75,efficiency:10,quality:15});
  }
  assert.deepEqual(await snapshot(),before);
 }finally{await closeDB();}
});
