export type Material={title:string; type:"text"|"video"|"code"; content:string; url:string|null};
/** Short KC material to read first. The recommendation sends it only when the student is stuck on the KC. */
export function ReviewMaterial({materials=[]}:{materials?:Material[]}) {
 if(!materials.length)return null;
 return <section className="notice review-material"><h3>Baca materi ini dulu</h3>
  {materials.map(m=><div key={m.title}>
   {m.type==="code"?<details><summary>{m.title}</summary><pre className="submitted-code">{m.content}</pre></details>
    :<><strong>{m.title}</strong><p className="prose">{m.content}</p></>}
   {m.url&&<a href={m.url} target="_blank" rel="noreferrer">Buka {m.type==="video"?"video":"sumber"} ↗</a>}
  </div>)}
 </section>;
}
