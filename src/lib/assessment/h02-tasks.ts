import { analysisTask } from "./analysis";
import type { HtmlTaskContract } from "./html-rubrics";
import { buildTask, docs, inWords, jobsheet, list, mapTasks, withIds, type TaskText } from "./task-builder";

// Jobsheet 01 sections 1.3, 2.2 and 4.3: page landmarks, heading levels and connected labels.
// Later jobsheets supply the login, registration and dashboard contexts.
type PageTask = TaskText & {
  nav: string;
  menu: [string,string][];
  sections: {title:string; text?:string; cards?:[string,string][]}[];
};
type LabelTask = TaskText & {
  controls: {name:string; id?:string; type?:string; label:string; help?:{id:string; text:string}}[];
  button: string;
};

const pages: Record<number,PageTask> = {
  6: {
    title:"Pakai ulang halaman buku untuk anggota",activity_type:"modification",difficulty:0.3,
    prompt:"Halaman Daftar Buku akan dipakai ulang sebagai halaman Daftar Anggota. Sesuaikan judul bagian dan nama menu tanpa mengubah susunan elemennya.",
    nav:"Navigasi utama",menu:[["Beranda","../index.html"],["Daftar Anggota","list.html"]],
    sections:[{title:"Daftar Anggota",text:"Data anggota perpustakaan."}],
    starter:`<header>
  <h1>SIMPUS-Mini</h1>
  <nav aria-label="Menu buku">
    <a href="../index.html">Beranda</a>
    <a href="list.html">Daftar Anggota</a>
  </nav>
</header>
<main>
  <section>
    <h2>Daftar Buku</h2>
    <p>Data anggota perpustakaan.</p>
  </section>
</main>
<footer>© 2026 SIMPUS-Mini</footer>`,
    hints:["Susunan halaman sudah benar. Ada dua teks yang masih menyebut buku.","Ganti nilai aria-label pada <nav> dan isi <h2>. Biarkan <h1> tetap sama karena ia nama aplikasi."],
    sources:[docs+"05-anggota-list-html.md",jobsheet+"anggota/list.html"],
  },
  7: {
    title:"Buat halaman pengumuman",activity_type:"from_scratch",difficulty:0.3,
    prompt:"Mulai dengan editor kosong. Buat halaman pengumuman perpustakaan dengan susunan header, main, lalu footer.",
    nav:"Navigasi utama",menu:[["Beranda","index.html"]],
    sections:[{title:"Pengumuman",text:"Perpustakaan tutup pada hari libur nasional."}],
    starter:"",
    hints:["Ingat pola setiap halaman SIMPUS-Mini: kepala halaman, isi utama, lalu kaki halaman.","Tulis <h1> dan <nav> di dalam <header>. Di <main>, buat satu <section> yang diawali <h2>. Akhiri dengan <footer>."],
    sources:[docs+"01-konsep-dasar.md",docs+"02-index-html.md"],
  },
  8: {
    title:"Perbaiki struktur halaman daftar buku",activity_type:"debugging",difficulty:0.5,
    prompt:"Pembaca layar menemukan menu tanpa nama dan dua judul utama pada halaman daftar buku. Letak menunya juga berbeda dari halaman SIMPUS-Mini lain. Perbaiki susunannya.",
    nav:"Navigasi utama",menu:[["Beranda","../index.html"],["Daftar Buku","list.html"]],
    sections:[{title:"Daftar Buku",text:"Lima judul tersedia."}],
    starter:`<header>
  <h1>SIMPUS-Mini</h1>
</header>
<nav>
  <a href="../index.html">Beranda</a>
  <a href="list.html">Daftar Buku</a>
</nav>
<main>
  <section>
    <h1>Daftar Buku</h1>
    <p>Lima judul tersedia.</p>
  </section>
</main>
<footer>© 2026 SIMPUS-Mini</footer>`,
    hints:["Satu halaman cukup memiliki satu <h1>. Periksa pula induk elemen <nav>.","Pindahkan <nav> ke dalam <header> dan beri aria-label. Turunkan judul bagian menjadi <h2>."],
    sources:[docs+"02-index-html.md",docs+"03-buku-list-html.md",jobsheet+"buku/list.html"],
  },
  9: {
    title:"Ubah beranda menjadi dashboard petugas",activity_type:"modification",difficulty:0.5,
    prompt:"Beranda akan menjadi dashboard petugas. Pertahankan bagian Ringkasan, tambahkan dua bagian baru setelahnya, lalu ganti nama menunya.",
    nav:"Navigasi petugas",menu:[["Beranda","index.html"],["Daftar Buku","buku/list.html"],["Daftar Anggota","anggota/list.html"]],
    sections:[{title:"Ringkasan",text:"12 buku, 8 anggota, 3 sedang dipinjam."},{title:"Aksi Cepat",text:"Catat peminjaman atau pengembalian."},{title:"Transaksi Terbaru",text:"Belum ada transaksi hari ini."}],
    starter:`<header>
  <h1>SIMPUS-Mini</h1>
  <nav aria-label="Navigasi utama">
    <a href="index.html">Beranda</a>
    <a href="buku/list.html">Daftar Buku</a>
    <a href="anggota/list.html">Daftar Anggota</a>
  </nav>
</header>
<main>
  <section>
    <h2>Ringkasan</h2>
    <p>12 buku, 8 anggota, 3 sedang dipinjam.</p>
  </section>
</main>
<footer>© 2026 SIMPUS-Mini</footer>`,
    hints:["Setiap kelompok informasi baru memerlukan bagian dan judulnya sendiri.","Tulis dua <section> setelah Ringkasan di dalam <main> yang sama. Awali masing-masing dengan <h2>, lalu ubah aria-label menu."],
    sources:["KC/kode-praktikum/jobsheet-04/docs/wireframe.md",jobsheet+"index.html"],
  },
  10: {
    title:"Ganti div dengan elemen semantik",activity_type:"restructuring",difficulty:0.5,
    prompt:"Halaman tambah buku tersusun dari <div>, sehingga perannya tidak dikenali pembaca layar. Ganti pembungkusnya dengan elemen semantik yang sesuai.",
    nav:"Navigasi utama",menu:[["Beranda","../index.html"],["Daftar Buku","list.html"]],
    sections:[{title:"Tambah Buku",text:"Isi data buku baru di halaman ini."}],
    starter:`<div class="header">
  <h1>SIMPUS-Mini</h1>
  <div class="menu">
    <a href="../index.html">Beranda</a>
    <a href="list.html">Daftar Buku</a>
  </div>
</div>
<div class="content">
  <div class="bagian">
    <h2>Tambah Buku</h2>
    <p>Isi data buku baru di halaman ini.</p>
  </div>
</div>
<div class="footer">© 2026 SIMPUS-Mini</div>`,
    hints:["Nama class menunjukkan peran setiap div, tetapi browser tidak mengartikannya sebagai landmark.","Ganti lima div menjadi header, nav, main, section dan footer. Ubah tag pembuka beserta penutupnya, lalu beri nama menu."],
    sources:[docs+"01-konsep-dasar.md",docs+"02-index-html.md",jobsheet+"buku/tambah.html"],
  },
  13: {
    title:"Audit halaman daftar anggota",activity_type:"debugging",difficulty:0.7,
    prompt:"Halaman daftar anggota disusun dari dua potongan kode. Akibatnya isi utama terpecah, tingkat heading melompat, dan menu tidak bernama. Perbaiki seluruh masalahnya.",
    nav:"Navigasi utama",menu:[["Beranda","../index.html"],["Tambah Anggota","tambah.html"]],
    sections:[{title:"Daftar Anggota",text:"Delapan anggota terdaftar."},{title:"Cara Mendaftar",text:"Isi form di halaman Tambah Anggota."}],
    starter:`<header>
  <h1>SIMPUS-Mini</h1>
  <nav aria-label="">
    <a href="../index.html">Beranda</a>
    <a href="tambah.html">Tambah Anggota</a>
  </nav>
</header>
<main>
  <section>
    <h3>Daftar Anggota</h3>
    <p>Delapan anggota terdaftar.</p>
  </section>
</main>
<main>
  <section>
    <h4>Cara Mendaftar</h4>
    <p>Isi form di halaman Tambah Anggota.</p>
  </section>
  <footer>© 2026 SIMPUS-Mini</footer>
</main>`,
    hints:["Hitung jumlah <main>, lalu periksa apakah tingkat heading turun satu per satu dari <h1>.","Satukan kedua section dalam satu <main>. Ubah kedua judul bagian menjadi <h2>, pindahkan footer ke luar main dan isi aria-label."],
    sources:[docs+"01-konsep-dasar.md",docs+"05-anggota-list-html.md",jobsheet+"anggota/list.html"],
  },
  15: {
    title:"Buat beranda dengan kartu ringkasan",activity_type:"from_scratch",difficulty:0.7,
    prompt:"Buat beranda SIMPUS-Mini dari awal. Beranda memuat sambutan dan ringkasan berisi tiga kartu yang masing-masing dapat berdiri sendiri.",
    nav:"Navigasi utama",menu:[["Beranda","index.html"],["Daftar Buku","buku/list.html"]],
    sections:[{title:"Selamat Datang di Sistem Perpustakaan Mini",text:"Kelola data buku dan anggota perpustakaan."},{title:"Ringkasan",cards:[["Total Buku","12"],["Total Anggota","8"],["Sedang Dipinjam","3"]]}],
    starter:"",
    hints:["Susun kerangka halaman terlebih dahulu. Setelah itu, isi dua bagian di dalam main.","Kartu berada di dalam section Ringkasan. Setiap <article> diawali <h3>, satu tingkat di bawah <h2>."],
    sources:[docs+"02-index-html.md",jobsheet+"index.html"],
  },
};

const labels: Record<number,LabelTask> = {
  4: {
    title:"Label kotak pencarian buku",activity_type:"completion",difficulty:0.3,
    prompt:"Kotak pencarian di halaman daftar buku belum menjelaskan isiannya. Lengkapi label dan teks tombol yang masih kosong.",
    controls:[{name:"q",id:"search-input",label:"Cari Judul Buku"}],button:"Cari",
    starter:`<form>
  <label></label>
  <input type="text" id="search-input" name="q">
  <button type="submit"></button>
</form>`,
    hints:["Label dan tombol sudah ada, tetapi keduanya belum berisi teks.","Isi label, lalu tulis for dengan nilai yang sama seperti id input. Nilai name tidak dipakai untuk menghubungkan label."],
    sources:[docs+"04-buku-tambah-html.md","KC/kode-praktikum/jobsheet-13/buku/list.php"],
  },
  5: {
    title:"Perbaiki label form login",activity_type:"debugging",difficulty:0.3,
    prompt:"Kursor tidak masuk ke kotak isian saat teks Username dipilih. Label untuk kata sandi juga menampilkan teks yang salah. Perbaiki label pada form login petugas.",
    controls:[{name:"username",label:"Username"},{name:"password",type:"password",label:"Password"}],button:"Masuk",
    starter:`<form>
  <label for="user">Username</label>
  <input type="text" id="username" name="username">
  <label for="password">Username</label>
  <input type="password" id="password" name="password">
  <button type="submit">Masuk</button>
</form>`,
    hints:["Bandingkan nilai for setiap label dengan id input di bawahnya.","Samakan for pada label pertama dengan id username. Pada label kedua, hubungannya sudah benar tetapi teksnya perlu diganti."],
    sources:[docs+"04-buku-tambah-html.md","KC/kode-praktikum/jobsheet-10/auth/login.php"],
  },
  11: {
    title:"Buat form login berlabel",activity_type:"from_scratch",difficulty:0.5,
    prompt:"Buat form login petugas dari awal. Petugas perlu mengetahui syarat panjang kata sandi sebelum mengisinya.",
    controls:[{name:"username",label:"Username"},{name:"password",type:"password",label:"Password",help:{id:"bantuan_password",text:"Minimal 6 karakter."}}],button:"Masuk",
    starter:"",
    hints:["Setiap input memerlukan pasangan label. Keterangan tambahan ditulis pada elemen terpisah.","Hubungkan label melalui for dan id. Beri id pada elemen bantuan, lalu tulis id itu di aria-describedby milik input password."],
    sources:[docs+"04-buku-tambah-html.md","KC/kode-praktikum/jobsheet-10/auth/login.php","KC/kode-praktikum/jobsheet-04/docs/wireframe.md"],
  },
  12: {
    title:"Lengkapi label form registrasi",activity_type:"completion",difficulty:0.7,
    prompt:"Form registrasi baru memuat kotak isian dan satu bantuan yang belum terhubung. Lengkapi label, bantuan, dan tombolnya agar setiap isian dapat dipahami.",
    controls:[{name:"nama",label:"Nama"},{name:"username",label:"Username",help:{id:"bantuan_username",text:"Gunakan huruf dan angka tanpa spasi."}},
      {name:"password",type:"password",label:"Password",help:{id:"bantuan_password",text:"Minimal 6 karakter."}}],button:"Daftar",
    starter:`<form>
  <label>Nama</label>
  <input type="text" id="nama" name="nama">
  <!-- Lengkapi label dan bantuan username. -->
  <input type="text" id="username" name="username">
  <!-- Lengkapi label password dan hubungkan bantuannya. -->
  <input type="password" id="password" name="password">
  <small id="bantuan_password">Minimal 6 karakter.</small>
  <button type="submit"></button>
</form>`,
    hints:["Ada tiga label dan dua bantuan yang harus terhubung ke input yang tepat.","Label memakai for. Bantuan memakai id yang disebut pada aria-describedby. Buat elemen bantuan baru untuk username."],
    sources:[docs+"04-buku-tambah-html.md","KC/kode-praktikum/jobsheet-10/auth/register.php"],
  },
  14: {
    title:"Tambah email dan bantuan pada form anggota",activity_type:"modification",difficulty:0.7,
    prompt:"Form anggota sudah memiliki dua isian yang benar. Tambahkan isian No. HP dan Email beserta labelnya, beri bantuan untuk Email, lalu perjelas teks tombol.",
    controls:[{name:"nama",label:"Nama"},{name:"no_anggota",label:"No. Anggota",help:{id:"bantuan_nomor",text:"Contoh: A001"}},
      {name:"no_hp",label:"No. HP"},{name:"email",type:"email",label:"Email",help:{id:"bantuan_email",text:"Contoh: nama@kampus.example"}}],button:"Simpan Anggota",
    starter:`<form>
  <label for="nama">Nama</label>
  <input type="text" id="nama" name="nama">
  <label for="no_anggota">No. Anggota</label>
  <input type="text" id="no_anggota" name="no_anggota" aria-describedby="bantuan_nomor">
  <small id="bantuan_nomor">Contoh: A001</small>
  <button type="submit">Simpan</button>
</form>`,
    hints:["Ikuti pola isian No. Anggota yang sudah lengkap.","Setiap input baru memerlukan id unik dan label. Untuk Email, tambahkan elemen bantuan serta aria-describedby yang menunjuk id bantuan itu."],
    sources:[docs+"06-anggota-tambah-html.md",docs+"07-rangkuman-latihan.md",jobsheet+"anggota/tambah.html"],
  },
};

function pageTask(t:PageTask):HtmlTaskContract {
  const titles=t.sections.map(s=>s.title), cards=t.sections.filter(s=>s.cards), quote=(s:string)=>`“${s}”`;
  const inOrder=(selector:string,values:string[])=>`JSON.stringify([...document.querySelectorAll('${selector}')].map(n=>n.textContent.trim()))===${JSON.stringify(JSON.stringify(values))}`;
  return buildTask("H02",t,{
    kind:"landmarks",
    expected:{page:true,title:"SIMPUS-Mini",navName:t.nav,sections:t.sections.map(s=>({title:s.title,...(s.cards?{cards:s.cards.map(([name])=>name)}:{})}))},
    lines:[
      `Gunakan satu <header> berisi <h1> “SIMPUS-Mini” dan satu <nav> dengan aria-label="${t.nav}".`,
      titles.length===1 ? `Setelah header, gunakan satu <main> berisi satu <section> dengan judul <h2> ${quote(titles[0])}.`
        : `Setelah header, gunakan satu <main> berisi ${inWords(titles.length)} <section>. Awali tiap section dengan <h2>, berurutan ${list(titles.map(quote))}.`,
      ...cards.map(s=>`Di bagian ${quote(s.title)}, tulis ${inWords(s.cards!.length)} <article>. Awali tiap article dengan <h3>, berurutan ${list(s.cards!.map(([name])=>quote(name)))}.`),
      "Tutup halaman dengan satu <footer> setelah <main>.",
      "Doctype, <head>, dan <body> tidak perlu ditulis. Isi paragraf, teks footer, dan tujuan tautan hanya pendukung, jadi tidak dinilai.",
    ],
    solution:["<header>","  <h1>SIMPUS-Mini</h1>",`  <nav aria-label="${t.nav}">`,...t.menu.map(([name,href])=>`    <a href="${href}">${name}</a>`),
      "  </nav>","</header>","<main>",
      ...t.sections.flatMap(s=>["  <section>",`    <h2>${s.title}</h2>`,...(s.text?[`    <p>${s.text}</p>`]:[]),
        ...(s.cards??[]).flatMap(([name,value])=>["    <article>",`      <h3>${name}</h3>`,`      <p>${value}</p>`,"    </article>"]),"  </section>"]),
      "</main>","<footer>© 2026 SIMPUS-Mini</footer>"],
    tests:[
      ["Landmark sesuai fungsi",`['header','nav','main','footer'].every(s=>document.querySelectorAll(s).length===1) && !!document.querySelector('header nav') && !document.querySelector('main header, main footer') && document.querySelectorAll('section').length===${titles.length} && document.querySelectorAll('main section').length===${titles.length}`],
      ["Hierarki heading",`document.querySelectorAll('h1').length===1 && document.querySelector('header > h1')?.textContent.trim()==='SIMPUS-Mini' && document.querySelectorAll('h2').length===${titles.length} && ${inOrder("main section > h2",titles)}`],
      ...cards.map((s):[string,string]=>["Kartu "+s.title.toLowerCase(),`document.querySelectorAll('article').length===${s.cards!.length} && ${inOrder("main section article > h3",s.cards!.map(([name])=>name))}`]),
      ["Navigasi memiliki nama",`document.querySelector('header nav')?.getAttribute('aria-label')===${JSON.stringify(t.nav)}`],
    ],
  });
}

function labelTask(t:LabelTask):HtmlTaskContract {
  const helped=t.controls.filter(c=>c.help);
  // Shared by both label checks in the preview: collapse spaces and ignore a trailing colon.
  const setup="const find=name=>document.getElementById(name)||document.querySelector('[name=\"'+name+'\"]');const name=l=>l.textContent.replace(/\\s+/g,' ').trim().replace(/\\s*[:*]+$/,'');";
  const check=(expression:string)=>`(()=>{${setup}return ${expression};})()`;
  return buildTask("H02",t,{
    kind:"labels",
    expected:{controlNames:t.controls.map(c=>c.name),labelTexts:t.controls.map(c=>c.label),helps:helped.map(c=>({control:c.name,id:c.help!.id})),buttonText:t.button},
    lines:[
      ...(t.starter ? [] : [`Tulis satu <form> berisi input ${list(t.controls.map(c=>c.name))}. Samakan id dan name setiap input dengan nama tersebut.`]),
      `Beri label ${list(t.controls.map(c=>`“${c.label}” untuk input ${c.name}${c.id ? ` (id ${c.id})` : ""}`))}.`,
      `Hubungkan ${t.controls.length>1 ? "setiap label" : "label"} ke inputnya dengan for dan id, atau bungkus satu input dengan satu label.`,
      ...helped.map(c=>`Sediakan satu teks bantuan dengan id ${c.help!.id}, misalnya “${c.help!.text}”, lalu hubungkan ke input ${c.name} melalui aria-describedby.`),
      `Gunakan satu tombol dengan teks “${t.button}”.`,
      "Tipe dan batas isian hanya pendukung, jadi tidak dinilai.",
    ],
    solution:["<form>",...t.controls.flatMap(({name,id=name,type="text",label,help})=>[`  <label for="${id}">${label}</label>`,
      `  <input type="${type}" id="${id}" name="${name}"${help ? ` aria-describedby="${help.id}"` : ""}>`,...(help ? [`  <small id="${help.id}">${help.text}</small>`] : [])]),
      `  <button type="submit">${t.button}</button>`,"</form>"],
    tests:[
      ["Teks label sesuai",check(`${JSON.stringify(t.controls.map(c=>c.label))}.every(text=>[...document.querySelectorAll('label')].filter(l=>name(l)===text).length===1)`)],
      ["Label terhubung ke input",check(`${JSON.stringify(t.controls.map(c=>[c.name,c.label]))}.every(([key,text])=>{const n=find(key);return !!n&&n.labels?.length===1&&name(n.labels[0])===text;})`)],
      ...(helped.length ? [["Bantuan terhubung",check(`${JSON.stringify(helped.map(c=>[c.name,c.help!.id]))}.every(([key,id])=>!!find(key)?.getAttribute('aria-describedby')?.split(/\\s+/).includes(id)&&!!document.getElementById(id)?.textContent.trim())`)] as [string,string]] : []),
      ["Teks tombol sesuai",check(`[...document.querySelectorAll('button')].some(b=>name(b)===${JSON.stringify(t.button)})`)],
    ],
  });
}

const analysis: Record<number,HtmlTaskContract> = {
  16: analysisTask("H02",{
    title:"Baca susunan halaman beranda",difficulty:0.3,sources:[docs+"01-konsep-dasar.md",docs+"02-index-html.md"],
    snippet:`<header>
  <h1>SIMPUS-Mini</h1>
  <nav aria-label="Navigasi utama">
    <a href="index.html">Beranda</a>
    <a href="buku/list.html">Daftar Buku</a>
  </nav>
</header>
<main>
  <section>
    <h2>Ringkasan</h2>
    <p>Dua belas buku tersedia.</p>
  </section>
</main>
<footer>© 2026 SIMPUS-Mini</footer>`,
    hints:["Cocokkan setiap elemen dengan perannya di halaman.","Bedakan judul aplikasi, judul bagian, dan nama menu yang hanya dibacakan pembaca layar."],
    questions:[
      {prompt:"Elemen mana yang menandai konten utama halaman?",options:["<header>","<main>","<footer>"],answer:"B",explanation:"<main> memuat konten utama. Satu halaman cukup memiliki satu <main>."},
      {prompt:"Mengapa “Ringkasan” ditulis dengan <h2>?",options:["Agar ukuran hurufnya lebih kecil","Karena setiap halaman harus memiliki dua heading","Karena ia judul bagian di bawah judul utama <h1>"],answer:"C",explanation:"Tingkat heading menunjukkan susunan isi. Ukuran huruf diatur terpisah."},
      {prompt:"Apa kegunaan aria-label pada <nav>?",options:["Memberi nama menu untuk pembaca layar","Menampilkan judul di atas menu","Menentukan halaman tujuan tautan"],answer:"A",explanation:"Nama aksesibel membantu pengguna pembaca layar mengenali menu."},
    ],
  }),
  17: analysisTask("H02",{
    title:"Telusuri label form anggota",difficulty:0.5,sources:[docs+"04-buku-tambah-html.md",docs+"06-anggota-tambah-html.md"],
    snippet:`<form>
  <p>Nama</p>
  <input type="text" id="nama" name="nama">
  <label for="nomor">No. Anggota</label>
  <input type="text" id="no_anggota" name="no_anggota">
  <small id="contoh_nomor">Contoh: A001</small>
  <button type="submit">Simpan Anggota</button>
</form>`,
    hints:["Periksa elemen apa yang benar-benar dapat memberi nama pada input.","Bandingkan nilai for dengan id input. Ingat bahwa bantuan memerlukan atribut yang berbeda dari label."],
    questions:[
      {prompt:"Apa masalah pada teks “Nama”?",options:["Ditulis dengan <p>, bukan <label>","Seharusnya berada di bawah input","Harus memakai huruf kapital semua"],answer:"A",explanation:"<p> hanya menampilkan teks. <label> memberi nama pada input."},
      {prompt:"Mengapa label “No. Anggota” belum terhubung ke inputnya?",options:["Label harus ditulis setelah inputnya","Input tidak memiliki name","Nilai for berbeda dari id input"],answer:"C",explanation:"for berisi nomor, sedangkan id inputnya no_anggota."},
      {prompt:"Bagaimana agar contoh nomor ikut dibacakan saat input dipilih?",options:["Ubah <small> menjadi <h2>","Tambahkan aria-describedby=\"contoh_nomor\" pada input no_anggota","Tambahkan for=\"contoh_nomor\" pada tombol"],answer:"B",explanation:"aria-describedby menghubungkan input dengan elemen bantuan melalui id."},
    ],
  }),
  18: analysisTask("H02",{
    title:"Audit halaman pencarian buku",difficulty:0.7,sources:[docs+"01-konsep-dasar.md",docs+"02-index-html.md","KC/kode-praktikum/jobsheet-13/buku/list.php"],
    snippet:`<div class="header">
  <h1>SIMPUS-Mini</h1>
  <nav>
    <a href="../index.html">Beranda</a>
    <a href="list.html">Daftar Buku</a>
  </nav>
</div>
<main>
  <section>
    <h4>Daftar Buku</h4>
    <form>
      <label for="q">Cari Judul Buku</label>
      <input type="text" id="search-input" name="q">
      <button type="submit">Cari</button>
    </form>
  </section>
</main>
<main>
  <nav>
    <a href="list.html?page=1">1</a>
    <a href="list.html?page=2">2</a>
  </nav>
</main>
<footer>© 2026 SIMPUS-Mini</footer>`,
    hints:["Baca kode dari luar ke dalam: landmark, heading, lalu hubungan label.","Halaman ini memerlukan satu konten utama. Dua menu boleh ada, tetapi pengguna perlu dapat membedakannya."],
    questions:[
      {prompt:"Perbaikan landmark mana yang tepat?",options:["Ganti kedua <nav> dengan <main>","Pindahkan <footer> ke dalam <main> kedua","Ganti div kepala halaman dengan <header> dan satukan isi kedua <main>"],answer:"C",explanation:"<header> menyatakan kepala halaman, sedangkan konten utama cukup berada dalam satu <main>."},
      {prompt:"Perbaikan heading dan label mana yang tepat?",options:["Ubah <h4> menjadi <h2> dan for menjadi \"search-input\"","Ubah <h4> menjadi <h1> dan hapus for karena label sudah dekat dengan input","Pertahankan <h4> dan hapus label"],answer:"A",explanation:"Judul bagian berada satu tingkat di bawah <h1>. for harus sama dengan id, bukan name."},
      {prompt:"Bagaimana membedakan kedua menu bagi pembaca layar?",options:["Beri kedua <nav> id yang sama","Beri aria-label yang berbeda pada setiap <nav>","Tulis kata “Menu” pada tautan pertama di setiap <nav>"],answer:"B",explanation:"Nama seperti “Navigasi utama” dan “Halaman daftar buku” menjelaskan fungsi tiap menu."},
    ],
  }),
};

export const h02Tasks=withIds("H02",{...mapTasks(pages,pageTask),...mapTasks(labels,labelTask),...analysis});
