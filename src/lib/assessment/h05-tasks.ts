import { analysisTask } from "./analysis";
import type { HtmlField, HtmlTaskContract } from "./html-rubrics";
import { buildTask, docs, jobsheet, list, mapTasks, withIds, type TaskText } from "./task-builder";

// Jobsheet 01 sections 4.1-4.5 and 6.1-6.4: the kind of data decides the control, required and limits.
// Later jobsheets supply method, action, hidden values and the loan form. Labels belong to H02.
type Limit = "min"|"max"|"minlength"|"maxlength"|"value";
type Field = {
  name:string; label:string; type?:"text"|"number"|"email"|"password"|"hidden"; example?:string;
  /** Neither flag: a list whose first choice is always selected, so required has no effect. */
  required?:true; optional?:true;
  limits?:Partial<Record<Limit,number>>;
  options?:[string,string][];
};
type FormTask = TaskText & { method:"get"|"post"; action:string; button:string; fields:Field[] };
const practicum="KC/kode-praktikum/";

const title:Field={name:"judul",label:"Judul",required:true,limits:{maxlength:255}};
const author:Field={name:"pengarang",label:"Pengarang",required:true,limits:{maxlength:255}};
const year:Field={name:"tahun",label:"Tahun Terbit",type:"number",required:true,limits:{min:1900,max:2026}};
const isbn:Field={name:"isbn",label:"ISBN",optional:true,limits:{maxlength:50}};
const stock:Field={name:"stok",label:"Stok",type:"number",required:true,limits:{min:0}};
const categories:[string,string][]=[["fiksi","Fiksi"],["non-fiksi","Non-Fiksi"],["referensi","Referensi"]];
const category:Field={name:"kategori",label:"Kategori",options:categories};
const memberName:Field={name:"nama",label:"Nama",required:true};
const memberNumber:Field={name:"no_anggota",label:"No. Anggota",example:"A001",required:true,limits:{maxlength:20}};
const username:Field={name:"username",label:"Username",required:true,limits:{maxlength:50}};
const password:Field={name:"password",label:"Password",type:"password",required:true,limits:{minlength:6}};
const memberChoice:Field={name:"anggota_id",label:"Anggota",required:true,options:[["","Pilih Anggota"],["A001","Siti Aminah"],["A002","Budi Santoso"]]};
const bookChoice:Field={name:"buku_id",label:"Buku",required:true,options:[["","Pilih Buku"],["B001","Laskar Pelangi"],["B002","Bumi Manusia"]]};

const tasks: Record<number,FormTask> = {
  4: {
    title:"Perbaiki isian stok buku",activity_type:"debugging",difficulty:0.3,
    prompt:"Form tambah buku menerima stok berupa huruf dan dapat dikirim tanpa stok. Batas terkecilnya juga keliru karena buku yang habis memiliki stok 0. Perbaiki isian stok.",
    method:"post",action:"proses_tambah.php",button:"Simpan",fields:[title,stock],
    starter:`<form method="post" action="proses_tambah.php">
  <label for="judul">Judul</label>
  <input type="text" id="judul" name="judul" required maxlength="255">
  <label for="stok">Stok</label>
  <input type="text" id="stok" name="stok" min="1">
  <button type="submit">Simpan</button>
</form>`,
    hints:["Isian judul sudah benar. Periksa jenis data, kewajiban, dan batas pada stok.","Gunakan type=\"number\" untuk stok, ubah nilai min menjadi 0, lalu tambahkan required."],
    sources:[docs+"04-buku-tambah-html.md",jobsheet+"buku/tambah.html"],
  },
  5: {
    title:"Tambahkan isian email anggota",activity_type:"modification",difficulty:0.3,
    prompt:"Petugas ingin menyimpan email anggota. Tambahkan isian email yang boleh dikosongkan dan pertahankan isian yang sudah ada.",
    method:"post",action:"proses_tambah.php",button:"Simpan",fields:[memberName,memberNumber,{name:"email",label:"Email",type:"email",optional:true,limits:{maxlength:100}}],
    starter:`<form method="post" action="proses_tambah.php">
  <label for="nama">Nama</label>
  <input type="text" id="nama" name="nama" required>
  <label for="no_anggota">No. Anggota</label>
  <input type="text" id="no_anggota" name="no_anggota" required maxlength="20">
  <button type="submit">Simpan</button>
</form>`,
    hints:["HTML memiliki tipe input khusus untuk alamat email.","Tambahkan satu input di atas tombol dengan type=\"email\" dan maxlength. Jangan menulis required karena email boleh kosong."],
    sources:[docs+"06-anggota-tambah-html.md",docs+"07-rangkuman-latihan.md",jobsheet+"anggota/tambah.html"],
  },
  6: {
    title:"Masukkan isian login ke dalam form",activity_type:"restructuring",difficulty:0.3,
    prompt:"Tombol Masuk tidak mengirim data karena isian login berada di luar form. Susun ulang agar semuanya menjadi satu form.",
    method:"post",action:"proses_login.php",button:"Masuk",fields:[username,password],
    starter:`<form method="post" action="proses_login.php">
</form>
<label for="username">Username</label>
<input type="text" id="username" name="username" required maxlength="50">
<label for="password">Password</label>
<input type="password" id="password" name="password" required minlength="6">
<button type="submit">Masuk</button>`,
    hints:["Form hanya mengirim isian yang menjadi bagiannya.","Pindahkan </form> ke bawah tombol Masuk, lalu rapikan indentasi isi form. Atribut setiap input sudah benar."],
    sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-10/auth/login.php"],
  },
  7: {
    title:"Buat form pencarian buku",activity_type:"from_scratch",difficulty:0.3,
    prompt:"Mulai dengan editor kosong. Buat form pencarian untuk halaman daftar buku. Kata kunci wajib diisi agar pencarian kosong tidak terkirim.",
    method:"get",action:"list.php",button:"Cari",fields:[{name:"q",label:"Cari Judul Buku",required:true,limits:{maxlength:100}}],
    starter:"",
    hints:["Pencarian hanya membaca data, jadi kata kunci boleh tampil di alamat halaman.","Tulis <form method=\"get\" action=\"list.php\">, satu input teks bernama q, lalu satu tombol submit di dalamnya."],
    sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-13/buku/list.php"],
  },
  8: {
    title:"Perbaiki form tambah anggota",activity_type:"debugging",difficulty:0.5,
    prompt:"Data anggota muncul di alamat halaman, nomor A001 tidak dapat diisikan, dan anggota tanpa alamat ditolak. Batas panjang nomor HP juga tidak bekerja. Perbaiki keempatnya.",
    method:"post",action:"proses_tambah.php",button:"Simpan",
    fields:[memberName,memberNumber,{name:"alamat",label:"Alamat",optional:true},{name:"no_hp",label:"No. HP",optional:true,limits:{maxlength:30}}],
    starter:`<form method="get" action="proses_tambah.php">
  <label for="nama">Nama</label>
  <input type="text" id="nama" name="nama" required>
  <label for="no_anggota">No. Anggota</label>
  <input type="number" id="no_anggota" name="no_anggota" required maxlength="20">
  <label for="alamat">Alamat</label>
  <input type="text" id="alamat" name="alamat" required>
  <label for="no_hp">No. HP</label>
  <input type="text" id="no_hp" name="no_hp" max="30">
  <button type="submit">Simpan</button>
</form>`,
    hints:["Cocokkan setiap keluhan dengan satu atribut: cara pengiriman, tipe, kewajiban, dan batas panjang.","Gunakan method post dan type text untuk nomor anggota. Hapus required pada alamat. Panjang teks dibatasi dengan maxlength, bukan max."],
    sources:[docs+"06-anggota-tambah-html.md",jobsheet+"anggota/tambah.html",practicum+"jobsheet-13/anggota/tambah.php"],
  },
  9: {
    title:"Ubah pencarian menjadi filter riwayat",activity_type:"modification",difficulty:0.5,
    prompt:"Form pencarian buku akan dipakai ulang di halaman riwayat peminjaman. Ganti kotak teks dengan pilihan anggota dan arahkan form ke halaman riwayat.",
    method:"get",action:"riwayat.php",button:"Tampilkan",fields:[memberChoice],
    starter:`<form method="get" action="list.php">
  <label for="q">Cari Judul Buku</label>
  <input type="text" id="q" name="q" required>
  <button type="submit">Cari</button>
</form>`,
    hints:["Pilihan yang sudah diketahui lebih tepat memakai daftar daripada kotak teks.","Ganti input dengan <select name=\"anggota_id\" required>. Letakkan <option value=\"\"> di posisi pertama, lalu ubah action."],
    sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-13/peminjaman/riwayat.php"],
  },
  10: {
    title:"Satukan dua form tambah buku",activity_type:"restructuring",difficulty:0.5,
    prompt:"Isian buku terbagi dalam dua form, sehingga setiap tombol hanya mengirim sebagian data. Satukan menjadi satu form dengan satu tombol.",
    method:"post",action:"proses_tambah.php",button:"Simpan",fields:[title,author,stock,{...category,options:categories.slice(0,2)}],
    starter:`<form method="post" action="proses_tambah.php">
  <label for="judul">Judul</label>
  <input type="text" id="judul" name="judul" required maxlength="255">
  <label for="pengarang">Pengarang</label>
  <input type="text" id="pengarang" name="pengarang" required maxlength="255">
  <button type="submit">Simpan</button>
</form>
<form method="post" action="proses_tambah.php">
  <label for="stok">Stok</label>
  <input type="number" id="stok" name="stok" required min="0">
  <label for="kategori">Kategori</label>
  <select id="kategori" name="kategori">
    <option value="fiksi">Fiksi</option>
    <option value="non-fiksi">Non-Fiksi</option>
  </select>
  <button type="submit">Simpan</button>
</form>`,
    hints:["Satu pengiriman data memerlukan satu pasangan <form> dan satu tombol submit.","Hapus tombol pertama beserta </form> dan <form> yang memisahkan kedua bagian. Isian lainnya tidak perlu diubah."],
    sources:[docs+"04-buku-tambah-html.md",jobsheet+"buku/tambah.html"],
  },
  11: {
    title:"Buat form registrasi petugas",activity_type:"from_scratch",difficulty:0.5,
    prompt:"Buat form registrasi petugas dari awal. Tentukan tipe, kewajiban, dan batas setiap isian berdasarkan kebutuhan datanya.",
    method:"post",action:"proses_register.php",button:"Daftar",fields:[memberName,username,password],
    starter:"",
    hints:["Data akun sebaiknya tidak tampil di alamat halaman. Kata sandi juga memerlukan tipe input khusus.","Gunakan method post. Beri required pada ketiga input, maxlength untuk username, serta type password dan minlength untuk kata sandi."],
    sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-10/auth/register.php"],
  },
  12: {
    title:"Perbaiki form tambah buku",activity_type:"debugging",difficulty:0.7,
    prompt:"Tombol Simpan tidak mengirim form, batas tahunnya mustahil dipenuhi, dan nilai kategori tidak akan ikut terkirim. Temukan penyebabnya, termasuk kesalahan lain pada isian dan pilihan.",
    method:"post",action:"proses_tambah.php",button:"Simpan",fields:[title,year,isbn,category],
    starter:`<form method="post" action="proses_tambah.php">
  <label for="judul">Judul</label>
  <input type="text" id="judul" name="judul" required maxlength="255">
  <label for="tahun">Tahun Terbit</label>
  <input type="number" id="tahun" name="tahun" required min="2026" max="1900">
  <label for="isbn">ISBN</label>
  <input type="text" id="isbn" name="isbn" required maxlength="50">
  <label for="kategori">Kategori</label>
  <select id="kategori">
    <option value="fiksi">Fiksi</option>
    <option value="fiksi">Non-Fiksi</option>
    <option value="referensi">Referensi</option>
  </select>
</form>
<button type="submit">Simpan</button>`,
    hints:["Bandingkan setiap isian dengan daftar kebutuhan. Periksa juga letak tombol dan nilai value pada pilihan.","Pindahkan tombol ke dalam form, tukar min dan max, hapus required pada ISBN, beri name pada select, lalu perbaiki value pilihan kedua."],
    sources:[docs+"04-buku-tambah-html.md",jobsheet+"buku/tambah.html",practicum+"jobsheet-13/buku/tambah.php"],
  },
  13: {
    title:"Ubah form tambah menjadi form edit",activity_type:"modification",difficulty:0.7,
    prompt:"Form tambah buku akan dipakai untuk mengedit buku dengan id 4. Id harus ikut terkirim tanpa terlihat. Tambahkan pula isian dan pilihan yang belum tersedia.",
    method:"post",action:"proses_edit.php",button:"Update",fields:[{name:"id",label:"",type:"hidden",limits:{value:4}},title,year,category],
    starter:`<form method="post" action="proses_tambah.php">
  <label for="judul">Judul</label>
  <input type="text" id="judul" name="judul" required maxlength="255">
  <label for="kategori">Kategori</label>
  <select id="kategori" name="kategori">
    <option value="fiksi">Fiksi</option>
    <option value="non-fiksi">Non-Fiksi</option>
  </select>
  <button type="submit">Simpan</button>
</form>`,
    hints:["Ada empat perubahan: tujuan form, satu nilai tersembunyi, satu isian angka, dan satu pilihan.","Gunakan <input type=\"hidden\" name=\"id\" value=\"4\">. Tambahkan isian tahun beserta batasnya, lalu pilihan referensi."],
    sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-13/buku/edit.php"],
  },
  14: {
    title:"Rapikan pilihan form peminjaman",activity_type:"restructuring",difficulty:0.7,
    prompt:"Pilihan anggota dan buku tercampur, dan sebagian isian berada di luar form. Kelompokkan setiap pilihan pada daftar yang tepat dan susun menjadi satu form.",
    method:"post",action:"proses_tambah.php",button:"Simpan Peminjaman",fields:[memberChoice,bookChoice],
    starter:`<form method="post" action="proses_tambah.php">
  <label for="anggota_id">Anggota</label>
  <select id="anggota_id" name="anggota_id" required>
    <option value="A001">Siti Aminah</option>
    <option value="B001">Laskar Pelangi</option>
    <option value="">Pilih Anggota</option>
  </select>
</form>
<label for="buku_id">Buku</label>
<select id="buku_id" name="buku_id" required>
  <option value="B002">Bumi Manusia</option>
  <option value="">Pilih Buku</option>
  <option value="A002">Budi Santoso</option>
</select>
<button type="submit">Simpan Peminjaman</button>`,
    hints:["Nilai anggota diawali A, sedangkan nilai buku diawali B. Pilihan kosong berfungsi sebagai petunjuk awal.","Tukar pilihan yang salah tempat, letakkan pilihan kosong di posisi pertama, lalu pindahkan </form> ke bawah tombol."],
    sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-13/peminjaman/tambah.php"],
  },
  15: {
    title:"Buat form tambah buku lengkap",activity_type:"from_scratch",difficulty:0.7,
    prompt:"Buat form tambah buku lengkap dari awal. Pilih kontrol yang sesuai untuk teks, angka, dan pilihan.",
    method:"post",action:"proses_tambah.php",button:"Simpan",fields:[title,author,year,isbn,stock,category],
    starter:"",
    hints:["Kelompokkan enam isian menurut datanya: tiga teks, dua angka, dan satu pilihan.","Gunakan type number beserta min atau max untuk tahun dan stok. Gunakan select dengan tiga option untuk kategori. ISBN ditulis tanpa required."],
    sources:[docs+"04-buku-tambah-html.md",jobsheet+"buku/tambah.html"],
  },
};

const kinds={text:"teks",number:"angka",email:"alamat email",password:"kata sandi",hidden:"nilai tersembunyi"};
const limitText:Record<Limit,(n:number)=>string>={min:n=>"paling kecil "+n,max:n=>"paling besar "+n,
  minlength:n=>"paling sedikit "+n+" karakter",maxlength:n=>"paling banyak "+n+" karakter",value:n=>"berisi "+n};
const limits=(f:Field)=>Object.entries(f.limits??{}) as [Limit,number][];

function describe(f:Field) {
  if (f.options) {
    const values=f.options.map(([value])=>value).filter(Boolean);
    return `${f.name}: daftar pilihan dengan value ${list(values)}${f.required ? ", wajib dipilih, diawali satu pilihan kosong" : ""}`;
  }
  if (f.type==="hidden") return `${f.name}: ${kinds.hidden} ${limits(f).map(([key,n])=>limitText[key](n)).join(", ")}`;
  return [`${f.name}: ${kinds[f.type??"text"]}${f.example ? " seperti "+f.example : ""}`,
    f.required ? "wajib diisi" : "boleh kosong",...limits(f).map(([key,n])=>limitText[key](n))].join(", ");
}

function markup({name,label,type="text",required,options,...rest}:Field) {
  const caption=`  <label for="${name}">${label}</label>`, flag=required ? " required" : "";
  if (options) return [caption,`  <select id="${name}" name="${name}"${flag}>`,...options.map(([value,text])=>`    <option value="${value}">${text}</option>`),"  </select>"];
  const extra=Object.entries(rest.limits??{}).map(([key,n])=>` ${key}="${n}"`).join("");
  return type==="hidden" ? [`  <input type="hidden" name="${name}"${extra}>`] : [caption,`  <input type="${type}" id="${name}" name="${name}"${flag}${extra}>`];
}

function formTask({method,action,button,fields,...t}:FormTask):HtmlTaskContract {
  const expected=fields.map(({name,type="text",required,optional,options,limits={}}):HtmlField=>({
    name,tag:options ? "select" : "input",...(options ? {} : {type}),...(optional ? {optional} : {}),
    constraints:{...(required ? {required} : {}),...Object.fromEntries(Object.entries(limits).map(([key,n])=>[key,String(n)]))},
    ...(options ? {options:options.map(([value])=>value)} : {}),
  }));
  const one="const one=name=>{const n=document.querySelectorAll('[name=\"'+name+'\"]');return n.length===1?n[0]:null;};";
  const every=(rows:unknown[],args:string,rule:string)=>`(()=>{${one}return ${JSON.stringify(rows)}.every(([name,${args}])=>{const n=one(name);return !!n&&${rule};});})()`;
  const flags=fields.filter(f=>f.required||f.optional).map(f=>[f.name,!!f.required]);
  const bounds=fields.flatMap(f=>limits(f).map(([key,n])=>[f.name,key,n]));
  const choices=fields.filter(f=>f.options).map(f=>[f.name,f.options!.map(([value])=>value)]);
  return buildTask("H05",t,{
    kind:"form",expected:{method,action,submit:true,fields:expected},
    lines:[
      `Gunakan satu <form> dengan method ${method} dan action ${action}.`,
      "Sediakan isian dengan name berikut, tanpa isian tambahan:\n"+fields.map(f=>"• "+describe(f)).join("\n"),
      "Letakkan satu <button type=\"submit\"> di dalam form.",
      "Label dan teks tombol hanya pendukung, jadi tidak dinilai.",
    ],
    solution:[`<form method="${method}" action="${action}">`,...fields.flatMap(markup),`  <button type="submit">${button}</button>`,"</form>"],
    tests:[
      ["Form dan pengiriman",`document.querySelectorAll('form').length===1 && document.querySelector('form').getAttribute('method')?.toLowerCase()===${JSON.stringify(method)} && document.querySelector('form').getAttribute('action')===${JSON.stringify(action)} && document.querySelectorAll('form button[type=submit]').length===1 && !document.querySelector('form button[type=submit]').disabled`],
      ["Kontrol sesuai kebutuhan",every(expected.map(f=>[f.name,f.tag,f.type??""]),"tag,type","n.localName===tag&&(!type||n.type===type)&&!!n.form&&!n.disabled&&!n.readOnly")],
      ["Isian wajib dan boleh kosong",`!document.querySelector('form[novalidate]') && ${every(flags,"required","n.required===required")}`],
      ["Batas data dan pilihan",[
        ...(bounds.length ? [every(bounds,"key,value","!!n.getAttribute(key)?.trim()&&Number(n.getAttribute(key))===value")] : []),
        ...(choices.length ? [every(choices,"values","JSON.stringify([...n.options].map(o=>o.value).sort())===JSON.stringify([...values].sort())&&(values[0]!==''||n.options[0].value==='')")] : []),
      ].join(" && ")],
    ],
  });
}

const analysis: Record<number,HtmlTaskContract> = {
  16: analysisTask("H05",{
    title:"Baca form tambah buku",difficulty:0.3,sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-13/buku/tambah.php"],
    snippet:`<form method="post" action="proses_tambah.php">
  <label for="judul">Judul</label>
  <input type="text" id="judul" name="judul" required>
  <label for="isbn">ISBN</label>
  <input type="text" id="isbn" name="isbn">
  <label for="stok">Stok</label>
  <input type="number" id="stok" name="stok" min="0" required>
  <button type="submit">Simpan</button>
</form>`,
    hints:["Baca atribut pada <form> untuk mengetahui tujuan pengiriman.","Pada setiap input, periksa name, required, dan min. Masing-masing mengatur hal yang berbeda."],
    questions:[
      {prompt:"Ke mana data dikirim saat tombol Simpan dipilih?",options:["Ke halaman daftar buku","Ke proses_tambah.php","Data tidak dikirim"],answer:"B",explanation:"Atribut action menentukan berkas yang menerima data."},
      {prompt:"Atribut mana yang menjadi nama data judul saat dikirim?",options:["name=\"judul\"","id=\"judul\"","for=\"judul\""],answer:"A",explanation:"Server mengenali data dari name. Atribut id dan for menghubungkan label dengan input."},
      {prompt:"Isian mana yang boleh dikosongkan?",options:["Judul","Stok","ISBN"],answer:"C",explanation:"ISBN ditulis tanpa required karena tidak semua buku memilikinya."},
      {prompt:"Nilai stok mana yang ditolak browser?",options:["-1","0","12"],answer:"A",explanation:"min=\"0\" menerima nol dan angka di atasnya, tetapi menolak nilai negatif."},
    ],
  }),
  17: analysisTask("H05",{
    title:"Telusuri form tambah anggota",difficulty:0.5,sources:[docs+"06-anggota-tambah-html.md",practicum+"jobsheet-13/anggota/tambah.php"],
    snippet:`<form method="get" action="proses_tambah.php">
  <label for="nama">Nama</label>
  <input type="text" id="nama" name="nama">
  <label for="no_anggota">No. Anggota</label>
  <input type="number" id="no_anggota" name="no_anggota" required>
  <label for="no_hp">No. HP</label>
  <input type="text" id="no_hp" name="no_hp" max="30">
  <button type="submit">Simpan</button>
</form>`,
    hints:["Hubungkan setiap pertanyaan dengan satu atribut pada kode.","Ingat perbedaan get dan post, tipe number dan text, serta max dan maxlength."],
    questions:[
      {prompt:"Data anggota tidak boleh tampil di alamat halaman. Apa yang diubah?",options:["action menjadi list.php","method menjadi post","type tombol menjadi button"],answer:"B",explanation:"Dengan get, isian ditambahkan ke alamat halaman. Dengan post, isian dikirim di badan permintaan."},
      {prompt:"Mengapa nomor A001 tidak dapat diisikan?",options:["type=\"number\" hanya menerima angka","name memakai garis bawah","Isian itu wajib diisi"],answer:"A",explanation:"Nomor anggota memuat huruf, sehingga type=\"text\" lebih sesuai."},
      {prompt:"Nama anggota harus wajib diisi. Atribut apa yang kurang?",options:["min=\"1\"","type=\"name\"","required"],answer:"C",explanation:"required membuat browser menolak pengiriman saat isian masih kosong."},
      {prompt:"Bagaimana membatasi No. HP sampai 30 karakter?",options:["Ubah type menjadi number dan pertahankan max","Tambahkan min=\"30\"","Ganti max dengan maxlength"],answer:"C",explanation:"max membatasi nilai angka. Panjang teks dibatasi dengan maxlength."},
    ],
  }),
  18: analysisTask("H05",{
    title:"Audit form tambah buku",difficulty:0.7,sources:[docs+"04-buku-tambah-html.md",practicum+"jobsheet-13/buku/tambah.php"],
    snippet:`<form method="post" action="proses_tambah.php" novalidate>
  <label for="judul">Judul</label>
  <input type="text" id="judul" name="judul" required>
  <label for="tahun">Tahun Terbit</label>
  <input type="number" id="tahun" name="tahun" min="2026" max="1900" required>
  <label for="kategori">Kategori</label>
  <select id="kategori">
    <option value="fiksi">Fiksi</option>
    <option value="non-fiksi">Non-Fiksi</option>
  </select>
</form>
<button type="submit">Simpan</button>`,
    hints:["Periksa kode dari luar ke dalam: letak tombol, atribut form, lalu setiap isian.","Pemeriksaan browser dapat dimatikan pada <form>. Data tanpa name juga tidak dikirim."],
    questions:[
      {prompt:"Mengapa tombol Simpan tidak mengirim form?",options:["Teks tombol harus “Submit”","method harus bernilai get","Tombol berada di luar <form>"],answer:"C",explanation:"Tombol di luar form tidak terhubung dengan form, kecuali memakai atribut form yang menunjuk id-nya."},
      {prompt:"Mengapa nilai kategori tidak ikut terkirim?",options:["<select> tidak memiliki type","<select> tidak memiliki name","Pilihannya hanya dua"],answer:"B",explanation:"Isian tanpa name tidak dimasukkan ke data yang dikirim."},
      {prompt:"Tombol sudah dipindahkan ke dalam form. Mengapa judul kosong tetap dapat dikirim?",options:["novalidate mematikan pemeriksaan browser","required harus ditulis required=\"true\"","Judul memakai type=\"text\""],answer:"A",explanation:"required sudah benar, tetapi novalidate membuat browser melewati pemeriksaan isian."},
      {prompt:"Setelah novalidate dihapus, tahun 2005 ditolak. Apa perbaikannya?",options:["Ubah type menjadi text","Hapus atribut required pada isian tahun","Tukar nilai min dan max"],answer:"C",explanation:"Rentang yang benar dimulai dari min=\"1900\" sampai max=\"2026\"."},
    ],
  }),
};

export const h05Tasks=withIds("H05",{...mapTasks(tasks,formTask),...analysis});
