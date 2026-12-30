import type { KC } from "../types";
/** Lowest mastery among the direct prerequisites. A KC without prerequisites is always ready. */
export function prerequisiteReadiness(nodes: KC[], mastery: Record<string,number>): Record<string,number> {
  return Object.fromEntries(nodes.map(k=>[k.id,Math.min(1,...k.prerequisites.map(p=>mastery[p.id]??0))]));
}
/** Stored readiness can predate the active rule, so screens derive it from current mastery. */
export function withReadiness<T extends Record<string,any>>(nodes: KC[], states: T[]) {
  const readiness=prerequisiteReadiness(nodes,Object.fromEntries(states.map(s=>[s.kc_id,s.p_learned])));
  return states.filter(s=>s.kc_id in readiness).map(s=>({...s,readiness:readiness[s.kc_id]}));
}
