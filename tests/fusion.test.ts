import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {crossValidate,metrics,predictions} from "../scripts/bkt-evaluation";
import {fitBKT,smoothMastery,updateBKT,type AnswerSequence} from "../src/lib/adaptive/bkt";
import {defaultFusion,fuse} from "../src/lib/adaptive/fusion";
import {exerciseMedians,nearestStudents,neighborEvidence,observedStep,practiceProfile,practiceReference,type PracticeMoment,type PracticeStep,type PracticeStudent} from "../src/lib/adaptive/practice";
import {recommend} from "../src/lib/adaptive/recommender";
import {simulatedBKT,simulatedPractice} from "../src/lib/adaptive/simulated-practice";
import {simulatedReference,simulationRandom} from "../src/lib/adaptive/simulated-pretest";
import {toCSV,withoutNeighborIds} from "../src/lib/export";
import {defaultConfig,seedExercises,seedKCs} from "../src/lib/seed-data";
import {configSchema} from "../src/lib/validation";
import type {ActivityType} from "../src/lib/types";

const nodes=seedKCs.filter(k=>k.module==="HTML"), kcs=nodes.map(k=>k.id), config={...defaultConfig,bktByKc:simulatedBKT};
const near=(a:number,b:number,gap=1e-9)=>assert.ok(Math.abs(a-b)<gap,a+" vs "+b);
const bank=(kc:string)=>seedExercises.filter(e=>e.kcs[0].id===kc);
const activityOf=(id:string)=>seedExercises.find(e=>e.id===id)?.activity_type;
const pick=(kc:string,activity:ActivityType,difficulty:number)=>bank(kc).find(e=>e.activity_type===activity&&e.difficulty===difficulty)!.id;

test("EM: hidden states match a full enumeration, known parameters come back and small data stays near the start",()=>{
  const params={initial:.2,learn:.12,guess:.22,slip:.08}, sequence:AnswerSequence={start:.35,answers:[false,true,true,false,true]};
  // Every possible path of mastered (1) and not mastered (0) that never forgets.
  let total=0,learned=0;const known=sequence.answers.map(()=>0);
  for(let first=0;first<=5;first++){
    const states=sequence.answers.map((_,t)=>t>=first);
    let chance=first===0?sequence.start:1-sequence.start;
    for(const [t,state] of states.entries()){
      if(t&&!states[t-1])chance*=state?params.learn:1-params.learn;
      chance*=sequence.answers[t]?(state?1-params.slip:params.guess):(state?params.slip:1-params.guess);
    }
    total+=chance;
    states.forEach((state,t)=>{if(state)known[t]+=chance;});
    if(first>0&&first<5)learned+=chance;
  }
  const smoothed=smoothMastery(sequence,params);
  smoothed.mastered.forEach((p,t)=>near(p,known[t]/total));
  near(smoothed.learned,learned/total);

  const {random}=simulationRandom(7);
  const students=Array.from({length:4000},(_,i):AnswerSequence=>{
    const start=[.2,.5,.75][i%3];let mastered=random()<start;
    return {start,answers:Array.from({length:12},()=>{
      const correct=random()<(mastered?1-params.slip:params.guess);
      mastered||=random()<params.learn;
      return correct;
    })};
  });
  const fitted=fitBKT(students,defaultConfig.bkt);
  for(const rate of ["learn","guess","slip"] as const)near(fitted[rate],params[rate],.02);
  assert.equal(fitted.initial,defaultConfig.bkt.initial,"P(L0) stays with the KNN level");
  const small=fitBKT(students.slice(0,1),defaultConfig.bkt);
  for(const rate of ["learn","guess","slip"] as const)near(small[rate],defaultConfig.bkt[rate],.12);
  // Pure guessing would push guess and slip to 0.5, where the model loses its meaning.
  const coin=fitBKT(students.map(s=>({...s,answers:s.answers.map(()=>random()<.5)})),defaultConfig.bkt);
  assert.ok(coin.guess<=.3&&coin.slip<=.2);
  assert.deepEqual(fitBKT([],defaultConfig.bkt),{...defaultConfig.bkt});
});

test("The built-in BKT values are the EM result on the dummy practice of the cold start students",()=>{
  assert.deepEqual(simulatedPractice.map(s=>s.id),simulatedReference.map(r=>r.id));
  for(const kc of kcs){
    const sequences=simulatedPractice.map(({level,steps})=>({start:defaultConfig.initialByLevel[level],answers:steps.filter(s=>s.kc_id===kc).map(s=>s.correct)}));
    assert.ok(sequences.every(s=>s.answers.length===18));
    const {learn,guess,slip}=fitBKT(sequences,defaultConfig.bkt);
    assert.deepEqual([learn,guess,slip].map(v=>Number(v.toFixed(3))),[simulatedBKT[kc].learn,simulatedBKT[kc].guess,simulatedBKT[kc].slip],kc);
  }
});

test("AUC and RMSE are decimals from predictions made before each answer",()=>{
  const items=[[.2,false],[.4,true],[.4,false],[.8,true]].map(([chance,correct])=>({chance:chance as number,correct:correct as boolean}));
  // Three of the four correct-wrong pairs are ordered well and one is tied, so AUC is 3.5 of 4.
  near(metrics(items).auc!,.875);
  near(metrics(items).rmse,Math.sqrt((.04+.36+.16+.04)/4));
  assert.equal(metrics(items.filter(i=>i.correct)).auc,null);
  near(predictions([{start:.2,answers:[true]}],defaultConfig.bkt)[0].chance,.34);
});

test("Offline calibration reads the research export and never uses repeats",()=>{
  const {random}=simulationRandom(11), headers=["participant","mode","kc_id","is_first","p_before","observed_correct"];
  const rows=Array.from({length:12},(_,i)=>Array.from({length:8},(_,t)=>["p"+i,"adaptive","H01",true,t?.4:.2,random()<.5+t*.05])).flat();
  const folder=mkdtempSync(join(tmpdir(),"bkt-"));
  const run=(data:unknown[][])=>{
    const file=join(folder,"ekspor.csv");
    writeFileSync(file,toCSV(headers,data));
    const {stdout,stderr}=spawnSync(process.execPath,["--import","tsx","scripts/calibrate-bkt.ts",file],{encoding:"utf8"});
    assert.equal(stderr,"");
    return JSON.parse(stdout.trim().split("\n").at(-1)!).bktByKc;
  };
  try{
    const sequences=Array.from({length:12},(_,i)=>({start:.2,answers:rows.slice(i*8,i*8+8).map(r=>r[5] as boolean)}));
    const {learn,guess,slip}=fitBKT(sequences,defaultConfig.bkt), round=(v:number)=>Number(v.toFixed(3));
    const expected={H01:{initial:.2,learn:round(learn),guess:round(guess),slip:round(slip)}};
    assert.deepEqual(run(rows),expected);
    // Neither a repeat without an observation nor a counted correction changes the parameters.
    assert.deepEqual(run([...rows,["p0","adaptive",null,false,null,null],["p0","adaptive","H01",false,.3,true]]),expected);
    assert.deepEqual(run(rows.filter(r=>r[0]!=="p1"&&r[0]!=="p2"&&r[0]!=="p3")),{},"nine students are not enough");
    assert.ok(crossValidate(sequences,defaultConfig.bkt).rmse<.6);
  }finally{rmSync(folder,{recursive:true});}
});

test("Mastery takes four, three and two correct answers in a row from the three starting levels",()=>{
  for(const kc of kcs)for(const [level,needed] of [["pemula",4],["menengah",3],["mahir",2]] as const){
    let p=defaultConfig.initialByLevel[level],count=0;
    while(p<.95){p=updateBKT(p,true,simulatedBKT[kc]);count++;}
    assert.equal(count,needed,kc+" "+level);
  }
});

test("A correction helps less than a right first answer and never masters a KC on its own",()=>{
  for(const params of [...Object.values(simulatedBKT),defaultConfig.bkt]){
    // Wrong answers only, from the lowest starting level, lead to the lowest mastery a student can have.
    let floor=defaultConfig.initialByLevel.pemula;
    for(let i=0;i<100;i++)floor=updateBKT(floor,false,params);
    for(let p=floor+.001;p<.95;p+=.001){
      const wrong=updateBKT(p,false,params), corrected=updateBKT(wrong,true,params);
      assert.ok(wrong<corrected&&corrected<updateBKT(p,true,params)&&corrected<.95,`${p} became ${corrected}`);
    }
  }
});

const answer=(kc_id:string,exercise_id:string,correct:boolean,seconds=100):PracticeStep=>({kc_id,exercise_id,correct,seconds});
test("The practice profile follows the documented example and ignores unmeasured time",()=>{
  const [a,b,c]=bank("H05").map(e=>e.id), medians=new Map([[a,60],[b,60],[c,90]]);
  const steps=[answer("H05",a,true,60),answer("H05",b,false,120),answer("H05",c,true,90)];
  const profile=practiceProfile({H01:.97,H02:.96,H03:.2,H04:.2,H05:.4},steps,medians)!;
  assert.deepEqual(profile.slice(0,5),[.97,.96,.2,.2,.4]);
  near(profile[5],(.5+2/3+.5)/3);
  near(profile[6],1/3);
  near(practiceProfile({},[answer("H05",a,true,60),answer("H05",b,true,0)],medians)![5],.5);
  assert.equal(practiceProfile({},[],medians),null);
  assert.equal(practiceProfile({},[answer("H05","unknown",true)],medians),null);
  assert.equal(exerciseMedians([{id:"s",level:"pemula",steps:[10,40,20,0].map(s=>answer("H05",a,true,s))}]).get(a),20);
});

test("Reference moments use the active BKT values, reachable KCs and nothing from the future",()=>{
  const reference=practiceReference(simulatedPractice,nodes,config);
  assert.equal(reference.students,300);
  assert.equal(reference.medians.size,90);
  for(const {profile,kc_id,next} of reference.moments){
    assert.ok(profile.length===7&&profile.every(v=>v>=0&&v<=1));
    assert.ok(profile[kcs.indexOf(kc_id)]<.95&&next.kc_id===kc_id);
    for(const {id} of nodes.find(k=>k.id===kc_id)!.prerequisites)assert.ok(profile[kcs.indexOf(id)]>=.95,`${kc_id} needs ${id}`);
  }
  const student=simulatedPractice[0], own=reference.moments.filter(m=>m.student===student.id&&m.kc_id==="H01");
  let p=config.initialByLevel[student.level];
  for(const [i,moment] of own.entries()){
    p=updateBKT(p,student.steps[i].correct,simulatedBKT.H01);
    near(moment.profile[0],p);
    assert.equal(moment.failed,!student.steps[i].correct);
    assert.equal(moment.next,student.steps[i+1]);
  }
  // Everything after the third answer changes, yet the first three profiles stay the same.
  const changed:PracticeStudent={...student,steps:student.steps.map((s,i)=>i<3?s:{...s,correct:!s.correct})};
  const before=practiceReference([student],nodes,config).moments, after=practiceReference([changed],nodes,config).moments;
  assert.deepEqual(after.slice(0,3).map(m=>m.profile),before.slice(0,3).map(m=>m.profile));
  // Flipping the results that neighbors got next never changes who the neighbors are.
  const flipped=reference.moments.map((m):PracticeMoment=>({...m,next:{...m.next,correct:!m.next.correct}}));
  for(const query of reference.moments.filter((_,i)=>i%400===0)){
    const ids=(moments:PracticeMoment[])=>nearestStudents(query.profile,query.kc_id,moments,5).map(n=>n.student);
    assert.deepEqual(ids(flipped),ids(reference.moments));
    assert.equal(new Set(ids(reference.moments)).size,5);
  }
});

test("A correction updates the profile, but it is never the next exercise or a measured time",()=>{
  const [a,b]=bank("H01").map(e=>e.id), row={kc_id:"H01",exercise_id:a,duration_ms:90000};
  const wrong=observedStep({...row,observed_correct:false,is_first:true}), corrected=observedStep({...row,observed_correct:true,is_first:false,duration_ms:240000});
  assert.deepEqual(wrong,{kc_id:"H01",exercise_id:a,correct:false,seconds:90});
  assert.deepEqual(corrected,{kc_id:"H01",exercise_id:a,correct:true,seconds:0,correction:true});
  const next=answer("H01",b,true,60), {medians,moments}=practiceReference([{id:"s",level:"pemula",steps:[wrong,corrected,next]}],nodes,config);
  assert.equal(medians.get(a),90);
  assert.deepEqual(moments.map(m=>[m.next.exercise_id,m.failed]),[[b,true],[b,false]]);
  const low=updateBKT(.2,false,simulatedBKT.H01), high=updateBKT(low,true,simulatedBKT.H01);
  for(const [i,[p,error]] of [[low,1],[high,.5]].entries()){
    near(moments[i].profile[0],p);
    near(moments[i].profile[5],.5);
    near(moments[i].profile[6],error);
  }
  // A corrected mistake no longer counts as being stuck.
  const stuck=[answer("H01",b,false),wrong];
  assert.equal(decide(.4,stuck).audit.failures,2);
  assert.deepEqual([decide(.4,[...stuck,corrected]).audit.failures,decide(.4,[...stuck,corrected]).review],[0,false]);
});

/** Five or fewer reference students at one H01 moment. They share a profile unless a distance is given. */
const others=(items:[ActivityType,boolean,number?][],failed=true)=>{
  const students=new Map(bank("H01").map(e=>[e.id,100]));
  return {students:items.length,medians:students,moments:items.map(([activity,correct,shift=.1],i):PracticeMoment=>
    ({student:"s"+(i+1),kc_id:"H01",failed,profile:[.25+shift,.2,.2,.2,.2,.5,1],next:answer("H01",pick("H01",activity,.3),correct)}))};
};
const state=(p:number)=>({H01:p,H02:.2,H03:.2,H04:.2,H05:.2});
const decide=(p:number,steps:PracticeStep[],reference?:ReturnType<typeof others>)=>fuse({kc:nodes[0],mastery:state(p),config,steps,reference,activityOf,fit:()=>0,
  exercises:bank("H01").filter(e=>!steps.some(s=>s.exercise_id===e.id))});
const first=pick("H01","from_scratch",.3), failedOnce=[answer("H01",first,false)];

test("Fusion follows the supervisor's example: similar students failed too, then an easier analysis worked",()=>{
  // Andi drops to 25%. Three of five similar students succeeded after an analysis exercise.
  const reference=others([["analysis",true],["analysis",true],["analysis",true],["from_scratch",false],["completion",false]]);
  const {exercise,review,reason,audit}=decide(.25,failedOnce,reference);
  assert.deepEqual([exercise.activity_type,exercise.difficulty],["analysis",.3]);
  assert.ok(review);
  assert.match(reason,/rendah \(25%\), jadi soal berikutnya tingkat mudah.*"Analisis kode".*paling sering berhasil.*Mahasiswa serupa juga kesulitan/);
  assert.deepEqual([audit.used,audit.band,audit.failing],["knn+bkt","rendah",1]);
  near(audit.activities.find(a=>a.activity==="analysis")!.success,1);
  assert.equal(audit.neighbors.length,5);
  // Neighbor results never rewrite mastery, and the reason never names a neighbor.
  assert.ok(!/s[1-5]\b/.test(reason));
  // The same evidence after a correct answer brings no remedial material.
  assert.equal(decide(.25,[answer("H01",first,true)],reference).review,false);
});

test("BKT sets the level, KNN only chooses the activity within it",()=>{
  const reference=others([["debugging",true],["debugging",true],["completion",false],["completion",true],["analysis",false]]);
  for(const [p,band,difficulty] of [[.42,"rendah",.3],[.5,"sedang",.5],[.79,"sedang",.5],[.8,"tinggi",.7],[.94,"tinggi",.7]] as const){
    const {exercise,audit,reason}=decide(p,failedOnce,reference);
    assert.deepEqual([audit.band,exercise.difficulty,exercise.activity_type],[band,difficulty,"debugging"]);
    assert.match(reason,new RegExp(`${band} \\(${Math.round(p*100)}%\\)`));
  }
  // The proven activity is finished on this level, so BKT decides alone. The evidence itself was not missing.
  const done=[...failedOnce,answer("H01",pick("H01","debugging",.3),true)], finished=decide(.42,done,reference);
  assert.deepEqual([finished.audit.used,finished.exercise.difficulty],["bkt",.3]);
  assert.match(finished.reason,/Soal baru jenis "Memperbaiki kesalahan" yang berhasil untuk mahasiswa serupa sudah habis di tingkat ini/);
  assert.doesNotMatch(finished.reason,/belum cukup/);
  // Without an easy exercise left, the nearest level follows and the reason says so.
  const easy=bank("H01").filter(e=>e.difficulty===.3).map(e=>answer("H01",e.id,true));
  const next=decide(.42,easy);
  assert.equal(next.exercise.difficulty,.5);
  assert.match(next.reason,/tingkat mudah sudah habis, jadi dipilih tingkat sedang/);
  // A mastered KC that a student opens again needs no advice from others.
  const again=decide(.97,failedOnce,reference);
  assert.deepEqual([again.audit.neighbors.length,again.review],[0,false]);
  assert.match(again.reason,/sudah dikuasai \(97%\)/);
});

test("Weak neighbor evidence falls back to BKT; ties and identical profiles stay deterministic",()=>{
  const alone=(items:Parameters<typeof others>[0])=>decide(.25,failedOnce,others(items));
  const five:[ActivityType,boolean][]=[["analysis",true],["analysis",true],["analysis",true],["debugging",false],["debugging",false]];
  assert.equal(alone(five).audit.used,"knn+bkt");
  assert.equal(alone(five.slice(0,4)).audit.used,"bkt","fewer than k similar students");
  assert.equal(alone([["analysis",true],["debugging",true],["completion",true],["modification",true],["restructuring",true]]).audit.used,"bkt","one supporter each");
  assert.equal(alone([["analysis",true],["analysis",true],["analysis",false],["analysis",false],["completion",false]]).audit.used,"bkt","half of them is no majority");
  // One success next to one failure is no evidence, even when the student who succeeded is the closest one.
  const single=alone([["analysis",true,.05],["analysis",false],["debugging",false],["completion",false],["modification",false]]);
  const analysis=single.audit.activities.find(a=>a.activity==="analysis")!;
  assert.deepEqual([analysis.tried,analysis.support,analysis.success>.5,single.audit.used],[2,1,true,"bkt"]);
  assert.match(single.reason,/Bukti dari mahasiswa serupa belum cukup/);
  const fallback=decide(.25,failedOnce);
  assert.equal(fallback.exercise.id,bank("H01").find(e=>e.difficulty===.3&&e.id!==first)!.id,"lowest exercise number");
  assert.match(fallback.reason,/Bukti dari mahasiswa serupa belum cukup/);
  // Equal success: more supporters win. Equal support as well: the lowest exercise number wins.
  assert.equal(alone([["analysis",true],["analysis",true],["debugging",true],["debugging",true],["debugging",true]]).exercise.activity_type,"debugging");
  assert.equal(alone([["analysis",true],["analysis",true],["debugging",true],["debugging",true],["completion",false]]).exercise.activity_type,"debugging");
  // An identical profile decides alone, so nothing is divided by zero.
  const exact=nearestStudents([.25,.2,.2,.2,.2,.5,1],"H01",others([["debugging",true,0],["debugging",false,0],["analysis",true],["analysis",true],["analysis",true]]).moments,5);
  assert.deepEqual(neighborEvidence(exact,activityOf),{failing:1,activities:[{activity:"debugging",tried:2,support:1,success:.5}]});
  assert.deepEqual(neighborEvidence([],activityOf),{failing:0,activities:[]});
  assert.deepEqual(nearestStudents([.25,.2,.2,.2,.2,.5,1],"H02",others(five).moments,5),[],"another KC gives no evidence");
});

test("Two failures in a row lead back to the material, with or without similar students",()=>{
  const [a,b,c]=bank("H01").map(e=>e.id);
  const review=(...results:boolean[])=>decide(.6,results.map((correct,i)=>answer("H01",[a,b,c][i],correct)));
  assert.equal(review(false).review,false);
  assert.equal(review(false,true).review,false);
  assert.equal(review(false,true,false).review,false);
  assert.match(review(true,false,false).reason,/2 jawaban terakhirmu belum tepat\. Baca materi H01 dulu/);
  assert.equal(decide(.6,[answer("H01",a,false),answer("H02",bank("H02")[0].id,false)]).review,false,"only this KC counts");
});

test("The recommender passes practice evidence to adaptive classes only",()=>{
  const reference=practiceReference(simulatedPractice,nodes,config), attempted=[first], steps=failedOnce;
  const input={nodes,exercises:seedExercises,mastery:state(.15),config,recent:attempted,attempted,steps,reference};
  const adaptive=recommend({...input,mode:"adaptive"});
  assert.equal(adaptive.fusion?.neighbors.length,5);
  assert.deepEqual(adaptive,recommend({...input,mode:"adaptive"}));
  const control=recommend({...input,mode:"control"});
  assert.deepEqual(control,recommend({...input,mode:"control",steps:[],reference:undefined}));
  assert.equal(control.fusion,undefined);
  // The exported evidence keeps distances and results without identities.
  const exported=withoutNeighborIds({mode:"adaptive",fusion:adaptive.fusion});
  assert.ok(!JSON.stringify(exported).includes("sim-h01-"));
  assert.equal(exported.fusion.neighbors[0].distance,adaptive.fusion!.neighbors[0].distance);
  assert.deepEqual(withoutNeighborIds({mode:"control"}),{mode:"control"});
});

test("Fusion settings are versioned with the model and older versions keep working",()=>{
  const {fusion,...older}=defaultConfig;
  assert.deepEqual(configSchema.parse(older).fusion,defaultFusion);
  for(const wrong of [{low:.8,high:.5},{k:3,minSupport:4},{reviewAfter:1}])
    assert.equal(configSchema.safeParse({...defaultConfig,fusion:{...defaultFusion,...wrong}}).success,false);
  assert.equal(decide(.42,failedOnce).audit.band,"rendah");
  const custom=fuse({kc:nodes[0],mastery:state(.42),config:{...config,fusion:{...defaultFusion,low:.4}},steps:failedOnce,activityOf,fit:()=>0,exercises:bank("H01").slice(1)});
  assert.equal(custom.audit.band,"sedang");
});
