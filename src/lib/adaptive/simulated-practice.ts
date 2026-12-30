/** Built-in practice of the 300 dummy students that also place newcomers. For simulation classes only, never research evidence. */
import type { BKTParams, Level } from "../types";
import type { PracticeStudent } from "./practice";
import data from "./simulated-practice.json";

export const simulatedPractice=data.students.map(({id,level,...answers}):PracticeStudent=>({id,level:level as Level,
  steps:Object.entries(data.exercises).flatMap(([kc_id,exercises])=>
    // "3+259" is exercise 3, correct, in 259 seconds. "16-120" is exercise 16, wrong, in 120 seconds.
    Array.from(answers[kc_id as keyof typeof answers].matchAll(/(\d+)([+-])(\d+)/g),([,number,result,seconds])=>
      ({kc_id,exercise_id:exercises[Number(number)-1],correct:result==="+",seconds:Number(seconds)}))),
}));

export const SIMULATED_BKT_VERSION="bkt-simulasi-v1";
const fitted=(learn:number):BKTParams=>({initial:.2,learn,guess:.3,slip:.2});
/** Result of fitBKT per KC on the practice above, rounded to three decimals. Guess and slip stop at their limits. */
export const simulatedBKT:Record<string,BKTParams>={H01:fitted(.093),H02:fitted(.073),H03:fitted(.081),H04:fitted(.086),H05:fitted(.068)};
