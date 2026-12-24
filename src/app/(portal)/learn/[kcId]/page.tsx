import Link from "next/link";
import { notFound } from "next/navigation";
import { pageUser } from "@/lib/auth";
import { getKCs,getExercises } from "@/lib/content";
import { HTML_KC_DEFINITIONS,isHtmlKC } from "@/lib/assessment/html-rubrics";
import type { Exercise } from "@/lib/types";

const levels = ["Mudah","Sedang","Sulit"];
function levelOf(e:Exercise) {
 return e.difficulty<.4 ? 0 : e.difficulty<.6 ? 1 : 2;
}

function DocumentExercises({exercises}:{exercises:Exercise[]}) {
 return <div className="document-exercises">
  {levels.map((level,index)=>{
   const tasks=exercises.filter(e=>levelOf(e)===index);
   if(!tasks.length)return null;
   return <section key={level} aria-label={level}>
    <h3>{level} <small>{tasks.length} soal</small></h3>
    {tasks.map(e=><Link key={e.id} className="exercise-link" href={`/exercise/${e.id}`}>
     <strong>{e.title}</strong><span aria-hidden="true">→</span>
    </Link>)}
   </section>;
  })}
 </div>;
}

export default async function Page({params}:{params:Promise<{kcId:string}>}){
 await pageUser(["student"]);const {kcId}=await params,nodes=await getKCs(),node=nodes.find(k=>k.id===kcId);if(!node)notFound();
 const exercises=(await getExercises()).filter(e=>e.kcs.some(k=>k.id===kcId));
 const overview=isHtmlKC(kcId)?`${HTML_KC_DEFINITIONS[kcId].ability} ${HTML_KC_DEFINITIONS[kcId].boundary} Pilih latihan, kerjakan bagian target pada kode awal, lalu kirim untuk melihat hasil penilaian.`:`Pada pengujian ini, Anda akan berlatih ${node.description||node.name}. Pilih latihan dan kerjakan sesuai instruksi soal.`;
 return <>
  <Link href="/learn" className="back-link">← Daftar KC</Link>
  <div className="page-heading"><h1>{node.name}</h1></div>
  <section className="card kc-assessment" aria-labelledby="kc-test-heading">
   <h2 id="kc-test-heading">Uji Pemahaman</h2>
   <p className="kc-test-overview">{kcId==="H01"?"Latih cara menyusun dokumen HTML, mengatur judul tab dan metadata, serta menempatkan teks di halaman. Ketiga tingkat ini mengukur penguasaan H01 yang sama.":overview}</p>
   <div className="kc-exercises" aria-label="Pilihan latihan">
    {kcId==="H01"?<DocumentExercises exercises={exercises}/>:exercises.map(e=><Link href={`/exercise/${e.id}`} className="exercise-link" key={e.id}><strong>{e.title}</strong><span aria-hidden="true">→</span></Link>)}
    {!exercises.length&&<p className="muted">Latihan untuk konsep ini belum tersedia.</p>}
   </div>
  </section>
 </>;
}
