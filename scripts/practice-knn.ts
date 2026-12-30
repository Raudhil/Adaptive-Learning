/** Offline check of the app's practice KNN and fusion on dummy students outside its reference. */
import {fuse} from "../src/lib/adaptive/fusion";
import {practiceReference,type PracticeReference,type PracticeStep,type PracticeStudent} from "../src/lib/adaptive/practice";
import {simulatedBKT} from "../src/lib/adaptive/simulated-practice";
import {HTML_KC_IDS} from "../src/lib/assessment/html-criteria";
import {defaultConfig,seedKCs} from "../src/lib/seed-data";
import {banks,type History} from "./html-simulation";

export const nodes=seedKCs.filter(k=>k.module==="HTML");
/** What a simulation class uses: the default version with the fitted BKT values. */
export const config={...defaultConfig,bktByKc:simulatedBKT};
export const toStudent=({profile,level,steps}:History):PracticeStudent=>({id:profile.reference.id,level,
  steps:HTML_KC_IDS.flatMap(kc=>steps[kc].map((s):PracticeStep=>({kc_id:kc,exercise_id:s.exercise.id,correct:s.observed===1,seconds:s.duration})))});

const exercises=new Map(Object.values(banks).flat().map(ex=>[ex.id,ex]));
/** One smaller list per KC keeps the search over thousands of decisions fast. */
export type ReferenceByKc=Record<string,PracticeReference>;
export function referenceByKc(students:PracticeStudent[]):ReferenceByKc {
  const reference=practiceReference(students,nodes,config);
  return Object.fromEntries(HTML_KC_IDS.map(kc=>[kc,{...reference,moments:reference.moments.filter(m=>m.kc_id===kc)}]));
}
/** Each moment where the app would choose for this student: its advice, and the exercise the student really did next. */
export function decisions(student:PracticeStudent,reference:ReferenceByKc,k=config.fusion!.k) {
  return practiceReference([student],nodes,config).moments.map(({kc_id,profile,next})=>{
    const kc=nodes.find(n=>n.id===kc_id)!, all=student.steps.filter(s=>s.kc_id===kc_id), steps=all.slice(0,all.indexOf(next));
    const mastery=Object.fromEntries(HTML_KC_IDS.map((id,i)=>[id,profile[i]]));
    const advice=fuse({kc,mastery,config:{...config,fusion:{...config.fusion!,k}},steps,reference:reference[kc_id],fit:()=>0,
      activityOf:id=>exercises.get(id)?.activity_type,
      exercises:banks[kc.id as keyof typeof banks].filter(ex=>!steps.some(s=>s.exercise_id===ex.id))});
    return {kc_id,steps,next,advice};
  });
}

/** Compare neighbor evidence with what these held-out students actually did next. */
export function evaluatePractice(students:PracticeStudent[],reference:ReferenceByKc,k:number) {
  const total={decisions:0,correct:0,advised:0,checked:0,agreed:0,followed:0,followedCorrect:0};
  for(const {next,advice:{audit,exercise}} of students.flatMap(s=>decisions(s,reference,k))){
    const advised=audit.used==="knn+bkt", actual=Number(next.correct);
    total.decisions++;
    total.correct+=actual;
    total.advised+=Number(advised);
    if(advised&&exercise.id===next.exercise_id){total.followed++;total.followedCorrect+=actual;}
    const seen=audit.activities.find(a=>a.activity===exercises.get(next.exercise_id)!.activity_type&&a.support>=audit.settings.minSupport);
    if(seen){total.checked++;total.agreed+=Number(seen.success>audit.settings.minSuccess===next.correct);}
  }
  const share=(part:number,whole:number)=>whole?Number((part/whole).toFixed(4)):null;
  return {k,decisions:total.decisions,coverage:share(total.advised,total.decisions),checked:total.checked,outcomeAccuracy:share(total.agreed,total.checked),
    followed:total.followed,successWhenFollowed:share(total.followedCorrect,total.followed),successAllNext:share(total.correct,total.decisions)};
}
