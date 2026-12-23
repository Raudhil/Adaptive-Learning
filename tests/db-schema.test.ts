import { test } from "node:test";
import assert from "node:assert/strict";
import { ensureSchemaVersion,type SchemaState } from "../src/lib/db-schema";

test("cached pre-migration connections run one schema update for concurrent requests",async()=>{
 const connection:SchemaState={};let updates=0,release!:()=>void;
 const pending=new Promise<void>(resolve=>{release=resolve;});
 const apply=async()=>{updates++;await pending;};
 const requests=Array.from({length:5},()=>ensureSchemaVersion(connection,"rubric-v1",apply));
 await Promise.resolve();assert.equal(updates,1);
 release();await Promise.all(requests);
 assert.equal(connection.schemaVersion,"rubric-v1");assert.equal(connection.schemaUpdate,undefined);
 await ensureSchemaVersion(connection,"rubric-v1",apply);assert.equal(updates,1,"normal queries do not rerun DDL");
});

test("failed updates are retried without falsely marking the schema ready",async()=>{
 const connection:SchemaState={schemaVersion:"old"};let updates=0;
 await assert.rejects(()=>ensureSchemaVersion(connection,"new",async()=>{updates++;throw Error("migration failure");}),/migration failure/);
 assert.equal(connection.schemaVersion,"old");assert.equal(connection.schemaUpdate,undefined);
 await ensureSchemaVersion(connection,"new",async()=>{updates++;});
 assert.equal(updates,2);assert.equal(connection.schemaVersion,"new");
});

test("a newer schema waits for an older in-flight migration",async()=>{
 const connection:SchemaState={},order:string[]=[];
 const previous=ensureSchemaVersion(connection,"v1",async()=>{order.push("v1");});
 const next=ensureSchemaVersion(connection,"v2",async()=>{order.push("v2");});
 await Promise.all([previous,next]);
 assert.deepEqual(order,["v1","v2"]);assert.equal(connection.schemaVersion,"v2");
});
