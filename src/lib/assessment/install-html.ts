import type { DB } from "../db";
import { CURRICULUM_VERSION } from "../curriculum";
import { HTML_KC_IDS,HTML_KC_DEFINITIONS,HTML_TASK_CONTRACTS,defaultHtmlRubric } from "./html-rubrics";
import { htmlExercises } from "./html-exercises";

// Only replace exact built-in scripts. Lecturer edits and saved attempt snapshots stay intact.
function previousH01Scripts(title:string) {
 return [
  "sourceFacts.html.doctype==='html' && ['html','head','body'].every(n=>sourceFacts.html.tags[n]?.length===1 && sourceFacts.html.tags[n][0].explicit && sourceFacts.html.tags[n][0].closed)",
  "sourceFacts.html.tags.html?.[0]?.attrs.lang==='id' && sourceFacts.html.tags.meta?.some(n=>n.parent==='head'&&n.attrs.charset?.toLowerCase()==='utf-8')",
  `sourceFacts.html.tags.title?.some(n=>n.parent==='head'&&n.text.trim()===${JSON.stringify(title)}) && !!sourceFacts.html.tags.body?.[0]?.text.trim()`,
  "sourceFacts.js.statements===0 && !sourceFacts.js.syntaxError && !sourceFacts.html.tags.script",
 ];
}

/** Add new tasks; only retire previous task versions, never rewrite learner evidence. */
export async function installHtmlAssessment(tx:DB) {
 const nodes=(await tx.query("SELECT id FROM knowledge_components WHERE curriculum_version=$1 AND id=ANY($2::text[])",[CURRICULUM_VERSION,HTML_KC_IDS])).rows;
 if(nodes.length!==HTML_KC_IDS.length)return;
 for(const kcId of HTML_KC_IDS){
  await tx.query("UPDATE knowledge_components SET description=$2 WHERE id=$1",[kcId,HTML_KC_DEFINITIONS[kcId].description]);
  // Criteria evolve independently of the three weights chosen by the lecturer.
  const compatible=[defaultHtmlRubric(kcId).criteria_version,kcId.toLowerCase()+"-criteria-v2",kcId.toLowerCase()+"-criteria-v3"];
  await tx.query("UPDATE kc_assessment_rubrics SET active=false WHERE kc_id=$1 AND active AND NOT (criteria_version=ANY($2::text[]))",[kcId,compatible]);
 }
 // One statement per table. A query per row would delay every server start on a remote database.
 const bank=JSON.stringify(htmlExercises.map(e=>({id:e.id,title:e.title,instructions:e.instructions,starter_code:e.starter_code,
  difficulty:e.difficulty,hints:e.hints,evaluator:e.evaluator,sources:e.sources,kc_id:e.kcs[0].id})));
 await tx.query(`INSERT INTO exercises(id,title,instructions,starter_code,difficulty,hints,curriculum_version,evaluator,assessment_ready,assessment_note,sources)
  SELECT e.id,e.title,e.instructions,e.starter_code,e.difficulty,e.hints,$2,e.evaluator,true,'',e.sources
  FROM jsonb_to_recordset($1::jsonb) AS e(id text,title text,instructions text,starter_code jsonb,difficulty double precision,hints jsonb,evaluator text,sources jsonb)
  ON CONFLICT(id) DO NOTHING`,[bank,CURRICULUM_VERSION]);
 await tx.query(`UPDATE exercises x SET evaluator=e.evaluator FROM jsonb_to_recordset($1::jsonb) AS e(id text,evaluator text)
  WHERE x.id=e.id AND NOT EXISTS(SELECT 1 FROM attempts a WHERE a.exercise_id=x.id)`,[bank]);
 await tx.query("INSERT INTO exercise_kc(exercise_id,kc_id,weight) SELECT e.id,e.kc_id,1 FROM jsonb_to_recordset($1::jsonb) AS e(id text,kc_id text) ON CONFLICT DO NOTHING",[bank]);
 const tests=htmlExercises.flatMap(e=>e.tests.map(t=>({...t,exercise_id:e.id})));
 await tx.query(`INSERT INTO test_cases(id,exercise_id,description,script,timeout_ms) SELECT t.id,t.exercise_id,t.description,t.script,t.timeout_ms
  FROM jsonb_to_recordset($1::jsonb) AS t(id text,exercise_id text,description text,script text,timeout_ms int) ON CONFLICT DO NOTHING`,[JSON.stringify(tests)]);
 const upgrades=htmlExercises.flatMap(e=>{
  const task=HTML_TASK_CONTRACTS[e.id];
  if(task.kind!=="document")return [];
  const previous=previousH01Scripts(task.expected.title!);
  return e.tests.slice(0,previous.length).map((t,i)=>({...t,exercise_id:e.id,previous:previous[i]}));
 });
 await tx.query(`UPDATE test_cases t SET script=u.script FROM jsonb_to_recordset($1::jsonb) AS u(id text,exercise_id text,description text,script text,previous text)
  WHERE t.id=u.id AND t.exercise_id=u.exercise_id AND t.script=u.previous AND t.description=u.description`,[JSON.stringify(upgrades)]);
 // Both older banks had only three built-in tasks. Do not retire unrelated custom IDs.
 const retired=htmlExercises.filter(e=>/^simpus-h0[1-5]-[1-3]-v[23]$/.test(e.id)).flatMap(({id})=>
  (id.endsWith("-v3") ? ["v1","v2"] : ["v1"]).map(version=>({id:id.replace(/v[23]$/,version),next:id})));
 await tx.query(`UPDATE exercises x SET superseded_by=r.next FROM jsonb_to_recordset($1::jsonb) AS r(id text,next text)
  WHERE x.id=r.id AND x.curriculum_version=$2`,[JSON.stringify(retired),CURRICULUM_VERSION]);
}
