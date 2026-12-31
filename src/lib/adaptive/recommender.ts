import type { Exercise, KC, Level, ModelConfig } from "../types";
import { predictCorrect } from "./bkt";
import { fuse, levelName } from "./fusion";
import { prerequisiteReadiness } from "./prerequisites";
import type { PracticeReference, PracticeStep } from "./practice";
export type RecommendationInput = {
  nodes: KC[]; exercises: Exercise[]; mastery: Record<string,number>;
  config: ModelConfig; mode: "adaptive"|"control";
  requestedKc?: string; initialLevel?: Level;
  recent: string[]; attempted: string[];
  /** Own answers that updated BKT, and the reference students for practice KNN. Without a reference BKT decides alone. */
  steps?: PracticeStep[]; reference?: PracticeReference;
};
export function recommend(input: RecommendationInput) {
  const {nodes,exercises:catalog,mastery,config,mode,recent,attempted}=input;
  const exercises=catalog.filter(e=>e.assessment_ready!==false&&e.kcs.every(k=>nodes.some(n=>n.id===k.id&&n.assessment_ready!==false)));
 const ordered=[...nodes].sort((a,b)=>a.position-b.position||(mastery[a.id]??0)-(mastery[b.id]??0)||a.id.localeCompare(b.id));
  const readiness=prerequisiteReadiness(nodes,mastery);
  const mastered=(k:KC)=>(mastery[k.id]??0)>=config.masteryThreshold;
  const ready=(k:KC)=>readiness[k.id]>=config.masteryThreshold;
  const hasNew=(k:KC)=>exercises.some(e=>e.kcs.some(x=>x.id===k.id)&&!attempted.includes(e.id));
  // One rule for every KC: open once its prerequisites are mastered, done when mastered or out of new exercises.
  let target=ordered.find(k=>hasNew(k)&&(mode==="control"||!mastered(k)&&ready(k)));
  if(input.requestedKc && target?.id!==input.requestedKc){
    const requested=nodes.find(n=>n.id===input.requestedKc);
    if(!requested || !exercises.some(e=>e.kcs.some(k=>k.id===requested.id)))
      return {kc_id:null,exercise_id:null,reason:"Latihan untuk konsep ini belum tersedia.",predicted:null,repeat:false};
    if(mode==="control" || !ready(requested))
      return {kc_id:null,exercise_id:null,reason:mode==="control"?(target?`Ikuti urutan kelas dari ${target.id} terlebih dahulu.`:"Seluruh latihan kelas telah selesai."):`Prasyarat belum siap. Pelajari ${requested.prerequisites.map(p=>p.id).join(", ")} terlebih dahulu.`,predicted:null,repeat:false};
    target=requested;
  }
  if (!target) {
    const unfinished=ordered.filter(k=>!mastered(k)&&ready(k)).map(k=>k.id).join(", ");
    return {kc_id:null, exercise_id:null, reason:mode==="control"?"Seluruh latihan pada urutan kelas telah dikerjakan.":unfinished?`Soal baru ${unfinished} sudah habis, tetapi penguasaannya belum ${Math.round(config.masteryThreshold*100)}%. Bahas konsep ini bersama dosen sebelum melanjutkan.`:"Semua konsep sudah dikuasai. Kamu tetap bisa mengulang latihan dari halaman materi.", predicted:null, repeat:false};
  }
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
  const fit=(e:Exercise)=>Math.abs(prediction(e)-config.targetCorrect);
  if(mode==="adaptive" && !initialLevel && fresh.length){
    const {exercise,reason,review,audit}=fuse({kc:target,mastery,config,exercises:fresh,steps:input.steps??[],reference:input.reference,fit,
      activityOf:id=>catalog.find(e=>e.id===id)?.activity_type});
    return {kc_id:target.id,exercise_id:exercise.id,predicted:prediction(exercise),repeat:false,reason,review,fusion:audit};
  }
  const distance=(e:Exercise)=>initialLevel ? Math.abs(e.difficulty-({pemula:.3,menengah:.5,mahir:.7})[initialLevel]) : fit(e);
  choices.sort((a,b)=>(mode==="control"?0:distance(a)-distance(b))||a.id.localeCompare(b.id,"en",{numeric:true}));
  const exercise=choices[0];
  if(initialLevel && exercise){
    return {kc_id:target.id,exercise_id:exercise.id,predicted:prediction(exercise),repeat:false,
      reason:`Profil awal KNN dari pretest kamu adalah ${initialLevel}. Latihan pertama ${target.id} dimulai dari tingkat ${levelName(exercise.difficulty)}.`};
  }
  // Only a student who asks for a finished KC gets an old exercise again.
  const repeat=!!exercise&&attempted.includes(exercise.id);
  return {kc_id:target.id,exercise_id:exercise?.id??null,predicted:exercise?prediction(exercise):null,repeat,reason:mode==="control"?`Kelas kontrol mengikuti urutan tetap: ${target.name}.`:`Semua soal ${target.name} sudah pernah dikerjakan. Soal ini untuk mengulang. Penguasaan hanya berubah jika kamu memperbaiki jawaban pertama yang salah tanpa membuka hint.`};
}
