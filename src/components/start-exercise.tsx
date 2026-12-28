"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";

export function StartExercise({kcId}:{kcId:string}){
 const router=useRouter();
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function start(){
  setBusy(true);
  setMessage("");
  try{
   const next=await api<{exercise_id:string|null;id:string|null;reason:string}>("recommendation","POST",{kc_id:kcId});
   if(next.exercise_id && next.id){
    router.push(`/exercise/${encodeURIComponent(next.exercise_id)}?rec=${encodeURIComponent(next.id)}`);
    return;
   }
   setMessage(next.reason);
  }catch(error){setMessage((error as Error).message);}
  setBusy(false);
 }
 return <div className="kc-exercises">
  <button type="button" className="button primary" onClick={start} disabled={busy}>{busy?"Menyiapkan soal…":"Kerjakan latihan"}</button>
  {message&&<p className="notice" role="status">{message}</p>}
 </div>;
}
