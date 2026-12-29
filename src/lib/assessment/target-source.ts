import { Parser, type DefaultTreeAdapterMap, type DefaultTreeAdapterTypes as Tree, type Token } from "parse5";
import type { HtmlTaskContract } from "./html-rubrics";

export type Node = Tree.Element;
export type Check = (indicator: string, description: string, passed: boolean) => void;
export const attr = (node: Node | undefined, name: string) => node?.attrs.find(a => a.name === name)?.value;
export const has = (node: Node | undefined, name: string) => attr(node, name) !== undefined;
const element = (n: Tree.Node): n is Node => "tagName" in n;
const explicit = (n: Node) => !!n.sourceCodeLocation?.startTag && n.namespaceURI === "http://www.w3.org/1999/xhtml";
export const children = (node: Node | undefined, tag: string) =>
  node?.childNodes.filter(element).filter(n => n.tagName === tag && explicit(n)) ?? [];

export function ancestor(node: Node | undefined, tag: string) {
  for (let p = node?.parentNode; p && element(p); p = p.parentNode) {
    if (p.tagName === tag) return p;
  }
}

export function text(node?: Node) {
  if (!node) return "";
  const stack: Tree.Node[] = [node], parts: string[] = [];
  while (stack.length) {
    const n = stack.pop()!;
    if ("value" in n) parts.push(n.value);
    if ("childNodes" in n && !["script", "style", "template"].includes(n.nodeName))
      stack.push(...n.childNodes.slice().reverse());
  }
  return parts.join("").trim();
}

const tagsByKind = {
  landmarks: ["header", "nav", "main", "section", "footer", "h1", "h2"],
  hierarchy: ["nav", "main", "section", "h1", "h2"],
  labels: ["label", "input", "button"],
  links: ["a"],
  table: ["table", "caption", "thead", "tbody", "tr", "th", "td"],
  form: ["form", "input", "select", "option", "button", "textarea"],
};
const optionalEnd = new Set(["thead", "tbody", "tr", "th", "td", "option"]);

// Keep the tokens discarded by DOM error recovery, e.g. a second <form>.
// The tokenizer already distinguishes real tags from comments and quoted text.
class TargetParser extends Parser<DefaultTreeAdapterMap> {
  starts: Token.TagToken[] = [];
  ends: Token.TagToken[] = [];
  scripted = false;
  override onStartTag(token: Token.TagToken) {
    if (!this.openElements.tmplCount && !this.shouldProcessStartTagTokenInForeignContent(token)) {
      this.starts.push(token);
      if (token.tagName === "script" || token.attrs.some(a => a.name.startsWith("on"))) this.scripted = true;
    }
    super.onStartTag(token);
  }
  override onEndTag(token: Token.TagToken) {
    if (!this.openElements.tmplCount && !this.currentNotInHTML && this.ends.at(-1) !== token) this.ends.push(token);
    super.onEndTag(token);
  }
}

function owned({kind,expected}: HtmlTaskContract, tag: string, name: string) {
  if (kind === "form") {
    if (tag === "form") return ["id","method","action","novalidate"].includes(name);
    return ["type","name","required","min","max","step","maxlength","value","disabled","readonly","form","multiple","formnovalidate"].includes(name) ||
      !!expected.fields?.some(f=>name in f.constraints);
  }
  if (kind === "labels") return ["id","for","aria-describedby"].includes(name);
  if (kind === "links") return name === "href";
  if (kind === "table") return ["id","scope","colspan","rowspan"].includes(name);
  return ["id","aria-label"].includes(name);
}

export function readTargets(task: HtmlTaskContract, html: string) {
  if (task.kind === "document" || task.kind==="analysis") throw Error("Gunakan evaluator lain untuk dokumen dan analisis.");
  const tags = new Set(tagsByKind[task.kind]);
  if (task.expected.sections?.some(s=>s.cards)) tags.add("article").add("h3");
  const duplicates: number[] = [];
  const parser = new TargetParser({sourceCodeLocationInfo:true, onParseError(error) {
    if (error.code === "duplicate-attribute") duplicates.push(error.startOffset);
  }});
  parser.tokenizer.write(html, true);
  const nodes: Node[] = [], stack: Tree.Node[] = [parser.document];
  while (stack.length) {
    const n = stack.pop()!;
    if (element(n) && explicit(n)) nodes.push(n);
    if ("childNodes" in n) stack.push(...n.childNodes.slice().reverse());
  }
  const targets = nodes.filter(n => tags.has(n.tagName));
  const starts = parser.starts.filter(t => tags.has(t.tagName));
  const find = (tag: string) => nodes.filter(n => n.tagName === tag);
  const byId = (id: string) => nodes.filter(n => attr(n,"id") === id);
  const count = (tag: string) => starts.filter(t => t.tagName === tag).length;

  function structure(add: Check) {
    for (const tag of tags) {
      const opening = starts.filter(t => t.tagName === tag);
      const closing = parser.ends.filter(t => t.tagName === tag);
      if (!opening.length && !closing.length) continue;
      const actual = find(tag);
      const endOffsets = new Set(actual.map(n => n.sourceCodeLocation?.endTag?.startOffset));
      const valid = actual.length === opening.length &&
        opening.every(t => tag === "input" || !t.selfClosing) &&
        closing.every(t => !t.selfClosing && !t.attrs.length && endOffsets.has(t.location!.startOffset)) &&
        (tag === "input" ? !closing.length : optionalEnd.has(tag) || closing.length === opening.length);
      if (!valid) {
        const rule = tag === "input" ? "tidak memakai penutup" : "periksa letak dan pasangan tag";
        const line = (opening[0] ?? closing[0]).location!.startLine;
        const message = "Baris " + line + " dan seterusnya, <" + tag + "> memiliki " + opening.length +
          " pembuka dan " + closing.length + " penutup, " + rule + ".";
        add("C1", message, false);
        add("E1", message, false);
      }
    }
  }

  function attributes(add: Check) {
    let index = 0, observed = false;
    const duplicateLines = new Set<number>(), quoteLines = new Set<number>();
    for (const t of starts) {
      const loc = t.location!;
      while (duplicates[index] < loc.startOffset) index++;
      while (duplicates[index] < loc.endOffset) {
        const end = duplicates[index++];
        let start = end;
        while (start > loc.startOffset && !/[\s/=<>]/.test(html[start-1])) start--;
        if (owned(task,t.tagName,html.slice(start,end).toLowerCase())) duplicateLines.add(loc.startLine);
      }
      for (const a of t.attrs) {
        if (!owned(task,t.tagName,a.name)) continue;
        const pos = loc.attrs?.[a.name];
        if (!pos) continue;
        const raw = html.slice(pos.startOffset,pos.endOffset);
        if (["required","readonly","disabled","multiple","novalidate","formnovalidate"].includes(a.name) && !raw.includes("=")) continue;
        observed = true;
        if (!/=\s*["']/.test(raw)) quoteLines.add(pos.startLine);
      }
    }
    const lines = (issues: Set<number>) => [...issues].slice(0,5).join(", ");
    if (observed || duplicateLines.size) add("Q1", duplicateLines.size ?
      "Hapus atribut target yang berulang di baris " + lines(duplicateLines) + "." : "Atribut target tidak berulang.", !duplicateLines.size);
    if (observed) add("Q1", quoteLines.size ?
      "Gunakan tanda kutip untuk nilai atribut di baris " + lines(quoteLines) + "." : "Nilai atribut target memakai tanda kutip.", !quoteLines.size);
  }

  // A redundant wrapper must belong to the task, not an unrelated part of the page.
  function wrappers(add: Check) {
    const inside = new Set<Node>(), containers = new Set<Node>();
    for (const n of targets) {
      for (let p = n.parentNode; p && element(p) && !containers.has(p); p = p.parentNode) containers.add(p);
    }
    const empty: number[] = [], single: number[] = [];
    for (const n of nodes) {
      const group = (task.kind==="links" && n.tagName==="nav") || (task.kind==="labels" && n.tagName==="form");
      if (tags.has(n.tagName) || (group && containers.has(n)) || (n.parentNode && element(n.parentNode) && inside.has(n.parentNode))) inside.add(n);
      if (!["div","span"].includes(n.tagName) || n.attrs.length || n.childNodes.some(c => "value" in c && c.value.trim())) continue;
      const size = n.childNodes.filter(element).length;
      if (!size && inside.has(n)) empty.push(n.sourceCodeLocation!.startLine);
      if (size === 1 && containers.has(n)) single.push(n.sourceCodeLocation!.startLine);
    }
    add("E2", empty.length ? "Hapus div/span kosong di baris " + empty.slice(0,5).join(", ") + "." :
      "Tidak ada div/span kosong di bagian tugas.", !empty.length);
    add("E2", single.length ? "Hapus pembungkus satu elemen tanpa fungsi di baris " + single.slice(0,5).join(", ") + "." :
      "Tidak ada pembungkus satu elemen tanpa fungsi.", !single.length);
  }

  // Require something authored beyond a subset of the starter. Deleting an
  // input or editing a supplied label must not unlock points for the scaffold.
  const features = new Set<string>();
  for (const n of targets) {
    const tag = n.tagName;
    features.add(tag);
    for (const a of n.attrs) {
      if (owned(task,tag,a.name) && (a.value.trim() || ["required","disabled","readonly","multiple"].includes(a.name)))
        features.add(JSON.stringify([tag,a.name,a.value]));
    }
    if (["h1","h2","label","button","a","caption","th","td","option"].includes(tag)) {
      const value = text(n).replace(/\s+/g," ");
      if (value) features.add(JSON.stringify([tag,value]));
    }
  }
  return {targets, starts, find, byId, count, structure, attributes, wrappers, scripted:parser.scripted, features};
}
export type TargetSource = ReturnType<typeof readTargets>;
