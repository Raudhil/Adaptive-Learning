import { Parser, type DefaultTreeAdapterMap, type DefaultTreeAdapterTypes as Tree, type Token } from "parse5";

const pairedTags = ["html", "head", "body", "title"] as const;
type PairedTag = typeof pairedTags[number];
const isPaired = (name: string): name is PairedTag => pairedTags.some(tag => tag === name);
const pair = () => ({ starts: [] as Token.TagToken[], ends: [] as Token.TagToken[] });

// Observe tokens before tree construction merges repeated html/body tags or drops
// unmatched closers. Let parse5 handle comments, quoted attributes and raw text.
class DocumentParser extends Parser<DefaultTreeAdapterMap> {
  pairs = { html: pair(), head: pair(), body: pair(), title: pair() };
  doctypes: Token.DoctypeToken[] = [];
  targets: Token.TagToken[] = [];
  metaClosers = 0;
  scripted = false;
  bodyParts: string[] = [];
  textAfterBody = false;

  // The DOM may merge text following </body> into a whitespace node inside it.
  override onCharacter(token: Token.CharacterToken) {
    if (this.pairs.body.starts.length && !this.openElements.tmplCount &&
        !["script", "style", "title"].includes(this.openElements.current?.nodeName ?? "") && token.chars.trim()) {
      if (this.pairs.body.ends.length) this.textAfterBody = true;
      else this.bodyParts.push(token.chars);
    }
    super.onCharacter(token);
  }

  override onWhitespaceCharacter(token: Token.CharacterToken) {
    if (this.pairs.body.starts.length && !this.pairs.body.ends.length && !this.openElements.tmplCount) this.bodyParts.push(" ");
    super.onWhitespaceCharacter(token);
  }

  override onDoctype(token: Token.DoctypeToken) {
    if (!this.openElements.tmplCount) this.doctypes.push(token);
    super.onDoctype(token);
  }

  override onStartTag(token: Token.TagToken) {
    if (!this.openElements.tmplCount && !this.shouldProcessStartTagTokenInForeignContent(token)) {
      const name = token.tagName;
      // The tree builder can add attributes from a later <html> to the first node.
      if (isPaired(name)) this.pairs[name].starts.push({ ...token, attrs: token.attrs.slice() });
      if (isPaired(name) || name === "meta") this.targets.push(token);
      if (name === "script" || token.attrs.some(a => a.name.startsWith("on"))) this.scripted = true;
    }
    super.onStartTag(token);
  }

  override onEndTag(token: Token.TagToken) {
    if (!this.openElements.tmplCount && !this.currentNotInHTML) {
      if (isPaired(token.tagName)) this.pairs[token.tagName].ends.push(token);
      if (token.tagName === "meta") this.metaClosers++;
    }
    super.onEndTag(token);
  }
}

const offset = (token?: Token.Token) => token?.location?.startOffset ?? NaN;
const attr = (tag: Token.TagToken | undefined, name: string) => tag?.attrs.find(a => a.name === name)?.value;
const clean = (text: string) => text.trim().replace(/\s+/g, " ");
function fitsMobile(content: string) {
  const directives = content.toLowerCase().split(",").map(part => part.trim());
  return directives.length === 2 && directives.some(d => /^width\s*=\s*device-width$/.test(d)) &&
    directives.some(d => /^initial-scale\s*=\s*1(?:\.0+)?$/.test(d));
}
const child = (parent: Tree.ParentNode | undefined, name: string) =>
  parent?.childNodes.find((n): n is Tree.Element => "tagName" in n && n.tagName === name);

export function parseDocumentSource(html: string) {
  const errors: string[] = [];
  const duplicateOffsets: number[] = [];
  const parser = new DocumentParser({ sourceCodeLocationInfo: true, onParseError(error) {
    errors.push(error.code);
    if (error.code === "duplicate-attribute") duplicateOffsets.push(error.startOffset);
  }});
  parser.tokenizer.write(html, true);
  const { document, pairs, doctypes, targets } = parser;
  const root = child(document, "html"), head = child(root, "head"), body = child(root, "body");
  const title = child(head, "title");
  const elements = { html: root, head, body, title };
  const checks = pairedTags.map(name => {
    const { starts, ends } = pairs[name];
    const location = elements[name]?.sourceCodeLocation;
    const single = starts.length === 1 && ends.length === 1 && !starts[0].selfClosing &&
      offset(starts[0]) < offset(ends[0]) && !ends[0].attrs.length && !ends[0].selfClosing;
    const matched = single && location?.startTag?.startOffset === offset(starts[0]) &&
      location?.endTag?.startOffset === offset(ends[0]);
    return { name, single, matched, opens: starts.length, closes: ends.length };
  });
  const doctype = doctypes.length === 1 && doctypes[0].name === "html" && !doctypes[0].forceQuirks &&
    document.childNodes.some(n => n.nodeName === "#documentType");
  const ordered = offset(pairs.html.starts[0]) < offset(pairs.head.starts[0]) &&
    offset(pairs.head.ends[0]) < offset(pairs.body.starts[0]) && offset(pairs.body.ends[0]) < offset(pairs.html.ends[0]);
  const structure = doctype && ordered && checks.every(c => c.name === "title" || c.matched);
  const inHead = (tag: Token.TagToken) => offset(pairs.head.starts[0]) < offset(tag) && offset(tag) < offset(pairs.head.ends[0]);
  const metas = targets.filter(t => t.tagName === "meta");
  const headMetaOffsets = new Set(head?.childNodes.filter(n => n.nodeName === "meta").map(n => n.sourceCodeLocation?.startOffset));
  const charsets = metas.filter(t => inHead(t) && headMetaOffsets.has(offset(t)) && attr(t, "charset")?.trim());
  const keys = metas.map(t => {
    for (const key of ["charset", "name", "http-equiv", "property"]) {
      const value = attr(t, key)?.trim().toLowerCase();
      if (value) return key === "charset" ? key : key + ":" + value;
    }
    return "";
  });
  let duplicate = false, index = 0;
  for (const tag of targets) {
    while (duplicateOffsets[index] < offset(tag)) index++;
    if (duplicateOffsets[index] < tag.location!.endOffset) duplicate = true;
  }
  const quoted = (tag: Token.TagToken | undefined, name: string) => {
    const loc = tag?.location?.attrs?.[name];
    return !!loc && !!attr(tag, name)?.trim() && /=\s*["']/.test(html.slice(loc.startOffset, loc.endOffset));
  };
  const titleValid = checks.find(c => c.name === "title")!.matched && inHead(pairs.title.starts[0]);
  const lang = attr(pairs.html.starts[0], "lang")?.trim();
  const namedMeta = (name:string) => {
    const tags = metas.filter(t => attr(t,"name")?.toLowerCase()===name);
    const tag = tags.length===1 ? tags[0] : undefined;
    const valid = tag && inHead(tag) && headMetaOffsets.has(offset(tag)) && attr(tag,"charset")===undefined;
    return { content:valid ? clean(attr(tag,"content")??"") : "",
      quoted:tags.length>0 && tags.every(t=>quoted(t,"name") && quoted(t,"content")) };
  };
  const viewport=namedMeta("viewport"), description=namedMeta("description");
  const bodyText=clean(parser.bodyParts.join(""));
  const facts = {
    structure, language: lang?.toLowerCase() === "id",
    encoding: charsets.length>0 && charsets.every(t => attr(t, "charset")?.toLowerCase() === "utf-8"),
    viewport: fitsMobile(viewport.content), description: description.content,
    title: titleValid && title ? clean(title.childNodes.map(n => "value" in n ? n.value : "").join("")) : undefined,
    bodyText, content: !!body?.sourceCodeLocation?.startTag && !!bodyText && !parser.textAfterBody, scriptFree: !parser.scripted,
  };
  return {
    document, errors, facts, checks, doctype, ordered, startLines: targets.map(t => t.location!.startLine),
    authoredMeta: metas.map(t => [attr(t,"charset"),attr(t,"name"),attr(t,"content")].join("|")),
    hasCharset: charsets.length > 0,
    uniqueMetadata: new Set(keys).size === keys.length,
    validMetadata: !parser.metaClosers && keys.every(Boolean) && metas.every(t => headMetaOffsets.has(offset(t))),
    duplicate, hasAttributes: !!lang || charsets.length > 0, quotedLang: quoted(pairs.html.starts[0], "lang"),
    quotedCharset: charsets.length > 0 && charsets.every(t => quoted(t, "charset")),
    quotedViewport: viewport.quoted, quotedDescription: description.quoted,
  };
}
