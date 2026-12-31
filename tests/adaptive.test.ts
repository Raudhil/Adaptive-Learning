import { test } from "node:test";
import assert from "node:assert/strict";
import { updateBKT,predictCorrect } from "../src/lib/adaptive/bkt";
import { classify,normalize,selectK } from "../src/lib/adaptive/knn";
import { inferReadiness,validateDAG,diagnose } from "../src/lib/adaptive/bayes-net";
import { prerequisiteReadiness,withReadiness } from "../src/lib/adaptive/prerequisites";
import { recommend } from "../src/lib/adaptive/recommender";
import { seedKCs,seedExercises,defaultConfig } from "../src/lib/seed-data";
import { instrument } from "../src/lib/sandbox/instrument";
import { pseudonym,csvCell } from "../src/lib/export";
import type { KC,TrainingRow } from "../src/lib/types";
test("BKT: manual correct, incorrect, prediction and fractional weighting",()=>{
 const params={initial:0.2,learn:0.15,guess:0.2,slip:0.1};
 assert.ok(Math.abs(updateBKT(.2,true,params)-.6)<1e-12);
 assert.ok(Math.abs(updateBKT(.2,false,params)-(.15+.85*(.02/.66)))<1e-12);
 assert.ok(Math.abs(predictCorrect(.2,params)-.34)<1e-12);
 assert.ok(updateBKT(.2,true,params,.5)<updateBKT(.2,true,params));
});
test("KNN: fallback, fixed normalization, nearest distances, zero-distance vote",()=>{
 assert.equal(classify([.9,100,3,70],[],3,15).label,"mahir");
 assert.equal(normalize([1,1800,5,100])[1],1);
 assert.throws(()=>normalize([1]));
 const features=[.2,20,2,50];
 const training:TrainingRow[]=[{id:"a",features,label:"pemula"},{id:"b",features:features.map((x,i)=>i<1?1:x),label:"mahir"},{id:"c",features:features.map((x,i)=>i<1?.5:x),label:"menengah"}];
 const result=classify(features,training,3,3);
 assert.equal(result.label,"pemula");assert.equal(result.neighbors[0].distance,0);
 assert.deepEqual(result,classify(features,training,3,3));
});
test("KNN stratified CV is deterministic and includes confusion + per-class metrics",()=>{
 const rows:TrainingRow[]=Array.from({length:30},(_,i)=>({id:String(i).padStart(2,"0"),features:[Math.floor(i/10)/2,100,3,50],label:(["pemula","menengah","mahir"] as const)[Math.floor(i/10)]}));
 const r=selectK(rows);assert.equal(r.selectedK,3);assert.equal(r.reports[0].accuracy,1);assert.equal(r.reports[0].perClass[0].f1,1);assert.deepEqual(r,selectK([...rows].reverse()));
});
const graph:KC[]=[{id:"A",code:"A",name:"A",module:"HTML",position:0,prerequisites:[]},{id:"B",code:"B",name:"B",module:"HTML",position:1,prerequisites:[{id:"A",weight:.9}]}];
test("BN exact soft evidence agrees with enumeration (not product of mastery)",()=>{
 const mastery={A:.8,B:.3},config={...defaultConfig,bnLeak:.1,bnRoot:.5};
 const r=inferReadiness(graph,mastery,config);
 // P(A,B)=.5 * P(B|A); likelihoods A=[.2,.8], B=[.7,.3].
 const w00=.5*.91*.2*.7,w01=.5*.09*.2*.3,w10=.5*.1*.8*.7,w11=.5*.9*.8*.3;
 const expected=(w10+w11)/(w00+w01+w10+w11);
 assert.ok(Math.abs(r.readiness.B-expected)<1e-12);assert.equal(r.readiness.A,1);assert.equal(diagnose(graph[1],r.posterior),"A");
 const cyclic=graph.map(k=>({...k,prerequisites:k.id==="A"?[{id:"B",weight:.9}]:k.prerequisites}));assert.throws(()=>validateDAG(cyclic),/siklus/);
});
test("Joint readiness retains correlation between prerequisites",()=>{
 const g=[...graph,{id:"C",code:"C",name:"C",module:"HTML" as const,position:2,prerequisites:[{id:"A",weight:.9},{id:"B",weight:.9}]}];
 const r=inferReadiness(g,{},defaultConfig);
 assert.ok(Math.abs(r.readiness.C-r.posterior.A*r.posterior.B)>.01);
});
test("Recommendation respects control sequence, first-observation availability and determinism",()=>{
 const mastery=Object.fromEntries(seedKCs.map(k=>[k.id,.2]));
 const input={nodes:seedKCs,exercises:seedExercises,mastery,config:defaultConfig,mode:"adaptive" as const,recent:[],attempted:[]};
 const r=recommend(input);assert.equal(r.kc_id,"H01");assert.deepEqual(r,recommend(input));
 for(const [level,number] of [["pemula",1],["menengah",4],["mahir",7]] as const){
  const start=recommend({...input,initialLevel:level,requestedKc:"H01"});
  assert.equal(start.exercise_id,`simpus-h01-${number}-v3`);
  assert.match(start.reason,new RegExp(level));
  const practiced={...input,attempted:["simpus-h01-1-v3"]};
  assert.deepEqual(recommend({...practiced,initialLevel:level}),recommend(practiced));
  assert.equal(recommend({...input,mode:"control",initialLevel:level}).exercise_id,"simpus-h01-1-v3");
  assert.equal(recommend({...input,mode:"control",requestedKc:"H02",initialLevel:level}).exercise_id,null);
 }
 const control=recommend({...input,mode:"control",attempted:["simpus-h01-1-v3"]});assert.equal(control.exercise_id,"simpus-h01-2-v3");
 const next=recommend({...input,recent:[r.exercise_id!],attempted:[r.exercise_id!]});assert.notEqual(next.exercise_id,r.exercise_id);
});
const htmlKCs=seedKCs.filter(k=>k.module==="HTML").sort((a,b)=>a.position-b.position),htmlIds=htmlKCs.map(k=>k.id);
const bank=(kc:string)=>seedExercises.filter(e=>e.kcs[0].id===kc).map(e=>e.id);
const html={nodes:htmlKCs,exercises:seedExercises,config:defaultConfig,mode:"adaptive" as const,recent:[] as string[],attempted:[] as string[]};
test("H01–H05 follow one progression rule for every starting level",()=>{
 assert.deepEqual(htmlIds,["H01","H02","H03","H04","H05"]);
 for(const [level,start] of Object.entries(defaultConfig.initialByLevel)){
  const mastery:Record<string,number>=Object.fromEntries(htmlIds.map(id=>[id,start]));
  for(const kc of htmlIds.slice(1))assert.equal(recommend({...html,mastery,requestedKc:kc}).exercise_id,null,`${level} cannot skip to ${kc}`);
  for(const [i,kc] of htmlIds.entries()){
   mastery[kc]=.949;
   assert.equal(recommend({...html,mastery}).kc_id,kc,`${level} stays on ${kc} below the threshold`);
   mastery[kc]=.95;
   assert.equal(recommend({...html,mastery}).kc_id,htmlIds[i+1]??null,`${level} leaves ${kc} once it is mastered`);
  }
  assert.match(recommend({...html,mastery}).reason,/Semua konsep sudah dikuasai/);
 }
 const mastery={H01:.98,H02:.3,H03:.6,H04:.2,H05:.2};
 assert.deepEqual(prerequisiteReadiness(htmlKCs,mastery),{H01:1,H02:.98,H03:.98,H04:.3,H05:.3});
 // Values saved by the older rule are replaced when a screen reads them.
 assert.equal(withReadiness(htmlKCs,[{kc_id:"H01",p_learned:.98,readiness:1},{kc_id:"H02",p_learned:.2,readiness:.35}])[1].readiness,.98);
});
test("Finished exercises are never recommended again; students may still ask to repeat them",()=>{
 const mastery={H01:.6,H02:.2,H03:.2,H04:.2,H05:.2};
 const stuck=recommend({...html,mastery,attempted:bank("H01"),recent:bank("H01").slice(0,3)});
 assert.deepEqual([stuck.kc_id,stuck.exercise_id,stuck.repeat],[null,null,false]);
 assert.match(stuck.reason,/Soal baru H01 sudah habis.*belum 95%/);
 // Running out of H02 leaves H03 open, because H03 only needs H01.
 const ready={...mastery,H01:.97};
 assert.equal(recommend({...html,mastery:ready,attempted:bank("H02")}).kc_id,"H03");
 assert.match(recommend({...html,mastery:{...ready,H03:.97},attempted:bank("H02")}).reason,/Soal baru H02 sudah habis/);
 const again=recommend({...html,mastery,attempted:bank("H01"),requestedKc:"H01"});
 assert.ok(again.repeat&&bank("H01").includes(again.exercise_id!));
 assert.match(again.reason,/untuk mengulang.*memperbaiki jawaban pertama yang salah tanpa membuka hint/);
});
test("Control class keeps the fixed order whatever the mastery",()=>{
 const order=htmlIds.flatMap(bank);
 for(const p of [.2,.5,.99]){
  const mastery=Object.fromEntries(htmlIds.map(id=>[id,p]));
  for(const done of [0,1,17,18,40,89])assert.equal(recommend({...html,mode:"control",mastery,attempted:order.slice(0,done)}).exercise_id,order[done]);
  assert.equal(recommend({...html,mode:"control",mastery,attempted:order}).exercise_id,null);
 }
});
test("JS budget interrupts while loops and recursive callbacks",()=>{
 let steps=0;const guard=()=>{if(++steps>100)throw new Error("budget");};
 assert.throws(()=>new Function("guard",instrument("while(true){}","guard"))(guard),/budget/);
 steps=0;assert.throws(()=>new Function("guard",instrument("function f(){f()} f()","guard"))(guard),/budget/);
 assert.throws(()=>instrument("import('https://example.com')","guard"),/Import/);
});
test("Pseudonyms are stable and secret-scoped; CSV blocks formula injection",()=>{
 const secret="s".repeat(32);assert.equal(pseudonym("a",secret),pseudonym("a",secret));assert.notEqual(pseudonym("a",secret),pseudonym("a","x".repeat(32)));assert.throws(()=>pseudonym("a",""));assert.equal(csvCell(" =1+1"),'"\' =1+1"');
});
