import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { mkdir,writeFile } from "node:fs/promises";
import { pretestQuestions } from "../src/lib/pretest-data";
import { seedExercises as curriculumExercises,seedSolutions as curriculumSolutions } from "../src/lib/seed-data";
import { ACTIVE_MODULES,PRETEST_MODULES } from "../src/lib/curriculum";
import { HTML_KC_IDS,getHtmlComponents } from "../src/lib/assessment/html-rubrics";
/** Only call with synthetic users on the smoke-test database. */
export async function verifyUI(origin:string,cookie:string,reachKC:(kc:string)=>Promise<string>){
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const context=await browser.newContext(),split=cookie.indexOf("=");
  await context.addCookies([{name:cookie.slice(0,split),value:cookie.slice(split+1),url:origin,httpOnly:true,sameSite:"Lax"}]);
  await context.route("**/favicon.ico",route=>route.fulfill({status:204,body:""}));
  const page=await context.newPage(),errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(origin+"/pretest");
  for(const module of PRETEST_MODULES){
   await page.getByRole("heading",{name:module,exact:true}).waitFor();
   for(const q of pretestQuestions.filter(q=>q.module===module))await page.getByRole("group",{name:q.question,exact:true}).getByRole("radio").nth((q.answer+1)%q.options.length).check();
   await page.getByRole("button",{name:"Lanjut",exact:false}).click();
  }
  await page.getByRole("button",{name:"Simpan asesmen",exact:false}).click();
  await page.waitForURL("**/dashboard");
  await page.getByRole("heading",{name:"Peta penguasaan konsep"}).waitFor();
  assert.equal(await page.locator(".kc-row",{hasText:"Siap dipelajari"}).count(),1);
  assert.equal(await page.locator(".kc-row",{hasText:"Terkunci"}).count(),4);
  await page.goto(origin+"/learn");
  await page.getByText("5 konsep", {exact:false}).waitFor();
  for(const module of ["CSS","JavaScript","React"])assert.equal(await page.getByRole("heading",{name:module,exact:true}).count(),0);
  assert.equal(await page.locator('a[href^="/learn/"]').count(),5);
  await mkdir("output/validation",{recursive:true});
  await page.screenshot({path:"output/validation/html-scope-learn.png",fullPage:true});
  for(const kcId of ["H01","H02","H03","H04","H05"]){
   await page.goto(origin+"/learn/"+kcId);
   await page.getByRole("heading",{name:"Uji Pemahaman",exact:true}).waitFor();
   assert.equal(await page.locator("h1").count(),1);
   assert.equal(await page.locator(".card.material").count(),0);
   assert.equal(await page.getByText(/Bobot kepentingan|Prasyarat:|Kesulitan/).count(),0);
   assert.equal(await page.locator('a[href^="/exercise/"]').count(),0);
   assert.equal(await page.getByRole("button",{name:"Kerjakan latihan",exact:true}).count(),1);
   if(kcId==="H01"){
    await page.screenshot({path:"output/validation/h01-bank.png",fullPage:true});
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    await page.screenshot({path:"output/validation/h01-bank-mobile.png",fullPage:true});
    await page.setViewportSize({width:1280,height:720});
   }
   assert.equal(await page.getByRole("heading",{name:"Rubrik H05",exact:true}).count(),0);
  }
  assert.equal(await page.locator(".kc-rubric").count(),0);
  await page.screenshot({path:"output/validation/h05-kc-overview.png",fullPage:true});
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  await page.screenshot({path:"output/validation/h05-kc-overview-mobile.png",fullPage:true});
  await page.setViewportSize({width:1280,height:720});
  const editor=page.locator(".cm-content[contenteditable=true]");
  await page.goto(origin+"/exercise/simpus-h01-9-v3");
  await page.waitForURL("**/learn/H01");
  async function start(kc:string,exerciseId:string){
   if(kc!=="H01")assert.equal(await reachKC(kc),exerciseId);
   await page.goto(origin+"/learn/"+kc);
   await page.getByRole("button",{name:"Kerjakan latihan",exact:true}).click();
   await page.waitForURL("**/exercise/"+exerciseId+"?rec=*",{timeout:10000});
   await editor.waitFor();
   const task=curriculumExercises.find(e=>e.id===exerciseId)!;
   assert.equal(await page.locator(".instruction .prose").textContent(),task.instructions);
   if(kc==="H01")await page.screenshot({path:"output/validation/h01-start.png",fullPage:true});
  }
  async function verifyFeedback(kc:string,html:string,total:string,issue:string){
   await editor.fill(html);
   await page.getByRole("button",{name:"Jalankan tes & kirim",exact:false}).click();
   await page.getByRole("heading",{name:`Nilai evaluasi ${kc}: ${total} / 100`,exact:true}).waitFor({timeout:15000});
   assert.equal(await page.locator(".source-result .error-text").count(),1);
   assert.ok((await page.locator(".assessment-feedback").innerText()).includes(issue));
   await page.locator(".code-assessment").screenshot({path:`output/validation/${kc.toLowerCase()}-feedback.png`});
   await page.locator(".code-assessment summary").click();
   await page.locator(".rubric-indicator small").first().waitFor();
   assert.ok((await page.locator(".rubric-indicator small").first().innerText()).includes("poin"));
  }
  for(const kcId of HTML_KC_IDS.slice(0,4)){
   const ex=curriculumExercises.find(e=>e.kcs[0].id===kcId)!;
   await start(kcId,ex.id);
   await editor.waitFor();await editor.fill(curriculumSolutions[ex.id].html);
   await page.getByRole("button",{name:"Jalankan tes & kirim",exact:false}).click();
   await page.getByRole("heading",{name:"Seluruh tes lulus",exact:true}).waitFor({timeout:15000});
   await page.getByRole("heading",{name:`Nilai evaluasi ${kcId}: 100 / 100`,exact:true}).waitFor();
   await page.getByText("Rincian indikator (1 · 0,5 · 0)",{exact:true}).click();
   assert.equal(await page.locator(".rubric-indicator").count(),getHtmlComponents(kcId).reduce((n,c)=>n+c.indicators.length,0));
   await page.screenshot({path:`output/validation/${kcId.toLowerCase()}-weighted-assessment.png`,fullPage:true});
   if(kcId==="H01"){
    const duplicate=curriculumSolutions[ex.id].html.replace('<html lang="id">','<html lang="id">\n<html>')+'\n</html>';
    await editor.fill(duplicate);
    await page.getByRole("button",{name:"Jalankan tes & kirim",exact:false}).click();
    await page.getByRole("heading",{name:"Nilai evaluasi H01: 87,5 / 100",exact:true}).waitFor({timeout:15000});
    const structure=page.locator(".test-row").filter({hasText:"Kerangka eksplisit dan lengkap"});
    assert.equal(await structure.locator(".error-text").count(),1);
    await editor.fill("<html>\n<html>\n<head>\n  <title>Makanan</title>\n</head>\n<body>\n<p>SIMPUS-Mini: konten halaman yang sudah disediakan.</p>\n</body>\n</html>\n</html>");
    await page.getByRole("button",{name:"Jalankan tes & kirim",exact:false}).click();
    await page.getByRole("heading",{name:"Nilai evaluasi H01: 32,5 / 100",exact:true}).waitFor({timeout:15000});
    assert.match(await page.locator(".assessment-feedback").innerText(),/2 pembuka dan 2 penutup/);
    assert.match(await page.locator(".code-assessment tbody").innerText(),/\(0,5 \+ 0\) ÷ 2 × 20/);
    await page.locator(".code-assessment").screenshot({path:"output/validation/h01-duplicate-source.png"});
   }
   const html=curriculumSolutions[ex.id].html;
   if(kcId==="H02")await verifyFeedback(kcId,html+"\n<main></main>","85","<main> perlu 1, ditemukan 2");
   if(kcId==="H03")await verifyFeedback(kcId,html.replace("anggota/list.html","./buku/list.html"),"85","tujuan yang tidak berulang");
   if(kcId==="H04")await verifyFeedback(kcId,html.replace("<td>2</td>","<td>20</td>"),"92,5","Baris 1, kolom Stok");
  }
  const h05=curriculumExercises.find(e=>e.id==="simpus-h05-1-v2")!;
  await start("H05",h05.id);
  assert.equal(await page.locator(".rubric-guide").count(),0,"rubric instructions belong in lecturer content management");
  await editor.waitFor();await editor.fill(curriculumSolutions[h05.id].html.replace(/\n\s*/g,""));
  await page.getByRole("button",{name:"Jalankan tes & kirim",exact:false}).click();
  await page.getByRole("heading",{name:"Nilai evaluasi H05: 90 / 100",exact:true}).waitFor({timeout:15000});
  await page.getByText("Rincian indikator (1 · 0,5 · 0)",{exact:true}).click();
  await page.getByText("Q2 · Format dan indentasi: 0",{exact:true}).waitFor();
  const formatted=curriculumSolutions[h05.id].html;
  await editor.fill(formatted);
  await page.getByRole("button",{name:"Jalankan tes & kirim",exact:false}).click();
  await page.getByRole("heading",{name:"Nilai evaluasi H05: 100 / 100",exact:true}).waitFor({timeout:15000});
  await page.getByText("Percobaan tambahan dicatat. Penguasaan tidak berubah.",{exact:true}).waitFor();
  await page.getByText("Rincian indikator (1 · 0,5 · 0)",{exact:true}).click();
  await page.screenshot({path:"output/validation/h05-weighted-assessment.png",fullPage:true});
  await verifyFeedback("H05",formatted.replace("<label","<form>\n  <label"),"87,5","Form perlu 1, ditemukan 2");
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  await page.setViewportSize({width:1280,height:720});
  for(const route of ["/learn/C01","/learn/J01","/exercise/simpus-c01-1-v1","/exercise/simpus-j01-1-v1"]){
   const response=await page.goto(origin+route);assert.equal(response?.status(),404);
  }
  // Request each KC through the normal guided flow until the next analysis activity.
  for(const [kc,questions,oneWrong] of [["H01",4,"75"],["H02",3,"66,67"]] as const){
   let analysisId="";
   for(let i=0;i<18;i++){
    const rec=await context.request.post(origin+"/api/recommendation",{data:{kc_id:kc},headers:{Origin:origin,"X-CSRF-Protection":"1"}});
    assert.equal(rec.status(),200);
    const {exercise_id,id}=await rec.json();
    const task=curriculumExercises.find(e=>e.id===exercise_id)!;
    const draft=await context.request.get(origin+"/api/drafts?exercise_id="+exercise_id);
    assert.equal(draft.status(),200);
    const submit=(html:string)=>context.request.post(origin+"/api/attempts",{
     headers:{Origin:origin,"X-CSRF-Protection":"1"},
     data:{exercise_id,code:{html,css:"",js:""},tests_result:task.tests.map(t=>({id:t.id,passed:true})),selection:"recommended",recommendation_id:id}
    });
    if(task.analysis){
     assert.equal((await submit("A".padEnd(questions,"-"))).status(),400);
     analysisId=exercise_id;
     await page.goto(origin+"/exercise/"+exercise_id+"?rec="+id);
     break;
    }
    assert.equal((await submit(curriculumSolutions[exercise_id].html)).status(),200);
   }
   assert.ok(analysisId);
   const send=page.getByRole("button",{name:/Kirim jawaban/});
   await send.waitFor();
   assert.equal(await send.isDisabled(),true);
   assert.equal(await page.locator(".cm-content").count(),0);
   assert.equal(await page.locator(".analysis-panel fieldset").count(),questions);
   const key=curriculumSolutions[analysisId].html;
   const select=(index:number,letter:string)=>page.locator('.analysis-panel fieldset').nth(index).locator('input[value="'+letter+'"]').check();
   await select(0,key[0]==="A"?"B":"A");
   for(let i=1;i<questions;i++)await select(i,key[i]);
   await page.getByText("Tersimpan otomatis",{exact:true}).waitFor();
   await page.reload();
   await page.getByText(`${questions} dari ${questions} terjawab`,{exact:true}).waitFor();
   await page.setViewportSize({width:390,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
   await page.screenshot({path:`output/validation/${kc.toLowerCase()}-analysis-mobile.png`,fullPage:true});
   await page.setViewportSize({width:1280,height:840});
   await send.click();
   await page.getByText(`Nilai evaluasi ${kc}: ${oneWrong} / 100`,{exact:true}).waitFor();
   await page.getByText("Percobaan pertama dicatat dan model penguasaan diperbarui. Perbaiki tanpa membuka hint agar perbaikanmu ikut dihitung.",{exact:true}).waitFor();
   await page.screenshot({path:`output/validation/${kc.toLowerCase()}-analysis.png`,fullPage:true});
   await select(0,key[0]);
   await send.click();
   await page.getByText(`Nilai evaluasi ${kc}: 100 / 100`,{exact:true}).waitFor();
   await page.getByText("Jawabanmu sudah benar tanpa hint. Perbaikan ini dihitung dan penguasaan diperbarui.",{exact:true}).waitFor();
   await page.screenshot({path:`output/validation/${kc.toLowerCase()}-correction.png`,fullPage:true});
   // Opening a hint afterwards changes nothing about a counted correction, and a second repeat adds nothing.
   await page.getByRole("button",{name:/Buka hint/}).click();
   await page.getByText("Hint sudah dibuka: jika jawaban pertamamu salah, perbaikannya tidak menambah penguasaan.",{exact:true}).waitFor();
   await send.click();
   await page.getByText("Percobaan tambahan dicatat. Penguasaan tidak berubah.",{exact:true}).waitFor();
  }
  await page.goto(origin+"/history");await page.getByRole("heading",{name:"Riwayat kurikulum lama",exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  await mkdir("output/validation",{recursive:true});
  await page.screenshot({path:"output/validation/kc25-history.png",fullPage:true});
  await writeFile("output/validation/kc25-ui.json",JSON.stringify({browser:await browser.version(),activeModules:ACTIVE_MODULES,pretestModules:PRETEST_MODULES.length,questions:pretestQuestions.length,learnCatalog:5,kcOverview:"name, test explanation, one guided start button",rubricLocation:"lecturer content manager",mobileOverflow:false,sourceGrading:"passed",h05Assessment:{weights:[60,20,20],minified:90,formatted:100,repeatBkt:"unchanged"},inactiveRoutes:"404",history:"accessible",pageErrors:errors},null,2));
  console.log("Chromium UI passed: HTML pretest, all five KC assessments and indicator details, H01 original-source grading, inactive routes rejected, history.");
 }finally{await browser.close();}
}

/** A student who is stuck sees the material on the dashboard and on the KC page before the next exercise. */
export async function verifyReviewUI(origin:string,cookie:string){
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const context=await browser.newContext(),split=cookie.indexOf("=");
  await context.addCookies([{name:cookie.slice(0,split),value:cookie.slice(split+1),url:origin,httpOnly:true,sameSite:"Lax"}]);
  const page=await context.newPage();
  const box=page.locator(".review-material");
  await mkdir("output/validation",{recursive:true});
  await page.goto(origin+"/dashboard");
  await box.getByRole("heading",{name:"Baca materi ini dulu",exact:true}).waitFor();
  await page.getByText(/2 jawaban terakhirmu belum tepat/).waitFor();
  await page.screenshot({path:"output/validation/review-dashboard.png",fullPage:true});
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  await page.setViewportSize({width:1280,height:720});
  await page.goto(origin+"/learn/H01");
  await page.getByRole("button",{name:"Kerjakan latihan",exact:true}).click();
  await box.waitFor();
  await box.locator("summary").click();
  await page.screenshot({path:"output/validation/review-kc.png",fullPage:true});
  await page.getByRole("link",{name:"Lanjut ke latihan →",exact:true}).click();
  await page.waitForURL("**/exercise/simpus-h01-*?rec=*");
  console.log("Review UI passed: material before the next exercise on the dashboard and the KC page.");
 }finally{await browser.close();}
}

export async function verifyContentUI(origin:string,cookie:string){
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const context=await browser.newContext(),split=cookie.indexOf("=");
  await context.addCookies([{name:cookie.slice(0,split),value:cookie.slice(split+1),url:origin,httpOnly:true,sameSite:"Lax"}]);
  await context.route("**/favicon.ico",route=>route.fulfill({status:204,body:""}));
  const page=await context.newPage(),errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));page.on("console",m=>{if(m.type()==="error")errors.push(`${m.text()} ${m.location().url}`);});
  await page.goto(origin+"/content");
  for(const kcId of HTML_KC_IDS){
   await page.locator(".content-list button").filter({hasText:kcId}).click();
   await page.getByRole("heading",{name:`Bobot nilai evaluasi ${kcId}`,exact:true}).waitFor();
   await page.getByRole("heading",{name:`Rubrik ${kcId}`,exact:true}).waitFor();
   assert.equal(await page.locator(".kc-rubric li").count(),getHtmlComponents(kcId).reduce((n,c)=>n+c.indicators.length,0));
   const weightsForm=page.getByRole("form",{name:`Pengaturan bobot penilaian ${kcId}`});
   assert.equal(await weightsForm.getByLabel("Correctness (%)",{exact:true}).inputValue(),"60");
   assert.equal(await weightsForm.getByLabel("Efisiensi (%)",{exact:true}).inputValue(),"20");
   assert.equal(await weightsForm.getByLabel("Kualitas kode (%)",{exact:true}).inputValue(),"20");
   await page.screenshot({path:`output/validation/${kcId.toLowerCase()}-lecturer-rubric.png`,fullPage:true});
  }
  await page.locator(".content-list button").filter({hasText:"H05"}).click();
  await page.getByRole("heading",{name:"Bobot nilai evaluasi H05",exact:true}).waitFor();
  await page.getByRole("heading",{name:"Rubrik H05",exact:true}).waitFor();
  assert.equal(await page.locator(".kc-rubric li").count(),8);
  assert.equal(await page.getByLabel("Kekuatan hubungan H01",{exact:true}).isDisabled(),true);
  assert.equal(await page.getByLabel("Kekuatan hubungan H02",{exact:true}).isDisabled(),false);
  const form=page.getByRole("form",{name:"Pengaturan bobot penilaian H05"});
  await form.getByLabel("Correctness (%)",{exact:true}).fill("80");
  assert.equal(await form.getByRole("button",{name:"Simpan bobot penilaian",exact:true}).isDisabled(),true);
  await form.getByLabel("Efisiensi (%)",{exact:true}).fill("10");
  await form.getByLabel("Kualitas kode (%)",{exact:true}).fill("10");
  await form.getByRole("button",{name:"Simpan bobot penilaian",exact:true}).click();
  await page.getByRole("heading",{name:"Correctness (80%)",exact:true}).waitFor();
  await page.reload();await page.locator(".content-list button").filter({hasText:"H05"}).click();
  await page.getByRole("heading",{name:"Correctness (80%)",exact:true}).waitFor();
  await form.getByLabel("Correctness (%)",{exact:true}).fill("60");
  await form.getByLabel("Efisiensi (%)",{exact:true}).fill("20");
  await form.getByLabel("Kualitas kode (%)",{exact:true}).fill("20");
  await form.getByRole("button",{name:"Simpan bobot penilaian",exact:true}).click();
  await page.getByRole("heading",{name:"Correctness (60%)",exact:true}).waitFor();
  await mkdir("output/validation",{recursive:true});
  await page.screenshot({path:"output/validation/h05-lecturer-rubric.png",fullPage:true});
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  await page.screenshot({path:"output/validation/h05-lecturer-rubric-mobile.png",fullPage:true});
  assert.deepEqual(errors,[]);
  console.log("Lecturer UI passed: separate prerequisite controls, 100% validation, versioned weight persistence and rubric indicators.");
 }finally{await browser.close();}
}
