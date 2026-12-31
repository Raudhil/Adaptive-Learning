/** KNN + BKT fusion from the supervisor's diagram: BKT sets the level, similar students show which activity works. */
import type { Exercise, FusionSettings, KC, ModelConfig } from "../types";
import { activityLabels } from "../assessment/activity-labels";
import { nearestStudents, neighborEvidence, practiceProfile, PROFILE_VERSION, type PracticeReference, type PracticeStep } from "./practice";

export const FUSION_VERSION="fusion-v2";
/** Starting values from docs/kc-html-spec.md section 6. Validate them on pilot data before an experiment. */
export const defaultFusion:FusionSettings={k:5,low:.5,high:.8,minSupport:2,minSuccess:.5,reviewAfter:2};
const difficulty={rendah:.3,sedang:.5,tinggi:.7};
export const levelName=(value:number)=>value<.4?"mudah":value<.6?"sedang":"sulit";

export type FusionInput={
  kc:KC; mastery:Record<string,number>; config:ModelConfig;
  /** New exercises of this KC, and the activity type of every known exercise. */
  exercises:Exercise[]; activityOf:Parameters<typeof neighborEvidence>[1];
  /** The student's own answers that updated BKT, oldest first. */
  steps:PracticeStep[]; reference?:PracticeReference;
  /** Distance to the target chance of success. It only orders exercises without neighbor evidence. */
  fit:(exercise:Exercise)=>number;
};

export function fuse({kc,mastery,config,exercises,activityOf,steps,reference,fit}:FusionInput) {
  const settings=config.fusion??defaultFusion, p=mastery[kc.id]??0, mastered=p>=config.masteryThreshold;
  // 1. BKT sets the level. Without a new exercise there, take the nearest level that still has one.
  const band=p<settings.low?"rendah":p<settings.high?"sedang":"tinggi";
  const gap=(e:Exercise)=>Math.abs(e.difficulty-difficulty[band]), closest=Math.min(...exercises.map(gap));
  const suitable=exercises.filter(e=>gap(e)<=closest+1e-9);

  // 2. KNN compares this student with others at the same KC. A mastered KC needs no advice.
  const own=steps.filter(s=>s.kc_id===kc.id);
  const profile=reference&&!mastered?practiceProfile(mastery,own,reference.medians):null;
  const neighbors=profile?nearestStudents(profile,kc.id,reference!.moments,settings.k):[];
  const enough=neighbors.length===settings.k;
  const {failing,activities}=neighborEvidence(neighbors,activityOf);

  // 3. Fusion: within the BKT level, prefer the activity that worked for similar students.
  const proven=enough?activities.filter(a=>a.support>=settings.minSupport&&a.success>settings.minSuccess):[];
  const [{exercise,evidence}]=suitable.map(exercise=>({exercise,evidence:proven.find(a=>a.activity===exercise.activity_type)})).sort((a,b)=>
    (b.evidence?.success??0)-(a.evidence?.success??0)||(b.evidence?.support??0)-(a.evidence?.support??0)
    ||fit(a.exercise)-fit(b.exercise)||a.exercise.id.localeCompare(b.exercise.id,"en",{numeric:true}));

  // 4. Step back to the material when the student is stuck, alone or together with similar students.
  const failures=own.length-1-own.findLastIndex(s=>s.correct);
  const stuck=failures>=settings.reviewAfter, sharedFailure=enough&&band==="rendah"&&failures>0&&failing>.5;
  const review=!mastered&&(stuck||sharedFailure);

  const wanted=levelName(difficulty[band]), level=levelName(exercise.difficulty), percent=Math.round(p*100);
  const reason=mastered?`${kc.id} sudah dikuasai (${percent}%). Soal ini untuk memperkuat pemahaman.`:[
    level===wanted?`Penguasaan ${kc.id} kamu ${band} (${percent}%), jadi soal berikutnya tingkat ${level}.`
      :`Penguasaan ${kc.id} kamu ${band} (${percent}%). Soal baru tingkat ${wanted} sudah habis, jadi dipilih tingkat ${level}.`,
    evidence?`Jenis "${activityLabels[evidence.activity]}" dipilih karena paling sering berhasil untuk mahasiswa dengan pola belajar serupa.`
      :proven.length?`Soal baru jenis ${proven.map(a=>`"${activityLabels[a.activity]}"`).join(" dan ")} yang berhasil untuk mahasiswa serupa sudah habis di tingkat ini, jadi jenis soal mengikuti urutan bank soal.`
      :"Bukti dari mahasiswa serupa belum cukup, jadi jenis soal mengikuti urutan bank soal.",
    ...review?[`${stuck?`${failures} jawaban terakhirmu belum tepat`:"Mahasiswa serupa juga kesulitan di sini"}. Baca materi ${kc.id} dulu sebelum mencoba lagi.`]:[],
  ].join(" ");
  return {exercise,reason,review,audit:{
    version:FUSION_VERSION,features:PROFILE_VERSION,settings,used:evidence?"knn+bkt":"bkt",band,profile,
    neighbors:neighbors.map(n=>({id:n.student,distance:n.distance,failed:n.failed,next_exercise_id:n.next.exercise_id,next_correct:n.next.correct})),
    failing,activities,failures,review,
  }};
}
