import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { parse as parseJS } from "@babel/parser";
import type { Code,CodeAssessment,Exercise,IndicatorAssessment,RubricConfig } from "../types";
import { defaultHtmlRubric,getHtmlComponents,getHtmlContract,type HtmlTaskContract } from "./html-rubrics";
import { parseDocumentSource } from "./document-source";
import { gradeAnalysis } from "./analysis";
import { gradeTargets } from "./grade-targets";
import { readTargets } from "./target-source";

const element=(n:Tree.Node):n is Tree.Element=>"tagName" in n;
function all(node:Tree.Node):Tree.Element[]{
 const result:Tree.Element[]=[],pending:Tree.Node[]=[node];
 while(pending.length){const n=pending.pop()!;if(element(n))result.push(n);if("childNodes" in n)pending.push(...n.childNodes.slice().reverse());}
 return result;
}
const explicit=(n:Tree.Element)=>!!n.sourceCodeLocation?.startTag&&n.namespaceURI==="http://www.w3.org/1999/xhtml";
const depth=(n:Tree.Element)=>{let p=n.parentNode,d=0;while(p){d++;p="parentNode" in p?p.parentNode:null;}return d;};
const round=(n:number)=>Math.round(n*100)/100;

/** Compare only authored targets. Changes to comments or the supplied wrapper are not attempts. */
const starters = new Map<HtmlTaskContract,Set<string>>();
function documentFeatures(task:HtmlTaskContract,source:ReturnType<typeof parseDocumentSource>) {
 const {facts,checks}=source;
 const features = new Set(checks.filter(c=>c.matched).map(c=>String(c.name)));
 for(const check of checks)if(check.opens)features.add("start:"+check.name);
 for(const meta of source.authoredMeta)features.add("meta:"+meta);
 if(source.doctype)features.add("doctype");
 if(source.ordered)features.add("order");
 if(facts.language)features.add("language");
 if(facts.encoding)features.add("utf8");
 if(facts.title===task.expected.title)features.add("tab");
 if(task.expected.viewport && facts.viewport)features.add("viewport");
 if(task.expected.description && facts.description===task.expected.description)features.add("description");
 if(facts.content) {
  features.add("bodyText");
  for(const text of task.expected.requiredText??[])if(facts.bodyText.includes(text))features.add(text);
 }
 return features;
}
function changedTargets(task:HtmlTaskContract,features:Set<string>) {
 if (!starters.has(task)) starters.set(task,task.kind==="document"
   ? documentFeatures(task,parseDocumentSource(task.starter_code.html))
   : readTargets(task,task.starter_code.html).features);
 const initial=starters.get(task)!;
 return [...features].some(feature=>!initial.has(feature));
}

// Feedback may name a line or quote the current value. Compare only the requirement itself.
const requirement=(description:string)=>description.replace(/ \(baris \d+\)| Nilai saat ini “[^”]*”\./g,"");
type Checks=Record<string,IndicatorAssessment["checks"]>;
const metCorrectness=(checks:Checks)=>new Set(Object.entries(checks).filter(([id])=>id.startsWith("C"))
 .flatMap(([id,items])=>items.filter(c=>c.passed).map(c=>id+requirement(c.description))));
const starterGoals = new Map<HtmlTaskContract,Set<string>>();
/** Moving or repairing supplied elements adds no new markup, so look for a requirement the starter does not meet. */
function madeProgress(task:HtmlTaskContract,checks:Checks) {
 if (!starterGoals.has(task)) {
  const initial:Checks={};
  gradeTargets(task,readTargets(task,task.starter_code.html),(id,description,passed)=>(initial[id]??=[]).push({description,passed}),true);
  starterGoals.set(task,metCorrectness(initial));
 }
 const initial=starterGoals.get(task)!;
 return [...metCorrectness(checks)].some(goal=>!initial.has(goal));
}

/** Pure static evaluation shared by all HTML KCs; never executes submitted code. */
export function gradeHtml(exercise:Pick<Exercise,"id"|"instructions"|"kcs">,code:Code,rubric?:RubricConfig):CodeAssessment|null{
 const task=getHtmlContract(exercise);if(!task)return null;
 if(task.kind==="analysis")return gradeAnalysis(task,code.css||code.js?"":code.html);
 const source=task.kind==="document"?parseDocumentSource(code.html):undefined;
 const config=rubric??defaultHtmlRubric(task.kc_id);
 const fragment=source?undefined:readTargets(task,code.html);
 const targets=fragment?.targets??all(source!.document).filter(n=>explicit(n)&&["html","head","body","meta","title"].includes(n.tagName));
 const expected=task.expected,checks:Checks={};
 const add=(id:string,description:string,passed:boolean,key?:string)=>(checks[id]??=[]).push({description,passed,...(key?{key}:{})});
 let native=false;try{native=parseJS(code.js,{sourceType:"script"}).program.body.length===0;}catch{}
 let formatReady=true;
 if(fragment){
  formatReady=gradeTargets(task,fragment,add,native);
 }else if(source){
  const scriptFree=native&&source.facts.scriptFree;
  const {facts,checks:pairs}=source;
  add("C1","Satu deklarasi <!doctype html>",source.doctype,"doctype");
  for(const pair of pairs){
   if(pair.name!=="title")add("C1",`Satu pasangan <${pair.name}> dengan penutup yang sesuai`,pair.matched,"pair_"+pair.name);
   add("E1",`<${pair.name}> harus satu pasang. Ditemukan ${pair.opens} pembuka dan ${pair.closes} penutup.`,pair.single,"single_"+pair.name);
  }
  add("C1","Urutan html, head, dan body sesuai",source.ordered,"order");
  if(source.doctype||pairs.some(p=>p.name!=="title"&&p.matched))add("C1","HTML tanpa skrip atau event handler",scriptFree,"no_script");
  add("C2",'Bahasa dokumen lang="id"',facts.language,"lang");
  add("C2","Charset UTF-8 di dalam <head>",facts.encoding,"charset");
  if(expected.viewport)add("C2",'Satu meta viewport di head dengan width=device-width dan initial-scale=1',facts.viewport,"viewport");
  if(expected.description)add("C2",`Satu meta description di head berisi “${expected.description}”`,facts.description===expected.description,"description");
  add("C3",`Satu pasangan <title> di dalam <head> dengan judul “${expected.title}”`,facts.title===expected.title,"title");
  if(expected.requiredText?.length){
   for(const [i,text] of expected.requiredText.entries())add("C4",`Letakkan “${text}” di dalam <body> dan jangan sisakan teks setelah </body>.`,facts.content&&facts.bodyText.includes(text),"content_"+(i+1));
  }else add("C4","Letakkan teks di dalam <body> tanpa teks setelah </body>.",facts.content,"content");
  add("E2","Cantumkan <meta charset> dengan nilai di dalam <head>.",source.hasCharset,"has_charset");
  if(source.hasCharset){
   add("E2","Hindari deklarasi metadata yang berulang.",source.uniqueMetadata,"unique_meta");
   add("E2","Letakkan setiap <meta> di dalam <head> dengan atribut pengenal dan tanpa </meta>.",source.validMetadata,"meta_in_head");
  }
  add("Q1","Atribut lang memiliki nilai dalam tanda kutip",source.quotedLang,"quote_lang");
  add("Q1","Atribut charset memiliki nilai dalam tanda kutip",source.quotedCharset,"quote_charset");
  if(expected.viewport)add("Q1","Nilai name dan content pada viewport memakai tanda kutip",source.quotedViewport,"quote_viewport");
  if(expected.description)add("Q1","Nilai name dan content pada deskripsi memakai tanda kutip",source.quotedDescription,"quote_description");
  if(source.hasAttributes||source.duplicate)add("Q1","Atribut pada tag target tidak berulang",!source.duplicate,"unique_attributes");
 }
 const startLines=source?.startLines??fragment!.starts.map(t=>t.location!.startLine);
 const repeated=startLines.find((line,i)=>line===startLines[i-1]);
 add("Q2",repeated?"Pisahkan tag pembuka di baris "+repeated+".":"Tulis setiap tag pembuka target pada baris terpisah.",formatReady&&targets.length>1&&!repeated,source?"separate_lines":undefined);
 const lines=code.html.split(/\r\n?|\n/),indents=targets.map(n=>(lines[n.sourceCodeLocation!.startLine-1].match(/^[\t ]*/)?.[0]??"").length),depths=targets.map(depth);
 const minDepth=depths.length?Math.min(...depths):0,base=indents.filter((_,i)=>depths[i]===minDepth)[0]??0;
 const nested=depths.findIndex(d=>d>minDepth),unit=nested<0?0:(indents[nested]-base)/(depths[nested]-minDepth);
 const badIndent=indents.findIndex((n,i)=>n!==base+(depths[i]-minDepth)*unit || (depths[i]>minDepth && unit<=0));
 const indentTip=badIndent<0?"Gunakan indentasi yang konsisten.":"Sesuaikan indentasi <"+targets[badIndent].tagName+"> di baris "+targets[badIndent].sourceCodeLocation!.startLine+" dengan tingkat elemen.";
 add("Q2",indentTip,formatReady&&targets.length>1&&badIndent<0,source?"indent":undefined);
 const hasWork=targets.length>0&&(task.requiresProgress?madeProgress(task,checks):changedTargets(task,fragment?.features??documentFeatures(task,source!)));
 const noWork=task.requiresProgress&&targets.length>0?"Belum ada syarat soal yang bertambah terpenuhi dari kode awal. Periksa lagi bagian yang diminta.":"Kerjakan bagian yang diminta. Perubahan pada kode pendukung saja belum dinilai.";
 // Without progress every indicator scores 0, but still name what the starter leaves to fix.
 const unmet=(id:string)=>{
  const failed=task.requiresProgress&&targets.length>0?(checks[id]??[]).filter(c=>!c.passed):[];
  return failed.length?failed:[{description:noWork,passed:false}];
 };
 const components=getHtmlComponents(task.kc_id).map(c=>{
  const indicators:IndicatorAssessment[]=c.indicators.map(indicator=>{const evidence=hasWork?checks[indicator.id]??[]:unmet(indicator.id),passed=evidence.filter(e=>e.passed).length;return {...indicator,score:passed===0?0:passed===evidence.length?1:.5,checks:evidence};});
  const score=indicators.reduce((sum,i)=>sum+i.score,0)/indicators.length,weight=config.weights[c.key];
  return {key:c.key,label:c.label,weight,score,points:round(score*weight),indicators};
 });
 return {version:config.version,criteria_version:config.criteria_version,kc_id:task.kc_id,source:"server-static-analysis",total:round(components.reduce((sum,c)=>sum+c.score*c.weight,0)),components};
}
