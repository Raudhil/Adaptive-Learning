import type { CodeAssessment,RubricWeights } from "@/lib/types";
import { getHtmlComponents,HTML_KC_DEFINITIONS,isHtmlKC } from "@/lib/assessment/html-criteria";

const number=(value:number)=>value.toLocaleString("id-ID",{maximumFractionDigits:4});

export function HtmlRubricGuide({kcId,weights}:{kcId:string;weights:RubricWeights}) {
 if(!isHtmlKC(kcId))return null;
 const definition=HTML_KC_DEFINITIONS[kcId];
 const components=getHtmlComponents(kcId).map(c=>({...c,weight:weights[c.key]}));
 return <section className="rubric-guide kc-rubric" aria-labelledby={`rubric-heading-${kcId}`}>
  <h3 id={`rubric-heading-${kcId}`}>Rubrik {kcId}</h3>
  <p>Analisis kode menggunakan {components[0].indicators.length===4?"empat pertanyaan, masing-masing 25 poin":"tiga pertanyaan dengan nilai yang sama"}. Bobot di bawah berlaku untuk latihan menulis atau menyunting HTML.</p>
  <p><strong>Kemampuan yang diukur:</strong> {definition.ability}</p>
  <p className="muted"><strong>Batas penilaian:</strong> {definition.boundary}</p>
  <p className="muted"><strong>Prasyarat:</strong> {definition.prerequisites.length?definition.prerequisites.join(", "):"Tidak ada prasyarat KC HTML."} Bagian pendukung yang disediakan dalam kode awal tidak diberi skor KC tersendiri.</p>
  <p>Setiap indikator bernilai <strong>1</strong> jika semua pemeriksaan terpenuhi, <strong>0,5</strong> jika sebagian terpenuhi, dan <strong>0</strong> jika belum ada yang terpenuhi. Skor komponen adalah rata-rata indikatornya.</p>
  <p className="muted">Efisiensi mengukur redundansi pada bagian kode yang menjadi tugas mahasiswa. Jika belum ada upaya pada elemen yang menjadi target latihan, seluruh indikator bernilai 0.</p>
  {components.map(component=><div key={component.key}><h4>{component.label} ({component.weight}%)</h4><ul>{component.indicators.map(indicator=><li key={indicator.id}><strong>{indicator.id} · {indicator.title}:</strong> {indicator.description}</li>)}</ul></div>)}
  <p className="rubric-formula">Nilai akhir = {components.map(component=>`${component.weight} × rata-rata ${component.label.toLowerCase()}`).join(" + ")}.</p>
 </section>;
}

/** Kept for callers of the earlier H05-only guide. */
export function H05RubricGuide({weights}:{weights:RubricWeights}) {
 return <HtmlRubricGuide kcId="H05" weights={weights}/>;
}

const isAnalysis=(assessment:CodeAssessment)=>!!assessment.criteria_version?.endsWith("-analysis-v1");

export function SourceResult({assessment}:{assessment?:CodeAssessment|null}) {
 if(!assessment || assessment.kc_id==="H01" || isAnalysis(assessment))return null;
 const correctness=assessment.components.find(c=>c.key==="correctness");
 if(!correctness)return null;
 const missed=correctness.indicators.filter(i=>i.score!==1).map(i=>i.id);
 return <div className="test-row source-result">
  <span className={missed.length?"error-text":"success-text"}>{missed.length?"✕":"✓"}</span>
  <div><strong>Ketepatan kode asli</strong>
   <small>{missed.length?"Periksa indikator "+missed.join(", ")+" pada rincian nilai.":"Seluruh indikator correctness terpenuhi."}</small>
  </div>
 </div>;
}

export function AssessmentBreakdown({assessment}:{assessment:CodeAssessment|null|undefined}) {
 if(!assessment)return null;
 if(isAnalysis(assessment))return <div className="code-assessment">
  <h3>Nilai evaluasi {assessment.kc_id}: {number(assessment.total)} / 100</h3>
  <p>{assessment.components[0].indicators.length===4?"Setiap jawaban benar bernilai 25 poin.":"Ketiga jawaban memiliki nilai yang sama."}</p>
  {assessment.components[0].indicators.map((item,i)=><p key={item.id}>
   <strong>{i+1}. {item.score?"Benar":"Belum tepat"}</strong> · {item.description}
  </p>)}
 </div>;
 const issues=new Map<string,string[]>();
 if(assessment.criteria_version?.endsWith("-criteria-v3") || assessment.criteria_version==="h01-criteria-v4"){
  for(const component of assessment.components){
   const seen=new Set<string>();
   for(const i of component.indicators){
    const first=i.checks.find(check=>!check.passed);
    if(!first || seen.has(first.description))continue;
    seen.add(first.description);
    if(issues.has(first.description))issues.get(first.description)!.push(i.id);
    else if(issues.size<5)issues.set(first.description,[i.id]);
   }
  }
 }
 return <div className="code-assessment" aria-label={`Nilai evaluasi ${assessment.kc_id}`}>
  <h3>Nilai evaluasi {assessment.kc_id}: {number(assessment.total)} / 100</h3>
  <p className="muted">Nilai tugas dihitung terpisah dari status tes dan probabilitas penguasaan BKT.</p>
  <div className="table-scroll"><table>
   <caption>Nilai tiap komponen dihitung dari rata-rata skor indikator dikali bobot.</caption>
   <thead><tr><th>Komponen</th><th>Bobot</th><th>Perhitungan</th><th>Kontribusi nilai</th></tr></thead>
   <tbody>{assessment.components.map(component=><tr key={component.key}>
    <th scope="row">{component.label}</th><td>{number(component.weight)}%</td>
    <td>({component.indicators.map(i=>number(i.score)).join(" + ")}) ÷ {component.indicators.length} × {number(component.weight)}
     <small className="muted">Rata-rata {number(component.score)}</small>
    </td>
    <td><strong>{number(component.points)}</strong> / {number(component.weight)}</td>
   </tr>)}</tbody>
  </table></div>
  {issues.size>0&&<div className="assessment-feedback">
   <strong>Mulai dari perbaikan ini</strong>
   <ul>{[...issues].map(([message,ids])=><li key={message}><strong>{ids.join(", ")}</strong> · {message}</li>)}</ul>
  </div>}
  <details><summary>Rincian indikator (1 · 0,5 · 0)</summary>
   <p className="muted">Skor 1 jika semua pemeriksaan terpenuhi, 0,5 jika sebagian terpenuhi, dan 0 jika belum ada yang terpenuhi. Setiap indikator dalam komponen yang sama berbobot sama.</p>
   {assessment.components.map(component=><div key={component.key}>
    <h4>{component.label}</h4>
    {component.indicators.map(i=>{
     const max=component.weight/component.indicators.length;
     return <div className="rubric-indicator" key={i.id}>
      <p><strong>{i.id} · {i.title}: {number(i.score)}</strong></p>
      <small className="muted">{i.checks.filter(c=>c.passed).length} dari {i.checks.length} pemeriksaan terpenuhi · {number(i.score*max)} dari {number(max)} poin</small>
      <ul>{i.checks.map((check,index)=><li key={index} className={check.passed?"success-text":"error-text"}>{check.passed?"✓":"✕"} {check.description}</li>)}</ul>
     </div>;
    })}
   </div>)}
  </details>
  <small className="muted">Versi rubrik: {assessment.version}{assessment.criteria_version&&assessment.criteria_version!==assessment.version&&<><br/>Versi indikator: {assessment.criteria_version}</>}</small>
 </div>;
}
