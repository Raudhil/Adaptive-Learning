// Bump this version whenever db/schema.sql gains a migration needed by a cached connection.
export const DB_SCHEMA_VERSION="2026-12-29-html-activities";
export type SchemaState={schemaVersion?:string;schemaUpdate?:{version:string;promise:Promise<void>}};

/** Shared with the connection so concurrent requests and development reloads use one migration. */
export async function ensureSchemaVersion(state:SchemaState,version:string,apply:()=>Promise<void>):Promise<void> {
 if(state.schemaVersion===version)return;
 if(state.schemaUpdate&&state.schemaUpdate.version!==version){
  const previous=state.schemaUpdate;
  try{await previous.promise;}finally{if(state.schemaUpdate===previous)delete state.schemaUpdate;}
  return ensureSchemaVersion(state,version,apply);
 }
 if(!state.schemaUpdate){
  const promise=Promise.resolve().then(apply).then(()=>{state.schemaVersion=version;});
  state.schemaUpdate={version,promise};
 }
 const update=state.schemaUpdate;
 try{await update.promise;}finally{if(state.schemaUpdate===update)delete state.schemaUpdate;}
}
