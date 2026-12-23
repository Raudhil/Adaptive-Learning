import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeH05 } from "../src/lib/assessment/grade-h05";
import { H05_COMPONENTS,H05_RUBRIC_VERSION } from "../src/lib/assessment/h05-rubric";
import { curriculumExercises as seedExercises } from "../src/lib/curriculum-exercises";
import type { Code,CodeAssessment } from "../src/lib/types";

const exercise=seedExercises.find(e=>e.id==="simpus-h05-1-v1")!;
const stock=`<form id="buku" method="post" action="proses_tambah.php">
  <label for="judul">Judul</label>
  <input id="judul" name="judul" required>
  <label for="stok">Stok</label>
  <input id="stok" name="stok" type="number" min="0" step="1" required>
  <button type="submit">Simpan</button>
</form>`;
const code=(html:string):Code=>({html,css:"",js:"// HTML tanpa logika JavaScript"});
const grade=(html:string)=>gradeH05(exercise,code(html))!;
const indicator=(result:CodeAssessment,id:string)=>result.components.flatMap(c=>c.indicators).find(i=>i.id===id)!.score;

test("H05: explicit 60:20:20 weights, all three task contracts and manual total",()=>{
 assert.deepEqual(H05_COMPONENTS.map(c=>c.weight),[60,20,20]);
 const result=grade(stock);
 assert.equal(result.version,H05_RUBRIC_VERSION);
 assert.equal(result.total,100);
 assert.deepEqual(result.components.map(c=>c.points),[60,20,20]);
 assert.ok(result.components.every(c=>c.indicators.every(i=>i.score===1)));
 assert.equal(grade(stock.replace('min="0"','min="0.0"').replace('step="1"','step="1.0"')).total,100,"equivalent numeric HTML attributes are accepted");
 assert.equal(indicator(grade(stock.replace('min="0"','min="0x0"')),"C3"),.5,"non-HTML numeric syntax is rejected");
 const identity=`<form>
  <label for="nama">Nama</label>
  <input id="nama" name="nama" required>
  <label for="no">Nomor</label>
  <input id="no" name="no_anggota" type="text" required maxlength="20">
  <button type="submit">Simpan</button>
</form>`;
 const year=`<form>
  <label for="tahun">Tahun</label>
  <input id="tahun" name="tahun" type="number" required min="1900" max="2026" step="1">
  <label for="kategori">Kategori</label>
  <select id="kategori" name="kategori" required>
    <option value="">Pilih</option>
    <option value="Web">Web</option>
    <option value="Umum">Umum</option>
  </select>
</form>`;
 for(const [id,html] of [["simpus-h05-2-v1",identity],["simpus-h05-3-v1",year]]){
  assert.equal(gradeH05(seedExercises.find(e=>e.id===id)!,code(html))?.total,100,id);
 }
});

test("H05: partial and absent constraints use exactly 0.5 and 0",()=>{
 const partial=grade(stock.replace(' min="0"',""));
 assert.equal(indicator(partial,"C3"),.5);
 assert.equal(partial.total,92.5); // mean(1,1,.5,1)*60 + 20 + 20
 const absent=grade(stock.replaceAll(" required","").replace(' min="0"',"").replace(' step="1"',""));
 assert.equal(indicator(absent,"C3"),0);
 assert.equal(absent.total,85);
 assert.equal(indicator(grade(stock.replace('id="buku"','id="lain"')),"C1"),.5);
});

test("H05: label association is checked against actual controls; disabled fields fail correctness",()=>{
 const half=stock.replace('  <label for="stok">Stok</label>\n',"");
 assert.equal(indicator(grade(half),"C4"),.5);
 assert.equal(indicator(grade(half.replace('  <label for="judul">Judul</label>\n',"")),"C4"),0);
 assert.equal(indicator(grade(stock.replace('name="stok"','name="stok" disabled')),"C2"),.5);
 assert.equal(indicator(grade(stock.replace('name="stok"','name="stok" form="tidak-ada"')),"C2"),.5);
});

test("H05: duplicate fields and redundant wrappers affect efficiency with independent evidence",()=>{
 const duplicate=stock.replace('  <button', '  <input id="cadangan" name="judul">\n  <button');
 assert.equal(indicator(grade(duplicate),"E1"),.5);
 assert.equal(grade(duplicate).total,95);
 const empty=stock.replace('  <button','  <div></div>\n  <button');
 assert.equal(indicator(grade(empty),"E2"),.5);
 const both=empty.replace('  <button','  <div>\n    <span class="keterangan"></span>\n  </div>\n  <button');
 assert.equal(indicator(grade(both),"E2"),0);
 assert.equal(indicator(grade(stock.replace('  <button','  <div class="layout"></div>\n  <button')),"E2"),1);
});

test("H05: format has 1/.5/0 bands without changing correctness or requiring document boilerplate",()=>{
 const flat=grade(stock.replace(/^  /gm,""));
 assert.equal(indicator(flat,"Q2"),.5);assert.equal(flat.total,95);
 const minified=grade(stock.replace(/\n\s*/g,""));
 assert.equal(indicator(minified,"Q2"),0);assert.equal(minified.total,90);
 assert.equal(minified.components[0].score,1);
 assert.equal(indicator(grade(stock),"Q1"),1,"form fragment does not require doctype");
 assert.equal(indicator(grade(stock.replace("</form>","")),"Q1"),.5,"parser repair does not conceal an unclosed form");
});

test("H05: empty or irrelevant work gets zero and source is never executed",()=>{
 for(const html of ["","<h1>Judul</h1>","<form></form>","<form><input name=tidak-diminta></form>","<form><button name=judul>Judul</button></form>"]){
  const result=grade(html);assert.equal(result.total,0);
  assert.ok(result.components.every(c=>c.indicators.every(i=>i.score===0)));
 }
 assert.doesNotThrow(()=>gradeH05(exercise,{...code(stock),js:"throw new Error('kode tidak boleh dieksekusi');"}));
 assert.equal(indicator(gradeH05(exercise,{...code(stock),js:"while(true){}"})!,"C1"),.5);
});

test("H05: rubric is versioned and cannot be silently reused on other KCs or edited instructions",()=>{
 assert.equal(gradeH05(seedExercises[0],code(stock)),null);
 assert.equal(gradeH05({...exercise,id:"custom-h05"},code(stock)),null);
 assert.equal(gradeH05({...exercise,instructions:exercise.instructions+" Tambahkan field baru."},code(stock)),null);
 for(const html of [stock,stock.replace(' min="0"',""),""]){
  assert.ok(grade(html).components.every(c=>c.indicators.every(i=>[0,.5,1].includes(i.score))));
 }
});

test("H05: saved component weights change task grades without mutating defaults",()=>{
 const minified=code(stock.replace(/\n\s*/g,""));
 const changed=gradeH05(exercise,minified,{version:"weights-fixture",criteria_version:H05_RUBRIC_VERSION,weights:{correctness:80,efficiency:10,quality:10}})!;
 assert.equal(changed.total,95);assert.equal(changed.version,"weights-fixture");
 assert.deepEqual(changed.components.map(c=>c.weight),[80,10,10]);
 assert.equal(gradeH05(exercise,minified)?.total,90);
 assert.deepEqual(H05_COMPONENTS.map(c=>c.weight),[60,20,20]);
 const fractional=gradeH05(exercise,code(stock),{version:"fractional-fixture",criteria_version:H05_RUBRIC_VERSION,weights:{correctness:33.333,efficiency:33.333,quality:33.334}})!;
 assert.equal(fractional.total,100,"total uses unrounded contributions");
});
