import {test} from "node:test";
import assert from "node:assert/strict";
import {nearestExample,practiceFeatures,simulation} from "../scripts/h01-simulation";
import {defaultConfig} from "../src/lib/seed-data";
import {updateBKT} from "../src/lib/adaptive/bkt";
import {trainingSchema} from "../src/lib/validation";
import {validateTraining} from "../src/lib/pilot";
import type {DB} from "../src/lib/db";

test("H01 simulation separates synthetic pretest references from pilot records",async()=>{
 const {profiles,training}=simulation(60);
 const offline:DB={query:async()=>{throw Error("Unnecessary DB read");}};
 assert.equal(profiles.length,60);
 assert.equal(training.length,48);
 assert.equal(new Set(training.map(row=>row.label)).size,3);
 trainingSchema.parse(training);
 assert.equal((await validateTraining(training,offline)).kind,"simulation");
 await assert.rejects(()=>validateTraining([...training,{...training[0],id:"manual"}],offline),/Pisahkan/);
 await assert.rejects(()=>validateTraining([{...training[0],pilot_label_id:"pilot"}],offline),/Pisahkan/);
 for (const p of profiles) {
  assert.equal(p.answers.reduce((a,b)=>a+b,0)/5,p.reference.features[0]);
  assert.equal(training.includes(p.reference),p.split==="train");
 }
});

test("H01 simulated indicators reproduce the app grade and follow the first observation rule",()=>{
 const run=simulation(60),repeat=simulation(60);
 const trajectories=run.profiles.map(run.trajectory);
 assert.deepEqual(trajectories[0],repeat.trajectory(repeat.profiles[0]));
 const evidence=new Map(Array.from(run.variants.values(),v=>[v.id,v]));
 for (const rows of trajectories){
  assert.equal(new Set(rows.map(row=>row.exercise_id)).size,18);
  assert.equal(new Set(rows.map(row=>row.activity_type)).size,6);
  for (const [i,row] of rows.entries()){
   assert.equal(row.variant_id[0],i<9?"v":"a");
   assert.equal(evidence.get(row.variant_id)?.exercise,row.exercise_id);
   assert.equal(row.step,i+1);
   assert.equal(row.p_before,i?rows[i-1].p_after:defaultConfig.initialByLevel[row.initial_level]);
   assert.ok(Math.abs(updateBKT(row.p_before,!!row.observed_correct,defaultConfig.bkt)-row.p_after)<1e-7);
   assert.equal(row.observed_correct,Number(row.passed && row.hints_used<3));
   assert.equal(row.passed,Number(row.correctness===1));
   if(row.activity_type==="analysis"){
    assert.equal(row.total,25*(row.C1+row.C2+row.C3+row.C4));
    assert.equal(row.efficiency,undefined);
    assert.equal(row.quality,undefined);
   } else assert.equal(row.total,15*(row.C1+row.C2+row.C3+row.C4)+10*(row.E1!+row.E2!+row.Q1!+row.Q2!));
   assert.equal(row.total,evidence.get(row.variant_id)!.grade.total);
   for(const feature of practiceFeatures){
     const value=row[feature];
     if(row.activity_type==="analysis"&&/^[EQ]/.test(feature))assert.equal(value,undefined);
     else assert.ok(value!==undefined&&value>=0&&value<=1);
   }
  }
 }
 const query=trajectories.find(t=>t[0].split==="test")![0];
 const history=trajectories.flatMap(t=>t.slice(0,-1).map((current,i)=>({current,next:t[i+1]})));
 const analysis=history.find(({current})=>current.split==="test"&&current.activity_type==="analysis")!;
 const matches=nearestExample(analysis.current,history);
 assert.equal(matches.length,5);
 assert.ok(matches.every(n=>Number.isFinite(n.distance)&&n.next_activity_type));
 const neighbors=nearestExample(query,history);
 assert.equal(neighbors.length,5);
 assert.equal(new Set(neighbors.map(n=>n.student_id)).size,5);
 assert.ok(neighbors.every(n=>run.training.some(r=>r.id===n.student_id)));
 const altered=history.map(({current,next})=>({current,next:{...next,observed_correct:1-next.observed_correct}}));
 assert.deepEqual(nearestExample(query,altered).map(n=>n.student_id),neighbors.map(n=>n.student_id));
});
