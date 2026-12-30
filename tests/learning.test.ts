import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { randomUUID } from "node:crypto";
process.env.LOCAL_DB_PATH=path.join(process.cwd(),".tmp","test-"+randomUUID(),"postgres");
process.env.DATABASE_URL="";
import { db,transaction,json,closeDB,store } from "../src/lib/db";
import { seedKCs,seedExercises,seedSolutions,defaultConfig,pretestQuestions } from "../src/lib/seed-data";
import { installCurriculum } from "../src/lib/curriculum-install";
import { submitPretest,recordAttempt,buildRecommendation,requireAssignment } from "../src/lib/learning";
import { simulatedReference } from "../src/lib/adaptive/simulated-pretest";
import { getH05RubricConfig,saveH05Rubric,getRubricConfig } from "../src/lib/assessment/rubric-config";
test("Integration: pretest → attempt → first-only BKT → audit; full hint; transaction rollback",async()=>{
 try{
  await transaction(async tx=>{
   await installCurriculum(tx);
   await tx.query("INSERT INTO users(id,email,name,role,password_hash,consent_at) VALUES('teacher','teacher@test.local','Teacher','lecturer','test',null),('student','student@test.local','Student','student','test',now())");
   await tx.query("INSERT INTO classes(id,name,lecturer_id,join_code,mode) VALUES('course','Course','teacher','CODE','adaptive')");
   await tx.query("INSERT INTO enrollments(user_id,class_id) VALUES('student','course')");
  });
  const answers=Object.fromEntries(pretestQuestions.map(q=>[q.id,(q.answer+1)%4]));
  const pretest=await submitPretest("student",answers,[10],1,null);assert.equal(pretest.method,"distance-weighted-knn");assert.equal(pretest.label,"pemula");
  assert.equal(pretest.next.exercise_id,"simpus-h01-1-v3");
  assert.equal(pretest.neighbors.length,9);
  const correct=(n:number)=>Object.fromEntries(pretestQuestions.map((q,i)=>[q.id,i<n?q.answer:(q.answer+1)%4]));
  for(const [student,score,experience,prerequisite,level,task] of [
   ["intermediate",3,3,null,"menengah",4],["advanced",5,5,99,"mahir",7]
  ] as const){
   await db.query("INSERT INTO users(id,email,name,role,password_hash) VALUES($1,$2,$1,'student','test')",[student,student+"@test.local"]);
   await db.query("INSERT INTO enrollments(user_id,class_id) VALUES($1,'course')",[student]);
   const placed=await submitPretest(student,correct(score),[10],experience,prerequisite);
   assert.equal(placed.label,level);
   assert.equal(placed.next.exercise_id,`simpus-h01-${task}-v3`);
   assert.equal(placed.neighbors.length,9);
  }
  const request=(kc:string)=>transaction(tx=>buildRecommendation("student",tx,kc));
  assert.equal((await request("H01")).exercise_id,pretest.next.exercise_id);
  assert.equal((await request("H05")).exercise_id,null);
  const unassigned=seedExercises[8];
  await assert.rejects(()=>recordAttempt("student",{exercise_id:unassigned.id,code:unassigned.starter_code,tests_result:[],selection:"manual"}),/Kerjakan latihan/);
  await assert.rejects(()=>submitPretest("student",answers,[1],1,null),/sekali/);
  const ex=seedExercises[0];await db.query("INSERT INTO drafts(user_id,exercise_id,code) VALUES('student',$1,$2)",[ex.id,json(ex.starter_code)]);
  const input={exercise_id:ex.id,code:seedSolutions[ex.id],tests_result:ex.tests.map(t=>({id:t.id,passed:true})),selection:"manual"};
  const first=await recordAttempt("student",input);assert.equal(first.is_first,true);assert.ok(Math.abs(first.mastery[0].p_after-(.4+.6*.093))<1e-12,"a simulation class uses the fitted H01 values");
  const second=await recordAttempt("student",input);assert.equal(second.is_first,false);assert.equal(second.mastery.length,0);
  assert.equal((await db.query("SELECT * FROM mastery_log")).rows.length,1);
  const recs=(await db.query("SELECT * FROM recommendations ORDER BY created_at DESC")).rows;assert.ok(recs.length>=3);assert.equal(recs[0].inputs.param_version,(await db.query("SELECT version FROM model_params WHERE active=true")).rows[0].version+"+bkt-simulasi-v1");
  // The full fusion evidence is stored for the audit. The student only receives the reason.
  const {algorithm,fusion}=recs[0].inputs;
  assert.deepEqual([algorithm,fusion.band,fusion.neighbors.length,fusion.reference.students],["fusion-v2","rendah",5,300]);
  assert.ok(fusion.neighbors.every((n:any)=>n.id.startsWith("sim-h01-")));
  assert.ok(!JSON.stringify(second.next).includes("sim-h01-")&&!("fusion" in second.next));
  assert.deepEqual(second.next.materials,[]);
  const nextEx=seedExercises.find(e=>e.id===second.next.exercise_id)!;assert.equal(nextEx.difficulty,.3);await db.query("INSERT INTO drafts(user_id,exercise_id,code,hints_used) VALUES('student',$1,$2,3)",[nextEx.id,json(nextEx.starter_code)]);
  const full=await recordAttempt("student",{...input,exercise_id:nextEx.id,code:seedSolutions[nextEx.id],tests_result:nextEx.tests.map(t=>({id:t.id,passed:true}))});assert.equal(full.full_hint,true);assert.ok(full.mastery[0].p_after<full.mastery[0].p_before);
  // Low mastery and similar students failing too: easier work plus the KC material.
  assert.match(full.next.reason,/Penguasaan H01 kamu rendah .*Baca materi H01 dulu/);
  assert.deepEqual(full.next.materials?.map(m=>m.type),["text","code"]);
  await assert.rejects(()=>recordAttempt("student",{...input,tests_result:[{id:"fake",passed:true}]}),/sesuai/);
  await assert.rejects(()=>transaction(async tx=>{await tx.query("UPDATE users SET name='CHANGED' WHERE id='student'");throw new Error("rollback");}),/rollback/);
  assert.equal((await db.query("SELECT name FROM users WHERE id='student'")).rows[0].name,"Student");
  assert.equal(first.assessment?.kc_id,"H01");
  assert.equal(first.assessment?.total,100);
  const duplicate=await recordAttempt("student",{...input,code:{...input.code,html:input.code.html.replace('<html lang="id">','<html lang="id">\n<html>')+'\n</html>'}});
  assert.equal(duplicate.passed,false,"server rejects duplicate document tags even if all client tests report success");
  assert.equal(duplicate.assessment?.components.find(c=>c.key==="efficiency")?.points,15);
  assert.deepEqual(duplicate.mastery,[]);
  assert.equal((await db.query("SELECT context->'assessment' AS assessment FROM attempts WHERE id=$1",[first.id])).rows[0].assessment.total,100);
  // A beginner who masters H01 moves on, although the other KCs still hold their low starting value.
  await db.query("INSERT INTO users(id,email,name,role,password_hash) VALUES('steady','steady@test.local','Steady','student','test')");
  await db.query("INSERT INTO enrollments(user_id,class_id) VALUES('steady','course')");
  let step=(await submitPretest("steady",answers,[10],1,null)).next;
  const h01:string[]=[];
  while(step.kc_id==="H01"&&h01.length<8){
   const task=seedExercises.find(e=>e.id===step.exercise_id)!;h01.push(task.id);
   await db.query("INSERT INTO drafts(user_id,exercise_id,code) VALUES('steady',$1,$2)",[task.id,json(task.starter_code)]);
   step=(await recordAttempt("steady",{exercise_id:task.id,code:seedSolutions[task.id],tests_result:task.tests.map(t=>({id:t.id,passed:true})),selection:"recommended"})).next;
  }
  assert.deepEqual([h01.length,step.kc_id],[4,"H02"],"four correct answers master H01 and open H02");
  assert.deepEqual(h01.map(id=>seedExercises.find(e=>e.id===id)!.difficulty),[.3,.3,.5,.7],"the level follows mastery");
  // Exercises issued by the previous rule versions stay open.
  for(const version of ["guided-v2","guided-v3","fusion-v1"]){
   await db.query("UPDATE recommendations SET inputs=jsonb_set(inputs,'{algorithm}',to_jsonb($1::text)) WHERE user_id='steady'",[version]);
   assert.equal((await requireAssignment("steady",step.exercise_id!)).exercise_id,step.exercise_id);
  }
  // Set up ready prerequisite states for the independent rubric fixtures below.
  await db.query("UPDATE mastery_states SET p_learned=.99 WHERE user_id='student'");
  for(const kcId of ["H02","H03","H04"]){
   assert.equal((await request(kcId)).exercise_id,`simpus-${kcId.toLowerCase()}-1-v2`);
   const exercise=seedExercises.find(e=>e.kcs[0].id===kcId)!;
   const otherStates=(await db.query("SELECT kc_id,p_learned FROM mastery_states WHERE user_id='student' AND kc_id<>$1 ORDER BY kc_id",[kcId])).rows;
   await db.query("INSERT INTO drafts(user_id,exercise_id,code) VALUES('student',$1,$2)",[exercise.id,json(exercise.starter_code)]);
   const result=await recordAttempt("student",{...input,exercise_id:exercise.id,code:seedSolutions[exercise.id],tests_result:exercise.tests.map(t=>({id:t.id,passed:true}))});
   assert.equal(result.assessment?.kc_id,kcId);assert.equal(result.assessment?.total,100);
   assert.deepEqual(result.assessment?.components.map(c=>c.weight),[60,20,20]);
   assert.deepEqual(result.mastery.map(m=>m.kc),[kcId]);
   assert.deepEqual((await db.query("SELECT kc_id,p_learned FROM mastery_states WHERE user_id='student' AND kc_id<>$1 ORDER BY kc_id",[kcId])).rows,otherStates,"only the primary KC mastery changes");
   assert.deepEqual((await getRubricConfig(kcId)).weights,{correctness:60,efficiency:20,quality:20});
  }
  const h05=seedExercises.find(e=>e.id==="simpus-h05-1-v2")!;
  assert.equal((await request("H05")).exercise_id,h05.id);
  const minifiedH05={...seedSolutions[h05.id],html:seedSolutions[h05.id].html.replace(/\n\s*/g,"")};
  await db.query("INSERT INTO drafts(user_id,exercise_id,code) VALUES('student',$1,$2)",[h05.id,json(h05.starter_code)]);
  const graded=await recordAttempt("student",{...input,exercise_id:h05.id,code:minifiedH05,tests_result:h05.tests.map(t=>({id:t.id,passed:true})),assessment:{total:999}} as Parameters<typeof recordAttempt>[1]);
  assert.equal(graded.assessment?.total,90,"server computes from minified source, not a supplied total");
  const saved=(await db.query("SELECT context FROM attempts WHERE id=$1",[graded.id])).rows[0].context;
  assert.deepEqual(saved.assessment,graded.assessment);
  const repeated=await recordAttempt("student",{...input,exercise_id:h05.id,code:{html:"",css:"",js:""},tests_result:h05.tests.map(t=>({id:t.id,passed:false}))});
  assert.equal(repeated.assessment?.total,0);assert.deepEqual(repeated.mastery,[]);
  assert.equal((await db.query("SELECT context->'assessment' AS assessment FROM attempts WHERE id=$1",[graded.id])).rows[0].assessment.total,90,"older rubric snapshots are immutable");
  // Reproduce a development reload: a cached connection whose old schema lacks the new table.
  // This file uses an isolated .tmp database; no application data is dropped.
  const cached=await store();
  await db.query("DROP TABLE kc_assessment_rubrics");
  delete cached.schemaVersion;
  const [initialRubric,concurrentRubric]=await Promise.all([getH05RubricConfig(),getH05RubricConfig()]);
  assert.equal(await store(),cached,"the owning connection is reused safely");
  assert.deepEqual(concurrentRubric.weights,initialRubric.weights);
  assert.equal((await db.query("SELECT context->'assessment' AS assessment FROM attempts WHERE id=$1",[graded.id])).rows[0].assessment.total,90,"schema updates preserve existing grades");
  assert.deepEqual(initialRubric.weights,{correctness:60,efficiency:20,quality:20});
  await assert.rejects(()=>transaction(tx=>saveH05Rubric({correctness:80,efficiency:20,quality:20},initialRubric.version,"teacher",tx)),/Total bobot/);
  const changed=await transaction(tx=>saveH05Rubric({correctness:80,efficiency:10,quality:10},initialRubric.version,"teacher",tx));
  assert.notEqual(changed.version,initialRubric.version);
  const regraded=await recordAttempt("student",{...input,exercise_id:h05.id,code:minifiedH05,tests_result:h05.tests.map(t=>({id:t.id,passed:true}))});
  assert.equal(regraded.assessment?.total,95);assert.equal(regraded.assessment?.version,changed.version);assert.deepEqual(regraded.mastery,[]);
  assert.equal((await db.query("SELECT context->'assessment' AS assessment FROM attempts WHERE id=$1",[graded.id])).rows[0].assessment.total,90,"saving new weights never recalculates past grades");
  await assert.rejects(()=>transaction(tx=>saveH05Rubric(initialRubric.weights,initialRubric.version,"teacher",tx)),/Muat ulang rubrik/);
  const unchanged=await transaction(tx=>saveH05Rubric(changed.weights,changed.version,"teacher",tx));assert.equal(unchanged.version,changed.version);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM kc_assessment_rubrics WHERE active")).rows[0].n,1);
  assert.equal((await db.query("SELECT weight FROM kc_prerequisites WHERE kc_id='H05' AND prereq_kc_id='H02'")).rows[0].weight,.9,"evaluation weights do not modify prerequisites");
  // A real class must wait for its reference data. Reuse the pretest when that data arrives.
  await db.query("INSERT INTO users(id,email,name,role,password_hash) VALUES('waiting','waiting@test.local','Waiting','student','test')");
  await db.query("INSERT INTO classes(id,name,lecturer_id,join_code,mode,data_kind) VALUES('real','Real','teacher','REAL','adaptive','real')");
  await db.query("INSERT INTO enrollments(user_id,class_id) VALUES('waiting','real')");
  const waiting=await submitPretest("waiting",answers,[10],1,null);
  assert.equal(waiting.method,"score-fallback");
  assert.equal(waiting.next.exercise_id,null);
  const setTraining=async(training:typeof simulatedReference)=>db.query("UPDATE model_params SET values=$1 WHERE active=true",[json({...defaultConfig,training})]);
  await setTraining(simulatedReference);
  const resume=()=>transaction(tx=>buildRecommendation("waiting",tx,"H01"));
  assert.equal((await resume()).exercise_id,null);
  await db.query("UPDATE mastery_states SET p_learned=.63 WHERE user_id='waiting' AND kc_id='H02'");
  const reference=simulatedReference.slice(0,30).map((row,i)=>({...row,id:"fixture-"+i,label:"mahir" as const}));
  await setTraining(reference);
  assert.equal((await resume()).exercise_id,"simpus-h01-7-v3");
  const upgraded=(await db.query("SELECT * FROM current_pretests WHERE user_id='waiting'")).rows[0];
  assert.equal(upgraded.method,"distance-weighted-knn");
  assert.equal(upgraded.audit.original.method,"score-fallback");
  assert.equal(upgraded.audit.initialMastery.H01,.75);
  assert.equal(upgraded.audit.initialMastery.H02,.63);
  assert.deepEqual(upgraded.answers,answers);
  await setTraining(reference.map(r=>({...r,label:"pemula"})));
  assert.equal((await resume()).exercise_id,"simpus-h01-7-v3","keep the initial classification stable");
 }finally{await closeDB();}
});
