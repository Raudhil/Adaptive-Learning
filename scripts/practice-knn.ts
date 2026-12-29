/** Practice KNN from docs/kc-html-spec.md sections 5.3 and 6, for offline checks. The app does not use it yet. */
import {banks,type Point} from "./html-simulation";

export const settings={k:5,candidates:[3,5,7,9],minSupport:2,minSuccess:.5};
export type Query={student_id:string; exercise_id:string; features:number[]};
export type Evidence=Query & {kc_id:string; observed_correct:0|1; next_exercise_id:string; next_observed_correct:0|1};
export type Neighbor=Evidence & {distance:number};
export type Action={exercise_id:string; support:number; success:number};

/** One row per student and exercise. Only decision points have a next result that a neighbor can share. */
export const toEvidence=({student_id,kc,step,next,features}:Point):Evidence=>({student_id,kc_id:kc,exercise_id:step.exercise.id,features,
  observed_correct:step.observed,next_exercise_id:next!.exercise.id,next_observed_correct:next!.observed});
export type Reference=Map<string,{rows:Evidence[]; values:Float64Array}>;
export function indexEvidence(evidence:Evidence[]):Reference {
  const groups=new Map<string,Evidence[]>();
  for(const row of evidence.toSorted((a,b)=>a.student_id.localeCompare(b.student_id))){
    const same=groups.get(row.exercise_id);
    if(same)same.push(row); else groups.set(row.exercise_id,[row]);
  }
  // Flat numbers keep the search over thousands of students fast.
  return new Map(Array.from(groups,([id,rows])=>[id,{rows,values:Float64Array.from(rows.flatMap(r=>r.features))}]));
}

/** Nearest other students right after the same exercise. Results of the next exercise never enter the distance. */
export function nearest({student_id,exercise_id,features}:Query,reference:Reference,k:number):Neighbor[] {
  const {rows,values}=reference.get(exercise_id)??{rows:[],values:new Float64Array()};
  const width=features.length, best:{row:number;sum:number}[]=[];
  for(let row=0,offset=0;row<rows.length;row++,offset+=width){
    let sum=0;
    for(let i=0;i<width;i++){const gap=features[i]-values[offset+i];sum+=gap*gap;}
    // Rows are ordered by student ID, so equal distances keep the smallest ID.
    if(best.length===k&&sum>=best[k-1].sum)continue;
    if(rows[row].student_id===student_id)continue;
    let at=best.length;
    while(at>0&&best[at-1].sum>sum)at--;
    best.splice(at,0,{row,sum});
    if(best.length>k)best.pop();
  }
  return best.map(({row,sum})=>({...rows[row],distance:Math.sqrt(sum)}));
}

export function weights(neighbors:Neighbor[]):number[] {
  const exact=neighbors.some(n=>n.distance===0);
  return neighbors.map(n=>exact?Number(n.distance===0):1/n.distance);
}

const order=new Map(Object.values(banks).flat().map((ex,i)=>[ex.id,i]));
/** Next exercises of the neighbors: highest result first, then most supporters, then lowest ID. */
export function nextResults(neighbors:Neighbor[]):Action[] {
  const groups=new Map<string,{weight:number;correct:number;support:number}>();
  weights(neighbors).forEach((weight,i)=>{
    if(!weight)return;
    const {next_exercise_id,next_observed_correct}=neighbors[i];
    const group=groups.get(next_exercise_id)??{weight:0,correct:0,support:0};
    group.weight+=weight;
    group.correct+=weight*next_observed_correct;
    group.support++;
    groups.set(next_exercise_id,group);
  });
  return Array.from(groups,([exercise_id,g])=>({exercise_id,support:g.support,success:g.correct/g.weight}))
    .sort((a,b)=>b.success-a.success||b.support-a.support||order.get(a.exercise_id)!-order.get(b.exercise_id)!);
}

/** BKT sets the difficulty: easy below 0.5, medium below 0.8, then hard. Use the closest level that still has a new exercise. */
export function suitable(kc:Point["kc"],mastery:number,attempted:Set<string>):Set<string> {
  const desired=mastery<.5?.3:mastery<.8?.5:.7;
  const fresh=banks[kc].filter(ex=>!attempted.has(ex.id));
  const closest=Math.min(...fresh.map(ex=>Math.abs(ex.difficulty-desired)));
  return new Set(fresh.filter(ex=>Math.abs(ex.difficulty-desired)<=closest+1e-9).map(ex=>ex.id));
}

/** Returns nothing without enough neighbors or evidence. The caller then falls back to BKT alone. */
export function chooseNext(neighbors:Neighbor[],k:number,allowed:Set<string>,results=nextResults(neighbors)):Action|undefined {
  if(neighbors.length<k)return;
  return results.find(a=>a.support>=settings.minSupport&&a.success>settings.minSuccess&&allowed.has(a.exercise_id));
}

export type Decision={point:Point; allowed:Set<string>};
/** Compare neighbor evidence with what these held-out students actually did next. */
export function evaluatePractice(decisions:Decision[],reference:Reference,candidates:number[]) {
  const largest=Math.max(...candidates);
  const reports=candidates.map(k=>({k,decisions:decisions.length,recommended:0,checked:0,agreed:0,followed:0,followedCorrect:0}));
  let correct=0;
  for(const {point,allowed} of decisions){
    const {student_id,step,next,features}=point, actual=next!.observed;
    correct+=actual;
    const neighbors=nearest({student_id,exercise_id:step.exercise.id,features},reference,largest);
    for(const report of reports){
      const group=neighbors.slice(0,report.k), results=nextResults(group);
      const choice=chooseNext(group,report.k,allowed,results);
      if(choice)report.recommended++;
      if(choice?.exercise_id===next!.exercise.id){report.followed++;report.followedCorrect+=actual;}
      const seen=results.find(a=>a.exercise_id===next!.exercise.id&&a.support>=settings.minSupport);
      if(seen){report.checked++;report.agreed+=Number(Number(seen.success>settings.minSuccess)===actual);}
    }
  }
  const share=(part:number,whole:number)=>whole?Number((part/whole).toFixed(4)):null;
  return {successAllNext:share(correct,decisions.length),byK:reports.map(r=>({k:r.k,decisions:r.decisions,
    coverage:share(r.recommended,r.decisions),checked:r.checked,outcomeAccuracy:share(r.agreed,r.checked),
    followed:r.followed,successWhenFollowed:share(r.followedCorrect,r.followed)}))};
}
