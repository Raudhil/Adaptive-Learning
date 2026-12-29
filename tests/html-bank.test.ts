import {test} from "node:test";
import assert from "node:assert/strict";
import {existsSync} from "node:fs";
import {gradeHtml} from "../src/lib/assessment/grade-html";
import {htmlExercises,htmlSolutions} from "../src/lib/assessment/html-exercises";
import {HTML_TASK_CONTRACTS} from "../src/lib/assessment/html-rubrics";
import {analyzeSource} from "../src/lib/sandbox/source";
import {exerciseSchema} from "../src/lib/validation";
import type {Exercise} from "../src/lib/types";
import {equivalents,mistakesFor,styles} from "../scripts/html-mistakes";

// The DOM tests of these exercises run in Chrome with "npm run test:grading".
const banks=["H02","H03","H04","H05"].map(kc=>({kc,tasks:htmlExercises.filter(e=>e.kcs[0].id===kc)}));
const written=banks.flatMap(b=>b.tasks).filter(e=>!e.analysis);
const grade=(ex:Exercise,html:string)=>gradeHtml(ex,{html,css:"",js:""})!;
const score=(ex:Exercise,html:string,id:string)=>grade(ex,html).components.flatMap(c=>c.indicators).find(i=>i.id===id)!.score;

test("H02-H05 each have eighteen distinct exercises with three levels, six activities, hints and sources",()=>{
  for(const {kc,tasks} of banks){
    assert.equal(tasks.length,18);
    assert.equal(new Set(tasks.map(t=>t.title)).size,18);
    for(const difficulty of [.3,.5,.7]){
      assert.deepEqual(tasks.filter(t=>t.difficulty===difficulty).map(t=>t.activity_type).sort(),
        ["analysis","completion","debugging","from_scratch","modification","restructuring"],kc+" "+difficulty);
    }
    for(const ex of tasks){
      const task=HTML_TASK_CONTRACTS[ex.id], n=Number(ex.id.split("-")[2]);
      exerciseSchema.parse(ex);
      assert.deepEqual(ex.kcs,[{id:kc,weight:1}]);
      assert.equal(ex.hints.length,3);
      const markup=ex.starter_code.html.replace(/<!--.*?-->/g,"");
      assert.equal(markup==="",ex.activity_type==="from_scratch"||ex.activity_type==="analysis",ex.id);
      if(n>3)assert.ok(task.sources?.length&&task.sources.every(path=>path.startsWith("KC/")&&existsSync(path)),ex.id);
    }
  }
});

test("H02-H05 accept the reference and equivalent spellings, and reject unchanged work",()=>{
  const costly=new Set<string>();
  for(const ex of written){
    const solution=htmlSolutions[ex.id].html, starter=ex.starter_code.html;
    assert.ok(ex.hints[2].endsWith(solution),ex.id);
    assert.equal(grade(ex,solution).total,100,ex.id);
    for(const html of ["",starter,"<!-- Catatan -->\n"+starter.replaceAll("  ","    "),"<!-- "+solution+" -->"])assert.equal(grade(ex,html).total,0,ex.id);
    for(const {note,edit} of equivalents)assert.equal(grade(ex,edit(solution)).total,100,ex.id+" "+note);
    assert.equal(grade(ex,equivalents.reduce((html,e)=>e.edit(html),solution)).total,100,ex.id+" combined");
    for(const {note,edit} of styles){
      const result=grade(ex,edit(solution));
      assert.equal(result.components[0].score,1,ex.id+" "+note);
      if(result.total<100)costly.add(ex.kcs[0].id+" "+note);
    }
  }
  // Supporting attributes are not graded, so a style may cost nothing in one exercise, but never in a whole KC.
  for(const {kc} of banks)for(const {note} of styles.slice(1))assert.ok(costly.has(kc+" "+note),kc+" "+note);
});

test("H02-H05 lower the indicator that a mistake targets and keep every step at 0, 0.5 or 1",()=>{
  for(const ex of written){
    const solution=htmlSolutions[ex.id].html, mistakes=mistakesFor(HTML_TASK_CONTRACTS[ex.id]);
    const correctness=grade(ex,solution).components[0].indicators.map(i=>i.id);
    assert.deepEqual(Array.from(new Set(mistakes.map(m=>m.indicator))).sort(),correctness,ex.id+" covers every indicator");
    for(const {indicator,note,edit} of mistakes){
      const changed=edit(solution), result=grade(ex,changed);
      assert.notEqual(changed,solution,ex.id+" "+note);
      assert.ok(score(ex,changed,indicator)<1,ex.id+" "+note);
      assert.ok(result.components[0].score<1&&result.total<100,ex.id+" "+note);
      assert.ok(result.components.every(c=>c.indicators.every(i=>[0,.5,1].includes(i.score)&&i.checks.length>0)),ex.id+" "+note);
    }
  }
});

test("H02-H05 analysis exercises give equal credit per question and require every answer",()=>{
  for(const ex of banks.flatMap(b=>b.tasks).filter(e=>e.analysis)){
    const key=htmlSolutions[ex.id].html, count=ex.analysis!.questions.length;
    assert.equal(count,ex.kcs[0].id<"H04"?3:4);
    assert.equal(ex.tests.length,count);
    assert.equal(JSON.stringify(ex).includes(HTML_TASK_CONTRACTS[ex.id].explanations![0]),false,"explanations stay on the server");
    // Runs only the test expressions of this repository on one letter per question.
    const passed=(answer:string)=>ex.tests.filter(t=>new Function("sourceFacts",`return (${t.script})`)(analyzeSource({html:answer,css:"",js:""}))===true).length;
    assert.equal(grade(ex,key).total,100);
    assert.equal(passed(key),count);
    for(const answer of ["",key.slice(1),key+"A",key.toLowerCase(),"D".repeat(count)])assert.equal(grade(ex,answer).total,0,ex.id+" "+answer);
    for(let i=0;i<count;i++){
      const wrong=key.slice(0,i)+(key[i]==="A"?"B":"A")+key.slice(i+1), result=grade(ex,wrong);
      assert.equal(result.total,Math.round((count-1)/count*10000)/100);
      assert.equal(result.components[0].indicators[i].score,0);
      assert.equal(passed(wrong),count-1);
    }
  }
});

test("Label and control relations count for H02 only, input rules for H05 only",()=>{
  const labels=written.filter(e=>HTML_TASK_CONTRACTS[e.id].kind==="labels"), forms=written.filter(e=>e.kcs[0].id==="H05");
  assert.ok(labels.length>=6&&forms.length===15);
  for(const ex of labels){
    const html=htmlSolutions[ex.id].html, changed=html.replaceAll('type="text"','type="number" min="1" required').replace('type="submit"','type="button"');
    assert.notEqual(changed,html);
    assert.equal(grade(ex,changed).total,100,ex.id);
    assert.ok(score(ex,html.replace(/for="[^"]*"/,'for="lain"'),"C2")<1,ex.id);
  }
  for(const ex of forms){
    const html=htmlSolutions[ex.id].html, changed=html.replace(/for="[^"]*"/g,'for="lain"');
    assert.notEqual(changed,html);
    assert.equal(grade(ex,changed).total,100,ex.id);
  }
});
