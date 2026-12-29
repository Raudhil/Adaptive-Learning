import type { HtmlKCId } from "./html-criteria";
import type { HtmlTaskContract } from "./html-rubrics";
import type { AnalysisPrompt, CodeAssessment, IndicatorAssessment } from "../types";

export type Question = AnalysisPrompt["questions"][number] & {answer:"A"|"B"|"C"; explanation:string};
export type Analysis = {
  title:string; difficulty:0.3|0.5|0.7; snippet:string; hints:[string,string];
  questions:Question[]; sources?:string[];
};

/** Every question needs one letter. An incomplete answer is never sent or graded. */
export const isAnswered=(questions:readonly unknown[],answer:string)=>
  answer.length===questions.length && /^[ABC]+$/.test(answer);

// One question per correctness indicator: three for H02/H03 and four for the other KCs.
// The letters are kept in the existing draft answer slot.
export function analysisTask(kc_id:HtmlKCId,{title,difficulty,snippet,hints,questions,sources}:Analysis):HtmlTaskContract {
  const key=questions.map(q=>q.answer).join("");
  const scoring=questions.length===4
    ? "Setiap jawaban benar bernilai 25 poin. Jawab keempatnya dengan benar untuk lulus."
    : "Ketiga jawaban memiliki nilai yang sama. Jawab ketiganya dengan benar untuk lulus.";
  return {
    kc_id,kind:"analysis",activity_type:"analysis",title,difficulty,hints,
    instructions:"Baca kode sumber tanpa mengubahnya. Pilih satu jawaban untuk setiap pertanyaan. "+scoring,
    starter_code:{html:"",css:"",js:""},solution:{html:key,css:"",js:""},expected:{},
    analysis:{snippet,questions:questions.map(({prompt,options})=>({prompt,options}))},
    explanations:questions.map(q=>q.explanation),
    tests:questions.map((q,i)=>[q.prompt,`sourceFacts.analysisAnswer[${i}] === "${q.answer}"`]),
    ...(sources?{sources}:{}),
  };
}

export function gradeAnalysis(task:HtmlTaskContract,answer:string):CodeAssessment {
  const key=task.solution.html, {questions}=task.analysis!;
  const indicators=questions.map(({prompt},i):IndicatorAssessment=>{
    const passed=isAnswered(questions,answer)&&answer[i]===key[i];
    const description=task.explanations![i];
    return {id:"C"+(i+1),title:prompt,description,score:passed?1:0,checks:[{key:"analysis_"+(i+1),description,passed}]};
  });
  const score=indicators.reduce((sum,item)=>sum+item.score,0)/indicators.length;
  const total=Math.round(score*10000)/100, version=task.kc_id.toLowerCase()+"-analysis-v1";
  return {kc_id:task.kc_id,source:"server-static-analysis",version,criteria_version:version,total,
    components:[{key:"correctness",label:"Ketepatan analisis",weight:100,score,points:total,indicators}]};
}
