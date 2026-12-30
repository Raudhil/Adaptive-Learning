/** Synthetic H01 cohort for offline experiments. Never opens the application database. */
import {classify} from "../src/lib/adaptive/knn";
import {updateBKT} from "../src/lib/adaptive/bkt";
import {gradeHtml} from "../src/lib/assessment/grade-html";
import {h01Tasks} from "../src/lib/assessment/h01-tasks";
import {htmlExercises} from "../src/lib/assessment/html-exercises";
import type {CodeAssessment,Exercise} from "../src/lib/types";
import {clamp,seed,simulationRandom,simulatedCohort,type Profile} from "../src/lib/adaptive/simulated-pretest";
export {seed};

/** Settings in use when this dummy practice was collected. Later calibration never rewrites the collected data. */
export const collection={k:3,minTraining:15,masteryThreshold:.95,bkt:{initial:.2,learn:.15,guess:.2,slip:.1},
  initialByLevel:{pemula:.2,menengah:.5,mahir:.8}};

export const bank=htmlExercises.filter(ex=>ex.kcs[0].id==="H01");
export type Variant={id:string; exercise:string; html:string; grade:CodeAssessment};
export const practiceFeatures=["p_after","difficulty","error_rate","avg_time_norm","hint_norm","C1","C2","C3","C4","E1","E2","Q1","Q2"] as const;
export const indicatorKeys=["C1","C2","C3","C4","E1","E2","Q1","Q2"] as const;
const round=(v:number)=>Number(v.toFixed(8));

export function simulation(count:number,initialSeed=seed) {
  const original=simulatedCohort(count,initialSeed);
  const {profiles,training,demo}=original;
  // Preserve the sequence, outcomes and evidence IDs of all nine original tasks.
  const extension=simulationRandom(initialSeed+1);
  const originalTasks=bank.slice(0,9);
  let originalCount=0,extensionCount=0;
  const variants = new Map<string,Variant>();
  function evaluate(ex:Exercise,html:string):Variant {
    const key=ex.id+"\n"+html;
    const existing=variants.get(key);
    if(existing)return existing;
    const grade=gradeHtml(ex,{html,js:"",css:""});
    if(!grade)throw Error("Rubrik tidak ditemukan untuk "+ex.id);
    const id=originalTasks.includes(ex)?"v"+String(++originalCount).padStart(5,"0"):"a"+String(++extensionCount).padStart(5,"0");
    const variant={id,exercise:ex.id,html,grade};
    variants.set(key,variant);
    return variant;
  }

  function answer(ex:Exercise,risk:number,weakArea:number,hints:number,{random,choose}:ReturnType<typeof simulationRandom>) {
    const {expected,solution}=h01Tasks[ex.id];
    if(hints===3)return evaluate(ex,solution.html);
    if(ex.analysis){
      const letters=Array.from(solution.html);
      if(random()<risk){
        const missed=random()<.32?weakArea:Math.floor(random()*4);
        for(const [i,correct] of letters.entries()){
          if(i===missed||random()<risk*.45)letters[i]=choose(["A","B","C"].filter(c=>c!==correct));
        }
      }
      return evaluate(ex,letters.join(""));
    }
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
    const initial=classify(reference.features,demo.filter(row=>row.id!==reference.id),collection.k,collection.minTraining);
    let p=collection.initialByLevel[initial.label],errors=0,seconds=0;
    const remaining=originalTasks.slice();
    return bank.map((_,index)=>{
      if(index===originalTasks.length)remaining.push(...bank.slice(index));
      const rng=index<originalTasks.length?original:extension;
      const {random,choose,noise}=rng;
      const desired=p<.45?.3:p<.8?.5:.7;
      const closest=Math.min(...remaining.map(ex=>Math.abs(ex.difficulty-desired)));
      const preferred=remaining.filter(ex=>Math.abs(ex.difficulty-desired)<=closest+1e-9);
      const ex=choose(random()<.75?preferred:remaining);
      remaining.splice(remaining.indexOf(ex),1);
      const risk=clamp(.59+ex.difficulty*.57-ability*.71-index*.026+noise()*.15,.04,.95);
      const hints=random()<risk*.1?3:random()<risk*.3?2:random()<.09+risk*.35?1:0;
      const duration=Math.round(clamp(48+ex.difficulty*370+145*risk+20*hints+noise()*110,30,1200));
      const {id,grade}=answer(ex,risk,weakArea,hints,rng);
      const [correctness,efficiency,quality]=grade.components;
      // The analysis rubric measures only correctness. Do not infer coding quality or efficiency.
      const passed=correctness.score===1;
      const observed=passed&&hints<ex.hints.length;
      const before=p;
      p=updateBKT(before,observed,collection.bkt,1);
      seconds+=duration;
      if(!observed)errors++;
      const indicators=grade.components.flatMap(c=>c.indicators);
      const scores=Object.fromEntries(indicators.map(i=>[i.id,i.score])) as
        Record<"C1"|"C2"|"C3"|"C4",number> & Partial<Record<"E1"|"E2"|"Q1"|"Q2",number>>;
      const checks=Object.fromEntries(indicators.flatMap(i=>i.checks.filter(c=>c.key).map(c=>["check_"+c.key,Number(c.passed)])));
      return {
        student_id:reference.id,split,kc_id:"H01",step:index+1,exercise_id:ex.id,activity_type:ex.activity_type!,difficulty:ex.difficulty,
        variant_id:id,initial_level:initial.label,p_before:round(before),p_after:round(p),
        duration_s:duration,hints_used:hints,hint_norm:round(hints/ex.hints.length),
        passed:Number(passed),observed_correct:Number(observed),mastered:Number(p>=collection.masteryThreshold),
        error_rate:round(errors/(index+1)),avg_time_s:round(seconds/(index+1)),avg_time_norm:round(seconds/(index+1)/1200),
        ...scores,correctness:correctness.score,efficiency:efficiency?.score,quality:quality?.score,total:grade.total,
        criteria_version:grade.criteria_version,checks,
      };
    });
  }
  return {profiles,training,demo,trajectory,variants};
}

export type Attempt=ReturnType<ReturnType<typeof simulation>["trajectory"]>[number];

// A one-query demonstration. The outcome of the next exercise is deliberately excluded from distance.
export function nearestExample(query:Attempt,history:{current:Attempt;next:Attempt}[],k=5) {
  const features=practiceFeatures.filter(key=>query[key]!==undefined);
  return history.filter(({current})=>current.split==="train" && current.student_id!==query.student_id && current.exercise_id===query.exercise_id)
    .map(({current,next})=>({
      student_id:current.student_id,
      distance:Math.sqrt(features.reduce((sum,key)=>sum+(query[key]!-current[key]!)**2,0)),
      next_exercise_id:next.exercise_id, next_activity_type:next.activity_type, next_observed_correct:next.observed_correct,
    })).sort((a,b)=>a.distance-b.distance||a.student_id.localeCompare(b.student_id)).slice(0,k);
}
