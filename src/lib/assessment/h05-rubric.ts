import type { AssessmentComponent, Exercise, RubricConfig, RubricIndicator, RubricWeights } from "../types";

export const H05_RUBRIC_VERSION="h05-60-20-20-v1";
export const H05_COMPONENTS:{key:AssessmentComponent;label:string;weight:number;indicators:RubricIndicator[]}[]=[
 {key:"correctness",label:"Correctness",weight:60,indicators:[
  {id:"C1",title:"Form dan pengiriman",description:"Form sesuai kontrak, tombol submit bila diminta, dan penyelesaian memakai HTML tanpa JavaScript."},
  {id:"C2",title:"Kontrol dan tipe input",description:"Kontrol dengan name dan tipe sesuai soal berada pada form yang benar serta tidak disabled/readonly."},
  {id:"C3",title:"Constraints dan pilihan",description:"Atribut required, batas nilai/panjang, step, dan pilihan select sesuai kontrak soal."},
  {id:"C4",title:"Label kontrol",description:"Setiap kontrol yang diminta mempunyai label berteks yang terhubung melalui for/id atau pembungkus label."},
 ]},
 {key:"efficiency",label:"Efisiensi",weight:20,indicators:[
  {id:"E1",title:"Tanpa duplikasi field",description:"Setiap name field yang diminta muncul paling banyak satu kali pada form; field yang belum ada dinilai pada correctness."},
  {id:"E2",title:"Wrapper secukupnya",description:"Tidak ada div/span tanpa atribut yang kosong, atau hanya membungkus satu elemen tanpa teks langsung. Wrapper beratribut tidak dipenalti."},
 ]},
 {key:"quality",label:"Kualitas kode",weight:20,indicators:[
  {id:"Q1",title:"Struktur markup",description:"Parser tidak menemukan kesalahan struktur dan tag non-void yang wajib ditutup memiliki penutup eksplisit. Fragmen form diterima tanpa doctype."},
  {id:"Q2",title:"Format dan indentasi",description:"Tag pembuka dalam form berada pada baris terpisah dan indentasinya konsisten dengan kedalaman elemen. Spasi atau tab boleh digunakan."},
 ]},
];
export function defaultH05Rubric():RubricConfig {
 return {version:H05_RUBRIC_VERSION,criteria_version:H05_RUBRIC_VERSION,weights:Object.fromEntries(H05_COMPONENTS.map(c=>[c.key,c.weight])) as RubricWeights,created_at:null};
}

export type H05Field={name:string;tag:"input"|"select";type?:string;constraints:Record<string,string|true>;options?:string[]};
export type H05Contract={instructions:string;formId?:string;method?:string;action?:string;submit:boolean;fields:H05Field[]};
export const H05_CONTRACTS:Record<string,H05Contract>={
 "simpus-h05-1-v1":{
  instructions:"Buat form #buku method=post action=proses_tambah.php; input judul required, input stok type=number min=0 step=1 required dan label masing-masing. Sediakan button type=submit.",
  formId:"buku",method:"post",action:"proses_tambah.php",submit:true,
  fields:[{name:"judul",tag:"input",type:"text",constraints:{required:true}},{name:"stok",tag:"input",type:"number",constraints:{min:"0",step:"1",required:true}}],
 },
 "simpus-h05-2-v1":{
  instructions:"Buat form dengan label/input nama required dan no_anggota type=text required maxlength=20. Nomor A001 harus dapat diterima. Tambahkan tombol submit.",submit:true,
  fields:[{name:"nama",tag:"input",type:"text",constraints:{required:true}},{name:"no_anggota",tag:"input",type:"text",constraints:{required:true,maxlength:"20"}}],
 },
 "simpus-h05-3-v1":{
  instructions:"Buat form dengan tahun type=number required min=1900 max=2026 step=1 dan select kategori required (pilihan kosong, Web, Umum). Setiap kontrol berlabel.",submit:false,
  fields:[{name:"tahun",tag:"input",type:"number",constraints:{required:true,min:"1900",max:"2026",step:"1"}},{name:"kategori",tag:"select",constraints:{required:true},options:["","Web","Umum"]}],
 },
};

/** Editing a task's instructions requires an explicit new rubric contract, never a silent reuse. */
export function getH05Contract(exercise:Pick<Exercise,"id"|"instructions"|"kcs">) {
 const contract=H05_CONTRACTS[exercise.id];
 return exercise.kcs.length===1&&exercise.kcs[0].id==="H05"&&contract?.instructions===exercise.instructions?contract:null;
}
