import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import { seedKCs } from "../src/lib/seed-data";
import { defaultHtmlRubric,HTML_KC_IDS } from "../src/lib/assessment/html-rubrics";

test("development React renders each HTML form and rubric with distinct keys across selections",async()=>{
 const bundle=await build({
  stdin:{contents:'import React from "react";import {createRoot} from "react-dom/client";import {ContentManager} from "./src/components/content-manager";createRoot(document.getElementById("root")).render(React.createElement(ContentManager));',resolveDir:process.cwd(),loader:"tsx"},
  bundle:true,write:false,format:"iife",platform:"browser",jsx:"automatic",jsxDev:true,
  define:{"process.env.NODE_ENV":'"development"'},logLevel:"error",
 });
 const nodes=seedKCs.filter(k=>k.module==="HTML");
 const server=createServer((req,res)=>{
  if(req.url==="/bundle.js"){res.setHeader("Content-Type","text/javascript");res.end(bundle.outputFiles[0].text);}
  else if(req.url==="/api/kc"){res.setHeader("Content-Type","application/json");res.end(JSON.stringify(nodes));}
  else if(/^\/api\/kc\/H0[1-5]\/rubric$/.test(req.url??"")){res.setHeader("Content-Type","application/json");res.end(JSON.stringify({...defaultHtmlRubric(req.url!.split("/")[3]),history:[]}));}
  else{res.setHeader("Content-Type","text/html");res.end('<!doctype html><html><head><title>Content regression</title></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>');}
 });
 await new Promise<void>(resolve=>server.listen(0,"127.0.0.1",resolve));
 let browser:Awaited<ReturnType<typeof chromium.launch>>|undefined;
 try{
  browser=await chromium.launch({channel:"chrome",headless:true});
  const page=await browser.newPage(),errors:string[]=[];
  page.on("console",message=>{if(message.type()==="error")errors.push(message.text());});
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto("http://127.0.0.1:"+(server.address() as {port:number}).port);
  for(const kcId of [...HTML_KC_IDS,"H05","H01"]){
   await page.locator(".content-list button").filter({hasText:kcId}).click();
   await page.getByRole("heading",{name:`Rubrik ${kcId}`,exact:true}).waitFor();
   assert.equal(await page.getByRole("form",{name:`Pengaturan bobot penilaian ${kcId}`}).count(),1);
   assert.equal(await page.locator(".kc-rubric-manager form").count(),1);
   assert.equal(await page.locator('form input[name="code"]').inputValue(),kcId);
  }
  assert.deepEqual(errors,[],"React development warnings must be caught, not just uncaught page errors");
 }finally{
  await browser?.close();await new Promise<void>(resolve=>server.close(()=>resolve()));
 }
});
