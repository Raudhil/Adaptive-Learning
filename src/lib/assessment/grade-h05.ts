import { parse, type DefaultTreeAdapterTypes as Tree } from "parse5";
import { parse as parseJS } from "@babel/parser";
import type { Code, CodeAssessment, Exercise, IndicatorAssessment,RubricConfig } from "../types";
import { H05_COMPONENTS,defaultH05Rubric,getH05Contract } from "./h05-rubric";

const isElement=(node:Tree.Node):node is Tree.Element=>"tagName" in node;
const attr=(node:Tree.Element|undefined,name:string)=>node?.attrs.find(a=>a.name===name)?.value;
const has=(node:Tree.Element|undefined,name:string)=>attr(node,name)!==undefined;
const children=(node:Tree.Node):Tree.ChildNode[]=>"childNodes" in node?node.childNodes:[];
function descendants(node:Tree.Node) {
 const result:Tree.Element[]=[],pending:Tree.Node[]=[node];
 while(pending.length){const next=pending.pop()!;if(isElement(next))result.push(next);pending.push(...children(next).slice().reverse());}
 return result;
}
function nodeText(node:Tree.Node) {
 let value="";const pending:Tree.Node[]=[node];
 while(pending.length){const next=pending.pop()!;if("value" in next)value+=next.value;pending.push(...children(next));}
 return value.trim();
}
function ancestor(node:Tree.Element,tag:string) {
 let parent=node.parentNode;
 while(parent){if(isElement(parent)&&parent.tagName===tag)return parent;parent="parentNode" in parent?parent.parentNode:null;}
 return undefined;
}
const optionalOrVoid=new Set("area base br col embed hr img input link meta param source track wbr html head body li p dt dd rt rp optgroup option colgroup thead tbody tfoot tr td th".split(" "));
const round=(n:number)=>Math.round(n*100)/100;

/** The server parses submitted source only; it never executes student HTML/JS. */
export function gradeH05(exercise:Exercise,code:Code,rubric:RubricConfig=defaultH05Rubric()):CodeAssessment|null {
 const contract=getH05Contract(exercise);if(!contract)return null;
 const errors:string[]=[];
 const doc=parse(code.html,{sourceCodeLocationInfo:true,onParseError:error=>errors.push(error.code)});
 const elements=descendants(doc),explicit=elements.filter(e=>e.sourceCodeLocation?.startTag);
 const forms=explicit.filter(e=>e.tagName==="form");
 const form=(contract.formId?forms.find(f=>attr(f,"id")===contract.formId):undefined)??forms[0];
 const belongs=(e:Tree.Element)=>has(e,"form")?!!attr(form,"id")&&attr(e,"form")===attr(form,"id"):!!form&&ancestor(e,"form")===form;
 const controls=explicit.filter(e=>["input","select","textarea","button"].includes(e.tagName)&&belongs(e));
 const field=(name:string)=>controls.find(e=>attr(e,"name")===name);
 const hasWork=!!form&&contract.fields.some(f=>field(f.name)?.tagName===f.tag);
 const checks:Record<string,{description:string;passed:boolean}[]>={};
 const add=(id:string,description:string,passed:boolean)=>(checks[id]??=[]).push({description,passed:hasWork&&passed});
 let nativeJS=false;
 try{nativeJS=parseJS(code.js,{sourceType:"script"}).program.body.length===0;}catch{}
 add("C1","Tepat satu form dengan identitas sesuai kontrak",!!form&&forms.length===1&&(!contract.formId||attr(form,"id")===contract.formId));
 if(contract.method)add("C1",`method=${contract.method}`,attr(form,"method")?.toLowerCase()===contract.method);
 if(contract.action)add("C1",`action=${contract.action}`,attr(form,"action")===contract.action);
 if(contract.submit)add("C1","Tombol bertipe submit tersedia",controls.some(e=>e.tagName==="button"&&attr(e,"type")?.toLowerCase()==="submit"));
 add("C1","HTML murni tanpa skrip atau event handler",nativeJS&&!explicit.some(e=>e.tagName==="script"||e.attrs.some(a=>a.name.startsWith("on"))));
 for(const expected of contract.fields){
  const control=field(expected.name);
  add("C2",`${expected.name}: kontrol ${expected.tag}${expected.type?` type=${expected.type}`:""} dapat diisi`,!!control&&control.tagName===expected.tag&&(!expected.type||(attr(control,"type")??"text").toLowerCase()===expected.type)&&!has(control,"disabled")&&!has(control,"readonly")&&!ancestor(control,"fieldset")?.attrs.some(a=>a.name==="disabled"));
  for(const [key,value] of Object.entries(expected.constraints)){
   const actual=attr(control,key);
   const numeric=actual?.trim()??"",validNumber=(key==="maxlength"?/^\d+$/:/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/).test(numeric);
   const matches=value===true?has(control,key):validNumber&&Number.isFinite(Number(numeric))&&Number(numeric)===Number(value);
   add("C3",`${expected.name}: ${key}${value===true?"":`=${value}`}`,control?.tagName===expected.tag&&matches);
  }
  if(expected.options){
   const options=control?descendants(control).filter(e=>e.tagName==="option"&&!has(e,"disabled")):[];
   for(const value of expected.options)add("C3",`${expected.name}: pilihan ${value||"kosong"}`,options.some(o=>(attr(o,"value")??nodeText(o))===value));
  }
  const id=attr(control,"id"),wrapping=control?ancestor(control,"label"):undefined;
  const linked=!!id&&explicit.some(e=>e.tagName==="label"&&attr(e,"for")===id&&nodeText(e).length>0)&&explicit.filter(e=>attr(e,"id")===id).length===1;
  add("C4",`${expected.name}: label berteks terhubung`,!!control&&(linked||!!wrapping&&!has(wrapping,"for")&&nodeText(wrapping).length>0));
  add("E1",`${expected.name}: tanpa duplikasi field`,controls.filter(e=>attr(e,"name")===expected.name).length<=1);
 }
 const wrappers=form?descendants(form).filter(e=>["div","span"].includes(e.tagName)&&e.attrs.length===0):[];
 const noDirectText=(e:Tree.Element)=>!e.childNodes.some(n=>"value" in n&&n.value.trim());
 add("E2","Tanpa wrapper kosong",!wrappers.some(e=>!e.childNodes.some(isElement)&&noDirectText(e)));
 add("E2","Tanpa wrapper satu anak tanpa atribut/teks",!wrappers.some(e=>e.childNodes.filter(isElement).length===1&&noDirectText(e)));
 add("Q1","Tanpa kesalahan struktur dari parser",errors.filter(e=>e!=="missing-doctype").length===0);
 add("Q1","Tag yang wajib ditutup mempunyai penutup",explicit.every(e=>optionalOrVoid.has(e.tagName)||!!e.sourceCodeLocation?.endTag));
 const formatted=form?descendants(form).filter(e=>e.sourceCodeLocation?.startTag):[];
 const lines=code.html.split(/\r?\n/),starts=formatted.map(e=>e.sourceCodeLocation!.startTag!);
 add("Q2","Tag pembuka pada baris terpisah",starts.length>1&&new Set(starts.map(s=>s.startLine)).size===starts.length);
 const indent=(e:Tree.Element)=>(lines[e.sourceCodeLocation!.startLine-1].match(/^[\t ]*/)?.[0]??"").length;
 const depth=(e:Tree.Element)=>{let n=0,parent=e.parentNode;while(parent&&parent!==form){n++;parent="parentNode" in parent?parent.parentNode:null;}return e===form?0:n+1;};
 const base=form?indent(form):0,nested=formatted.filter(e=>e!==form);
 const unit=nested.length?(indent(nested[0])-base)/depth(nested[0]):0;
 add("Q2","Indentasi mengikuti kedalaman elemen",unit>0&&formatted.every(e=>indent(e)===base+depth(e)*unit));
 const components=H05_COMPONENTS.map(component=>{
  const indicators:IndicatorAssessment[]=component.indicators.map(indicator=>{
   const evidence=checks[indicator.id]??[],passed=evidence.filter(c=>c.passed).length;
   return {...indicator,score:passed===0?0:passed===evidence.length?1:0.5,checks:evidence};
  });
  const score=indicators.reduce((sum,i)=>sum+i.score,0)/indicators.length;
  const weight=rubric.weights[component.key];
  return {key:component.key,label:component.label,weight,score,points:round(score*weight),indicators};
 });
 return {version:rubric.version,criteria_version:rubric.criteria_version,kc_id:"H05",source:"server-static-analysis",total:round(components.reduce((sum,c)=>sum+c.score*c.weight,0)),components};
}
