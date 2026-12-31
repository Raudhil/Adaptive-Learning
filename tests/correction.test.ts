import {after,before,test} from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {randomUUID} from "node:crypto";
process.env.LOCAL_DB_PATH=path.join(process.cwd(),".tmp","correction-test-"+randomUUID(),"postgres");
process.env.DATABASE_URL="";
import {updateBKT} from "../src/lib/adaptive/bkt";
import {simulatedBKT} from "../src/lib/adaptive/simulated-practice";
import {HTML_KC_IDS} from "../src/lib/assessment/html-criteria";
import {installCurriculum} from "../src/lib/curriculum-install";
import {closeDB,db,json,transaction} from "../src/lib/db";
import {buildRecommendation,recordAttempt,submitPretest} from "../src/lib/learning";
import {pretestQuestions,seedExercises,seedSolutions} from "../src/lib/seed-data";

before(()=>transaction(async tx=>{
  await installCurriculum(tx);
  await tx.query("INSERT INTO users(id,email,name,role,password_hash) VALUES('teacher','teacher@test.local','Teacher','lecturer','test')");
  for(const mode of ["adaptive","control"])await tx.query("INSERT INTO classes(id,name,lecturer_id,join_code,mode) VALUES($1,$1,'teacher',$1,$1)",[mode]);
}));
after(closeDB);

/** A beginner in the given class. Returns the first exercise. */
async function join(student:string,course="adaptive") {
  await db.query("INSERT INTO users(id,email,name,role,password_hash) VALUES($1,$2,$1,'student','test')",[student,student+"@test.local"]);
  await db.query("INSERT INTO enrollments(user_id,class_id) VALUES($1,$2)",[student,course]);
  const wrong=Object.fromEntries(pretestQuestions.map(q=>[q.id,(q.answer+1)%4]));
  return (await submitPretest(student,wrong,[10],1,null)).next.exercise_id!;
}
const openHints=(student:string,exercise:string,hints:number)=>db.query(`INSERT INTO drafts(user_id,exercise_id,code,hints_used) VALUES($1,$2,'{}',$3)
  ON CONFLICT(user_id,exercise_id) DO UPDATE SET hints_used=$3`,[student,exercise,hints]);
function send(student:string,exercise:string,right:boolean) {
  const task=seedExercises.find(e=>e.id===exercise)!, solution=seedSolutions[exercise];
  const wrong=task.analysis?{...solution,html:solution.html.replace(/./g,letter=>letter==="A"?"B":"A")}:task.starter_code;
  return recordAttempt(student,{exercise_id:exercise,code:right?solution:wrong,tests_result:task.tests.map(t=>({id:t.id,passed:right})),selection:"recommended"});
}
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-12,a+" vs "+b);
const log=async(student:string)=>(await db.query("SELECT observed_correct FROM mastery_log WHERE user_id=$1 ORDER BY created_at",[student])).rows.map(r=>r.observed_correct);

test("A wrong answer that is fixed without a hint raises mastery once",async()=>{
  const task=await join("fixer");
  await openHints("fixer",task,0);
  const first=await send("fixer",task,false), low=updateBKT(.2,false,simulatedBKT.H01), high=updateBKT(low,true,simulatedBKT.H01);
  assert.deepEqual([first.is_first,first.correction,first.can_correct],[true,false,true]);
  near(first.mastery[0].p_after,low);
  const stillWrong=await send("fixer",task,false);
  assert.deepEqual([stillWrong.correction,stillWrong.can_correct,stillWrong.mastery],[false,true,[]]);
  const fixed=await send("fixer",task,true);
  assert.deepEqual([fixed.is_first,fixed.correction,fixed.can_correct],[false,true,false]);
  near(fixed.mastery[0].p_before,low);
  near(fixed.mastery[0].p_after,high);
  assert.ok(high>.2&&high<updateBKT(.2,true,simulatedBKT.H01),"better than the start, less than a right first answer");
  // The next exercise already uses the corrected mastery: one of two observations was wrong and the student is not stuck.
  const {fusion}=(await db.query("SELECT inputs FROM recommendations WHERE id=$1",[fixed.next.id])).rows[0].inputs;
  near(fusion.profile[0],high);
  assert.deepEqual([fusion.profile[6],fusion.failures,fusion.review],[.5,0,false]);
  for(const right of [true,false,true])assert.deepEqual((await send("fixer",task,right)).mastery,[],"only once per exercise");
  assert.deepEqual(await log("fixer"),[false,true],"the wrong first answer stays in the log");
  const marks=(await db.query("SELECT context->'correction' AS correction FROM attempts WHERE user_id='fixer' ORDER BY created_at")).rows.map(r=>r.correction);
  assert.deepEqual(marks,[false,false,true,false,false,false]);
});

test("Any opened hint, a right first answer or a full solution leaves nothing to correct",async()=>{
  // The hint was opened after the wrong answer.
  const task=await join("peeker");
  await openHints("peeker",task,0);
  assert.equal((await send("peeker",task,false)).can_correct,true);
  await openHints("peeker",task,1);
  const peeked=await send("peeker",task,true);
  assert.deepEqual([peeked.passed,peeked.correction,peeked.can_correct,peeked.mastery],[true,false,false,[]]);
  // The hint was opened before the wrong answer.
  await join("hinted");
  await openHints("hinted",task,1);
  assert.equal((await send("hinted",task,false)).can_correct,false);
  assert.deepEqual((await send("hinted",task,true)).mastery,[]);
  // Hints 1 and 2 still allow a right first answer.
  await join("helped");
  await openHints("helped",task,2);
  near((await send("helped",task,true)).mastery[0].p_after,updateBKT(.2,true,simulatedBKT.H01));
  assert.deepEqual((await send("helped",task,false)).can_correct,false);
  assert.deepEqual((await send("helped",task,true)).mastery,[]);
  await join("copied");
  await openHints("copied",task,3);
  assert.equal((await send("copied",task,true)).full_hint,true);
  assert.deepEqual((await send("copied",task,true)).mastery,[]);
  for(const [student,answers] of [["peeker",[false]],["hinted",[false]],["helped",[true]],["copied",[false]]] as const)assert.deepEqual(await log(student),answers,student);
});

test("Every KC follows the same rule with its own BKT values",async()=>{
  await join("walker");
  await db.query("UPDATE mastery_states SET p_learned=.99 WHERE user_id='walker'");
  for(const kc of HTML_KC_IDS){
    await db.query("UPDATE mastery_states SET p_learned=.5 WHERE user_id='walker' AND kc_id=$1",[kc]);
    const {exercise_id}=await transaction(tx=>buildRecommendation("walker",tx,kc)), task=exercise_id!;
    await openHints("walker",task,0);
    await send("walker",task,false);
    const {mastery}=await send("walker",task,true), low=updateBKT(.5,false,simulatedBKT[kc]);
    assert.deepEqual(mastery.map(m=>m.kc),[kc]);
    near(mastery[0].p_before,low);
    near(mastery[0].p_after,updateBKT(low,true,simulatedBKT[kc]));
    await db.query("UPDATE mastery_states SET p_learned=.99 WHERE user_id='walker'");
  }
});

test("A control class counts corrections too and keeps its fixed order",async()=>{
  const task=await join("control-student","control");
  await openHints("control-student",task,0);
  const wrong=await send("control-student",task,false), fixed=await send("control-student",task,true);
  assert.deepEqual([wrong.can_correct,fixed.correction],[true,true]);
  near(fixed.mastery[0].p_after,updateBKT(updateBKT(.2,false,simulatedBKT.H01),true,simulatedBKT.H01));
  assert.equal(fixed.next.exercise_id,wrong.next.exercise_id);
});
