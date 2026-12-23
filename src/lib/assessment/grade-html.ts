import type { DefaultTreeAdapterTypes as Tree } from "parse5";
import { parse as parseJS } from "@babel/parser";
import type { Code,CodeAssessment,Exercise,IndicatorAssessment,RubricConfig } from "../types";
import { defaultHtmlRubric,getHtmlComponents,getHtmlContract,type HtmlTaskContract } from "./html-rubrics";
import { parseDocumentSource } from "./document-source";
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
function changedTargets(task:HtmlTaskContract,features:Set<string>) {
 if (!starters.has(task)) starters.set(task,readTargets(task,task.starter_code.html).features);
 const initial=starters.get(task)!;
 return [...features].some(feature=>!initial.has(feature));
}

/** Pure static evaluation shared by all HTML KCs; never executes submitted code. */
export function gradeHtml(exercise:Pick<Exercise,"id"|"instructions"|"kcs">,code:Code,rubric?:RubricConfig):CodeAssessment|null{
 const task=getHtmlContract(exercise);if(!task)return null;
 const source=task.kind==="document"?parseDocumentSource(code.html):undefined;
 const config=rubric??defaultHtmlRubric(task.kc_id);
 const fragment=source?undefined:readTargets(task,code.html);
 const targets=fragment?.targets??all(source!.document).filter(n=>explicit(n)&&["html","head","body","meta","title"].includes(n.tagName));
 const expected=task.expected,checks:Record<string,{description:string;passed:boolean}[]>={};
 const hasWork=targets.length>0&&(!fragment||changedTargets(task,fragment.features));
 const add=(id:string,description:string,passed:boolean)=>(checks[id]??=[]).push({description,passed:hasWork&&passed});
 let native=false;try{native=parseJS(code.js,{sourceType:"script"}).program.body.length===0;}catch{}
 let formatReady=true;
 if(fragment){
  formatReady=gradeTargets(task,fragment,add,native);
 }else if(source){
  const scriptFree=native&&source.facts.scriptFree;
  const {facts,checks:pairs}=source;
  add("C1","Satu deklarasi <!doctype html>",source.doctype);
  for(const pair of pairs){
   if(pair.name!=="title")add("C1",`Satu pasangan <${pair.name}> dengan penutup yang sesuai`,pair.matched);
   add("E1",`<${pair.name}> harus satu pasang. Ditemukan ${pair.opens} pembuka dan ${pair.closes} penutup.`,pair.single);
  }
  add("C1","Urutan html, head, dan body sesuai",source.ordered);
  if(source.doctype||pairs.some(p=>p.name!=="title"&&p.matched))add("C1","HTML tanpa skrip atau event handler",scriptFree);
  add("C2",'Bahasa dokumen lang="id"',facts.language);
  add("C2","Charset UTF-8 di dalam <head>",facts.encoding);
  add("C3",`Satu pasangan <title> di dalam <head> dengan judul “${expected.title}”`,facts.title===expected.title);
  add("C4","Ada teks di dalam <body>",facts.content);
  add("E2","Cantumkan <meta charset> dengan nilai di dalam <head>.",source.hasCharset);
  if(source.hasCharset){
   add("E2","Hindari deklarasi metadata yang berulang.",source.uniqueMetadata);
   add("E2","Letakkan setiap <meta> di dalam <head> dengan atribut pengenal dan tanpa </meta>.",source.validMetadata);
  }
  add("Q1","Atribut lang memiliki nilai dalam tanda kutip",source.quotedLang);
  add("Q1","Atribut charset memiliki nilai dalam tanda kutip",source.quotedCharset);
  if(source.hasAttributes||source.duplicate)add("Q1","Atribut pada tag target tidak berulang",!source.duplicate);
 }
 const startLines=source?.startLines??fragment!.starts.map(t=>t.location!.startLine);
 const repeated=startLines.find((line,i)=>line===startLines[i-1]);
 add("Q2",repeated?"Pisahkan tag pembuka di baris "+repeated+".":"Tulis setiap tag pembuka target pada baris terpisah.",formatReady&&targets.length>1&&!repeated);
 const lines=code.html.split(/\r\n?|\n/),indents=targets.map(n=>(lines[n.sourceCodeLocation!.startLine-1].match(/^[\t ]*/)?.[0]??"").length),depths=targets.map(depth);
 const minDepth=depths.length?Math.min(...depths):0,base=indents.filter((_,i)=>depths[i]===minDepth)[0]??0;
 const nested=depths.findIndex(d=>d>minDepth),unit=nested<0?0:(indents[nested]-base)/(depths[nested]-minDepth);
 const badIndent=indents.findIndex((n,i)=>n!==base+(depths[i]-minDepth)*unit || (depths[i]>minDepth && unit<=0));
 const indentTip=badIndent<0?"Gunakan indentasi yang konsisten.":"Sesuaikan indentasi <"+targets[badIndent].tagName+"> di baris "+targets[badIndent].sourceCodeLocation!.startLine+" dengan tingkat elemen.";
 add("Q2",indentTip,formatReady&&targets.length>1&&badIndent<0);
 const components=getHtmlComponents(task.kc_id).map(c=>{
  const indicators:IndicatorAssessment[]=c.indicators.map(indicator=>{const evidence=fragment&&!hasWork?[{description:"Kerjakan bagian yang diminta. Perubahan pada kode pendukung saja belum dinilai.",passed:false}]:checks[indicator.id]??[],passed=evidence.filter(e=>e.passed).length;return {...indicator,score:passed===0?0:passed===evidence.length?1:.5,checks:evidence};});
  const score=indicators.reduce((sum,i)=>sum+i.score,0)/indicators.length,weight=config.weights[c.key];
  return {key:c.key,label:c.label,weight,score,points:round(score*weight),indicators};
 });
 return {version:config.version,criteria_version:config.criteria_version,kc_id:task.kc_id,source:"server-static-analysis",total:round(components.reduce((sum,c)=>sum+c.score*c.weight,0)),components};
}
