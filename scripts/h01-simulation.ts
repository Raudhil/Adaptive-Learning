/** Synthetic H01 cohort for offline experiments. Never opens the application database. */
import {classify} from "../src/lib/adaptive/knn";
import {updateBKT} from "../src/lib/adaptive/bkt";
import {gradeHtml} from "../src/lib/assessment/grade-html";
import {h01Tasks} from "../src/lib/assessment/h01-tasks";
import {htmlExercises} from "../src/lib/assessment/html-exercises";
import {H01_SIMULATION_PREFIX,PRETEST_INSTRUMENT_VERSION} from "../src/lib/curriculum";
import {defaultConfig,pretestQuestions} from "../src/lib/seed-data";
import type {CodeAssessment,Exercise,Level,TrainingRow} from "../src/lib/types";

export const bank=htmlExercises.filter(ex=>ex.kcs[0].id==="H01");
export const seed=20261224;
type Split="train"|"validation"|"test";
type Profile={split:Split; reference:TrainingRow; answers:number[]; ability:number; weakArea:number};
export type Variant={id:string; exercise:string; html:string; grade:CodeAssessment};
export const practiceFeatures=["p_after","difficulty","error_rate","avg_time_norm","hint_norm","C1","C2","C3","C4","E1","E2","Q1","Q2"] as const;
export const indicatorKeys=["C1","C2","C3","C4","E1","E2","Q1","Q2"] as const;
const levels:Level[]=["pemula","menengah","mahir"];
const clamp=(v:number,low=0,high=1)=>Math.max(low,Math.min(high,v));
const round=(v:number)=>Number(v.toFixed(8));

// The distributions below are deliberate simulation assumptions, not fitted student parameters.
export function simulation(count:number,initialSeed=seed) {
  if(!Number.isSafeInteger(count)||count<30)throw Error("Minimal 30 profil untuk simulasi.");
  let state=initialSeed>>>0;
  function random(){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return state/4294967296;
  }
  const choose=<T>(items:T[])=>items[Math.floor(random()*items.length)];
  const noise=()=>(random()+random()+random()-1.5);
  function createProfile(i:number):Profile {
    // The three simulated labels overlap in their *observed* pretest scores.
    const group=i%3,ability=.05+(group+random())*.3;
    const answers=pretestQuestions.map((_,j)=>Number(random()<clamp(.27+.77*ability-.045*j,.18,.98)));
    const score=answers.reduce((a,b)=>a+b,0)/answers.length;
    const seconds=Math.round(clamp(445-300*ability+noise()*190,45,1200));
    const experience=Math.round(clamp(1+4*ability+noise()*1.55,1,5));
    const prerequisite=Math.round(clamp(36+60*ability+noise()*23,0,100));
    return {
      split:i%10<8?"train":i%10===8?"validation":"test",
      ability,weakArea:Math.floor(random()*4),answers,
      reference:{id:H01_SIMULATION_PREFIX+String(i+1).padStart(6,"0"),instrument_version:PRETEST_INSTRUMENT_VERSION,
        label:levels[group],features:[score,seconds,experience,prerequisite]},
    };
  }
  const profiles=Array.from({length:count},(_,i)=>createProfile(i));
  const training=profiles.filter(p=>p.split==="train").map(p=>p.reference);
  const demo=training.slice(0,300);
  const variants = new Map<string,Variant>();
  function evaluate(ex:Exercise,html:string):Variant {
    const key=ex.id+"\n"+html;
    const existing=variants.get(key);
    if(existing)return existing;
    const grade=gradeHtml(ex,{html,js:"",css:""});
    if(!grade)throw Error("Rubrik tidak ditemukan untuk "+ex.id);
    const variant={id:"v"+String(variants.size+1).padStart(5,"0"),exercise:ex.id,html,grade};
    variants.set(key,variant);
    return variant;
  }

  function answer(ex:Exercise,risk:number,weakArea:number,hints:number) {
    const {expected,solution}=h01Tasks[ex.id];
    if(hints===3)return evaluate(ex,solution.html);
    if(random()<.055*risk)return evaluate(ex,ex.starter_code.html);
    let html=solution.html;
    if(random()<risk){
      const errors=[
        ()=>html.replace("<!doctype html>\n",""),
        ()=>html.replace('<html lang="id">','<html lang="en">'),
        ()=>html.replace(expected.title!,"Halaman Baru"),
        ()=>html.replace(/<body>[\s\S]*?<\/body>/,"<body></body>"),
        ()=>html.replace('<meta charset="utf-8">',""),
        ()=>html.replace("<html lang=\"id\">","<html lang=\"id\">\n<html>")+"\n</html>",
        ()=>html.replace("</head>",""),
        ()=>html.replace("</body>",""),
        ()=>html.replace("<body>",'<body onload="">'),
        ()=>html.replace("</title>","</title>\n    <title>Judul lama</title>"),
        ()=>html.replace('<meta charset="utf-8">',"").replace("<body>",'<body>\n    <meta charset="utf-8">'),
      ];
      if(expected.viewport)errors.push(()=>html.replace("width=device-width","width=1024"));
      if(expected.description)errors.push(()=>html.replace(expected.description!,"Katalog perpustakaan"));
      if(expected.requiredText?.length)errors.push(()=>html.replace(choose(expected.requiredText!),""));
      html=errors[random()<.32?weakArea:Math.floor(random()*errors.length)]();
      if(random()<risk*.55)html=choose(errors)();
    }
    // Independent efficiency and formatting variations, also on correct answers.
    if(random()<.24*risk)html=html.replace("</head>",'  <meta charset="utf-8">\n  </head>');
    if(random()<.36*risk)html=html.replace('lang="id"',"lang=id").replace('charset="utf-8"',"charset=utf-8").replace(/name="(\w+)"/g,"name=$1");
    if(random()<.12*risk)html=html.replace('lang="id"','lang="id" lang="en"');
    if(random()<.08+.43*risk)html=html.replace(random()<.4?/\n\s*/g:/^[ \t]+/gm,"");
    return evaluate(ex,html);
  }

  function trajectory(profile:Profile) {
    const {reference,split,ability,weakArea}=profile;
    // Leave self out of the reference set. No future answer contributes to a pretest feature.
    const initial=classify(reference.features,demo.filter(row=>row.id!==reference.id),defaultConfig.k,defaultConfig.minTraining);
    let p=defaultConfig.initialByLevel[initial.label],errors=0,seconds=0;
    const remaining=bank.slice();
    // A manual nine-item drill, including practice after mastery, for equal coverage per task.
    return bank.map((_,index)=>{
      const desired=p<.45?.3:p<.8?.5:.7;
      const closest=Math.min(...remaining.map(ex=>Math.abs(ex.difficulty-desired)));
      const preferred=remaining.filter(ex=>Math.abs(ex.difficulty-desired)<=closest+1e-9);
      const ex=choose(random()<.75?preferred:remaining);
      remaining.splice(remaining.indexOf(ex),1);
      const risk=clamp(.59+ex.difficulty*.57-ability*.71-index*.026+noise()*.15,.04,.95);
      const hints=random()<risk*.1?3:random()<risk*.3?2:random()<.09+risk*.35?1:0;
      const duration=Math.round(clamp(48+ex.difficulty*370+145*risk+20*hints+noise()*110,30,1200));
      const {id,grade}=answer(ex,risk,weakArea,hints);
      const [correctness,efficiency,quality]=grade.components;
      // All generated submissions are HTML only. The source test conditions are included in correctness.
      const passed=correctness.score===1;
      const observed=passed&&hints<ex.hints.length;
      const before=p;
      p=updateBKT(before,observed,defaultConfig.bkt,1);
      seconds+=duration;
      if(!observed)errors++;
      const indicators=grade.components.flatMap(c=>c.indicators);
      const scores=Object.fromEntries(indicators.map(i=>[i.id,i.score])) as Record<typeof indicatorKeys[number],number>;
      const checks=Object.fromEntries(indicators.flatMap(i=>i.checks.filter(c=>c.key).map(c=>["check_"+c.key,Number(c.passed)])));
      return {
        student_id:reference.id,split,kc_id:"H01",step:index+1,exercise_id:ex.id,difficulty:ex.difficulty,
        variant_id:id,initial_level:initial.label,p_before:round(before),p_after:round(p),
        duration_s:duration,hints_used:hints,hint_norm:round(hints/ex.hints.length),
        passed:Number(passed),observed_correct:Number(observed),mastered:Number(p>=defaultConfig.masteryThreshold),
        error_rate:round(errors/(index+1)),avg_time_s:round(seconds/(index+1)),avg_time_norm:round(seconds/(index+1)/1200),
        ...scores,correctness:correctness.score,efficiency:efficiency.score,quality:quality.score,total:grade.total,
        criteria_version:grade.criteria_version,checks,
      };
    });
  }
  return {profiles,training,demo,trajectory,variants};
}

export type Attempt=ReturnType<ReturnType<typeof simulation>["trajectory"]>[number];

// A one-query demonstration. The outcome of the next exercise is deliberately excluded from distance.
export function nearestExample(query:Attempt,history:{current:Attempt;next:Attempt}[],k=5) {
  return history.filter(({current})=>current.split==="train" && current.student_id!==query.student_id && current.exercise_id===query.exercise_id)
    .map(({current,next})=>({
      student_id:current.student_id,
      distance:Math.sqrt(practiceFeatures.reduce((sum,key)=>sum+(query[key]-current[key])**2,0)),
      next_exercise_id:next.exercise_id, next_observed_correct:next.observed_correct,
    })).sort((a,b)=>a.distance-b.distance||a.student_id.localeCompare(b.student_id)).slice(0,k);
}
