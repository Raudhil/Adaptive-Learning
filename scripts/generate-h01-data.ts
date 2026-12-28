import assert from "node:assert/strict";
import {closeSync,copyFileSync,mkdirSync,openSync,writeFileSync,writeSync} from "node:fs";
import {join} from "node:path";
import {simulation,bank,practiceFeatures,indicatorKeys,nearestExample,seed,type Attempt} from "./h01-simulation";
import {defaultConfig,pretestQuestions} from "../src/lib/seed-data";
import {configSchema,trainingSchema} from "../src/lib/validation";
import {defaultHtmlRubric,getHtmlComponents} from "../src/lib/assessment/html-rubrics";
import {gradeHtml} from "../src/lib/assessment/grade-html";
import {htmlSolutions} from "../src/lib/assessment/html-exercises";
import {activityLabels} from "../src/lib/assessment/activity-labels";
import {analyzeSource} from "../src/lib/sandbox/source";

const folder=process.env.H01_OUTPUT_DIR||join("output","knn-h01-simulasi");
mkdirSync(folder,{recursive:true});
const write=(name:string,data:string)=>writeFileSync(join(folder,name),data,"utf8");
const json=(name:string,data:unknown)=>write(name,JSON.stringify(data,null,2)+"\n");
const {profiles,training,demo,trajectory,variants}=simulation(10_000);
const dataset={source:"manual",kind:"simulation",rubricVersions:[]};
assert.equal(bank.length,18);
trainingSchema.parse(profiles.map(p=>p.reference));
const model=configSchema.parse({...defaultConfig,training:demo,dataset});
json("contoh-parameter-300.json",model);
const trainingBody=JSON.stringify({training:trainingSchema.parse(training),dataset});
assert.ok(Buffer.byteLength(trainingBody)<1024*1024,"Training must fit the API limit");
write("referensi-pretest.json",trainingBody);

// Only fixed identifiers, controlled categories and numbers are written to CSV.
// HTML and assessment evidence stay in a separate JSONL dictionary.
type Row=Record<string,string|number|undefined>;
function line(columns:string[],row:Row) {
  return columns.map(key=>{
    const cell=String(row[key]??"");
    if(/[,"\r\n]/.test(cell))throw Error("Unexpected CSV field "+key);
    return cell;
  }).join(",")+"\n";
}
const profileHeaders=["data_kind","student_id","split","instrument_version","score_html","time_s","experience","prerequisite",
  ...pretestQuestions.map(q=>"correct_"+q.kc),"label","knn_level","p_initial"];
const profileCsv=[profileHeaders.join(",")+"\n"];
const checks=Array.from(new Set(bank.flatMap(ex=>{
  const solution=gradeHtml(ex,htmlSolutions[ex.id])!;
  return solution.components.flatMap(c=>c.indicators.flatMap(i=>i.checks.map(ch=>"check_"+ch.key)));
})));
const practiceHeaders=["data_kind","student_id","split","kc_id","step","exercise_id","activity_type","difficulty","variant_id","criteria_version",
  "initial_level","p_before","p_after","mastered","duration_s","avg_time_s","avg_time_norm","hints_used","hint_norm",
  "passed","observed_correct","error_rate",...indicatorKeys,"correctness","efficiency","quality","total",...checks,
  "next_exercise_id","next_activity_type","next_difficulty","next_observed_correct"];
const totals={students:profiles.length,attempts:0,transitions:0,mastered:0,observedCorrect:0,passed:0};
const perExercise=bank.map(ex=>({id:ex.id,title:ex.title,activity_type:ex.activity_type,difficulty:ex.difficulty,attempts:0,passed:0,observedCorrect:0}));
const splits={train:0,validation:0,test:0};
const labels={pemula:0,menengah:0,mahir:0};
const fd=openSync(join(folder,"latihan-h01.csv"),"w");
const demoHistory:{current:Attempt;next:Attempt}[]=[];
let query:Attempt|undefined;
try {
  writeSync(fd,practiceHeaders.join(",")+"\n");
  for(const profile of profiles){
    const attempts=trajectory(profile);
    const {reference,answers,split}=profile;
    const [score_html,time_s,experience,prerequisite]=reference.features;
    splits[split]++;
    labels[reference.label]++;
    profileCsv.push(line(profileHeaders,{
      data_kind:"simulation",student_id:reference.id,split,instrument_version:reference.instrument_version,
      score_html,time_s,experience,prerequisite,label:reference.label,knn_level:attempts[0].initial_level,p_initial:attempts[0].p_before,
      ...Object.fromEntries(answers.map((answer,i)=>["correct_"+pretestQuestions[i].kc,answer])),
    }));
    assert.equal(new Set(attempts.map(a=>a.exercise_id)).size,bank.length);
    let block="";
    for(const [i,current] of attempts.entries()){
      const next=attempts[i+1], {checks:subchecks,...row}=current;
      for(const feature of practiceFeatures){
        const value=current[feature];
        if(current.activity_type==="analysis"&&/^[EQ]/.test(feature))assert.equal(value,undefined);
        else assert.ok(value!==undefined&&value>=0&&value<=1,feature);
      }
      assert.ok(Object.keys(subchecks).every(key=>checks.includes(key)));
      const item=perExercise.find(e=>e.id===current.exercise_id)!;
      item.attempts++;
      item.passed+=current.passed;
      item.observedCorrect+=current.observed_correct;
      totals.attempts++;
      totals.observedCorrect+=current.observed_correct;
      totals.passed+=current.passed;
      totals.mastered+=current.mastered;
      if(next){
        totals.transitions++;
        assert.equal(current.p_after,next.p_before);
        if(!current.mastered && current.exercise_id===bank[4].id){
          if(split==="train")demoHistory.push({current,next});
          if(split==="test"&&!query&&!current.observed_correct)query=current;
        }
      }
      block+=line(practiceHeaders,{data_kind:"simulation",...row,...subchecks,next_exercise_id:next?.exercise_id,
        next_activity_type:next?.activity_type,next_difficulty:next?.difficulty,next_observed_correct:next?.observed_correct});
    }
    writeSync(fd,block);
  }
} finally {closeSync(fd);}
write("pretest.csv",profileCsv.join(""));
assert.ok(query);
const neighbors=nearestExample(query,demoHistory);
assert.equal(neighbors.length,5);
json("contoh-tetangga.json",{data_kind:"simulation",method:"Euclidean",features:practiceFeatures,query,neighbors});
assert.ok(perExercise.every(e=>e.attempts===profiles.length));

// Recheck each distinct answer against the trusted exercises' original browser expressions.
const scripts=new Map(bank.map(ex=>[ex.id,ex.tests.map(t=>new Function("sourceFacts",`return (${t.script})`))]));
const evidence=openSync(join(folder,"bukti-jawaban.jsonl"),"w");
try {
  for(const variant of variants.values()){
    const facts=analyzeSource({html:variant.html,js:"",css:""});
    const results=scripts.get(variant.exercise)!.map(test=>test(facts)===true);
    assert.equal(results.every(Boolean),variant.grade.components[0].score===1,variant.id);
    const ex=bank.find(e=>e.id===variant.exercise)!;
    const {html,...details}=variant;
    const response=ex.analysis?{answers:Array.from(html)}:{html};
    writeSync(evidence,JSON.stringify({data_kind:"simulation",activity_type:ex.activity_type,...details,...response,tests:results})+"\n");
  }
} finally {closeSync(evidence);}
json("ringkasan.json",{data_kind:"simulation",seed,totals,uniqueAnswers:variants.size,splits,labels,perExercise,
  analysisRubric:{version:"h01-analysis-v1",pointsPerAnswer:25,indicators:["C1","C2","C3","C4"]},
  rubric:defaultHtmlRubric("H01"),indicators:getHtmlComponents("H01"),checks,practiceFeatures,
  pretest:{features:profileHeaders.slice(4,8),k:defaultConfig.k,referenceSize:demo.length,excludeSelf:true},
  bkt:{...defaultConfig.bkt,initialByLevel:defaultConfig.initialByLevel,threshold:defaultConfig.masteryThreshold}});
copyFileSync("docs/knn-h01-simulasi.md",join(folder,"README.md"));
const codeBlock=(html:string)=>["```html",html,"```"].join("\n");
const inlineHtml=(s:string)=>s.replace(/<[^>]+>/g,tag=>"`"+tag+"`");
const sections=bank.map((ex,i)=>[
  `## ${i+1}. ${ex.title} (${ex.difficulty===.3?"mudah":ex.difficulty===.5?"sedang":"sulit"})`,
  [ex.id,activityLabels[ex.activity_type!]].join(" · "),
  inlineHtml(ex.instructions).split("\n").join("  \n"),
  ...(ex.analysis?["### Kode untuk dianalisis",codeBlock(ex.analysis.snippet),
    ...ex.analysis.questions.map((q,n)=>[String(n+1)+". "+q.prompt,...q.options.map((o,k)=>"   - "+"ABC"[k]+". "+inlineHtml(o))].join("\n"))]
    :["### Kode awal",ex.starter_code.html?codeBlock(ex.starter_code.html):"Editor kosong."]),
  "### Petunjuk",ex.hints.slice(0,2).map((hint,n)=>`${n+1}. ${inlineHtml(hint)}`).join("\n"),
  "### Contoh jawaban untuk peninjau",ex.analysis?Array.from(htmlSolutions[ex.id].html).join(", "):codeBlock(htmlSolutions[ex.id].html),
  "### Pemeriksaan",ex.tests.map(t=>"- "+t.description).join("\n"),
].join("\n\n"));
write("bank-soal-h01.md",["# H01 — Struktur dokumen HTML",
  "Bahan tinjauan dosen. Analisis kode memiliki 4 pertanyaan bernilai 25 poin per jawaban benar. Latihan penyuntingan dan penulisan HTML menggunakan bobot kebenaran 60%, efisiensi 20% dan kualitas kode 20%. Tingkat kesulitan masih berupa usulan.",
  "Acuan materi dari Jobsheet 01 bagian 1.2 dan Cheatsheet PHP, HTML & CSS bagian 1.1. Latihan deskripsi halaman adalah pengayaan metadata HTML.",
  ...sections].join("\n\n")+"\n");
console.log({folder,totals,splits,labels,uniqueAnswers:variants.size,checks:checks.length,neighbors:neighbors.length});
