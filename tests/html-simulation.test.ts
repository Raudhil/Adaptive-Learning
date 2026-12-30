import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {updateBKT} from "../src/lib/adaptive/bkt";
import {profileFeatures} from "../src/lib/adaptive/practice";
import {simulatedPractice} from "../src/lib/adaptive/simulated-practice";
import {HTML_KC_IDS} from "../src/lib/assessment/html-criteria";
import {banks,collection,medianTimes,points,rawPractice,rawPracticeText,simulateHtml,type History,type Step} from "../scripts/html-simulation";
import {decisions as advise,evaluatePractice,referenceByKc,toStudent} from "../scripts/practice-knn";

const run=simulateHtml(60), histories=run.profiles.map(run.history), medians=medianTimes(histories);
const all=histories.flatMap(h=>points(h,medians)), decisions=all.filter(p=>p.decision);
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,a+" vs "+b);

test("Simulated H01-H05 histories are repeatable, cover each bank once and follow the BKT rules",()=>{
  const repeat=simulateHtml(60);
  assert.deepEqual(repeat.history(repeat.profiles[0]),histories[0]);
  for(const {profile,level,steps} of histories)for(const kc of HTML_KC_IDS){
    assert.deepEqual(steps[kc].map(s=>s.exercise.id).sort(),banks[kc].map(ex=>ex.id).sort());
    for(const [i,step] of steps[kc].entries()){
      assert.equal(step.before,i?steps[kc][i-1].after:collection.initialByLevel[level]);
      assert.ok(Math.abs(step.after-updateBKT(step.before,step.observed===1,collection.bkt,1))<1e-6);
      if(kc!=="H01")assert.equal(step.observed,Number(step.variant!.grade.components[0].score===1&&step.hints<3),profile.reference.id);
    }
  }
});

test("The seven practice features use the shared formula and only what happened before the decision",()=>{
  assert.deepEqual(profileFeatures,["P_H01","P_H02","P_H03","P_H04","P_H05","avg_time_rel","error_rate"]);
  // Worked example in docs/kc-html-spec.md section 5.2.
  const exercise=banks.H05[0], [first]=histories;
  const step=(duration:number,observed:0|1,index:number):Step=>({exercise:banks.H05[index],duration,hints:0,before:.2,after:.3,observed});
  const example:History={...first,steps:{...first.steps,H05:[step(60,1,0),step(120,0,1),step(90,1,2)]}};
  const times={...medians,[exercise.id]:60,[banks.H05[1].id]:60,[banks.H05[2].id]:90};
  const last=points(example,times).filter(p=>p.kc==="H05").at(-1)!;
  near(last.features[5],(.5+2/3+.5)/3);
  near(last.features[6],1/3);
  for(const [i,point] of all.entries()){
    assert.equal(point.features.length,7);
    assert.ok(point.features.every(v=>v>=0&&v<=1));
    assert.equal(point.features[HTML_KC_IDS.indexOf(point.kc)],point.step.after);
    if(point.index)assert.equal(all[i-1].next,point.step);
  }
  // Changing everything after one step leaves the profile at that step unchanged.
  const cut=4, changed:History={...first,steps:{...first.steps,H03:first.steps.H03.map((s,i)=>i<=cut?s:{...s,duration:999,observed:(1-s.observed) as 0|1,after:.01})}};
  const profile=(h:History)=>points(h,medians).filter(p=>p.kc==="H03"&&p.index<=cut).map(p=>p.features);
  assert.deepEqual(profile(changed),profile(first));
});

test("Time medians come from training students only",()=>{
  const slower=histories.map((h):History=>h.profile.split==="train"?h:{...h,steps:Object.fromEntries(HTML_KC_IDS.map(kc=>[kc,h.steps[kc].map(s=>({...s,duration:1200}))])) as History["steps"]});
  assert.ok(histories.some(h=>h.profile.split!=="train"));
  assert.deepEqual(medianTimes(slower),medians);
  assert.equal(Object.keys(medians).length,90);
});

test("Decision points need mastered prerequisites, an unmastered KC and a next exercise",()=>{
  assert.ok(HTML_KC_IDS.every(kc=>decisions.some(p=>p.kc===kc)));
  for(const {kc,features,next} of decisions){
    assert.ok(next&&features[HTML_KC_IDS.indexOf(kc)]<.95);
    const needs={H01:[],H02:[0],H03:[0],H04:[1],H05:[1]}[kc];
    assert.ok(needs.every(i=>features[i]>=.95));
  }
});

test("The built-in practice reference is exactly what the generator produces for the same 300 students",()=>{
  // Students are simulated in order, so the first 380 profiles contain all 300 reference students.
  const sim=simulateHtml(10_000), text=rawPracticeText(rawPractice(sim,sim.profiles.slice(0,380).map(sim.history)));
  assert.deepEqual(JSON.parse(text),JSON.parse(readFileSync("src/lib/adaptive/simulated-practice.json","utf8")),
    "after a bank change, run npm run data:html and copy referensi-latihan-300.json to this file");
});

test("The offline check asks the app's fusion for new exercises and compares it with real next results",()=>{
  const reference=referenceByKc(simulatedPractice), unseen=histories.filter(h=>h.profile.split!=="train").map(toStudent);
  const all=unseen.flatMap(student=>advise(student,reference));
  for(const {kc_id,steps,next,advice:{exercise,audit}} of all){
    assert.equal(exercise.kcs[0].id,kc_id);
    assert.ok(!steps.some(s=>s.exercise_id===exercise.id)&&!steps.includes(next));
    assert.ok(audit.neighbors.length===5&&audit.neighbors.every(n=>simulatedPractice.some(s=>s.id===n.id)));
  }
  const report=evaluatePractice(unseen,reference,5);
  assert.equal(report.decisions,all.length);
  assert.equal(report.coverage,Number((all.filter(d=>d.advice.audit.used==="knn+bkt").length/all.length).toFixed(4)));
  assert.ok([report.outcomeAccuracy,report.successAllNext].every(v=>v!==null&&v>0&&v<1));
});
