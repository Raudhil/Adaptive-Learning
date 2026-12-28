import Link from "next/link";
import { notFound } from "next/navigation";
import { pageUser } from "@/lib/auth";
import { getKCs } from "@/lib/content";
import { HTML_KC_DEFINITIONS,isHtmlKC } from "@/lib/assessment/html-rubrics";
import { hasPretest,studentContext } from "@/lib/learning";
import { StartExercise } from "@/components/start-exercise";

export default async function Page({params}:{params:Promise<{kcId:string}>}){
 const user=await pageUser(["student"]);
 const {kcId}=await params;
 const node=(await getKCs()).find(k=>k.id===kcId);
 if(!node)notFound();
 const course=await hasPretest(user.id)?await studentContext(user.id):null;
 const overview=isHtmlKC(kcId)?HTML_KC_DEFINITIONS[kcId].ability:node.description;
 return <>
  <Link href="/learn" className="back-link">← Daftar KC</Link>
  <div className="page-heading"><h1>{node.name}</h1></div>
  <section className="card kc-assessment" aria-labelledby="kc-test-heading">
   <h2 id="kc-test-heading">Uji Pemahaman</h2>
   <p className="kc-test-overview">{overview}</p>
   {!course?<><p>Selesaikan pretest agar sistem dapat menentukan latihan awalmu.</p>
    <Link className="button primary" href="/pretest">Kerjakan pretest</Link></>
    :<>
     <p className="muted">{course.mode==="control"?"Soal mengikuti urutan tetap kelas.":"Sistem memilih soal pertama berdasarkan profil awal dari pretest. Soal berikutnya menyesuaikan penguasaan dan riwayat latihanmu."}</p>
     <StartExercise kcId={kcId}/>
    </>}
  </section>
 </>;
}
