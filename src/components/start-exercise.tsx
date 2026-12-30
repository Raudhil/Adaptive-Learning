"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "./api";
import { ReviewMaterial,type Material } from "./review-material";

type Recommendation={exercise_id:string|null;id:string|null;reason:string;materials?:Material[]};
const exercisePath=(next:Recommendation)=>`/exercise/${encodeURIComponent(next.exercise_id!)}?rec=${encodeURIComponent(next.id!)}`;

export function StartExercise({kcId}:{kcId:string}){
 const router=useRouter();
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [review,setReview]=useState<Recommendation|null>(null);
 async function start(){
  setBusy(true);
  setMessage("");
  setReview(null);
  try{
   const next=await api<Recommendation>("recommendation","POST",{kc_id:kcId});
   const ready=!!next.exercise_id && !!next.id;
   if(ready && !next.materials?.length){
    router.push(exercisePath(next));
    return;
   }
   if(ready)setReview(next);
   setMessage(next.reason);
  }catch(error){setMessage((error as Error).message);}
  setBusy(false);
 }
 return <div className="kc-exercises">
  <button type="button" className="button primary" onClick={start} disabled={busy}>{busy?"Menyiapkan soal…":"Kerjakan latihan"}</button>
  {message&&<p className="notice" role="status">{message}</p>}
  {review&&<><ReviewMaterial materials={review.materials}/><Link className="button primary" href={exercisePath(review)}>Lanjut ke latihan →</Link></>}
 </div>;
}
