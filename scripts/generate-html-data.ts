import assert from "node:assert/strict";
import {closeSync,mkdirSync,openSync,readFileSync,writeFileSync,writeSync} from "node:fs";
import {join,relative} from "node:path";
import {classify} from "../src/lib/adaptive/knn";
import {predictCorrect} from "../src/lib/adaptive/bkt";
import {defaultHtmlRubric,getHtmlComponents,HTML_KC_DEFINITIONS,HTML_KC_IDS} from "../src/lib/assessment/html-criteria";
import {defaultConfig,pretestQuestions,seedKCs} from "../src/lib/seed-data";
import type {Level} from "../src/lib/types";
import {configSchema,trainingSchema} from "../src/lib/validation";
import {bankSections} from "./bank-markdown";
import {banks,featureVersion,medianTimes,points,practiceFeatures,seed,simulateHtml,type Point} from "./html-simulation";
import {chooseNext,evaluatePractice,indexEvidence,nearest,nextResults,settings,suitable,toEvidence,weights,type Decision,type Evidence} from "./practice-knn";

const folder=process.env.HTML_OUTPUT_DIR||join("output","knn-html-simulasi");
const students=Number(process.env.HTML_STUDENTS||10_000);
mkdirSync(folder,{recursive:true});
const write=(name:string,data:string)=>writeFileSync(join(folder,name),data,"utf8");
const json=(name:string,data:unknown)=>write(name,JSON.stringify(data,null,2)+"\n");
const round=(v:number)=>Number(v.toFixed(6));
type Row=Record<string,string|number|undefined>;
// Only fixed identifiers, controlled categories and numbers are written to CSV.
function line(columns:string[],row:Row) {
  return columns.map(key=>{
    const cell=String(row[key]??"");
    if(/[,"\r\n]/.test(cell))throw Error("Unexpected CSV field "+key);
    return cell;
  }).join(",")+"\n";
}

const sim=simulateHtml(students);
const histories=sim.profiles.map(sim.history);
const medians=medianTimes(histories);
const newKcs=HTML_KC_IDS.slice(1);
const indicators=["C1","C2","C3","C4","E1","E2","Q1","Q2"];

// Cold start: the pretest reference that the app uses, plus the students it has not seen.
const dataset={source:"manual",kind:"simulation",rubricVersions:[]};
json("contoh-parameter-300.json",configSchema.parse({...defaultConfig,training:sim.demo,dataset}));
const trainingBody=JSON.stringify({training:trainingSchema.parse(sim.training),dataset});
assert.ok(Buffer.byteLength(trainingBody)<1024*1024,"Training must fit the API limit");
write("referensi-pretest.json",trainingBody);
const profileHeaders=["data_kind","student_id","split","instrument_version","score_html","time_s","experience","prerequisite",
  ...pretestQuestions.map(q=>"correct_"+q.kc),"label","knn_level","p_initial"];
write("pretest.csv",profileHeaders.join(",")+"\n"+histories.map(({profile,level})=>{
  const {reference,answers,split}=profile, [score_html,time_s,experience,prerequisite]=reference.features;
  return line(profileHeaders,{data_kind:"simulation",student_id:reference.id,split,instrument_version:reference.instrument_version,
    score_html,time_s,experience,prerequisite,label:reference.label,knn_level:level,p_initial:defaultConfig.initialByLevel[level],
    ...Object.fromEntries(answers.map((answer,i)=>["correct_"+pretestQuestions[i].kc,answer]))});
}).join(""));
const levels:Level[]=["pemula","menengah","mahir"];
function coldStart() {
  const confusion=levels.map(()=>levels.map(()=>0));
  const unseen=sim.profiles.filter(p=>p.split==="test").map(p=>p.reference);
  for(const row of unseen)confusion[levels.indexOf(row.label)][levels.indexOf(classify(row.features,sim.demo,defaultConfig.k,defaultConfig.minTraining).label)]++;
  const sum=(values:number[])=>values.reduce((a,b)=>a+b,0);
  return {features:profileHeaders.slice(4,8),k:defaultConfig.k,reference:sim.demo.length,testStudents:unseen.length,
    accuracy:round(sum(levels.map((_,i)=>confusion[i][i]))/unseen.length),
    perClass:levels.map((label,i)=>{
      const precision=confusion[i][i]/(sum(confusion.map(row=>row[i]))||1), recall=confusion[i][i]/(sum(confusion[i])||1);
      return {label,precision:round(precision),recall:round(recall),f1:round(2*precision*recall/(precision+recall||1))};
    }),confusion:{rows:"label simulasi",columns:"hasil KNN",order:levels,values:confusion}};
}

// Practice: one file per new KC. H01 keeps its own package, and its attempts feed P_H01 here.
const practiceHeaders=["data_kind","student_id","split","kc_id","step","exercise_id","activity_type","difficulty","variant_id","criteria_version",
  "initial_level","p_before","predicted_correct","p_after","mastered","duration_s","hints_used","hint_norm","passed","observed_correct",
  ...indicators,"correctness","efficiency","quality","total",...practiceFeatures,"prerequisites_mastered","decision_point",
  "next_exercise_id","next_activity_type","next_difficulty","next_observed_correct"];
function practiceRow(point:Point,level:Level):Row {
  const {step:{exercise,variant,duration,hints,before,after,observed},next,features}=point, {id,grade}=variant!;
  const [correctness,efficiency,quality]=grade.components;
  assert.ok(features.every(v=>v>=0&&v<=1));
  return {data_kind:"simulation",student_id:point.student_id,split:point.split,kc_id:point.kc,step:point.index+1,exercise_id:exercise.id,
    activity_type:exercise.activity_type,difficulty:exercise.difficulty,variant_id:id,criteria_version:grade.criteria_version,initial_level:level,
    p_before:round(before),predicted_correct:round(predictCorrect(before,defaultConfig.bkt)),p_after:round(after),mastered:Number(after>=defaultConfig.masteryThreshold),
    duration_s:duration,hints_used:hints,hint_norm:round(hints/exercise.hints.length),passed:Number(correctness.score===1),observed_correct:observed,
    ...Object.fromEntries(grade.components.flatMap(c=>c.indicators.map(i=>[i.id,i.score]))),
    correctness:round(correctness.score),efficiency:efficiency?.score,quality:quality?.score,total:grade.total,
    ...Object.fromEntries(practiceFeatures.map((name,i)=>[name,round(features[i])])),
    prerequisites_mastered:Number(point.prerequisites),decision_point:Number(point.decision),
    next_exercise_id:next?.exercise.id,next_activity_type:next?.exercise.activity_type,next_difficulty:next?.exercise.difficulty,next_observed_correct:next?.observed};
}
const demo=new Set(sim.demo.map(row=>row.id));
const train:Evidence[]=[], small:Evidence[]=[], held={validation:[] as Decision[],test:[] as Decision[]};
const perExercise=Object.fromEntries(Object.values(banks).flat().map(ex=>[ex.id,{kc_id:ex.kcs[0].id,title:ex.title,activity_type:ex.activity_type,
  difficulty:ex.difficulty,attempts:0,passed:0,observedCorrect:0,medianSeconds:medians[ex.id]}]));
const perKc=Object.fromEntries(HTML_KC_IDS.map(kc=>[kc,{attempts:0,observedCorrect:0,prerequisitesMastered:0,mastered:0,decisionPoints:0}]));
const files=Object.fromEntries(newKcs.map(kc=>[kc,openSync(join(folder,`latihan-${kc.toLowerCase()}.csv`),"w")]));
try {
  for(const fd of Object.values(files))writeSync(fd,practiceHeaders.join(",")+"\n");
  const blocks=Object.fromEntries(newKcs.map(kc=>[kc,[] as string[]]));
  const flush=()=>{for(const kc of newKcs){writeSync(files[kc],blocks[kc].join(""));blocks[kc]=[];}};
  for(const [i,history] of histories.entries()){
    const attempted=new Set<string>();
    for(const point of points(history,medians)){
      const {kc,step}=point, total=perKc[kc], item=perExercise[step.exercise.id];
      attempted.add(step.exercise.id);
      item.attempts++;
      item.observedCorrect+=step.observed;
      total.attempts++;
      total.observedCorrect+=step.observed;
      if(!point.index){
        total.prerequisitesMastered+=Number(point.prerequisites);
        total.mastered+=Number(history.steps[kc].some(s=>s.after>=defaultConfig.masteryThreshold));
      }
      if(kc!=="H01"){
        item.passed+=Number(step.variant!.grade.components[0].score===1);
        blocks[kc].push(line(practiceHeaders,practiceRow(point,history.level)));
      }
      if(!point.decision)continue;
      total.decisionPoints++;
      if(point.split!=="train")held[point.split].push({point,allowed:suitable(kc,step.after,attempted)});
      else {
        const evidence=toEvidence(point);
        train.push(evidence);
        if(demo.has(point.student_id))small.push(evidence);
      }
    }
    if(i%500===499)flush();
  }
  flush();
} finally {Object.values(files).forEach(closeSync);}
assert.ok(Object.values(perExercise).every(item=>item.attempts===students));

// The same 300 students as the built-in cold start reference, small enough to load in the app later.
const {k,minSupport,minSuccess}=settings;
const shared={data_kind:"simulation",feature_version:featureVersion,features:practiceFeatures,k,min_support:minSupport,min_success:minSuccess};
const compact=small.map(row=>JSON.stringify({...row,features:row.features.map(round)}));
write("referensi-latihan-300.json",JSON.stringify({...shared,mastery_threshold:defaultConfig.masteryThreshold,students:demo.size,time_medians_s:medians},null,2)
  .slice(0,-2)+',\n  "rows": [\n    '+compact.join(",\n    ")+"\n  ]\n}\n");

// One worked example per KC. Every neighbor can be found in referensi-latihan-300.json.
const reference=indexEvidence(small), titles=new Map(Object.values(banks).flat().map(ex=>[ex.id,ex.title]));
const examples=HTML_KC_IDS.map(kc=>{
  for(const {point,allowed} of held.test){
    if(point.kc!==kc||point.step.observed)continue;
    const query={student_id:point.student_id,exercise_id:point.step.exercise.id,features:point.features};
    const neighbors=nearest(query,reference,k), choice=chooseNext(neighbors,k,allowed), weight=weights(neighbors);
    if(!choice)continue;
    const total=weight.reduce((a,b)=>a+b,0);
    return {kc_id:kc,student:{...query,title:titles.get(query.exercise_id),observed_correct:point.step.observed,
        features:Object.fromEntries(practiceFeatures.map((name,i)=>[name,round(point.features[i])]))},
      suitable_exercises:Array.from(allowed),
      neighbors:neighbors.map((n,i)=>({student_id:n.student_id,distance:round(n.distance),weight:round(weight[i]),observed_correct:n.observed_correct,
        next_exercise_id:n.next_exercise_id,next_observed_correct:n.next_observed_correct})),
      neighbors_failing_same_exercise:round(neighbors.reduce((sum,n,i)=>sum+weight[i]*(1-n.observed_correct),0)/total),
      next_results:nextResults(neighbors).map(a=>({...a,success:round(a.success)})),
      recommendation:{exercise_id:choice.exercise_id,title:titles.get(choice.exercise_id),support:choice.support,success:round(choice.success)}};
  }
  throw Error("Tidak ada contoh tetangga untuk "+kc);
});
json("contoh-tetangga.json",{...shared,method:"Euclidean",examples});

const evidence=openSync(join(folder,"bukti-jawaban.jsonl"),"w");
try {
  for(const {id,exercise,html,notes,grade} of sim.evidence.values()){
    const items=grade.components.flatMap(c=>c.indicators);
    writeSync(evidence,JSON.stringify({data_kind:"simulation",id,kc_id:grade.kc_id,exercise_id:exercise.id,activity_type:exercise.activity_type,
      simulated:notes,total:grade.total,scores:Object.fromEntries(items.map(i=>[i.id,i.score])),
      failed:items.flatMap(i=>i.checks.filter(c=>!c.passed).map(c=>i.id+": "+c.description)),
      ...(exercise.analysis?{answers:Array.from(html)}:{html})})+"\n");
  }
} finally {closeSync(evidence);}

const full=indexEvidence(train);
const summary={data_kind:"simulation",seed,students,splits:Object.fromEntries((["train","validation","test"] as const).map(split=>[split,sim.profiles.filter(p=>p.split===split).length])),
  attemptsInFiles:students*newKcs.reduce((sum,kc)=>sum+banks[kc].length,0),uniqueAnswers:sim.evidence.size,perKc,
  coldStart:coldStart(),
  practice:{...shared,reference:{students:sim.training.length,rows:train.length},
    validation:evaluatePractice(held.validation,full,settings.candidates),test:evaluatePractice(held.test,full,[k]),
    testWith300:evaluatePractice(held.test,reference,[k])},
  bkt:{...defaultConfig.bkt,initialByLevel:defaultConfig.initialByLevel,threshold:defaultConfig.masteryThreshold},
  rubrics:Object.fromEntries(newKcs.map(kc=>[kc,{...defaultHtmlRubric(kc),analysis_version:kc.toLowerCase()+"-analysis-v1",indicators:getHtmlComponents(kc)}])),
  perExercise};
json("ringkasan.json",summary);
// Links in the guide are relative to docs. Point them there from the output folder.
write("README.md",readFileSync("docs/knn-html-simulasi.md","utf8")
  .replace(/\]\(([^)]+)\)/g,(_,link)=>"]("+relative(folder,join("docs",link)).replaceAll("\\","/")+")"));
for(const kc of newKcs){
  const {ability,boundary,prerequisites}=HTML_KC_DEFINITIONS[kc], questions=banks[kc].find(ex=>ex.analysis)!.analysis!.questions.length;
  write(`bank-soal-${kc.toLowerCase()}.md`,[`# ${kc} — ${seedKCs.find(k=>k.id===kc)!.name}`,
    "Bahan tinjauan dosen, termasuk kunci jawaban. Tingkat kesulitan masih berupa usulan.",
    `**Kemampuan yang diukur:** ${ability}\n\n**Batas penilaian:** ${boundary}\n\n**Prasyarat:** ${prerequisites.join(", ")}`,
    `Soal menulis dan menyunting HTML dinilai dengan kebenaran 60%, efisiensi 20%, dan kualitas kode 20%. Soal analisis berisi ${questions===4?"empat pertanyaan, masing-masing 25 poin":"tiga pertanyaan dengan nilai yang sama"}.`,
    ...bankSections(banks[kc],true)].join("\n\n")+"\n");
}
console.log(JSON.stringify({folder,perKc,uniqueAnswers:summary.uniqueAnswers,coldStart:summary.coldStart.accuracy,validation:summary.practice.validation,
  test:summary.practice.test,testWith300:summary.practice.testWith300},null,1));
