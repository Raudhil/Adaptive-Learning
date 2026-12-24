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
 for(const exercise of htmlExercises){
  await tx.query("INSERT INTO exercises(id,title,instructions,starter_code,difficulty,hints,curriculum_version,evaluator,assessment_ready,assessment_note,sources) VALUES($1,$2,$3,$4,$5,$6,$7,$8,true,'',$9) ON CONFLICT(id) DO NOTHING",[exercise.id,exercise.title,exercise.instructions,JSON.stringify(exercise.starter_code),exercise.difficulty,JSON.stringify(exercise.hints),CURRICULUM_VERSION,exercise.evaluator,JSON.stringify(exercise.sources)]);
  await tx.query("UPDATE exercises SET evaluator=$2 WHERE id=$1 AND NOT EXISTS(SELECT 1 FROM attempts WHERE exercise_id=$1)",[exercise.id,exercise.evaluator]);
  await tx.query("INSERT INTO exercise_kc(exercise_id,kc_id,weight) VALUES($1,$2,1) ON CONFLICT DO NOTHING",[exercise.id,exercise.kcs[0].id]);
  for(const test of exercise.tests)await tx.query("INSERT INTO test_cases(id,exercise_id,description,script,timeout_ms) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",[test.id,exercise.id,test.description,test.script,test.timeout_ms]);
  const task=HTML_TASK_CONTRACTS[exercise.id];
  if(task.kind==="document"){
   const previous=previousH01Scripts(task.expected.title!);
   for(const [index,test] of exercise.tests.entries()){
    if(!previous[index])continue;
    await tx.query("UPDATE test_cases SET script=$1 WHERE id=$2 AND exercise_id=$3 AND script=$4 AND description=$5",
     [test.script,test.id,exercise.id,previous[index],test.description]);
   }
  }
  // Both older banks had only three built-in tasks. Do not retire unrelated custom IDs.
  if(!/^simpus-h0[1-5]-[1-3]-v[23]$/.test(exercise.id))continue;
  const previousIds = task.kind==="document"
    ? [exercise.id.replace(/-v3$/,"-v1"),exercise.id.replace(/-v3$/,"-v2")]
    : [exercise.id.replace(/-v2$/,"-v1")];
  await tx.query("UPDATE exercises SET superseded_by=$2 WHERE id=ANY($1::text[]) AND id<>$2 AND curriculum_version=$3",
   [previousIds,exercise.id,CURRICULUM_VERSION]);
 }
}
