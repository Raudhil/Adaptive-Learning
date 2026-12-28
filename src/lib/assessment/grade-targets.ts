import type { HtmlExpected, HtmlTaskContract } from "./html-rubrics";
import { ancestor, attr, children, has, text, type Check, type Node, type TargetSource } from "./target-source";

type Context = { source: TargetSource; expected: HtmlExpected; add: Check };
const filled = (n: Node | undefined, key: string) => !!attr(n,key)?.trim();
const position = (n: Node) => n.sourceCodeLocation!.startOffset;
const where = (n?: Node) => n ? " (baris " + n.sourceCodeLocation!.startLine + ")" : "";
const amount = (name: string, expected: number, found: number) =>
  name + " perlu " + expected + ", ditemukan " + found + ".";
const distinct = (values: string[]) => new Set(values).size === values.length;

function landmarks({source:s, expected:e, add}: Context) {
  const catalog = !!e.sections;
  const parts = e.sections ?? [{id:"",title:e.sectionTitle!}];
  const main = s.find("main")[0], nav = s.find("nav")[0], header = s.find("header")[0];
  const counts = {main:1, nav:1, h1:1, section:parts.length, h2:parts.length, ...(!catalog ? {header:1,footer:1} : {})};
  for (const [tag,count] of Object.entries(counts)) {
    const found = s.count(tag), description = amount("<"+tag+">",count,found);
    add("E1",description,found===count);
    if (tag!=="h1" && tag!=="h2") add("C1",description,found===count && s.find(tag).length===count);
  }
  if (!catalog) {
    add("C1","Letakkan <nav> di dalam <header>.",!!header && ancestor(nav,"header")===header);
    const footer = s.find("footer")[0];
    add("C1","Gunakan header dan footer halaman di luar main.",!!header && !!footer && !!main &&
      !ancestor(header,"main") && !ancestor(footer,"main") && !ancestor(main,"header") && !ancestor(main,"footer"));
  }
  const title = children(main,"h1")[0];
  add("C2","Letakkan satu <h1> “"+e.title+"” langsung di dalam main.",s.count("h1")===1 && text(title)===e.title);
  const sections = s.find("section");
  let complete = !!main && filled(nav,"aria-label") && !!text(title) && (catalog || (!!header && !!s.count("footer")));
  for (const part of parts) {
    const section = sections.find(n=>ancestor(n,"main")===main && (!part.id || attr(n,"id")===part.id));
    const label = part.id ? "section#"+part.id : "section";
    add("C1","Letakkan "+label+" di dalam main dengan identitas unik.",!!main && !!section && (!part.id || s.byId(part.id).length===1));
    if (part.id) add("Q1","Cantumkan id untuk bagian "+part.title+".",filled(section,"id"));
    const h2 = children(section,"h2");
    add("C2","Gunakan satu <h2> “"+part.title+"” di "+label+" setelah h1.",!!title && h2.length===1 &&
      text(h2[0])===part.title && position(title)<position(h2[0]));
    complete &&= !!section && !!text(h2[0]);
  }
  if (s.count("h2")>parts.length) add("C2","Hapus heading h2 tambahan di luar bagian yang diminta.",false);
  add("C3","Beri nav nama aksesibel “"+e.navName+"” melalui aria-label.",!!nav && attr(nav,"aria-label")===e.navName);
  add("Q1","Tulis nilai aria-label pada nav.",filled(nav,"aria-label"));
  return {evidence:!!title || !!attr(nav,"aria-label") || !!(header && ancestor(nav,"header")===header), complete};
}

function labels({source:s,expected:e,add}: Context) {
  const labels = s.find("label"), names = e.controlNames!, inputs = s.find("input");
  const controls = names.map(name=>inputs.find(n=>attr(n,"id")===name) ?? inputs.find(n=>attr(n,"name")===name));
  const connected = new Set<Node>();
  const wrapped = new Map<Node,Node[]>();
  for (const input of inputs) {
    const parent = ancestor(input,"label");
    if (parent) {
      if (!wrapped.has(parent)) wrapped.set(parent,[]);
      wrapped.get(parent)!.push(input);
    }
  }
  for (const [index,name] of names.entries()) {
    const control = controls[index], id = attr(control,"id");
    const matches = labels.filter(l=>{
      const nested = wrapped.get(l)??[];
      if (!control || nested.length>1 || (nested.length && nested[0]!==control)) return false;
      return has(l,"for") ? !!id && attr(l,"for")===id : nested[0]===control;
    });
    const label = matches.find(l=>!!text(l));
    const unique = !!control && controls.filter(n=>n===control).length===1 && (id===undefined || (!!id && s.byId(id).length===1));
    if (label && unique) connected.add(label);
    add("C1","Sediakan teks pada label ke-"+(index+1)+".",!!text(labels[index]));
    add("C2","Hubungkan satu label ke "+name+" melalui for/id unik atau pembungkus satu input.",unique && matches.length===1 && !!label);
    add("E1","Gunakan satu label berteks dan satu kontrol unik untuk "+name+".",matches.length===1 && unique && !!label);
    add("Q1","Lengkapi for/id atau bungkus input "+name+" dengan label.",!!label && (!has(label,"for") || (!!id && filled(label,"for"))));
  }
  const help = s.byId(e.helpId!), button = s.find("button")[0];
  const control = controls[names.indexOf(e.helpControl!)];
  const described = attr(control,"aria-describedby")?.trim().split(/\s+/).filter(Boolean) ?? [];
  add("C3","Sediakan satu teks bantuan dengan id "+e.helpId+".",help.length===1 && !!text(help[0]));
  add("C3","Hubungkan "+e.helpControl+" ke #"+e.helpId+" melalui aria-describedby.",described.includes(e.helpId!));
  add("C3","Tulis aksi pada tombol dengan minimal lima karakter.",text(button).length>=5 && /\p{L}/u.test(text(button)));
  add("Q1","Tulis nilai aria-describedby pada "+e.helpControl+".",filled(control,"aria-describedby"));
  add("E1",amount("Label untuk dua input",names.length,labels.length),labels.length===names.length);
  if (inputs.length!==names.length) add("E1",amount("Input yang perlu diberi label",names.length,inputs.length),false);
  add("E1","Gunakan satu id bantuan dan hindari pengulangan referensi bantuan.",help.length===1 && described.includes(e.helpId!) && distinct(described));
  if (s.count("button")>1) add("E1","Hapus tombol tambahan.",false);
  return {evidence:connected.size>0 || !!text(button) || !!described.length,
    complete:connected.size===names.length && !!text(button) && !!described.length && !!text(help[0])};
}

function links({source:s,expected:e,add}: Context) {
  const anchors = s.find("a"), expected = e.links!;
  const href = (a: Node) => attr(a,"href")?.trim() ?? "";
  const resolve = (path: string) => {
    if (!path) return "";
    try { return new URL(path,e.base).href; } catch { return ""; }
  };
  const paths = anchors.map(a=>resolve(href(a)));
  const count = s.count("a");
  add("E1",amount("Tautan",expected.length,count),count===expected.length);
  if (anchors.some(a=>!text(a) || !href(a))) add("E1","Lengkapi teks dan href setiap tautan, atau hapus tautan kosong.",false);
  if (count>expected.length) add("C1","Hapus tautan tambahan. Tugas ini meminta dua tautan.",false);
  for (const [label,path] of expected) {
    const matches = anchors.filter(a=>text(a)===label);
    const a = matches[0], pathValue = a ? href(a) : "";
    const target = resolve(path), actual = resolve(pathValue);
    const portable = !!pathValue && !/^[/?#]|[:\\\u0000-\u001f]/.test(pathValue);
    add("C1",amount("Tautan berteks “"+label+"”",1,matches.length),matches.length===1);
    add("C2","Isi href “"+label+"” dengan path relatif tanpa protokol, garis miring awal, atau backslash."+where(a),portable);
    add("C3","Arahkan “"+label+"” ke "+path+" dari halaman ini."+where(a),!!pathValue && actual===target);
    add("E1","Gunakan satu tautan “"+label+"” dengan tujuan yang tidak berulang.",matches.length===1 && !!pathValue &&
      paths.filter(p=>p===actual).length===1);
    add("Q1","Isi atribut href untuk tautan “"+label+"”.",!!pathValue);
  }
  const ready = anchors.filter(a=>text(a) && href(a));
  return {evidence:ready.length>0,complete:expected.every(([label])=>ready.some(a=>text(a)===label))};
}

function table({source:s,expected:e,add}: Context) {
  const tables = s.find("table"), root = tables.find(t=>attr(t,"id")==="daftar") ?? tables[0];
  const heads = children(root,"thead"), bodies = children(root,"tbody"), captions = children(root,"caption");
  const headRows = children(heads[0],"tr"), headers = children(headRows[0],"th"), rows = children(bodies[0],"tr");
  const cols = e.headers!, data = e.data!;
  const cells = rows.map(row=>children(row,"td"));
  const rowKeys = cells.map(row=>JSON.stringify(row.map(text)));
  if (!distinct(rowKeys)) add("E1","Hapus baris data yang sama persis dan lengkapi data yang diminta.",false);
  const counts = {table:1,caption:1,thead:1,tbody:1,tr:data.length+1,th:cols.length,td:data.length*cols.length};
  for (const [tag,expected] of Object.entries(counts)) {
    const count = s.count(tag);
    add("E1",amount("<"+tag+">",expected,count),count===expected);
    if (count>expected) add("C1",amount("<"+tag+">",expected,count),false);
  }
  add("C1","Gunakan satu table dengan id daftar yang unik.",tables.length===1 && attr(root,"id")==="daftar" && s.byId("daftar").length===1);
  add("C1","Tulis satu thead dengan satu tr secara eksplisit.",heads.length===1 && headRows.length===1);
  add("C1","Tulis satu tbody secara eksplisit setelah thead.",bodies.length===1 && !!heads[0] && position(heads[0])<position(bodies[0]));
  add("Q1","Tulis nilai id pada table.",filled(root,"id"));
  const unitCell = (n:Node) => ["rowspan","colspan"].every(k=>!has(n,k) || attr(n,k)==="1");
  for (const [i,name] of cols.entries()) {
    const th = headers[i];
    add("C2","Judul kolom "+(i+1)+" harus “"+name+"”."+where(th),text(th)===name && unitCell(th));
    add("C4","Gunakan scope=\"col\" pada header "+name+".",attr(th,"scope")==="col");
    add("Q1","Tulis atribut scope pada header ke-"+(i+1)+".",filled(th,"scope"));
  }
  for (const [i,row] of data.entries()) {
    const actual = cells[i]??[];
    add("E1",amount("Sel data di baris "+(i+1),cols.length,actual.length),actual.length===cols.length);
    for (const [j,value] of row.entries()) {
      const td = actual[j], found = text(td);
      const detail = found===value ? "" : found ? " Ditemukan “"+found.slice(0,40)+"”." : " Sel kosong atau hilang.";
      add("C3","Baris "+(i+1)+", kolom "+cols[j]+" harus “"+value+"” tanpa penggabungan sel."+detail+where(td),
        found===value && unitCell(td));
    }
  }
  add("C4","Letakkan caption “"+e.title+"” sebelum kepala tabel.",captions.length===1 && text(captions[0])===e.title &&
    (!heads[0] || position(captions[0])<position(heads[0])));
  return {evidence:!!root && (headers.some(n=>!!text(n)) || cells.some(row=>row.some(n=>!!text(n)))),
    complete:!!text(captions[0]) && cols.every((_,i)=>!!text(headers[i])) && data.every((row,i)=>row.every((_,j)=>!!text(cells[i]?.[j])))};
}

function enabled(n: Node) {
  if (has(n,"disabled") || has(n,"readonly")) return false;
  let child = n;
  for (let p = n.parentNode; p && "tagName" in p; p = p.parentNode) {
    if (p.tagName==="fieldset" && has(p,"disabled") && children(p,"legend")[0]!==child) return false;
    if (p.tagName==="optgroup" && has(p,"disabled")) return false;
    child = p;
  }
  return true;
}

function form({source:s,expected:e,add}: Context) {
  const forms = s.find("form"), root = forms.find(n=>e.formId && attr(n,"id")===e.formId) ?? forms[0];
  const fields = e.fields!, id = attr(root,"id");
  const controls = s.targets.filter(n=>["input","select","textarea","button"].includes(n.tagName));
  const belongs = (n: Node) => !!root && (has(n,"form") ? !!id && attr(n,"form")===id : ancestor(n,"form")===root);
  const buttons = controls.filter(n=>n.tagName==="button" && attr(n,"type")?.toLowerCase()==="submit" && belongs(n));
  const oneForm = s.count("form")===1 && forms.length===1;
  add("C1","Gunakan satu form"+(e.formId?" dengan id "+e.formId:"")+" tanpa id ganda.",oneForm &&
    (!e.formId || id===e.formId) && (id===undefined || (!!id && s.byId(id).length===1)));
  add("E1",amount("Form",1,s.count("form")),oneForm);
  if (e.formId) add("Q1","Tulis id pada form.",filled(root,"id"));
  if (e.method) {
    add("C1","Gunakan method="+e.method+" tanpa penggantian pada tombol.",attr(root,"method")?.toLowerCase()===e.method &&
      buttons.every(n=>!has(n,"formmethod") || attr(n,"formmethod")?.toLowerCase()===e.method));
    add("Q1","Tulis method pada form.",filled(root,"method"));
  }
  if (e.action) {
    add("C1","Kirim form ke "+e.action+" tanpa penggantian pada tombol.",attr(root,"action")===e.action &&
      buttons.every(n=>!has(n,"formaction") || attr(n,"formaction")===e.action));
    add("Q1","Tulis action pada form.",filled(root,"action"));
  }
  if (e.submit) {
    add("C1","Gunakan satu button type=submit yang aktif di dalam form.",buttons.length===1 && enabled(buttons[0]) && ancestor(buttons[0],"form")===root);
    add("E1",amount("Tombol submit",1,buttons.length),buttons.length===1);
    if (s.count("button")>1) add("E1","Hapus tombol tambahan di luar tombol submit.",false);
    add("Q1","Tulis atribut type tombol submit.",buttons.length>0);
  }
  const extra = controls.filter(n=>n.tagName!=="button" && !fields.some(f=>f.name===attr(n,"name")));
  if (extra.length) add("E1","Hapus atau lengkapi kontrol di luar daftar isian tugas."+where(extra[0]),false);
  let present = 0, optionsComplete = true;
  for (const f of fields) {
    const named = controls.filter(n=>attr(n,"name")===f.name);
    const n = named.find(belongs);
    const label = f.name+where(n);
    const usable = !!n && n.tagName===f.tag && enabled(n) && !has(n,"multiple");
    if (n && n.tagName===f.tag) present++;
    add("C2","Sediakan satu <"+f.tag+"> bernama "+f.name+" pada form yang diminta.",named.length===1 && n?.tagName===f.tag);
    add("C2","Pastikan "+label+" dapat diisi dan tidak dinonaktifkan.",usable);
    if (f.type) add("C2","Gunakan tipe "+f.type+" untuk "+label+".",n?.tagName==="input" && (attr(n,"type")??"text").toLowerCase()===f.type);
    add("E1",amount("Kontrol bernama "+f.name,1,named.length),named.length===1);
    if (named.length && !n) add("E1","Hubungkan "+f.name+" dengan form yang diminta.",false);
    add("Q1","Tulis name untuk "+f.name+".",!!n);
    const required = attr(n,"required")?.toLowerCase();
    add("C3","Aktifkan required pada "+label+" dengan atribut boolean yang valid.",usable && (required==="" || required==="required"));
    for (const [key,value] of Object.entries(f.constraints)) {
      if (value===true) continue;
      const raw = attr(n,key)??"";
      const numeric = key==="maxlength" ? /^\d+$/.test(raw) : /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw);
      add("C4","Tetapkan "+key+"="+value+" pada "+label+". "+(raw?"Nilai saat ini “"+raw.slice(0,30)+"”.":"Nilai belum diisi."),
        n?.tagName===f.tag && numeric && Number(raw)===Number(value));
    }
    if (f.options) {
      const options = s.find("option").filter(o=>n && ancestor(o,"select")===n);
      const values = options.map(o=>attr(o,"value")??text(o));
      for (const value of f.options) {
        const matches = options.filter((_,i)=>values[i]===value);
        const label = value || "kosong";
        const valid = matches.length===1 && enabled(matches[0]) && (value!=="" || (options[0]===matches[0] && matches[0].parentNode===n));
        add("C4","Sediakan satu opsi aktif bernilai "+label+(value?"": " di posisi pertama")+".",valid);
        add("E1",amount("Pilihan "+label,1,matches.length),matches.length===1);
      }
      optionsComplete = options.length>=f.options.length;
      if (options.length>f.options.length || values.some(v=>!f.options!.includes(v))) {
        add("C4","Gunakan hanya pilihan yang diminta untuk "+f.name+".",false);
        add("E1","Hapus pilihan tambahan pada "+f.name+".",false);
      }
    }
  }
  if (has(root,"novalidate") || buttons.some(n=>has(n,"formnovalidate"))) add("C3","Jangan nonaktifkan validasi form.",false);
  return {evidence:present>0,complete:present===fields.length && optionsComplete && (!e.submit || buttons.length>0)};
}

export function gradeTargets(task: HtmlTaskContract, source: TargetSource, add: Check, native: boolean) {
  if (task.kind==="document" || task.kind==="analysis") throw Error("Gunakan evaluator H01.");
  const evaluate = {landmarks, hierarchy:landmarks, labels, links, table, form}[task.kind];
  const {evidence,complete} = evaluate({source,expected:task.expected,add});
  source.structure(add);
  if (!native || source.scripted) add("C1","Hapus JavaScript dan atribut event dari jawaban HTML.",false);
  const scope = {
    landmarks:"landmark dan heading",hierarchy:"bagian katalog dan heading",labels:"label, bantuan, dan tombol",
    links:"kedua tautan dengan teks dan href",table:"caption, header, dan seluruh sel tabel",form:"kontrol, pilihan, dan tombol yang diminta",
  }[task.kind];
  if (evidence) source.wrappers(add);
  if (!complete) {
    add("E2","Lengkapi "+scope+" agar pembungkus dapat dinilai sepenuhnya.",false);
    add("Q2","Lengkapi "+scope+" agar format dapat dinilai sepenuhnya.",false);
  }
  source.attributes(add);
  if (!complete) add("Q1","Lengkapi "+scope+" untuk menilai seluruh atribut.",false);
  return evidence;
}
