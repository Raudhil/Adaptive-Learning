import type { Exercise, KC, Level, ModelConfig } from "../types";
import { predictCorrect } from "./bkt";
import { diagnose } from "./bayes-net";
export type RecommendationInput = {
  nodes: KC[]; exercises: Exercise[]; mastery: Record<string,number>; readiness: Record<string,number>;
  posterior: Record<string,number>; config: ModelConfig; mode: "adaptive"|"control";
  requestedKc?: string; initialLevel?: Level;
  recent: string[]; attempted: string[]; failures: Record<string,number>;
};
export function recommend(input: RecommendationInput) {
  const {nodes,exercises:catalog,mastery,readiness,posterior,config,mode,recent,attempted,failures}=input;
  const exercises=catalog.filter(e=>e.assessment_ready!==false&&e.kcs.every(k=>nodes.some(n=>n.id===k.id&&n.assessment_ready!==false)));
 const ordered=[...nodes].sort((a,b)=>a.position-b.position||(mastery[a.id]??0)-(mastery[b.id]??0)||a.id.localeCompare(b.id));
  let target: KC|undefined, remedial=false;
  if (mode==="control") target=ordered.find(k=>exercises.some(e=>e.kcs.some(x=>x.id===k.id)&&!attempted.includes(e.id)));
  else {
    const failed=ordered.find(k=>(failures[k.id]??0)>=config.failureThreshold && (mastery[k.id]??0)<config.masteryThreshold);
    const weak=failed&&diagnose(failed,posterior);
    if (weak && (mastery[weak]??0)<config.masteryThreshold && exercises.some(e=>e.kcs.some(k=>k.id===weak))) {
      target=nodes.find(k=>k.id===weak); remedial=true;
    }
    target ??= ordered.find(k=>(mastery[k.id]??0)<config.masteryThreshold && (readiness[k.id]??0)>=config.readinessThreshold && exercises.some(e=>e.kcs.some(x=>x.id===k.id)));
    if (!target) {
      const blocked=ordered.find(k=>(mastery[k.id]??0)<config.masteryThreshold);
      const weak=blocked&&diagnose(blocked,posterior);
      target=ordered.find(k=>k.id===weak&&exercises.some(e=>e.kcs.some(x=>x.id===k.id))) ?? ordered.find(k=>!k.prerequisites.length&&(mastery[k.id]??0)<config.masteryThreshold&&exercises.some(e=>e.kcs.some(x=>x.id===k.id)));
      remedial=!!target;
    }
  }
  if(input.requestedKc && target?.id!==input.requestedKc){
    const requested=nodes.find(n=>n.id===input.requestedKc);
    if(!requested || !exercises.some(e=>e.kcs.some(k=>k.id===requested.id)))
      return {kc_id:null,exercise_id:null,reason:"Latihan untuk konsep ini belum tersedia.",predicted:null,repeat:false};
    if(mode==="control" || (readiness[requested.id]??0)<config.readinessThreshold)
      return {kc_id:null,exercise_id:null,reason:mode==="control"?(target?`Ikuti urutan kelas dari ${target.id} terlebih dahulu.`:"Seluruh latihan kelas telah selesai."):`Prasyarat belum siap. Pelajari ${requested.prerequisites.map(p=>p.id).join(", ")} terlebih dahulu.`,predicted:null,repeat:false};
    target=requested;
    remedial=false;
  }
  if (!target) return {kc_id:null, exercise_id:null, reason:mode==="control"?"Seluruh latihan pada urutan kelas telah dikerjakan.":"Tidak ada latihan baru yang sesuai. Periksa penguasaan dan materi bersama dosen.", predicted:null, repeat:false};
  const available=exercises.filter(e=>e.kcs.some(k=>k.id===target!.id));
  const fresh=available.filter(e=>!recent.includes(e.id)&&!attempted.includes(e.id));
  const notRecent=available.filter(e=>!recent.includes(e.id));
  const choices=mode==="control"?available.filter(e=>!attempted.includes(e.id)):(fresh.length?fresh:notRecent.length?notRecent:available);
  function prediction(e:Exercise) {
    const p=e.kcs.reduce((s,k)=>s+predictCorrect(mastery[k.id]??config.bkt.initial,config.bktByKc[k.id]??config.bkt)*k.weight,0)/e.kcs.reduce((s,k)=>s+k.weight,0);
    // Difficulty shifts the odds; 0.5 preserves the BKT prediction.
    const bounded=Math.max(0.001,Math.min(0.999,p));
    return 1/(1+Math.exp(-(Math.log(bounded/(1-bounded))-2*(e.difficulty-0.5))));
  }
  const initialLevel=mode==="adaptive" && !available.some(e=>attempted.includes(e.id)) ? input.initialLevel : undefined;
  const distance=(e:Exercise)=>initialLevel
    ? Math.abs(e.difficulty-({pemula:.3,menengah:.5,mahir:.7})[initialLevel])
    : Math.abs(prediction(e)-config.targetCorrect);
  choices.sort((a,b)=>(mode==="control"?0:distance(a)-distance(b))||a.id.localeCompare(b.id,"en",{numeric:true}));
  const exercise=choices[0];
  if(initialLevel && exercise){
    const difficulty=exercise.difficulty<.4?"mudah":exercise.difficulty<.6?"sedang":"sulit";
    return {kc_id:target.id,exercise_id:exercise.id,predicted:prediction(exercise),repeat:false,
      reason:`Profil awal KNN dari pretest kamu adalah ${initialLevel}. Latihan pertama ${target.id} dimulai dari tingkat ${difficulty}.`};
  }
  return {kc_id:target.id,exercise_id:exercise?.id??null,predicted:exercise?prediction(exercise):null,repeat:!!exercise&&attempted.includes(exercise.id),reason:mode==="control"?`Kelas kontrol mengikuti urutan tetap: ${target.name}.`:remedial?`Perkuat ${target.name} sebagai prasyarat sebelum melanjutkan.`:`Latihan ${target.name} dipilih sesuai penguasaan dan riwayat latihanmu.`};
}
