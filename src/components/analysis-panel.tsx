import type { AnalysisPrompt } from "@/lib/types";

type Props = {
  analysis: AnalysisPrompt;
  answer: string;
  disabled: boolean;
  onChange: (answer:string)=>void;
};

export function AnalysisPanel({analysis,answer,disabled,onChange}:Props) {
  const choices=analysis.questions.map((_,i)=>answer[i]||"-");
  return <div className="workspace-grid analysis-panel">
    <section className="card">
      <h2>Kode sumber</h2>
      <pre><code>{analysis.snippet}</code></pre>
    </section>
    <section className="card">
      <h2>Analisis dokumen</h2>
      {analysis.questions.map((question,i)=>
        <fieldset key={i} disabled={disabled}>
          <legend>{i+1}. {question.prompt}</legend>
          {question.options.map((option,j)=>{
            const letter="ABC"[j];
            return <label key={letter}>
              <input type="radio" name={"analysis-"+i} value={letter} checked={choices[i]===letter}
                onChange={()=>onChange(choices.map((choice,index)=>index===i?letter:choice).join(""))}/>
              <span>{letter}. {option}</span>
            </label>;
          })}
        </fieldset>
      )}
      <small className="muted">{choices.filter(c=>c!=="-").length} dari {choices.length} terjawab</small>
    </section>
  </div>;
}
