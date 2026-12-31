import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { randomUUID } from "node:crypto";
process.env.LOCAL_DB_PATH=path.join(process.cwd(),".tmp","pilot-test-"+randomUUID(),"postgres");
process.env.DATABASE_URL="";
import { db,transaction,closeDB,json } from "../src/lib/db";
import { labelPilot,pilotDataset,pilotPractice,validateTraining,effectiveTraining,managedClass } from "../src/lib/pilot";
import { classify } from "../src/lib/adaptive/knn";
import { configSchema } from "../src/lib/validation";
import { defaultConfig,PRETEST_INSTRUMENT_VERSION } from "../src/lib/seed-data";
import type { User } from "../src/lib/types";

test("fallback thresholds are configurable, backward compatible, and ordered",()=>{
 const features=[.5,10,3,50];
 assert.equal(classify(features,[],3,15).label,"menengah");
 assert.equal(classify(features,[],3,15,{intermediate:.6,advanced:.9}).label,"pemula");
 assert.equal(configSchema.safeParse({...defaultConfig,fallbackThresholds:{intermediate:.8,advanced:.4}}).success,false);
 const {fallbackThresholds:omitted,...legacy}=defaultConfig;
 assert.deepEqual(configSchema.parse(legacy).fallbackThresholds,{intermediate:.4,advanced:.75});
});

test("pilot provenance: approved rubrics, owner access, cohort isolation, immutable labels, consent withdrawal",async()=>{
 const teacher={id:"teacher",role:"lecturer"} as User;
 try{
  for(const [userId,role] of [["teacher","lecturer"],["other","lecturer"],["real","student"],["sim","student"],["experiment","student"]]){
   await db.query("INSERT INTO users(id,email,name,role,password_hash,consent_at) VALUES($1,$2,$1,$3,'test',now()-interval '1 day')",[userId,`${userId}@test.local`,role]);
  }
  for(const [courseId,purpose,kind,userId] of [["real-class","pilot","real","real"],["sim-class","pilot","simulation","sim"],["exp-class","experiment","real","experiment"]]){
   await db.query("INSERT INTO classes(id,name,lecturer_id,join_code,mode,purpose,data_kind) VALUES($1,$1,'teacher',$1,'adaptive',$2,$3)",[courseId,purpose,kind]);
   await db.query("INSERT INTO enrollments(user_id,class_id) VALUES($1,$2)",[userId,courseId]);
   await db.query("INSERT INTO pretest_results(user_id,features,answers,knn_label,neighbors,model_version,method,instrument_version) VALUES($1,$2,'{}','mahir','[]','test','score-fallback',$3)",[userId,json({raw:[.5,10,3,50]}),PRETEST_INSTRUMENT_VERSION]);
  }
  const criteria={pemula:"Kriteria pemula dari ahli",menengah:"Kriteria menengah dari ahli",mahir:"Kriteria mahir dari ahli"};
  await db.query("INSERT INTO pilot_rubrics(version,title,criteria,created_by) VALUES('draft-v1','Rubrik draft',$1,'teacher')",[json(criteria)]);
  await db.query("INSERT INTO pilot_rubrics(version,title,criteria,status,created_by,approved_by,approved_at) VALUES('approved-v1','Rubrik disepakati',$1,'approved','teacher','teacher',now())",[json(criteria)]);
  const input={class_id:"real-class",user_id:"real",rubric_version:"draft-v1",label:"pemula" as const,rationale:"Bukti penilaian dari tugas dasar yang diamati dosen."};
  await assert.rejects(()=>transaction(tx=>labelPilot(teacher,input,tx)),/rubrik yang sudah/);
  await assert.rejects(()=>transaction(tx=>labelPilot({...teacher,id:"other"},input,tx)),/Kelas tidak dapat diakses/);
  await assert.rejects(()=>managedClass({id:"real",role:"student"} as User,"real-class"),/Kelas tidak dapat diakses/);
  await assert.rejects(()=>transaction(tx=>labelPilot(teacher,{...input,class_id:"exp-class",user_id:"experiment",rubric_version:"approved-v1"},tx)),/hanya untuk kelas/);
  const first=await transaction(tx=>labelPilot(teacher,{...input,rubric_version:"approved-v1"},tx));
  const second=await transaction(tx=>labelPilot(teacher,{...input,rubric_version:"approved-v1",label:"menengah"},tx));
  const simulated=await transaction(tx=>labelPilot(teacher,{...input,class_id:"sim-class",user_id:"sim",rubric_version:"approved-v1"},tx));
  const real=await pilotDataset("real"),sim=await pilotDataset("simulation");
  assert.equal(real.training.length,1);assert.equal(real.training[0].id,second.id);assert.equal(real.training[0].label,"menengah");
  assert.equal(sim.training.length,1);assert.equal(sim.training[0].id,simulated.id);
  assert.equal((await pilotDataset("real","exp-class")).training.length,0);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM pilot_labels WHERE user_id='real'")).rows[0].n,2);
  assert.deepEqual(await transaction(tx=>validateTraining(real.training,tx)),{source:"pilot",kind:"real",rubricVersions:["approved-v1"]});
  await assert.rejects(()=>transaction(tx=>validateTraining([...real.training,...sim.training],tx)),/simulasi dan data nyata/);
  await assert.rejects(()=>transaction(tx=>validateTraining([{...real.training[0],features:new Array(4).fill(0)}],tx)),/fitur\/label tidak sesuai/);
  await assert.rejects(()=>transaction(tx=>validateTraining([...real.training,{...real.training[0],id:first.id,pilot_label_id:first.id,label:"pemula"}],tx)),/Satu peserta/);
  // Practice answers of the same participants guide the next exercise, up to the moment the model was activated.
  await db.query("INSERT INTO knowledge_components(id,code,name,module,position) VALUES('H01','H01','Struktur','HTML',0)");
  for(const [i,[correct,when]] of ([[false,"now()-interval '3 hours'"],[true,"now()-interval '2 hours'"],[true,"now()+interval '1 hour'"]] as const).entries()){
   await db.query("INSERT INTO exercises(id,title,instructions,starter_code,difficulty,hints) VALUES($1,$1,'Uji','{}',.3,'[]')",["task-"+i]);
   await db.query(`INSERT INTO attempts(id,user_id,exercise_id,code,passed,tests_result,hints_used,duration_ms,is_first,selection,created_at) VALUES($1,'real',$1,'{}',$2,'[]',0,90000,true,'recommended',${when})`,["task-"+i,correct]);
   await db.query(`INSERT INTO mastery_log(id,user_id,kc_id,attempt_id,p_before,p_after,predicted_correct,observed_correct,param_version,created_at) VALUES($1,'real','H01',$1,.2,.3,.4,$2,'test',${when})`,["task-"+i,correct]);
  }
  // The first answer was wrong and later corrected. The correction belongs to the history, without a time of its own.
  await db.query("INSERT INTO attempts(id,user_id,exercise_id,code,passed,tests_result,hints_used,duration_ms,is_first,selection,created_at) VALUES('fix-0','real','task-0','{}',true,'[]',0,240000,false,'recommended',now()-interval '170 minutes')");
  await db.query("INSERT INTO mastery_log(id,user_id,kc_id,attempt_id,p_before,p_after,predicted_correct,observed_correct,param_version,created_at) VALUES('fix-0','real','H01','fix-0',.2,.3,.4,true,'test',now()-interval '170 minutes')");
  const now=new Date().toISOString(),yesterday=new Date(Date.now()-36e5*20).toISOString();
  assert.deepEqual(await pilotPractice(real.training,now,db),[{id:second.id,level:"mahir",steps:[
   {kc_id:"H01",exercise_id:"task-0",correct:false,seconds:90},{kc_id:"H01",exercise_id:"task-0",correct:true,seconds:0,correction:true},
   {kc_id:"H01",exercise_id:"task-1",correct:true,seconds:90}]}]);
  assert.deepEqual(await pilotPractice(real.training,yesterday,db),[]);
  assert.deepEqual(await pilotPractice([{...real.training[0],pilot_label_id:undefined}],now,db),[],"a manual reference has no practice history");
  assert.equal((await transaction(tx=>effectiveTraining(real.training,tx,"sim"))).length,1);
  assert.equal((await transaction(tx=>effectiveTraining(real.training,tx,"real"))).length,0,"a participant is never compared with themselves");
  await db.query("UPDATE users SET consent_at=now()-interval '150 minutes' WHERE id='real'");
  assert.deepEqual((await pilotPractice(real.training,now,db))[0].steps.map(s=>s.exercise_id),["task-1"],"answers given before consent stay out");
  await db.query("UPDATE users SET consent_at=null WHERE id='real'");
  assert.equal((await pilotDataset("real")).training.length,0);
  assert.equal((await transaction(tx=>effectiveTraining(real.training,tx))).length,0);
  await assert.rejects(()=>transaction(tx=>validateTraining(real.training,tx)),/persetujuan tidak aktif/);
  await db.query("UPDATE users SET consent_at=now() WHERE id='real'");
  assert.equal((await pilotDataset("real")).training.length,0,"renewed consent does not retrospectively include an earlier pretest");
 }finally{await closeDB();}
});
