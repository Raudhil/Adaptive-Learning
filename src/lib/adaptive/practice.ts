/** Practice KNN: find similar students on the same KC and see which activity worked for them next. */
import type { ActivityType, KC, Level, ModelConfig } from "../types";
import { HTML_KC_IDS } from "../assessment/html-criteria";
import { updateBKT } from "./bkt";
import { prerequisiteReadiness } from "./prerequisites";

/**
 * One answer that updated BKT: the first valid answer, or the later correction of a wrong one without hints.
 * Other repeats, drafts, the pretest and technical failures never become a step.
 */
export type PracticeStep={kc_id:string; exercise_id:string; correct:boolean; seconds:number; correction?:boolean};
/** The timer of a correction also covers the first answer, so a correction has no time of its own. */
export const observedStep=(row:Record<string,any>):PracticeStep=>({
  kc_id:row.kc_id,exercise_id:row.exercise_id,correct:row.observed_correct,
  ...(row.is_first?{seconds:row.duration_ms/1000}:{seconds:0,correction:true}),
});
/** `level` comes from the pretest KNN. Steps are in the order the student worked. */
export type PracticeStudent={id:string; level:Level; steps:PracticeStep[]};
export type Medians=Map<string,number>;
export const PROFILE_VERSION="practice-7f-v1";
export const profileFeatures=[...HTML_KC_IDS.map(kc=>"P_"+kc),"avg_time_rel","error_rate"];

/** Median time per exercise among the reference students. */
export function exerciseMedians(students:PracticeStudent[]):Medians {
  const times=new Map<string,number[]>();
  for(const {exercise_id,seconds} of students.flatMap(s=>s.steps)){
    if(!(seconds>0))continue;
    const seen=times.get(exercise_id);
    if(seen)seen.push(seconds); else times.set(exercise_id,[seconds]);
  }
  return new Map(Array.from(times,([id,values])=>{
    const sorted=values.sort((a,b)=>a-b), middle=sorted.length>>1;
    return [id,sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2];
  }));
}

/** Seven values between 0 and 1. `steps` are the student's answers on the practised KC so far. */
export function practiceProfile(mastery:Record<string,number>,steps:PracticeStep[],medians:Medians):number[]|null {
  // The usual time gives 0.5 and twice the usual time 0.667. Unmeasured exercises are left out instead of counted as zero.
  const times=steps.flatMap(({exercise_id,seconds})=>{
    const median=medians.get(exercise_id);
    return median&&seconds>0?[seconds/(seconds+median)]:[];
  });
  if(!times.length)return null;
  const average=(values:number[])=>values.reduce((a,b)=>a+b,0)/values.length;
  return [...HTML_KC_IDS.map(kc=>mastery[kc]??0),average(times),average(steps.map(s=>Number(!s.correct)))];
}

/** A student right after one answer, together with the next exercise on that KC and its result. */
export type PracticeMoment={student:string; kc_id:string; profile:number[]; failed:boolean; next:PracticeStep};
export type PracticeReference={students:number; medians:Medians; moments:PracticeMoment[]};

/**
 * Replay every student with the active BKT parameters, because mastery from an older version is not comparable with
 * the current student. Only moments that the app can reach count: prerequisites mastered and the KC itself not yet.
 */
export function practiceReference(students:PracticeStudent[],nodes:KC[],config:ModelConfig):PracticeReference {
  const medians=exerciseMedians(students), moments:PracticeMoment[]=[];
  for(const {id,level,steps} of students){
    const mastery=Object.fromEntries(nodes.map(k=>[k.id,config.initialByLevel[level]])), done=new Map<string,PracticeStep[]>();
    for(const [i,step] of steps.entries()){
      const {kc_id}=step;
      if(!(mastery[kc_id]<config.masteryThreshold)||prerequisiteReadiness(nodes,mastery)[kc_id]<config.masteryThreshold)continue;
      mastery[kc_id]=updateBKT(mastery[kc_id],step.correct,config.bktByKc[kc_id]??config.bkt);
      const own=done.get(kc_id)??[];
      own.push(step);
      done.set(kc_id,own);
      // The next exercise is new work. A correction of an old one says nothing about which activity helps.
      const next=steps.slice(i+1).find(s=>s.kc_id===kc_id&&!s.correction), profile=practiceProfile(mastery,own,medians);
      if(next&&profile&&mastery[kc_id]<config.masteryThreshold)moments.push({student:id,kc_id,profile,failed:!step.correct,next});
    }
  }
  return {students:students.length,medians,moments};
}

export type Neighbor=PracticeMoment & {distance:number};
/** The k most similar students, each at the moment on this KC that looks most like the current one. */
export function nearestStudents(profile:number[],kc:string,moments:PracticeMoment[],k:number):Neighbor[] {
  const closest=new Map<string,{moment:PracticeMoment; sum:number}>();
  for(const moment of moments){
    if(moment.kc_id!==kc)continue;
    let sum=0;
    for(let i=0;i<profile.length;i++)sum+=(profile[i]-moment.profile[i])**2;
    const known=closest.get(moment.student);
    if(!known||sum<known.sum)closest.set(moment.student,{moment,sum});
  }
  return Array.from(closest.values()).sort((a,b)=>a.sum-b.sum||a.moment.student.localeCompare(b.moment.student)).slice(0,k)
    .map(({moment,sum})=>({...moment,distance:Math.sqrt(sum)}));
}

/** `tried` counts the similar students who did this activity next, `support` those who succeeded at it. */
export type Evidence={activity:ActivityType; tried:number; support:number; success:number};
/** Closer students count more. Their next results are read only here, after the neighbors have been chosen. */
export function neighborEvidence(neighbors:Neighbor[],activityOf:(exerciseId:string)=>ActivityType|undefined) {
  const identical=neighbors.some(n=>n.distance===0);
  const weight=({distance}:Neighbor)=>identical?Number(distance===0):1/distance;
  const total=neighbors.reduce((sum,n)=>sum+weight(n),0);
  const groups=new Map<ActivityType,{weight:number; correct:number; tried:number; support:number}>();
  for(const neighbor of neighbors){
    const activity=activityOf(neighbor.next.exercise_id), w=weight(neighbor);
    if(!activity||!w)continue;
    const group=groups.get(activity)??{weight:0,correct:0,tried:0,support:0};
    group.weight+=w;
    group.correct+=w*Number(neighbor.next.correct);
    group.tried++;
    group.support+=Number(neighbor.next.correct);
    groups.set(activity,group);
  }
  return {
    /** Share of similar students who had just failed as well. */
    failing:total?neighbors.reduce((sum,n)=>sum+weight(n)*Number(n.failed),0)/total:0,
    activities:Array.from(groups,([activity,g]):Evidence=>({activity,tried:g.tried,support:g.support,success:g.correct/g.weight})),
  };
}
