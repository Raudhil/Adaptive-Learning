import {H01_SIMULATION_PREFIX,PRETEST_INSTRUMENT_VERSION} from "../curriculum";
import {pretestQuestions} from "../pretest-data";
import type {Level,TrainingRow} from "../types";
export const seed=20261224;
type Split="train"|"validation"|"test";
export type Profile={split:Split; reference:TrainingRow; answers:number[]; ability:number; weakArea:number};
const levels:Level[]=["pemula","menengah","mahir"];
export const clamp=(v:number,low=0,high=1)=>Math.max(low,Math.min(high,v));

export function simulationRandom(initialSeed:number) {
  let state=initialSeed>>>0;
  function random(){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return state/4294967296;
  }
  const choose=<T>(items:T[])=>items[Math.floor(random()*items.length)];
  const noise=()=>(random()+random()+random()-1.5);
  return {random,choose,noise};
}

// The distributions below are deliberate simulation assumptions, not fitted student parameters.
export function simulatedCohort(count:number,initialSeed=seed) {
  if(!Number.isSafeInteger(count)||count<30)throw Error("Minimal 30 profil untuk simulasi.");
  const {random,choose,noise}=simulationRandom(initialSeed);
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
  return {profiles,training,demo:training.slice(0,300),random,choose,noise};
}

// Same training subset as contoh-parameter-300.json, excluding validation and test profiles.
export const simulatedReference=simulatedCohort(380).demo;
