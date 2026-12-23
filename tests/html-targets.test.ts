import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeHtml } from "../src/lib/assessment/grade-html";
import { htmlExercises, htmlSolutions } from "../src/lib/assessment/html-exercises";
import type { CodeAssessment } from "../src/lib/types";

function exercise(kc: number, n = 1) {
  const ex = htmlExercises.find(e=>e.id==="simpus-h0"+kc+"-"+n+"-v2")!;
  const good = htmlSolutions[ex.id].html;
  function grade(edit: string | ((html:string)=>string)) {
    const html = typeof edit==="string" ? edit : edit(good);
    if (typeof edit!=="string") assert.notEqual(html,good,ex.id+" mutation failed");
    const result = gradeHtml(ex,{html,js:"",css:""})!;
    assert.equal(result.criteria_version,"h0"+kc+"-criteria-v3");
    return result;
  }
  return {grade,good,starter:ex.starter_code.html};
}
const indicator = (result: CodeAssessment,id:string) => result.components.flatMap(c=>c.indicators).find(i=>i.id===id)!;
const score = (result: CodeAssessment,id:string) => indicator(result,id).score;
const correct = (result: CodeAssessment) => result.components.find(c=>c.key==="correctness")!.score;

test("H02–H05: empty, scaffold-only and partial submissions cannot earn full efficiency or quality",()=>{
  const partial = [
    '<main></main>','<a href="buku/list.html">Buku</a>', '<table id="daftar"></table>', '<form method="post"></form>',
  ];
  for (const [i,answer] of partial.entries()) {
    const kc = i+2;
    for (const n of [1,2,3]) {
      const {grade,starter,good}=exercise(kc,n);
      const complete=grade(good);
      assert.equal(complete.total,100);
      assert.ok(complete.components.every(c=>c.indicators.every(i=>i.checks.length>0)));
      assert.equal(grade("<!-- "+starter.replaceAll("--","")+" -->").total,0);
      assert.equal(grade(starter.replace(/\n/g,"\n  ")+"<!-- <form><a>tes</a> -->").total,0);
      const support = good + '\n<!-- <form><input></form><table><main></a> -->\n<textarea-placeholder data-test="<table><a><main><form>"></textarea-placeholder>';
      assert.equal(grade(support).total,100);
    }
    const a=exercise(kc).grade(answer);
    assert.ok(correct(a)<1);
    assert.ok(a.components[1].points<20 && a.components[2].points<20);
  }
  const stock=exercise(5);
  assert.equal(stock.grade(stock.starter.replace('name="stok"','')).total,0);
  assert.equal(stock.grade(stock.starter.replace(/<label.*<\/label>/g,"")).total,0);
  assert.equal(exercise(3).grade("<a></a>").total,0);
});

test("H02: verify landmark counts, heading order, navigation names and unique section IDs",()=>{
  const {grade}=exercise(2);
  for(const result of [
    grade(h=>h+"<main></main>"),grade(h=>h.replace("</nav>","")),grade(h=>h.replace("<footer>","<footer><footer>")),
    grade(h=>h.replace("<section>","<section><section></section>")),
  ]){
    assert.ok(correct(result)<1);
    assert.ok(score(result,"E1")<1);
  }
  assert.equal(score(grade(h=>h.replace('aria-label="Navigasi utama"','aria-label=""')),"C3"),0);
  assert.equal(score(grade(h=>h.replace('<h1>SIMPUS-Mini</h1>','').replace('</main>','<h1>SIMPUS-Mini</h1></main>')),"C2"),.5);
  const catalog=exercise(2,3);
  const doubled=catalog.grade(h=>h.replace('<nav ','<nav id="buku" '));
  assert.ok(score(doubled,"C1")<1);
  assert.ok(score(catalog.grade(h=>h.replace('id="buku"','id=buku')),"Q1")<1);
});

test("H02: label wrapping, conflicting for, repeated IDs and help references",()=>{
  const {grade}=exercise(2,2);
  const wrapped=grade(h=>h.replace('<label for="nama">Nama</label>\n  <input id="nama" name="nama">','<label>Nama\n    <input name="nama">\n  </label>'));
  assert.equal(correct(wrapped),1);
  for (const result of [
    grade(h=>h.replace('for="nama"','for="no_anggota"')),
    grade(h=>h.replace('id="nama"','id="no_anggota"')),
    grade(h=>h.replace('<label for="nama">','<label for="nama">Duplikat</label><label for="nama">')),
  ]) {
    assert.ok(score(result,"C2")<1);
    assert.ok(score(result,"E1")<1);
  }
  const doubleHelp=grade(h=>h+'<p id="bantuan">Salinan</p>');
  assert.equal(score(doubleHelp,"C3"),.5);
  assert.equal(score(doubleHelp,"E1"),.5);
  assert.ok(score(grade(h=>h.replace("Simpan anggota",".....")),"C3")<1);
  assert.ok(score(grade(h=>h.replace("Contoh A001","")),"C3")<1);
});

test("H03: a repeated, empty, nonportable or wrong path cannot pass",()=>{
  const {grade}=exercise(3);
  const extra=grade(h=>h+"<a></a>");
  assert.ok(correct(extra)<1);
  assert.equal(score(extra,"E1"),.5);
  for (const href of ["","/simpus/buku/list.html","//fixture.invalid/simpus/buku/list.html","buku\\list.html","https://fixture.invalid/simpus/buku/list.html","#fragmen"]) {
    assert.equal(score(grade(h=>h.replace("buku/list.html",href)),"C2"),.5,href);
  }
  const duplicate=grade(h=>h.replace("anggota/list.html","./buku/list.html"));
  assert.equal(score(duplicate,"C3"),.5);
  assert.equal(score(duplicate,"E1"),.5);
  const swap=grade(h=>h.replace(">Buku<",">TEMP<").replace(">Anggota<",">Buku<").replace(">TEMP<",">Anggota<"));
  assert.equal(score(swap,"C3"),0);
  assert.equal(score(grade(h=>h.replace("</a>","")),"C1"),.5);
  assert.equal(score(grade(h=>h.replace('<a href','<a data-info=" href=abc " href')),"Q1"),1);
  assert.equal(score(grade(h=>h.replace('<a href','<a href="buku/list.html" HREF')),"Q1"),.5);
  assert.equal(score(grade(h=>h.replace('href="buku/list.html"','href=buku/list.html')),"Q1"),.5);
  assert.equal(score(grade(h=>h.replace('<a ','<span><a ').replace('</a>','</a></span>')),"E2"),.5);
});

test("H04: source-only tbody, row geometry, duplicates and precise cell feedback",()=>{
  const {grade}=exercise(4);
  const wrong=grade(h=>h.replace("<td>2</td>","<td>20</td>"));
  assert.equal(score(wrong,"C3"),.5);
  assert.ok(indicator(wrong,"C3").checks.some(c=>!c.passed && c.description.includes("Baris 1, kolom Stok") && c.description.includes("20")));
  for(const result of [
    grade(h=>h.replace("<tbody>","").replace("</tbody>","")),
    grade(h=>h+"<table></table>"),
    grade(h=>h.replace("<tr>","<tr></tr><tr>")),
    grade(h=>h.replace("<td>2</td>","<td>2</td><td>3</td>")),
    grade(h=>h.replace("</table>","</table></table>")),
  ]){
    assert.ok(correct(result)<1);
    assert.ok(score(result,"E1")<1);
  }
  const repeated=grade(h=>h.replace("CSS Praktis","HTML Dasar").replace("<td>0</td>","<td>2</td>"));
  assert.ok(score(repeated,"E1")<1);
  assert.equal(score(grade(h=>h.replace("<td>2","<td colspan=\"2\">2")),"C3"),.5);
  assert.equal(score(grade(h=>h.replace('scope="col"','scope="row"')),"C4"),.5);
  assert.equal(score(grade(h=>h.replace('scope="col"','scope="col" scope="row"')),"Q1"),.5);
  assert.equal(grade(h=>h.replaceAll("</td>","").replaceAll("</th>","")).total,100,"optional cell closers are valid");
});

test("H05: count ignored form tags, check ownership, disabled controls, and real validation",()=>{
  const {grade}=exercise(5);
  for(const result of [
    grade(h=>h.replace('<label for="judul">','<form><label for="judul">')),
    grade(h=>h+"</form>"),
    grade(h=>h.replace("<button",'<input name="stok"><button')),
    grade(h=>h.replace("<button",'</input><button')),
    grade(h=>h.replace("</form>",'<button type="submit">Lagi</button></form>')),
  ]) {
    assert.ok(correct(result)<1);
    assert.ok(score(result,"E1")<1);
  }
  for(const attribute of ['form="lain"','disabled','readonly']) {
    const result=grade(h=>h.replace('name="stok"','name="stok" '+attribute));
    assert.ok(score(result,"C2")<1 && score(result,"C3")<1);
  }
  assert.equal(score(grade(h=>h.replace('<button','<button disabled')),"C1"),.5);
  assert.equal(score(grade(h=>h.replace('<form ','<form novalidate ')),"C3"),.5);
  assert.equal(score(grade(h=>h.replace('required','required="false"')),"C3"),.5);
  assert.equal(score(grade(h=>h.replace('min="0"','min=""')),"C4"),.5);
  assert.equal(score(grade(h=>h.replace('required','required REQUIRED')),"Q1"),.5);
  const member=exercise(5,2);
  assert.ok(score(member.grade(h=>h.replace('maxlength="20"','maxlength="20.0"')),"C4")<1);
  assert.ok(score(member.grade(h=>h.replace('type="text"','type="number"')),"C2")<1);
  const year=exercise(5,3);
  for(const result of [
    year.grade(h=>h.replace('value="Web"','value="Umum"')),
    year.grade(h=>h.replace('</select>','<option value="Extra">Extra</option></select>')),
  ]){
    assert.equal(score(result,"C4"),.5);
    assert.ok(score(result,"E1")<1);
  }
  assert.equal(score(year.grade(h=>h.replace('value="Web"','value="Web" disabled')),"C4"),.5);
  assert.equal(year.grade(h=>h.replaceAll("</option>","")).total,100);
});
