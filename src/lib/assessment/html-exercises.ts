import type { Exercise } from "../types";
import { CURRICULUM_VERSION } from "../curriculum";
import { HTML_TASK_CONTRACTS,HTML_KC_DEFINITIONS } from "./html-rubrics";

/** New task IDs keep original attempts, starter code and rubric snapshots replayable. */
export const htmlExercises:Exercise[]=Object.entries(HTML_TASK_CONTRACTS).map(([id,task])=>({
 activity_type:task.activity_type,analysis:task.analysis,
 id,title:task.title,instructions:task.instructions,starter_code:task.starter_code,
 difficulty:task.difficulty??[.3,.5,.7][Number(id.split("-")[2])-1],
 hints:[...(task.hints??[`Fokus KC ${task.kc_id}: ${HTML_KC_DEFINITIONS[task.kc_id].ability}`,"Bagian pendukung sudah disediakan. Kerjakan bagian target sesuai instruksi."]),`Solusi lengkap:\n${task.solution.html}`],
 kcs:[{id:task.kc_id,weight:1}],
 tests:task.tests.map(([description,script],i)=>({id:`${id}-t${i+1}`,description,script,timeout_ms:1500})),
 curriculum_version:CURRICULUM_VERSION,evaluator:task.kind==="document"||task.analysis?"source":"dom",assessment_ready:true,
 assessment_note:"",sources:task.sources??["KC/kode-praktikum/jobsheet-01/Dokumentasi/01-konsep-dasar.md",
   ...(task.expected.viewport||task.analysis?["KC/Cheatsheet-PHP-HTML-CSS.md","KC/Jobsheet-Praktikum-Perpustakaan.md"]:[])],
}));
export const htmlSolutions=Object.fromEntries(Object.entries(HTML_TASK_CONTRACTS).map(([id,task])=>[id,task.solution]));
