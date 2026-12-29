import {activityLabels} from "../src/lib/assessment/activity-labels";
import {htmlSolutions} from "../src/lib/assessment/html-exercises";
import type {Exercise} from "../src/lib/types";

const codeBlock=(html:string)=>["```html",html,"```"].join("\n");
const inlineHtml=(s:string)=>s.replace(/<[^>]+>/g,tag=>"`"+tag+"`");
/** Review sheet for lecturers, including answers. */
export const bankSections=(bank:Exercise[],showSources=false)=>bank.map((ex,i)=>[
  `## ${i+1}. ${ex.title} (${ex.difficulty===.3?"mudah":ex.difficulty===.5?"sedang":"sulit"})`,
  [ex.id,activityLabels[ex.activity_type!]].join(" · "),
  ...(showSources?["Acuan: "+ex.sources!.map(file=>"`"+file+"`").join(", ")]:[]),
  inlineHtml(ex.instructions).split("\n").join("  \n"),
  ...(ex.analysis?["### Kode untuk dianalisis",codeBlock(ex.analysis.snippet),
    ...ex.analysis.questions.map((q,n)=>[String(n+1)+". "+inlineHtml(q.prompt),...q.options.map((o,k)=>"   - "+"ABC"[k]+". "+inlineHtml(o))].join("\n"))]
    :["### Kode awal",ex.starter_code.html?codeBlock(ex.starter_code.html):"Editor kosong."]),
  "### Petunjuk",ex.hints.slice(0,2).map((hint,n)=>`${n+1}. ${inlineHtml(hint)}`).join("\n"),
  "### Contoh jawaban untuk peninjau",ex.analysis?Array.from(htmlSolutions[ex.id].html).join(", "):codeBlock(htmlSolutions[ex.id].html),
  "### Pemeriksaan",ex.tests.map(t=>"- "+inlineHtml(t.description)).join("\n"),
].join("\n\n"));
