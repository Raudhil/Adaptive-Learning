import type { AssessmentComponent,RubricConfig,RubricIndicator,RubricWeights } from "../types";

export const HTML_KC_IDS=["H01","H02","H03","H04","H05"] as const;
export type HtmlKCId=typeof HTML_KC_IDS[number];
export const isHtmlKC=(id:string):id is HtmlKCId=>HTML_KC_IDS.some(k=>k===id);
export const HTML_KC_DEFINITIONS:Record<HtmlKCId,{ability:string;description:string;successIndicators:string[];prerequisites:string[];boundary:string}>={
 H01:{ability:"Menyusun kerangka dokumen HTML beserta metadata dan penempatan kontennya.",description:"Doctype, html/head/body eksplisit, bahasa, judul tab, charset, viewport dan deskripsi sesuai tugas.",successIndicators:["Kerangka dokumen lengkap","Bahasa dan metadata sesuai tugas","Judul berada di head","Konten berada di body"],prerequisites:[],boundary:"Hanya kerangka dan metadata dokumen. Semantik isi, tautan, tabel, dan kontrol form tidak dinilai sebagai kemampuan H01."},
 H02:{ability:"Menyusun struktur semantik dan hubungan aksesibilitas pada halaman.",description:"Landmark, hierarki heading, nama navigasi dan hubungan label dengan kontrol.",successIndicators:["Elemen sesuai fungsi","Hierarki atau hubungan label tepat","Nama dan konteks aksesibel"],prerequisites:["H01"],boundary:"Mengukur makna, hierarki, label dan konteks aksesibilitas. Tujuan href, constraints input, dan isi tabel bukan target H02."},
 H03:{ability:"Membuat tautan berteks dan path relatif yang menuju halaman atau aset yang diminta.",description:"Teks tautan, portabilitas href dan resolusi path relatif dari lokasi dokumen.",successIndicators:["Teks tautan sesuai tujuan","Path relatif portabel","Tujuan tautan benar"],prerequisites:["H01"],boundary:"Hanya elemen tautan dan href. Heading serta pembungkus navigasi disediakan sebagai pendukung dan tidak dinilai ulang."},
 H04:{ability:"Merepresentasikan data berkolom melalui struktur tabel HTML yang tepat.",description:"Struktur tabel, header kolom, pasangan data per baris dan keterangan tabel.",successIndicators:["Struktur tabel tepat","Header kolom tepat","Data sesuai pasangan kolom","Caption dan cakupan header tepat"],prerequisites:["H02"],boundary:"Semantik khusus tabel menjadi target H04. Kerangka dokumen, landmark umum dan form tidak diuji ulang."},
 H05:{ability:"Menyusun kontrol form dengan atribut pengiriman, tipe, dan constraints sesuai kebutuhan input.",description:"Kontrak pengiriman form, name, tipe kontrol, required, batas nilai/panjang dan pilihan select.",successIndicators:["Kontrak pengiriman tepat","Kontrol dan tipe input tepat","Isian wajib diterapkan","Batas data dan pilihan tepat"],prerequisites:["H02"],boundary:"Label dan kerangka dokumen merupakan pendukung. Hubungan label-kontrol adalah target H02; H05 hanya menilai kontrol, pengiriman dan constraints."},
};

export type HtmlComponent={key:AssessmentComponent;label:string;weight:number;indicators:RubricIndicator[]};
const c=(id:string,title:string,description:string):RubricIndicator=>({id,title,description});
const correctness:Record<HtmlKCId,RubricIndicator[]>={
 H01:[c("C1","Kerangka dokumen","Doctype HTML dan elemen html/head/body ditulis eksplisit dengan susunan dan penutup yang tepat."),c("C2","Bahasa dan metadata","Bahasa Indonesia pada html, charset UTF-8 di head serta viewport dan deskripsi jika diminta."),c("C3","Judul dokumen","Title berada pada head dan sesuai instruksi."),c("C4","Penempatan konten","Teks yang diminta berada di dalam body. Bentuk elemen pendukung bebas.")],
 H02:[c("C1","Elemen sesuai fungsi","Landmark atau label yang diminta tersedia sesuai perannya."),c("C2","Hierarki dan hubungan","Heading tersusun menurut bagian atau label terhubung ke kontrol yang benar."),c("C3","Nama dan konteks aksesibel","Navigasi diberi nama, atau kontrol mempunyai bantuan dan aksi yang dapat dipahami.")],
 H03:[c("C1","Teks tautan","Tautan memiliki teks yang sesuai tujuan yang diminta."),c("C2","Path relatif portabel","Href tidak kosong dan tidak terikat root, protokol, atau mesin tertentu."),c("C3","Resolusi tujuan","Path relatif menghasilkan tujuan yang benar dari lokasi dokumen pada soal.")],
 H04:[c("C1","Struktur tabel","Table dengan thead/tbody dan baris header tersedia."),c("C2","Header kolom","Teks dan urutan header sesuai data yang diminta."),c("C3","Pasangan data","Nilai pada setiap baris tetap berpasangan dengan kolomnya."),c("C4","Keterangan dan cakupan","Caption sesuai tabel dan header kolom memiliki scope=col.")],
 H05:[c("C1","Form dan pengiriman","Form, method/action bila diminta, dan aksi submit memenuhi kontrak soal."),c("C2","Kontrol dan tipe","Kontrol bernama dan bertipe sesuai kebutuhan serta dapat diisi."),c("C3","Isian wajib","Setiap kontrol wajib memakai required sesuai instruksi. Isian yang disebut boleh kosong ditulis tanpa required."),c("C4","Batas data dan pilihan","Min/max/step, minlength/maxlength, nilai tetap dan pilihan select sesuai kontrak data.")],
};
const efficiency:Record<HtmlKCId,[string,string]>={
 H01:["Satu pasang per elemen","Tulis tepat satu tag pembuka dan satu penutup untuk masing-masing html, head, body, dan title. Pemeriksaan memakai kode asli."],
 H02:["Landmark dan label","Gunakan jumlah landmark, bagian, dan heading sesuai soal. Untuk tugas label, gunakan satu label berteks per input dan referensi bantuan sesuai soal."],
 H03:["Tautan unik","Gunakan jumlah tautan sesuai soal, masing-masing berteks dengan href terisi. Setiap nama dan alamat tujuan hanya digunakan sekali, termasuk jika ditulis dengan path yang setara."],
 H04:["Ukuran tabel dan data","Gunakan satu tabel dengan satu caption, thead, dan tbody. Sesuaikan jumlah header, baris, dan sel per baris dengan data soal. Hindari baris ganda."],
 H05:["Form dan kontrol unik","Gunakan satu form, satu kontrol untuk tiap name, satu tombol submit bila diminta, dan satu opsi per nilai yang ditentukan."],
};
const attributes:Record<HtmlKCId,string>={
 H01:"Tulis nilai lang, charset serta name dan content pada meta yang diminta dalam tanda kutip. Hindari atribut berulang pada tag kerangka dan metadata.",
 H02:"Lengkapi aria-label dan id bagian, atau hubungan label dan aria-describedby sesuai tugas.",
 H03:"Tulis nilai href pada setiap tautan yang diminta.",
 H04:"Tulis id tabel dan scope pada setiap header kolom.",
 H05:"Lengkapi name kontrol, atribut pengiriman dan type tombol sesuai soal. Atribut boolean seperti required boleh ditulis tanpa nilai.",
};
export function getHtmlComponents(kcId:string):HtmlComponent[]{
 if(!isHtmlKC(kcId))return [];
 return [
  {key:"correctness",label:"Correctness",weight:60,indicators:correctness[kcId]},
  {key:"efficiency",label:"Efisiensi",weight:20,indicators:[
   c("E1",...efficiency[kcId]),
   kcId==="H01"?c("E2","Metadata secukupnya","Tanpa deklarasi charset di dalam head, skor E2 adalah 0. Gunakan metadata yang memiliki pengenal, tanpa pengulangan atau tag penutup meta."):
    c("E2","Pembungkus secukupnya","Lengkapi elemen yang diminta. Hindari div/span tanpa atribut yang kosong atau hanya membungkus satu elemen tanpa teks langsung di bagian tugas."),
  ]},
  {key:"quality",label:"Kualitas kode",weight:20,indicators:[
   c("Q1","Penulisan atribut",attributes[kcId]+(kcId==="H01"?"":" Gunakan tanda kutip untuk nilai atribut dan hindari atribut ganda.")),
   c("Q2","Format dan indentasi","Pisahkan tag pembuka pada baris berbeda dan ikuti kedalaman elemen saat mengatur indentasi. Penilaian penuh memerlukan bagian tugas yang lengkap."),
  ]},
 ];
}
export function defaultHtmlRubric(kcId:string):RubricConfig{
 if(!isHtmlKC(kcId))throw Error("Rubrik HTML belum tersedia untuk "+kcId);
 const revision=kcId==="H01"?"v4":"v3";
 return {version:`${kcId.toLowerCase()}-60-20-20-${revision}`,criteria_version:`${kcId.toLowerCase()}-criteria-${revision}`,weights:{correctness:60,efficiency:20,quality:20} satisfies RubricWeights,created_at:null};
}
