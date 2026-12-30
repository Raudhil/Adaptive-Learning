/** Compare BKT parameters on answers of students who were not used to fit them. */
import {fitBKT,predictCorrect,updateBKT,type AnswerSequence} from "../src/lib/adaptive/bkt";
import type {BKTParams} from "../src/lib/types";

export type Prediction={chance:number; correct:boolean};
/** The chance of a correct answer is always computed before that answer is seen. */
export function predictions(sequences:AnswerSequence[],params:BKTParams):Prediction[] {
  return sequences.flatMap(({start,answers})=>{
    let p=start;
    return answers.map(correct=>{
      const chance=predictCorrect(p,params);
      p=updateBKT(p,correct,params);
      return {chance,correct};
    });
  });
}

/** AUC and RMSE as decimals between 0 and 1. AUC is null when every answer has the same result. */
export function metrics(items:Prediction[]) {
  const sorted=items.toSorted((a,b)=>a.chance-b.chance), correct=items.filter(i=>i.correct).length, wrong=items.length-correct;
  let ranks=0;
  for(let start=0;start<sorted.length;){
    let end=start;
    while(end<sorted.length&&sorted[end].chance===sorted[start].chance)end++;
    // Equal predictions share their average rank.
    for(let i=start;i<end;i++)if(sorted[i].correct)ranks+=(start+1+end)/2;
    start=end;
  }
  return {auc:correct&&wrong?(ranks-correct*(correct+1)/2)/(correct*wrong):null,
    rmse:Math.sqrt(items.reduce((sum,{chance,correct})=>sum+(chance-Number(correct))**2,0)/items.length)};
}

/** Every student is tested exactly once, with parameters fitted on the other students only. */
export function crossValidate(sequences:AnswerSequence[],base:BKTParams,folds=5) {
  return metrics(Array.from({length:folds},(_,fold)=>predictions(sequences.filter((_,i)=>i%folds===fold),
    fitBKT(sequences.filter((_,i)=>i%folds!==fold),base))).flat());
}
