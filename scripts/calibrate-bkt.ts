/**
 * Offline EM calibration of BKT per KC. Give the attempts export of a pilot class, or no file for the built-in dummy data.
 * Prints a draft for bktByKc. It never opens the application database or activates a model.
 */
import {readFileSync} from "node:fs";
import {fitBKT,type AnswerSequence} from "../src/lib/adaptive/bkt";
import {simulatedPractice} from "../src/lib/adaptive/simulated-practice";
import {HTML_KC_IDS} from "../src/lib/assessment/html-criteria";
import {defaultConfig} from "../src/lib/seed-data";
import {crossValidate,metrics,predictions} from "./bkt-evaluation";

type Row={student:string; kc:string; before:number; correct:boolean};
/** Only first valid answers count. A correction after feedback says less about guessing and slipping. The export is already sorted by time. */
function readExport(file:string):Row[] {
  const [header,...lines]=readFileSync(file,"utf8").replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean)
    .map(line=>Array.from(line.matchAll(/"((?:[^"]|"")*)"/g),m=>m[1].replaceAll('""','"')));
  const column=(name:string)=>{
    const index=header.indexOf(name);
    if(index<0)throw Error(`Kolom ${name} tidak ada. Gunakan ekspor percobaan dari halaman Penelitian.`);
    return index;
  };
  const [student,kc,first,before,correct]=["participant","kc_id","is_first","p_before","observed_correct"].map(column);
  return lines.filter(row=>row[first]==="true"&&row[before]).map(row=>
    ({student:row[student],kc:row[kc],before:Number(row[before]),correct:row[correct]==="true"}));
}
const file=process.argv[2], base=defaultConfig.bkt;
const rows=file?readExport(file):simulatedPractice.flatMap(({id,level,steps})=>steps.map((step):Row=>
  ({student:id,kc:step.kc_id,before:defaultConfig.initialByLevel[level],correct:step.correct})));

const bktByKc:Record<string,typeof base>={}, report:Record<string,Record<string,string|number>>={};
for(const kc of HTML_KC_IDS){
  const students=new Map<string,AnswerSequence>();
  for(const row of rows.filter(r=>r.kc===kc)){
    const known=students.get(row.student);
    // P(L0) is the mastery before the first answer, which the KNN level decided.
    if(known)known.answers.push(row.correct); else students.set(row.student,{start:row.before,answers:[row.correct]});
  }
  const sequences=[...students.values()];
  if(sequences.length<10){report[kc]={mahasiswa:sequences.length,catatan:"kurang dari 10, parameter tidak dihitung"};continue;}
  const fitted=fitBKT(sequences,base), old=metrics(predictions(sequences,base)), fresh=crossValidate(sequences,base);
  const round=(value:number|null)=>value===null?"-":value.toFixed(3);
  bktByKc[kc]={...fitted,learn:Number(round(fitted.learn)),guess:Number(round(fitted.guess)),slip:Number(round(fitted.slip))};
  report[kc]={mahasiswa:sequences.length,jawaban:sequences.reduce((n,s)=>n+s.answers.length,0),
    "P(T)":round(fitted.learn),"P(G)":round(fitted.guess),"P(S)":round(fitted.slip),
    "AUC awal":round(old.auc),"AUC baru":round(fresh.auc),"RMSE awal":round(old.rmse),"RMSE baru":round(fresh.rmse)};
}
console.log(file?`Data: ${file}`:"Data: 300 mahasiswa dummy bawaan. Bukan hasil penelitian.");
console.table(report);
console.log("AUC makin besar makin baik, RMSE makin kecil makin baik. Kolom baru diuji pada mahasiswa yang tidak ikut kalibrasi.");
console.log("Draf untuk Model & pengguna → Parameter (JSON):\n"+JSON.stringify({bktByKc}));
