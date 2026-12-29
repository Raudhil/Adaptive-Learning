import {test} from "node:test";
import assert from "node:assert/strict";
import {updateBKT} from "../src/lib/adaptive/bkt";
import {HTML_KC_IDS} from "../src/lib/assessment/html-criteria";
import {defaultConfig} from "../src/lib/seed-data";
import {banks,medianTimes,points,practiceFeatures,simulateHtml,type History,type Step} from "../scripts/html-simulation";
import {chooseNext,indexEvidence,nearest,nextResults,settings,suitable,toEvidence,type Evidence} from "../scripts/practice-knn";

const run=simulateHtml(60), histories=run.profiles.map(run.history), medians=medianTimes(histories);
const all=histories.flatMap(h=>points(h,medians)), decisions=all.filter(p=>p.decision);
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,a+" vs "+b);

test("Simulated H01-H05 histories are repeatable, cover each bank once and follow the BKT rules",()=>{
  const repeat=simulateHtml(60);
  assert.deepEqual(repeat.history(repeat.profiles[0]),histories[0]);
  for(const {profile,level,steps} of histories)for(const kc of HTML_KC_IDS){
    assert.deepEqual(steps[kc].map(s=>s.exercise.id).sort(),banks[kc].map(ex=>ex.id).sort());
    for(const [i,step] of steps[kc].entries()){
      assert.equal(step.before,i?steps[kc][i-1].after:defaultConfig.initialByLevel[level]);
      assert.ok(Math.abs(step.after-updateBKT(step.before,step.observed===1,defaultConfig.bkt,1))<1e-6);
      if(kc!=="H01")assert.equal(step.observed,Number(step.variant!.grade.components[0].score===1&&step.hints<3),profile.reference.id);
    }
  }
});

test("The seven practice features use the shared formula and only what happened before the decision",()=>{
  assert.deepEqual(practiceFeatures,["P_H01","P_H02","P_H03","P_H04","P_H05","avg_time_rel","error_rate"]);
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
  const train=decisions.filter(p=>p.split==="train").map(toEvidence);
  assert.ok(train.every(row=>row.features.every(Number.isFinite)&&row.next_exercise_id!==row.exercise_id));
});

const row=(student_id:string,features:number[],next_exercise_id="simpus-h01-4-v3",next_observed_correct:0|1=1):Evidence=>
  ({student_id,kc_id:"H01",exercise_id:"simpus-h01-1-v3",features,observed_correct:0,next_exercise_id,next_observed_correct});

test("Neighbors are other students after the same exercise, and future results never enter the distance",()=>{
  const train=decisions.filter(p=>p.split==="train").map(toEvidence), reference=indexEvidence(train);
  const flipped=indexEvidence(train.map(r=>({...r,next_observed_correct:(1-r.next_observed_correct) as 0|1})));
  for(const point of decisions.slice(0,200)){
    const query={student_id:point.student_id,exercise_id:point.step.exercise.id,features:point.features};
    const found=nearest(query,reference,5);
    // The same search written in the plainest way.
    const plain=train.filter(r=>r.exercise_id===query.exercise_id&&r.student_id!==query.student_id)
      .map(r=>({id:r.student_id,distance:Math.hypot(...r.features.map((v,i)=>v-query.features[i]))}))
      .sort((a,b)=>Math.abs(a.distance-b.distance)>1e-12?a.distance-b.distance:a.id.localeCompare(b.id)).slice(0,5);
    assert.deepEqual(found.map(n=>n.student_id),plain.map(n=>n.id));
    assert.deepEqual(nearest(query,flipped,5).map(n=>n.student_id),found.map(n=>n.student_id));
    assert.equal(new Set(found.map(n=>n.student_id)).size,found.length);
  }
  const ties=indexEvidence([row("s3",[.5]),row("s1",[.5]),row("s2",[.5]),row("me",[.4])]);
  assert.deepEqual(nearest({student_id:"me",exercise_id:"simpus-h01-1-v3",features:[.4]},ties,2).map(n=>n.student_id),["s1","s2"]);
  assert.deepEqual(nearest({student_id:"me",exercise_id:"simpus-h02-1-v2",features:[.4]},ties,2),[]);
});

test("Neighbor evidence picks the exercise from the documented example and otherwise leaves the choice to BKT",()=>{
  const [a,b]=banks.H01.filter(ex=>ex.difficulty===.3&&ex.id!=="simpus-h01-1-v3").map(ex=>ex.id);
  const query={student_id:"me",exercise_id:"simpus-h01-1-v3",features:[.42]};
  const five=[row("s1",[.4],a,1),row("s2",[.4],a,1),row("s3",[.4],a,0),row("s4",[.4],b,1),row("s5",[.4],b,0)];
  const neighbors=nearest(query,indexEvidence(five),settings.k), allowed=suitable("H01",.42,new Set([query.exercise_id]));
  assert.ok(allowed.has(a)&&allowed.has(b)&&!allowed.has(query.exercise_id));
  const choice=chooseNext(neighbors,settings.k,allowed)!;
  assert.equal(choice.exercise_id,a);
  assert.equal(choice.support,3);
  near(choice.success,2/3);
  assert.equal(chooseNext(neighbors.slice(1),settings.k,allowed),undefined,"fewer than k neighbors");
  assert.equal(chooseNext(neighbors,settings.k,new Set([b])),undefined,"a result of one half is not enough");
  assert.equal(nextResults([neighbors[0]])[0].support,1);
  // An identical profile decides alone, so no distance is divided by zero.
  const exact=nearest(query,indexEvidence([row("s6",[.42],b,1),...five]),settings.k);
  assert.deepEqual(nextResults(exact),[{exercise_id:b,support:1,success:1}]);
  assert.equal(chooseNext(exact,settings.k,allowed),undefined,"one supporter is not enough");
});

test("BKT mastery sets the difficulty and finished exercises are never offered again",()=>{
  const levels=(p:number,done:string[]=[])=>Array.from(new Set(Array.from(suitable("H04",p,new Set(done)),id=>banks.H04.find(ex=>ex.id===id)!.difficulty)));
  assert.deepEqual([.2,.5,.8].map(p=>levels(p)),[[.3],[.5],[.7]]);
  const easy=banks.H04.filter(ex=>ex.difficulty===.3).map(ex=>ex.id);
  assert.deepEqual(levels(.2,easy),[.5]);
  assert.equal(suitable("H04",.2,new Set(easy.slice(1))).size,1);
});
