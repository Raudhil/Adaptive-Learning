import { db,id,json,type DB } from "../db";
import { HttpError } from "../auth";
import type { RubricConfig,RubricWeights } from "../types";
import { rubricWeightsSchema } from "../validation";
import { defaultHtmlRubric,isHtmlKC } from "./html-rubrics";

function supported(kcId:string) {
 if(!isHtmlKC(kcId))throw new HttpError(404,"Rubrik penilaian belum tersedia untuk KC ini.");
}

export async function getRubricConfig(kcId:string,tx:DB=db):Promise<RubricConfig> {
 supported(kcId);
 const defaults=defaultHtmlRubric(kcId);
 const current=(await tx.query("SELECT version,criteria_version,weights,created_at FROM kc_assessment_rubrics WHERE kc_id=$1 AND active",[kcId])).rows[0];
 // Weight history and criterion history have separate identities. New submissions
 // use current criteria while keeping the teacher's previously saved weights.
 return current?{...current,criteria_version:defaults.criteria_version,weights:rubricWeightsSchema.parse(current.weights)} as RubricConfig:defaults;
}

export async function rubricHistory(kcId="H05",tx:DB=db) {
 supported(kcId);
 return (await tx.query("SELECT version,weights,criteria_version,created_at,active FROM kc_assessment_rubrics WHERE kc_id=$1 ORDER BY created_at DESC,version DESC LIMIT 10",[kcId])).rows;
}

/** Call inside the application's serialized transaction, with the version the teacher edited. */
export async function saveRubric(kcId:string,weights:RubricWeights,expectedVersion:string,actorId:string,tx:DB):Promise<RubricConfig> {
 supported(kcId);
 const parsed=rubricWeightsSchema.parse(weights),current=await getRubricConfig(kcId,tx);
 if(current.version!==expectedVersion)throw new HttpError(409,"Bobot telah diubah oleh pengguna lain. Muat ulang rubrik sebelum menyimpan.");
 if(Object.keys(parsed).every(key=>parsed[key as keyof RubricWeights]===current.weights[key as keyof RubricWeights]))return current;
 const version=kcId.toLowerCase()+"-weights-"+id();
 await tx.query("UPDATE kc_assessment_rubrics SET active=false WHERE kc_id=$1 AND active",[kcId]);
 await tx.query("INSERT INTO kc_assessment_rubrics(version,kc_id,criteria_version,weights,created_by) VALUES($1,$2,$3,$4,$5)",[version,kcId,current.criteria_version,json(parsed),actorId]);
 return getRubricConfig(kcId,tx);
}

/** Compatibility aliases for callers using the original H05-only API. */
export const getH05RubricConfig=(tx:DB=db)=>getRubricConfig("H05",tx);
export const saveH05Rubric=(weights:RubricWeights,expectedVersion:string,actorId:string,tx:DB)=>saveRubric("H05",weights,expectedVersion,actorId,tx);
