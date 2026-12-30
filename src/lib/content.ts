import { db, type DB } from "./db";
import type { Exercise, KC, ModelConfig } from "./types";
import { HTML_TASK_CONTRACTS } from "./assessment/html-rubrics";
import { ACTIVE_MODULES } from "./curriculum";
export async function getKCs(tx:DB=db):Promise<KC[]> {
 const [{rows:nodes},{rows:edges}]=await Promise.all([tx.query("SELECT * FROM knowledge_components WHERE curriculum_version=COALESCE((SELECT version FROM curriculum_versions WHERE active),'legacy-srs-v1') AND module=ANY($1::text[]) ORDER BY position,code",[ACTIVE_MODULES]),tx.query("SELECT * FROM kc_prerequisites ORDER BY prereq_kc_id")]);
 return nodes.map(k=>({...k,prerequisites:edges.filter(e=>e.kc_id===k.id).map(e=>({id:e.prereq_kc_id,weight:e.weight}))})) as KC[];
}
export async function getExercises(tx:DB=db):Promise<Exercise[]> {
 const [{rows:items},{rows:kcs},{rows:tests},nodes]=await Promise.all([tx.query("SELECT * FROM exercises WHERE curriculum_version=COALESCE((SELECT version FROM curriculum_versions WHERE active),'legacy-srs-v1') AND superseded_by IS NULL ORDER BY id"),tx.query("SELECT * FROM exercise_kc ORDER BY kc_id"),tx.query("SELECT * FROM test_cases ORDER BY id"),getKCs(tx)]);
 const activeIds=new Set(nodes.map(k=>k.id));
 return items.sort((a,b)=>a.id.localeCompare(b.id,"en",{numeric:true})).map(e=>({...e,activity_type:HTML_TASK_CONTRACTS[e.id]?.activity_type,analysis:HTML_TASK_CONTRACTS[e.id]?.analysis,kcs:kcs.filter(k=>k.exercise_id===e.id).map(k=>({id:k.kc_id,weight:k.weight})),tests:tests.filter(t=>t.exercise_id===e.id)})).filter(e=>e.kcs.length>0&&e.kcs.every(k=>activeIds.has(k.id))) as Exercise[];
}
export async function getMaterials(tx:DB=db) {
 const ids=(await getKCs(tx)).map(k=>k.id);
 return (await tx.query("SELECT * FROM materials WHERE kc_id=ANY($1::text[]) ORDER BY kc_id,title",[ids])).rows;
}
export async function getConfig(tx:DB=db):Promise<{version:string;values:ModelConfig;created_at:string}> {
 const {rows}=await tx.query("SELECT version,values,created_at FROM model_params WHERE active=true");
 if (!rows[0]) throw new Error("Basis data belum diisi. Jalankan npm run db:seed.");
 return rows[0] as {version:string;values:ModelConfig;created_at:string};
}
