import type { BKTParams } from "../types";
export function predictCorrect(p: number, params: BKTParams) {
  return p * (1 - params.slip) + (1 - p) * params.guess;
}
/** Fractional likelihood for Q-matrix weights; weight=1 is standard BKT. */
export function updateBKT(p: number, correct: boolean, params: BKTParams, weight = 1) {
  const known = Math.pow(correct ? 1 - params.slip : params.slip, weight);
  const unknown = Math.pow(correct ? params.guess : 1 - params.guess, weight);
  const posterior = p * known / (p * known + (1 - p) * unknown);
  return posterior + (1 - posterior) * (1 - Math.pow(1 - params.learn, weight));
}

/** First valid answers of one student on one KC, oldest first. `start` is P(L0) from the student's KNN level. */
export type AnswerSequence={start:number; answers:boolean[]};
type Rates=Pick<BKTParams,"learn"|"guess"|"slip">;

/** Forward and backward pass: P(mastered) at every answer once all answers are known, and the expected number of learning moments. */
export function smoothMastery({start,answers}:AnswerSequence,{learn,guess,slip}:Rates) {
  const known=(correct:boolean)=>correct?1-slip:slip, unknown=(correct:boolean)=>correct?guess:1-guess;
  const mastered:number[]=[], total:number[]=[];
  let p=start;
  for(const [t,correct] of answers.entries()){
    total[t]=p*known(correct)+(1-p)*unknown(correct);
    mastered[t]=p*known(correct)/total[t];
    p=mastered[t]+(1-mastered[t])*learn;
  }
  let learned=0, ifKnown=1, ifUnknown=1;
  for(let t=answers.length-2;t>=0;t--){
    const next=answers[t+1], viaKnown=known(next)*ifKnown/total[t+1], viaUnknown=unknown(next)*ifUnknown/total[t+1];
    learned+=(1-mastered[t])*learn*viaKnown;
    ifKnown=viaKnown;
    ifUnknown=learn*viaKnown+(1-learn)*viaUnknown;
    mastered[t]*=ifKnown;
  }
  return {mastered,learned};
}

/** Above 0.5 a guess or slip contradicts the model. These tighter limits also keep mastery reachable within a few exercises. */
export const bktLimits={learn:[.01,.5],guess:[.01,.3],slip:[.01,.2]} as const;

/**
 * Expectation-maximization for P(T), P(G) and P(S) of one KC. P(L0) stays with the KNN level.
 * `base` counts as `baseWeight` extra answers, so the data of a small pilot cannot produce extreme values.
 */
export function fitBKT(sequences:AnswerSequence[],base:BKTParams,baseWeight=10):BKTParams {
  let rates:Rates=base;
  for(let round=0;round<1000;round++){
    let learned=0, chances=0, guessed=0, unknown=0, slipped=0, known=0;
    for(const sequence of sequences){
      const {mastered,learned:moments}=smoothMastery(sequence,rates);
      learned+=moments;
      for(const [t,p] of mastered.entries()){
        if(t<mastered.length-1)chances+=1-p;
        unknown+=1-p;
        known+=p;
        if(sequence.answers[t])guessed+=1-p; else slipped+=p;
      }
    }
    const estimate=(rate:keyof Rates,part:number,whole:number)=>
      Math.min(bktLimits[rate][1],Math.max(bktLimits[rate][0],(part+baseWeight*base[rate])/(whole+baseWeight)));
    const next={learn:estimate("learn",learned,chances),guess:estimate("guess",guessed,unknown),slip:estimate("slip",slipped,known)};
    const moved=Math.max(...(["learn","guess","slip"] as const).map(rate=>Math.abs(next[rate]-rates[rate])));
    rates=next;
    if(moved<1e-7)break;
  }
  return {...rates,initial:base.initial};
}
