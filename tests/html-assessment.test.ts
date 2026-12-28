import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeHtml } from "../src/lib/assessment/grade-html";
import { analyzeSource } from "../src/lib/sandbox/source";
import { HTML_TASK_CONTRACTS,HTML_KC_IDS,HTML_KC_DEFINITIONS,getHtmlComponents,defaultHtmlRubric } from "../src/lib/assessment/html-rubrics";
import type { Code,CodeAssessment,Exercise } from "../src/lib/types";

const entries=Object.entries(HTML_TASK_CONTRACTS);
function task(id:string):Exercise {
 const contract=HTML_TASK_CONTRACTS[id];assert.ok(contract,`missing contract ${id}`);
 return {id,title:contract.title,instructions:contract.instructions,starter_code:contract.starter_code,difficulty:.5,hints:[],kcs:[{id:contract.kc_id,weight:1}],tests:contract.tests.map(([description,script],i)=>({id:`${id}-t${i+1}`,description,script,timeout_ms:1500}))};
}
const input=(html:string):Code=>({html,css:"",js:""});
function grade(id:string,code:Code):CodeAssessment {
 const result=gradeHtml(task(id),code);assert.ok(result,`no assessment for ${id}`);return result;
}
const correctness=(assessment:CodeAssessment)=>assessment.components.find(c=>c.key==="correctness")!.score;
const indicator=(assessment:CodeAssessment,id:string)=>assessment.components.flatMap(c=>c.indicators).find(i=>i.id===id)!;

test("H01: the double-html submission earns no automatic points for missing metadata or attributes",()=>{
 const id="simpus-h01-1-v3";
 const answer=input(`<html>
<html>
<head>
  <title>Makanan</title>
</head>
<body>
<p>SIMPUS-Mini: konten halaman yang sudah disediakan.</p>
</body>
</html>
</html>`);
 const result=grade(id,answer);
 assert.equal(result.criteria_version,"h01-criteria-v4");
 assert.deepEqual(result.components.map(c=>c.points),[22.5,5,5]);
 assert.equal(result.total,32.5);
 assert.equal(indicator(result,"E1").score,.5);
 assert.ok(indicator(result,"E1").checks.some(c=>!c.passed&&c.description.includes("2 pembuka dan 2 penutup")));
 assert.equal(indicator(result,"E2").score,0);
 assert.equal(indicator(result,"Q1").score,0);
 assert.equal(grade(id,input("<html>")).total,0);
 const single=answer.html.replace("<html>\n","").replace("</html>\n","");
 assert.equal(grade(id,input(single)).components[1].points,10);
});

test("H01: repeated or unmatched source tags fail both the rubric and browser checks",()=>{
 for(const [id,task] of entries.filter(([,t])=>t.kind==="document")){
  const good=task.solution.html;
  for(const tag of ["html","head","body","title"]){
   const start=good.match(new RegExp(`<${tag}[^>]*>`))![0],end=`</${tag}>`;
   // A second opening tag inside title is RCDATA. Use two sibling titles instead.
   const repeated=tag==="title"?good.replace(end,end+"<TITLE>Judul kedua</TITLE>"):good.replace(start,start+start.toUpperCase());
   for(const html of [repeated,good.replace(end,end+end),good.replace(end,"")]){
    const result=grade(id,input(html)),facts=analyzeSource(input(html)).html.h01;
    assert.ok(correctness(result)<1,html);
    // Without </title>, all following markup remains title text.
    assert.equal(indicator(result,"E1").score,tag==="title"&&!html.includes(end)?0:.5,html);
    assert.equal(tag==="title"?facts.title===task.expected.title:facts.structure,false,html);
   }
  }
  const crossed=good.replace("</body>","</html>").replace(/<\/html>$/,"</body>");
  assert.equal(analyzeSource(input(crossed)).html.h01.structure,false);
  assert.ok(correctness(grade(id,input(crossed)))<1);
  const merged=good.replace('<html lang="id">','<html><html lang="id">');
  assert.equal(analyzeSource(input(merged)).html.h01.language,false);
  assert.equal(indicator(grade(id,input(merged)),"C2").score,.5);
  const outside=good.replace(/<body>[\s\S]*<\/body>/,"<body>  </body>Teks di luar");
  assert.equal(indicator(grade(id,input(outside)),"C4").score,0);
  assert.equal(analyzeSource(input(outside)).html.h01.content,false);
  assert.equal(grade(id,input(good.replaceAll("\n","\r"))).total,100);
 }
});

test("H01: ignore tag-like text, template contents and SVG titles, but detect real attribute duplicates",()=>{
 const id="simpus-h01-1-v3",good=HTML_TASK_CONTRACTS[id].solution.html;
 const content=`<!-- <HTML></html> --><textarea><body></body></textarea>
 <span data-note="> <head> </html>">Teks</span><style>p::after{content:"<html>"}</style>
 <template><title>Contoh</title></template><svg><title>Gambar</title></svg>`;
 const valid=good.replace("<body>",`<body>${content}`).replace("<html ",'<HTML ').replace("</html>","</HTML>");
 assert.equal(grade(id,input(valid)).total,100);
 for(const [part,mutation] of [['lang="id"','lang="id" LANG="en"'],['charset="utf-8"','charset="utf-8" CHARSET="utf-8"'],['<head>','<head id="a" id="b">']]){
  assert.equal(indicator(grade(id,input(good.replace(part,mutation))),"Q1").score,.5);
 }
 const noMeta=good.replace('<meta charset="utf-8">','<meta name="description" content="tes">');
 assert.equal(indicator(grade(id,input(noMeta)),"E2").score,0);
 for(const extra of ['<meta>','</meta>','<meta charset="utf-8">','<meta name="desc" content="1"><meta name="DESC" content="2">']){
  assert.equal(indicator(grade(id,input(good.replace("</head>",extra+"</head>"))),"E2").score,.5);
 }
});

test("HTML: all active tasks have owned KC boundaries, 60:20:20 weights and complete/empty outcomes",()=>{
 assert.equal(entries.length,30);
 for(const kcId of HTML_KC_IDS){
  assert.equal(entries.filter(([,contract])=>contract.kc_id===kcId).length,kcId==="H01"?18:3);
  const definition=HTML_KC_DEFINITIONS[kcId];
  assert.ok(definition.ability.length>0&&definition.boundary.length>0);
  assert.ok(definition.successIndicators.length>0);
  const components=getHtmlComponents(kcId);
  assert.deepEqual(components.map(c=>c.weight),[60,20,20]);
  const indicatorIds=components.flatMap(c=>c.indicators.map(i=>i.id));
  assert.equal(new Set(indicatorIds).size,indicatorIds.length);
 }
 for(const [id,contract] of entries){
  assert.match(id,contract.kc_id==="H01"?/^simpus-h01-(?:[1-9]|1[0-8])-v3$/:/^simpus-h0[2-5]-[1-3]-v2$/);
  assert.deepEqual(task(id).kcs,[{id:contract.kc_id,weight:1}]);
  const complete=grade(id,contract.solution);
  assert.equal(complete.kc_id,contract.kc_id);
  assert.equal(complete.total,100,id);
  assert.ok(complete.components.every(c=>c.indicators.every(i=>i.score===1)),id);
  assert.equal(grade(id,input("")).total,0,`empty ${id}`);
  assert.equal(grade(id,input("<!-- belum dikerjakan -->")).total,0,`comment-only ${id}`);
  assert.equal(grade(id,contract.starter_code).total,0,`unchanged scaffold ${id}`);
 }
});

test("HTML: partial target failures reduce correctness on the owning KC only",()=>{
 const mutations:{id:string;mutate:(html:string)=>string}[]=[
  {id:"simpus-h01-1-v3",mutate:html=>html.replace(/<title>[^<]*<\/title>/,"<title></title>")},
  {id:"simpus-h02-1-v2",mutate:html=>html.replace(/\saria-label="[^"]*"/,"")},
  {id:"simpus-h03-1-v2",mutate:html=>html.replace(/href="[^"]*"/,'href="#tujuan-salah"')},
  {id:"simpus-h04-1-v2",mutate:html=>html.replace('scope="col"','scope="row"')},
  {id:"simpus-h05-1-v2",mutate:html=>html.replace(' min="0"',"")},
 ];
 for(const {id,mutate} of mutations){
  const solution=HTML_TASK_CONTRACTS[id].solution;
  const changed=mutate(solution.html);assert.notEqual(changed,solution.html,`mutant unchanged: ${id}`);
  const result=grade(id,{...solution,html:changed});
  assert.ok(correctness(result)>0&&correctness(result)<1,`${id}: partial target work should be recognized`);
  assert.ok(result.total<100,`${id}: target failure must lower the grade`);
  assert.ok(result.components.every(c=>c.indicators.every(i=>[0,.5,1].includes(i.score))),id);
 }
});

test("H05 v2: labels and document-envelope details are supplied support, not form correctness indicators",()=>{
 const id="simpus-h05-1-v2",solution=HTML_TASK_CONTRACTS[id].solution;
 const changedLabels=solution.html.replace(/\bfor="[^"]*"/g,'for="label-pendukung"');
 assert.notEqual(changedLabels,solution.html,"fixture contains supporting labels");
 const labelResult=grade(id,{...solution,html:changedLabels});
 assert.equal(correctness(labelResult),1);assert.equal(labelResult.total,100,"label support is not a second penalty in H05 quality/efficiency");
 const wrapped=`<!doctype html><html><head><title>Judul pendukung</title></head><body>${solution.html}</body></html>`;
 assert.equal(correctness(grade(id,{...solution,html:wrapped})),1);
 const labelsRemoved=solution.html.replace(/<label\b[^>]*>[\s\S]*?<\/label>/g,"");
 assert.equal(correctness(grade(id,{...solution,html:labelsRemoved})),1);
});

test("H03 v2: supplied heading text and semantic navigation wrappers do not own link/path correctness",()=>{
 const id="simpus-h03-1-v2",solution=HTML_TASK_CONTRACTS[id].solution;
 const changed=solution.html.replace(/<h1>[^<]*<\/h1>/,"<h1>Judul pendukung lain</h1>").replace(/<nav\b[^>]*>/,"<div>").replace("</nav>","</div>");
 assert.notEqual(changed,solution.html);
 assert.equal(correctness(grade(id,{...solution,html:changed})),1);
 const scaffoldOnly=HTML_TASK_CONTRACTS[id].starter_code.html.replace(/<nav>/,"<div>").replace("</nav>","</div>");
 assert.equal(grade(id,input(scaffoldOnly)).total,0,"changing only a supporting wrapper is not target work");
});

test("H01: document structure does not regrade the supplied body widget",()=>{
 const id="simpus-h01-1-v3",solution=HTML_TASK_CONTRACTS[id].solution;
 const changed=solution.html.replace(/(<body\b[^>]*>)[\s\S]*?(<\/body>)/,"$1\n    <p>Konten pendukung halaman</p>\n  $2");
 assert.notEqual(changed,solution.html);
 assert.equal(correctness(grade(id,{...solution,html:changed})),1);
 const wrapper=solution.html.replace(/(<body\b[^>]*>)[\s\S]*?(<\/body>)/,"$1\n    <div><span>Konten pendukung halaman</span></div>\n  $2");
 assert.equal(grade(id,{...solution,html:wrapper}).total,100,"body-widget wrappers are not H01 efficiency criteria");
 const duplicatedMeta=solution.html.replace('<meta charset="utf-8">','<meta charset="utf-8">\n    <meta charset="utf-8">');
 const duplicateResult=grade(id,{...solution,html:duplicatedMeta});
 assert.equal(correctness(duplicateResult),1,"metadata redundancy is separate from document correctness");
 assert.ok(duplicateResult.components.find(c=>c.key==="efficiency")!.score<1);
});

test("H02 v2: supplied input types, constraints and names do not create a second form-grade penalty",()=>{
 const id="simpus-h02-2-v2",solution=HTML_TASK_CONTRACTS[id].solution;
 const changed=solution.html.replace(/name="[^"]*"/g,'name="pendukung" type="number" min="0"').replace('type="submit"','type="button"');
 assert.notEqual(changed,solution.html);assert.equal(grade(id,{...solution,html:changed}).total,100);
});

test("HTML: browser repair cannot replace explicit target structure and equivalent URLs/numbers are accepted",()=>{
 const h01="simpus-h01-1-v3",doc=HTML_TASK_CONTRACTS[h01].solution;
 const repaired=doc.html.replace(/<head\b[^>]*>/,"").replace("</head>","");
 assert.ok(correctness(grade(h01,{...doc,html:repaired}))<1,"implicit head is not evidence of source-level structure skill");
 const h04="simpus-h04-1-v2",table=HTML_TASK_CONTRACTS[h04].solution;
 const implicit=table.html.replace(/<tbody\b[^>]*>/,"").replace("</tbody>","");
 assert.ok(correctness(grade(h04,{...table,html:implicit}))<1,"implicit tbody is not a completed table grouping task");
 const h03="simpus-h03-1-v2",links=HTML_TASK_CONTRACTS[h03].solution;
 const equivalent=links.html.replace(/href="(?![.#])([^"]+)"/,'href="./$1"');
 assert.notEqual(equivalent,links.html);assert.equal(correctness(grade(h03,{...links,html:equivalent})),1);
 const h05="simpus-h05-1-v2",form=HTML_TASK_CONTRACTS[h05].solution;
 const numeric=form.html.replace('min="0"','min="0.0"').replace('step="1"','step="1.0"');
 assert.notEqual(numeric,form.html);assert.equal(correctness(grade(h05,{...form,html:numeric})),1);
});

test("HTML: configured weights affect the task total without changing indicator evidence",()=>{
 const id="simpus-h05-1-v2",solution=HTML_TASK_CONTRACTS[id].solution;
 const partial={...solution,html:solution.html.replace(' min="0"',"")};
 const baseline=grade(id,partial);
 const custom=gradeHtml(task(id),partial,{...defaultHtmlRubric("H05"),version:"weights-fixture",weights:{correctness:80,efficiency:10,quality:10}})!;
 assert.equal(custom.version,"weights-fixture");
 assert.deepEqual(custom.components.map(c=>c.weight),[80,10,10]);
 assert.deepEqual(custom.components.map(c=>c.indicators),baseline.components.map(c=>c.indicators));
 const expected=Math.round(custom.components.reduce((sum,c)=>sum+c.score*c.weight,0)*100)/100;
 assert.equal(custom.total,expected);
 assert.notEqual(custom.total,baseline.total);
});

test("HTML: mismatched instructions, multi-KC tasks and unsupported IDs do not inherit a rubric silently",()=>{
 const id="simpus-h05-1-v2",exercise=task(id),solution=HTML_TASK_CONTRACTS[id].solution;
 assert.equal(gradeHtml({...exercise,instructions:exercise.instructions+" Tambahkan kontrol lain."},solution),null);
 assert.equal(gradeHtml({...exercise,kcs:[{id:"H05",weight:.5},{id:"H02",weight:.5}]},solution),null);
 assert.equal(gradeHtml({...exercise,id:"custom-html"},solution),null);
});
