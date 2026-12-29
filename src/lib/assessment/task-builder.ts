import type { ActivityType } from "../types";
import type { HtmlKCId } from "./html-criteria";
import type { HtmlTaskContract } from "./html-rubrics";

/** Shared text and structure for H02-H05 tasks 4-18. Each KC file owns its content and target checks. */
export const jobsheet="KC/kode-praktikum/jobsheet-01/";
export const docs=jobsheet+"Dokumentasi/";
export type TaskText = {
  activity_type: Exclude<ActivityType,"analysis">;
  title: string;
  difficulty: 0.3 | 0.5 | 0.7;
  prompt: string;
  starter: string;
  hints: [string,string];
  sources: string[];
};

export const list=(items:string[])=>items.length<2 ? items.join("") :
  items.slice(0,-1).join(", ")+(items.length>2 ? "," : "")+" dan "+items.at(-1);
export const inWords=(n:number)=>["nol","satu","dua","tiga","empat","lima","enam"][n];
/** The same expression as tasks 1-3. */
export const nativeTest:[string,string]=["HTML tanpa JavaScript","sourceFacts.js.statements===0 && !sourceFacts.js.syntaxError && !sourceFacts.html.tags.script"];

const code=(html:string)=>({html,css:"",js:""});
export function buildTask(kc_id:HtmlKCId,t:TaskText,target:Pick<HtmlTaskContract,"kind"|"expected"|"tests"> & {lines:string[];solution:string[]}):HtmlTaskContract {
  const {activity_type,title,difficulty,hints,sources}=t, {kind,expected,tests}=target;
  return {
    kc_id,kind,activity_type,title,difficulty,hints,sources,expected,requiresProgress:true,
    instructions:[t.prompt,...target.lines.map((line,i)=>`${i+1}. ${line}`),
      "Gunakan HTML tanpa JavaScript. Kutip nilai atribut, pisahkan baris tag pembuka, dan gunakan indentasi konsisten."].join("\n"),
    starter_code:code(t.starter),solution:code(target.solution.join("\n")),tests:[...tests,nativeTest],
  };
}
export const withIds=(kc:HtmlKCId,tasks:Record<number,HtmlTaskContract>):Record<string,HtmlTaskContract>=>
  Object.fromEntries(Object.entries(tasks).map(([n,task])=>[`simpus-${kc.toLowerCase()}-${n}-v2`,task]));
export const mapTasks=<T>(tasks:Record<number,T>,build:(task:T)=>HtmlTaskContract):Record<number,HtmlTaskContract>=>
  Object.fromEntries(Object.entries(tasks).map(([n,task])=>[n,build(task)]));
