/** Typical wrong answers for H02-H05. Each one edits the reference solution and names the indicator it targets. */
import type {HtmlTaskContract} from "../src/lib/assessment/html-rubrics";

export type Mistake={indicator:"C1"|"C2"|"C3"|"C4"; note:string; edit:(html:string)=>string};
type Add=(indicator:Mistake["indicator"],note:string,edit:Mistake["edit"])=>void;

// An earlier mistake may already have removed the text. Such an edit leaves the answer unchanged.
const replaceLast=(html:string,search:string|undefined,value:string)=>{
  const at=search?html.lastIndexOf(search):-1;
  return at<0?html:html.slice(0,at)+value+html.slice(at+search!.length);
};
const last=(html:string,pattern:RegExp)=>html.match(pattern)?.at(-1);
const dropLine=(html:string,text:string)=>html.split("\n").filter(line=>!line.includes(text)).join("\n");
const renameTag=(html:string,from:string,to:string)=>html.replace(new RegExp("<(/?)"+from+"(?=[ >])","g"),"<$1"+to);

function pages({expected:e}:HtmlTaskContract,add:Add) {
  const parts=e.sections??[{title:e.sectionTitle!}], framed=!e.sections||!!e.page;
  add("C1","main ditulis sebagai div",html=>renameTag(html,"main","div"));
  add("C1","section terakhir ditulis sebagai div",html=>{
    const at=html.lastIndexOf("<section");
    return at<0?html:html.slice(0,at)+renameTag(html.slice(at),"section","div");
  });
  if(framed){
    add("C1","footer tidak ditulis",html=>html.replace(/\n<footer>.*<\/footer>/,""));
    add("C1","nav berada di luar header",html=>html.replace(/\n( {2}<nav[\s\S]*?<\/nav>)\n<\/header>/,(_,nav)=>"\n</header>\n"+nav.replace(/^ {2}/gm,"")));
  }
  add("C2","teks h1 berbeda",html=>html.replace(">"+e.title+"</h1>",">Perpustakaan</h1>"));
  add("C2","judul bagian terakhir memakai h3",html=>replaceLast(replaceLast(html,"<h2>","<h3>"),"</h2>","</h3>"));
  add("C2","teks judul bagian pertama berbeda",html=>html.replace(">"+parts[0].title+"</h2>",">Informasi</h2>"));
  if(parts.some(p=>p.cards))add("C2","judul kartu pertama memakai h4",html=>html.replace(/<h3>(.*?)<\/h3>/,"<h4>$1</h4>"));
  add("C3","nav tanpa aria-label",html=>html.replace(/ aria-label="[^"]*"/,""));
  add("C3","nama nav berbeda",html=>html.replace(/aria-label="[^"]*"/,'aria-label="Menu"'));
}

function labels({expected:e}:HtmlTaskContract,add:Add) {
  const helped=!!(e.helps?.length||e.helpId);
  add("C1","label terakhir kosong",html=>replaceLast(html,last(html,/>[^<]*<\/label>/g),"></label>"));
  add("C1","label pertama tidak ditulis",html=>html.replace(/ *<label[^>]*>.*?<\/label>\n/,""));
  if(e.labelTexts)add("C1","teks label pertama berbeda",html=>html.replace(/>[^<]*<\/label>/,">Isian</label>"));
  add("C2","for tidak sama dengan id",html=>html.replace(/for="[^"]*"/,'for="isian"'));
  add("C2","label terakhir tanpa for",html=>replaceLast(html,last(html,/ for="[^"]*"/g),""));
  add("C3","tombol tanpa teks",html=>html.replace(/>[^<]*<\/button>/,"></button>"));
  add("C3","teks tombol tidak sesuai",html=>html.replace(/>[^<]*<\/button>/,">OK</button>"));
  if(helped){
    add("C3","bantuan tidak terhubung",html=>html.replace(/ aria-describedby="[^"]*"/,""));
    add("C3","id bantuan berbeda",html=>html.replace(/(<(?:p|small) id=)"[^"]*"/,'$1"keterangan"'));
  }
}

function links({expected:e}:HtmlTaskContract,add:Add) {
  const [,path]=e.links![0], href=(value:string)=>(html:string)=>html.replace('href="'+path+'"','href="'+value+'"');
  add("C1","teks tautan tidak menjelaskan tujuan",html=>html.replace(/>[^<]+<\/a>/,">Klik di sini</a>"));
  add("C1","tautan terakhir tidak ditulis",html=>dropLine(html,">"+e.links!.at(-1)![0]+"</a>"));
  add("C2","path dimulai dari akar server",href("/"+path.replace(/^(\.\.\/)+/,"")));
  add("C2","path terikat pada localhost",href(new URL(path,e.base).href.replace("https://fixture.invalid","http://localhost")));
  add("C2","path memakai garis miring terbalik",html=>html.replace(/href="([^"]*\/[^"]*)"/,(_,value)=>'href="'+value.replaceAll("/","\\")+'"'));
  add("C3","jumlah ../ tidak tepat",href(path.startsWith("../")?path.slice(3):"../"+path));
  add("C3","nama berkas tujuan salah",html=>{
    const target=e.links!.at(-1)![1];
    return replaceLast(html,'href="'+target+'"','href="'+target.replace(/[\w-]+\.html$/,file=>file==="list.html"?"daftar.html":"list.html")+'"');
  });
  add("C3","dua tujuan tertukar",html=>{
    const second=e.links![1][1];
    return html.replace('href="'+path+'"','href="?"').replace('href="'+second+'"','href="'+path+'"').replace('href="?"','href="'+second+'"');
  });
}

function table({expected:e}:HtmlTaskContract,add:Add) {
  const [first,second]=e.headers!, data=e.data!, th=(text:string)=>'<th scope="col">'+text+"</th>", td=(text:string)=>"<td>"+text+"</td>";
  add("C1","tbody tidak ditulis",html=>html.replace(/ *<\/?tbody>\n/g,""));
  add("C1","table tanpa id",html=>html.replace(' id="daftar"',""));
  add("C1","baris header berada di tbody",html=>html.replace("  <thead>\n","  <tbody>\n").replace("  </thead>\n  <tbody>\n",""));
  add("C2","dua header pertama tertukar",html=>html.replace(th(first),"@").replace(th(second),th(first)).replace("@",th(second)));
  add("C2","header terakhir berbeda",html=>html.replace(th(e.headers!.at(-1)!),th("Keterangan")));
  add("C2","header pertama memakai td",html=>html.replace(th(first),td(first)));
  add("C3","dua sel pada baris pertama tertukar",html=>html.replace(td(data[0][0]),"@").replace(td(data[0][1]),td(data[0][0])).replace("@",td(data[0][1])));
  add("C3","sel terakhir tidak ditulis",html=>replaceLast(html,"\n      "+td(data.at(-1)!.at(-1)!),""));
  add("C3","baris terakhir tidak ditulis",html=>replaceLast(html,last(html,/ {4}<tr>\n(?: {6}<td>.*\n)+ {4}<\/tr>\n/g),""));
  add("C3","nilai pada baris terakhir salah salin",html=>replaceLast(html,td(data.at(-1)![1]),td(data[0][1]===data.at(-1)![1]?"-":data[0][1])));
  add("C4","caption tidak ditulis",html=>html.replace(/ *<caption>.*<\/caption>\n/,""));
  add("C4","caption berbeda",html=>html.replace(/<caption>.*<\/caption>/,"<caption>Data</caption>"));
  add("C4","header tanpa scope",html=>html.replaceAll(' scope="col"',""));
  add("C4","satu header tanpa scope",html=>replaceLast(html,' scope="col"',""));
}

function form({expected:e}:HtmlTaskContract,add:Add) {
  const fields=e.fields!, typed=fields.find(f=>f.type&&f.type!=="text"), optional=fields.find(f=>f.optional);
  const choice=fields.find(f=>f.options), filled=choice?.options!.filter(Boolean).at(-1);
  const inTag=(name:string,edit:(tag:string)=>string)=>(html:string)=>html.replace(new RegExp('<(?:input|select)[^>]*name="'+name+'"[^>]*>'),edit);
  if(e.method)add("C1","method salah",html=>html.replace('method="'+e.method+'"','method="'+(e.method==="post"?"get":"post")+'"'));
  if(e.action)add("C1","action tidak ditulis",html=>html.replace(/ action="[^"]*"/,""));
  if(e.submit)add("C1","tombol tidak mengirim form",html=>html.replace('type="submit"','type="button"'));
  else add("C1","isian tanpa form",html=>html.replace(/^<form>\n/,"").replace(/\n<\/form>$/,"").replace(/^ {2}/gm,""));
  add("C2","isian pertama tanpa name",inTag(fields[0].name,tag=>tag.replace(/ name="[^"]*"/,"")));
  add("C2","name isian terakhir salah",inTag(fields.at(-1)!.name,tag=>tag.replace(/ name="[^"]*"/,' name="data"')));
  if(typed)add("C2","tipe isian tidak sesuai data",inTag(typed.name,tag=>tag.replace(/type="[^"]*"/,'type="text"')));
  const required=fields.filter(f=>f.constraints.required);
  add("C3","satu isian wajib tanpa required",inTag(required.at(-1)!.name,tag=>tag.replace(" required","")));
  if(required.length>1)add("C3","seluruh isian tanpa required",html=>html.replaceAll(" required",""));
  if(optional)add("C3","isian yang boleh kosong diberi required",inTag(optional.name,tag=>tag.replace(">"," required>")));
  const limited=fields.flatMap(f=>Object.entries(f.constraints).filter(([,value])=>value!==true).map(([key,value])=>({name:f.name,key,value:String(value)})));
  for(const {name,key,value} of limited.slice(0,2)){
    add("C4",key+" pada "+name+" tidak ditulis",inTag(name,tag=>tag.replace(` ${key}="${value}"`,"")));
    add("C4",key+" pada "+name+" salah",inTag(name,tag=>tag.replace(`${key}="${value}"`,`${key}="${Number(value)+1}"`)));
  }
  if(choice){
    add("C4","satu pilihan tidak ditulis",html=>dropLine(html,`<option value="${filled}"`));
    add("C4","value satu pilihan salah",html=>html.replace(`<option value="${filled}"`,'<option value="lainnya"'));
  }
}

export function mistakesFor(task:HtmlTaskContract):Mistake[] {
  const found:Mistake[]=[];
  const add:Add=(indicator,note,edit)=>found.push({indicator,note,edit});
  if(task.kind==="document"||task.kind==="analysis")throw Error("Jenis soal ini memakai generator lain.");
  ({landmarks:pages,hierarchy:pages,labels,links,table,form})[task.kind](task,add);
  return found;
}

/** Changes that keep the answer correct but cost efficiency or quality points. */
export const styles:{note:string; edit:(html:string)=>string}[]=[
  {note:"",edit:html=>html},
  {note:"indentasi satu baris tidak sejajar",edit:html=>{
    const line=last(html,/^ *<(?:a|button|td|option|input|footer|section|li)\b.*$/gm);
    return replaceLast(html,line,"   "+line);
  }},
  {note:"ditulis dalam satu baris",edit:html=>html.replace(/\n\s*/g,"")},
  {note:"nilai atribut tanpa tanda kutip",edit:html=>html.replace(/="([\w.-]+)"/g,"=$1")},
  {note:"dibungkus div yang tidak diperlukan",edit:html=>{
    // Wrap the last top-level element, together with its closing tag.
    const lines=html.split("\n");
    let start=lines.length-1;
    while(start>0&&!/^<\w/.test(lines[start]))start--;
    return [...lines.slice(0,start),"<div>",...lines.slice(start).map(line=>"  "+line),"</div>"].join("\n");
  }},
];

/** Equally valid ways to write the same answer. They keep every point, alone or combined in this order. */
export const equivalents:{note:string; edit:(html:string)=>string}[]=[
  {note:"label membungkus isian",edit:html=>html.replace(/( *)<label for="[^"]*">([^<]*)<\/label>\n *<input([^>]*)>/g,
    (_,indent,text,attributes)=>`${indent}<label>${text}\n${indent}  <input${attributes}>\n${indent}</label>`)},
  {note:"titik dua pada label",edit:html=>html.replace(/(<label[^>]*>[^<\n]+)/g,"$1:")},
  {note:"urutan atribut dibalik",edit:html=>html.replace(/<(\w+)((?: [\w-]+(?:="[^"]*")?){2,})>/g,
    (_,tag,attributes)=>`<${tag} ${attributes.match(/[\w-]+(?:="[^"]*")?/g).reverse().join(" ")}>`)},
  {note:"path diawali ./",edit:html=>html.replace(/href="(?=\w)/g,'href="./')},
  {note:"method huruf besar",edit:html=>html.replace(/method="\w+"/,method=>method.toUpperCase())},
  {note:"required diberi nilai",edit:html=>html.replace(/ required(?=[ >])/g,' required="required"')},
  {note:"nama tag huruf besar",edit:html=>html.replace(/<\/?\w+/g,tag=>tag.toUpperCase())},
  {note:"kutip tunggal",edit:html=>html.replace(/="([^"]*)"/g,"='$1'")},
  {note:"indentasi empat spasi",edit:html=>html.replace(/^ +/gm,"$&$&")},
  {note:"baris kosong, komentar, dan akhir baris Windows",edit:html=>("<!-- Jawaban saya -->\n\n"+html).replace(/\n/g,"\r\n")},
];
