import {test} from "node:test";
import assert from "node:assert/strict";
import {htmlExercises,htmlSolutions} from "../src/lib/assessment/html-exercises";
import {HTML_TASK_CONTRACTS} from "../src/lib/assessment/html-rubrics";
import {gradeHtml} from "../src/lib/assessment/grade-html";
import {analyzeSource} from "../src/lib/sandbox/source";
import {exerciseSchema} from "../src/lib/validation";
import type {Exercise} from "../src/lib/types";

const tasks=htmlExercises.filter(e=>e.kcs[0].id==="H01");
function verify(ex:Exercise,html:string,expected:boolean) {
  const code={html,css:"",js:""};
  const result=gradeHtml(ex,code)!;
  const source=analyzeSource(code);
  // Only execute the repository's trusted test expressions, never the submitted HTML.
  const passed=ex.tests.map(t=>new Function("sourceFacts",`return (${t.script})`)(source)===true);
  assert.equal(passed.every(Boolean),expected,ex.id+" browser\n"+html);
  assert.equal(result.components[0].score===1,expected,ex.id+" server\n"+html);
  return result;
}

test("H01 has nine distinct, gradable exercises with three levels, hints and versioned checks",()=>{
  assert.deepEqual(tasks.map(t=>t.difficulty),[.3,.3,.3,.5,.5,.5,.7,.7,.7]);
  assert.equal(new Set(tasks.map(t=>t.title)).size,9);
  assert.equal(new Set(tasks.map(t=>t.starter_code.html)).size,9);
  for (const ex of tasks) {
    exerciseSchema.parse(ex);
    const {expected}=HTML_TASK_CONTRACTS[ex.id];
    assert.deepEqual(ex.kcs,[{id:"H01",weight:1}]);
    assert.equal(ex.hints.length,3);
    assert.ok(ex.instructions.includes(expected.title!));
    assert.equal(verify(ex,ex.starter_code.html,false).total,0);
    assert.equal(verify(ex,"<!-- Catatan -->\n"+ex.starter_code.html.replaceAll("  ","    "),false).total,0);
    const html=htmlSolutions[ex.id].html;
    assert.ok(ex.hints[2].endsWith(html));
    const result=verify(ex,html,true);
    assert.equal(result.total,100);
    const keys=result.components.flatMap(c=>c.indicators.flatMap(i=>i.checks.map(check=>check.key)));
    assert.ok(keys.every(Boolean));
    assert.equal(new Set(keys).size,keys.length);
    verify(ex,html.replace(expected.title!,"Salah halaman"),false);
    verify(ex,html.replace("<head>","<head><script></script>"),false);
    verify(ex,html.replace("</body>","</body>Teks keluar"),false);
    for(const text of expected.requiredText??[]){
      assert.ok(ex.instructions.includes(text));
      verify(ex,html.replace(text,"<!-- "+text+" -->"),false);
    }
  }
});

test("H01 checks the requested head metadata without dictating attribute order, tag case or body wrappers",()=>{
  for (const ex of tasks) {
    const {expected}=HTML_TASK_CONTRACTS[ex.id];
    const html=htmlSolutions[ex.id].html;
    if (expected.viewport) {
      verify(ex,html.replace("device-width","1024"),false);
      verify(ex,html.replace("initial-scale=1","initial-scale=3"),false);
      verify(ex,html.replace("initial-scale=1","initial-scale=1, width=600"),false);
      verify(ex,html.replace('name="viewport" content="width=device-width, initial-scale=1"',`content='initial-scale = 1.0, width=device-width' name='VIEWPORT'`),true);
    }
    if(expected.description){
      verify(ex,html.replace(expected.description,"Autre page"),false);
      const tag=html.match(/<meta name="description".*?>/)![0];
      verify(ex,html.replace(tag,"").replace("<body>","<body>"+tag),false);
      verify(ex,html.replace(tag,tag+tag),false);
    }
    verify(ex,html.replaceAll("<p>","<div>").replaceAll("</p>","</div>").replace("Café","Caf&eacute;"),true);
  }
});
