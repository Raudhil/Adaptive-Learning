/** Synthetic H01-H05 practice histories for offline experiments. Never opens the application database. */
import {updateBKT} from "../src/lib/adaptive/bkt";
import {clamp,simulationRandom,type Profile} from "../src/lib/adaptive/simulated-pretest";
import {gradeHtml} from "../src/lib/assessment/grade-html";
import {HTML_KC_DEFINITIONS,HTML_KC_IDS,type HtmlKCId} from "../src/lib/assessment/html-criteria";
import {htmlExercises} from "../src/lib/assessment/html-exercises";
import {HTML_TASK_CONTRACTS} from "../src/lib/assessment/html-rubrics";
import type {ActivityType,CodeAssessment,Exercise,Level} from "../src/lib/types";
import {collection,seed,simulation as h01Simulation} from "./h01-simulation";
import {mistakesFor,styles} from "./html-mistakes";
export {collection,seed};

export const banks=Object.fromEntries(HTML_KC_IDS.map(kc=>[kc,htmlExercises.filter(ex=>ex.kcs[0].id===kc)
  .sort((a,b)=>a.id.localeCompare(b.id,"en",{numeric:true}))])) as Record<HtmlKCId,Exercise[]>;

export type Variant={id:string; exercise:Exercise; html:string; notes:string[]; grade:CodeAssessment};
export type Step={exercise:Exercise; variant?:Variant; duration:number; hints:number; before:number; after:number; observed:0|1};
export type History={profile:Profile; level:Level; steps:Record<HtmlKCId,Step[]>};
const mastered=(p:number)=>p>=collection.masteryThreshold;

// Assumptions, not estimates: writing from an empty editor is a little harder, reading code a little easier.
const effort:Record<ActivityType,number>={completion:-.05,modification:0,restructuring:0,debugging:.03,from_scratch:.07,analysis:-.05};

export function simulateHtml(count:number,initialSeed=seed) {
  const h01=h01Simulation(count,initialSeed);
  const variants=new Map<string,Variant>();
  const created:Partial<Record<HtmlKCId,number>>={};
  function variant(ex:Exercise,key:string,build:()=>{html:string;notes:string[]}):Variant {
    const existing=variants.get(ex.id+key);
    if(existing)return existing;
    const kc=ex.kcs[0].id as HtmlKCId, {html,notes}=build();
    const grade=gradeHtml(ex,{html,css:"",js:""});
    if(!grade)throw Error("Rubrik tidak ditemukan untuk "+ex.id);
    created[kc]=(created[kc]??0)+1;
    const result={id:kc.toLowerCase()+"-"+String(created[kc]).padStart(5,"0"),exercise:ex,html,notes,grade};
    variants.set(ex.id+key,result);
    return result;
  }
  const mistakes=new Map(htmlExercises.filter(ex=>ex.kcs[0].id!=="H01"&&!ex.analysis).map(ex=>[ex.id,mistakesFor(HTML_TASK_CONTRACTS[ex.id])]));

  function answer(ex:Exercise,risk:number,weakArea:number,hints:number,{random,choose}:ReturnType<typeof simulationRandom>):Variant {
    const {solution,starter_code}=HTML_TASK_CONTRACTS[ex.id];
    if(hints===ex.hints.length)return variant(ex,"/solusi",()=>({html:solution.html,notes:["menyalin solusi lengkap"]}));
    if(ex.analysis){
      const letters=Array.from(solution.html);
      if(random()<risk){
        const missed=random()<.32?weakArea%letters.length:Math.floor(random()*letters.length);
        for(const [i,correct] of letters.entries())
          if(i===missed||random()<risk*.45)letters[i]=choose(["A","B","C"].filter(c=>c!==correct));
      }
      const html=letters.join("");
      return variant(ex,"/"+html,()=>({html,notes:letters.flatMap((letter,i)=>letter===solution.html[i]?[]:["C"+(i+1)+": jawaban "+letter])}));
    }
    if(random()<.055*risk)return variant(ex,"/awal",()=>({html:starter_code.html,notes:["mengirim kode awal"]}));
    const options=mistakes.get(ex.id)!, areas=Array.from(new Set(options.map(m=>m.indicator)));
    const chosen=new Set<number>();
    if(random()<risk){
      const area=areas[weakArea%areas.length];
      const candidates=random()<.35?options.flatMap((m,i)=>m.indicator===area?[i]:[]):options.map((_,i)=>i);
      chosen.add(choose(candidates));
      if(random()<risk*.45)chosen.add(Math.floor(random()*options.length));
    }
    // Style is independent of correctness, so correct answers also vary in efficiency and quality.
    const style=random()<.1+.45*risk?1+Math.floor(random()*(styles.length-1)):0;
    const applied=Array.from(chosen).sort((a,b)=>a-b);
    return variant(ex,"/"+applied.join(".")+"/"+style,()=>{
      let html=solution.html;
      const notes:string[]=[];
      // Record only edits that changed the answer. The first mistake may leave nothing for the second.
      const edit=(note:string,change:(html:string)=>string)=>{
        const changed=change(html);
        if(changed!==html)notes.push(note);
        html=changed;
      };
      for(const i of applied)edit(options[i].indicator+": "+options[i].note,options[i].edit);
      edit("gaya: "+styles[style].note,styles[style].edit);
      return {html,notes};
    });
  }

  // One stream per KC. A later change to one bank leaves the other histories unchanged.
  const streams=Object.fromEntries(HTML_KC_IDS.slice(1).map((kc,i)=>[kc,simulationRandom(initialSeed+2+i)]));
  function practise(kc:HtmlKCId,profile:Profile,prior:number):Step[] {
    const rng=streams[kc], {random,choose,noise}=rng;
    // Pretest results for this KC shift the hidden skill, so cold start and practice describe the same student.
    const known=profile.answers[HTML_KC_IDS.indexOf(kc)];
    const skill=clamp(profile.ability+(known-.5)*.12+noise()*.2,.03,.97);
    const remaining=banks[kc].slice(), steps:Step[]=[];
    let p=prior;
    while(remaining.length){
      const desired=p<.45?.3:p<.8?.5:.7;
      const closest=Math.min(...remaining.map(ex=>Math.abs(ex.difficulty-desired)));
      const preferred=remaining.filter(ex=>Math.abs(ex.difficulty-desired)<=closest+1e-9);
      const exercise=choose(random()<.75?preferred:remaining);
      remaining.splice(remaining.indexOf(exercise),1);
      const {difficulty}=exercise;
      const risk=clamp(.59+difficulty*.57+effort[exercise.activity_type!]-skill*.71-steps.length*.026+noise()*.15,.04,.95);
      const hints=random()<risk*.1?3:random()<risk*.3?2:random()<.09+risk*.35?1:0;
      const duration=Math.round(clamp(48+difficulty*370+145*risk+20*hints+noise()*110,30,1200));
      const result=answer(exercise,risk,profile.weakArea,hints,rng);
      const observed=Number(result.grade.components[0].score===1&&hints<exercise.hints.length) as 0|1;
      const before=p;
      p=updateBKT(before,observed===1,collection.bkt,1);
      steps.push({exercise,variant:result,duration,hints,before,after:p,observed});
    }
    return steps;
  }

  const byId=new Map(banks.H01.map(ex=>[ex.id,ex]));
  function history(profile:Profile):History {
    // Same H01 attempts as output/knn-h01-simulasi, reduced to what the shared profile needs.
    const first=h01.trajectory(profile), level=first[0].initial_level;
    const steps={H01:first.map((row):Step=>({exercise:byId.get(row.exercise_id)!,duration:row.duration_s,hints:row.hints_used,
      before:row.p_before,after:row.p_after,observed:row.observed_correct as 0|1}))} as History["steps"];
    for(const kc of HTML_KC_IDS.slice(1))steps[kc]=practise(kc,profile,collection.initialByLevel[level]);
    return {profile,level,steps};
  }
  return {...h01,history,evidence:variants};
}

/** Median training time per exercise. Freeze it with the feature version before comparing students. */
export function medianTimes(histories:History[]):Record<string,number> {
  const times=new Map<string,number[]>();
  for(const {profile,steps} of histories){
    if(profile.split!=="train")continue;
    for(const step of Object.values(steps).flat()){
      const seen=times.get(step.exercise.id);
      if(seen)seen.push(step.duration); else times.set(step.exercise.id,[step.duration]);
    }
  }
  return Object.fromEntries([...times].map(([id,values])=>{
    const sorted=Float64Array.from(values).sort(), middle=sorted.length>>1;
    return [id,sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2];
  }));
}

export type Point={student_id:string; split:Profile["split"]; kc:HtmlKCId; index:number; step:Step; next?:Step;
  features:number[]; prerequisites:boolean; decision:boolean};
/** Profile right after each valid first attempt. It never contains anything from a later step. */
export function points({profile,level,steps}:History,medians:Record<string,number>):Point[] {
  const mastery=Object.fromEntries(HTML_KC_IDS.map(kc=>[kc,collection.initialByLevel[level]]));
  const result:Point[]=[];
  for(const kc of HTML_KC_IDS){
    const prerequisites=HTML_KC_DEFINITIONS[kc].prerequisites.every(p=>mastered(mastery[p]));
    let time=0, errors=0, done=false;
    for(const [index,step] of steps[kc].entries()){
      time+=step.duration/(step.duration+medians[step.exercise.id]);
      errors+=1-step.observed;
      done||=mastered(step.after);
      const next=steps[kc][index+1];
      const features=[...HTML_KC_IDS.map(id=>id===kc?step.after:mastery[id]),time/(index+1),errors/(index+1)];
      result.push({student_id:profile.reference.id,split:profile.split,kc,index,step,next,features,prerequisites,
        decision:prerequisites&&!done&&!!next});
    }
    // The student moves on at first mastery. Later attempts only complete the coverage of the bank.
    mastery[kc]=(steps[kc].find(s=>mastered(s.after))??steps[kc].at(-1)!).after;
  }
  return result;
}

/**
 * Practice of the cold start reference students as src/lib/adaptive/simulated-practice.json stores it. The answers stay raw,
 * so the app can recompute every profile with its active BKT parameters.
 * "3+259 16-120" means exercise 3 correct in 259 seconds, then exercise 16 wrong in 120 seconds.
 */
export function rawPractice(sim:ReturnType<typeof simulateHtml>,histories:History[]) {
  const byId=new Map(histories.map(h=>[h.profile.reference.id,h]));
  const number=new Map(Object.values(banks).flatMap(bank=>bank.map((ex,i)=>[ex.id,i+1] as const)));
  return {data_kind:"simulation",seed,
    exercises:Object.fromEntries(HTML_KC_IDS.map(kc=>[kc,banks[kc].map(ex=>ex.id)])),
    students:sim.demo.map(({id})=>{
      const {level,steps}=byId.get(id)!;
      return {id,level,...Object.fromEntries(HTML_KC_IDS.map(kc=>[kc,
        steps[kc].map(s=>number.get(s.exercise.id)+(s.observed?"+":"-")+s.duration).join(" ")]))};
    })};
}
/** One student per line keeps the file readable and its history reviewable. */
export const rawPracticeText=({students,...head}:ReturnType<typeof rawPractice>)=>
  JSON.stringify(head).slice(0,-1)+',"students":[\n'+students.map(row=>JSON.stringify(row)).join(",\n")+"\n]}\n";
