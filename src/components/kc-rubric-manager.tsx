"use client";
import { useEffect,useState } from "react";
import type { AssessmentComponent,RubricConfig,RubricWeights } from "@/lib/types";
import { getHtmlComponents,isHtmlKC } from "@/lib/assessment/html-criteria";
import { HtmlRubricGuide } from "./code-assessment";
import { api } from "./api";

type ManagedRubric=RubricConfig&{history:(RubricConfig&{active:boolean})[]};
const keys:AssessmentComponent[]=["correctness","efficiency","quality"];
const draftOf=(weights:RubricWeights)=>Object.fromEntries(keys.map(key=>[key,String(weights[key])])) as Record<AssessmentComponent,string>;

export function KCRubricManager({kcId}:{kcId:string}){
 const supported=isHtmlKC(kcId),components=supported?getHtmlComponents(kcId):[];
 const [rubric,setRubric]=useState<ManagedRubric|null>(null),[draft,setDraft]=useState<Record<AssessmentComponent,string>>({correctness:"60",efficiency:"20",quality:"20"});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const endpoint=`kc/${encodeURIComponent(kcId)}/rubric`;
 async function load(){
  setError("");setMessage("");
  try{const next=await api<ManagedRubric>(endpoint);setRubric(next);setDraft(draftOf(next.weights));}
  catch(e){setError((e as Error).message);}
 }
 useEffect(()=>{
  let active=true;
  setRubric(null);setError("");setMessage("");
  if(!supported)return()=>{active=false;};
  api<ManagedRubric>(endpoint).then(next=>{if(active){setRubric(next);setDraft(draftOf(next.weights));}}).catch(e=>{if(active)setError(e.message);});
  return()=>{active=false;};
 },[endpoint,supported]);
 const values=Object.fromEntries(keys.map(key=>[key,draft[key].trim()===""?NaN:Number(draft[key])])) as RubricWeights;
 const total=Object.values(values).reduce((s,n)=>s+n,0),valid=Object.values(values).every(n=>Number.isFinite(n)&&n>=0&&n<=100)&&Math.abs(total-100)<1e-8;
 if(!supported)return null;
 return <section className="kc-rubric-manager" aria-labelledby={`evaluation-weights-${kcId}`}>
  <h3 id={`evaluation-weights-${kcId}`}>Bobot nilai evaluasi {kcId}</h3>
  <p className="muted">Atur kontribusi correctness, efisiensi, dan kualitas kode terhadap nilai tugas. Totalnya harus 100%. Pengaturan ini terpisah dari kekuatan hubungan prasyarat belajar.</p>
  {!rubric&&!error&&<p>Memuat rubrik…</p>}
  {rubric&&<>
   <form aria-label={`Pengaturan bobot penilaian ${kcId}`} onSubmit={async e=>{
    e.preventDefault();if(!valid)return;setBusy(true);setError("");setMessage("");
    try{
     const next=await api<ManagedRubric>(endpoint,"PUT",{weights:values,expected_version:rubric.version});
     setRubric(next);setDraft(draftOf(next.weights));setMessage("Bobot penilaian tersimpan. Berlaku untuk pengiriman berikutnya; nilai lama tetap memakai bobot saat dinilai.");
    }catch(err){setError((err as Error).message);}finally{setBusy(false);}
   }}>
    <div className="rubric-weights-grid">{components.map(component=><label key={component.key}>{component.label} (%)<input type="number" min={0} max={100} step="any" required value={draft[component.key]} disabled={busy} onChange={e=>{setDraft({...draft,[component.key]:e.target.value});setMessage("");}}/></label>)}</div>
    <p role="status" className={valid?"success-text":"error-text"}>{Number.isFinite(total)?`Total bobot: ${total.toLocaleString("id-ID",{maximumFractionDigits:4})}%`:"Lengkapi ketiga bobot."}{!valid&&Number.isFinite(total)&&" Total bobot harus 100%."}</p>
    <div className="inline-actions"><button className="button primary" disabled={busy||!valid}>{busy?"Menyimpan…":"Simpan bobot penilaian"}</button><button type="button" className="button secondary" disabled={busy} onClick={()=>void load()}>Muat ulang rubrik</button></div>
   </form>
   <p className="small-text muted">Bobot berlaku pada latihan {kcId} yang memakai kontrak rubrik ini. Skala indikator tetap 1 / 0,5 / 0. Indikator di bawah menunjukkan rubrik aktif yang sudah disimpan.</p>
   <HtmlRubricGuide kcId={kcId} weights={rubric.weights}/>
   <details><summary>Riwayat perubahan bobot</summary><p className="small-text muted">Versi bobot aktif: {rubric.version}<br/>Versi indikator: {rubric.criteria_version}</p>{rubric.history.length?rubric.history.map(item=><p key={item.version}>{new Date(item.created_at!).toLocaleString("id-ID")} · {keys.map(key=>item.weights[key]).join(":")}{item.active?" · aktif":""}</p>):<p className="muted">Masih menggunakan bobot awal 60:20:20.</p>}</details>
  </>}
  {error&&<p role="alert" className="error">{error}</p>}
  {message&&<p role="status" className="success">{message}</p>}
  {!rubric&&error&&<button className="button secondary" onClick={()=>void load()}>Coba muat rubrik lagi</button>}
 </section>;
}
