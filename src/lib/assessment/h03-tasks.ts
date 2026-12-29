import { analysisTask } from "./analysis";
import type { HtmlTaskContract } from "./html-rubrics";
import { buildTask, docs, inWords, jobsheet, list, mapTasks, withIds, type TaskText } from "./task-builder";

// Jobsheet 01 sections 1.5, 3.1, 5.4 and 7.4: the menu changes with the location of each page.
// Targets are project locations. Students work out the relative path from the edited file.
type LinkTask = TaskText & { page:string; links:[string,string][] };
const pages = {
  home:["Beranda","index.html"], books:["Daftar Buku","buku/list.html"], addBook:["Tambah Buku","buku/tambah.html"],
  members:["Daftar Anggota","anggota/list.html"], addMember:["Tambah Anggota","anggota/tambah.html"],
} satisfies Record<string,[string,string]>;

const tasks: Record<number,LinkTask> = {
  4: {
    title:"Perbaiki tautan di beranda",activity_type:"debugging",difficulty:0.3,page:"index.html",
    prompt:"Tautan pertama membuka halaman yang tidak ditemukan. Tautan kedua berjalan, tetapi teksnya tidak menjelaskan tujuan. Perbaiki keduanya.",
    links:[pages.books,pages.members],
    starter:`<nav>
  <ul>
    <li><a href="../buku/list.html">Daftar Buku</a></li>
    <li><a href="anggota/list.html">Klik di sini</a></li>
  </ul>
</nav>`,
    hints:["Beranda sudah berada di folder utama proyek. Tanda ../ akan keluar dari folder itu.","Hapus ../ pada tautan pertama. Pada tautan kedua, pertahankan href dan ganti teksnya dengan nama halaman."],
    sources:[docs+"01-konsep-dasar.md",jobsheet+"index.html"],
  },
  5: {
    title:"Tambahkan tautan Tambah Anggota",activity_type:"modification",difficulty:0.3,page:"index.html",
    prompt:"Menu beranda baru menghubungkan empat halaman. Tambahkan halaman Tambah Anggota dan pertahankan empat tautan yang sudah ada.",
    links:[pages.home,pages.books,pages.addBook,pages.members,pages.addMember],
    starter:`<nav>
  <ul>
    <li><a href="index.html">Beranda</a></li>
    <li><a href="buku/list.html">Daftar Buku</a></li>
    <li><a href="buku/tambah.html">Tambah Buku</a></li>
    <li><a href="anggota/list.html">Daftar Anggota</a></li>
  </ul>
</nav>`,
    hints:["Perhatikan pola href menuju Tambah Buku. Halaman baru memakai pola yang sama di folder lain.","Tambahkan satu <li> berisi <a>. Tulis nama folder anggota, garis miring, lalu nama berkasnya."],
    sources:[docs+"02-index-html.md",docs+"07-rangkuman-latihan.md",jobsheet+"index.html"],
  },
  6: {
    title:"Masukkan teks ke dalam tautan",activity_type:"restructuring",difficulty:0.3,page:"index.html",
    prompt:"Nama menu tertulis di luar tautan, sehingga tidak dapat dipilih pengunjung. Pindahkan setiap nama ke dalam tautan yang sesuai.",
    links:[pages.books,pages.addBook],
    starter:`<nav>
  <p>Daftar Buku</p>
  <a href="buku/list.html"></a>
  <p>Tambah Buku</p>
  <a href="buku/tambah.html"></a>
</nav>`,
    hints:["Teks yang dapat dipilih adalah teks di antara <a> dan </a>.","Pindahkan isi setiap paragraf ke tautan di bawahnya, lalu hapus paragraf yang kosong. Nilai href sudah benar."],
    sources:[docs+"01-konsep-dasar.md",docs+"02-index-html.md"],
  },
  7: {
    title:"Buat tautan dari daftar buku",activity_type:"from_scratch",difficulty:0.3,page:"buku/list.html",
    prompt:"Mulai dengan editor kosong. Buat dua tautan pada halaman daftar buku, yaitu untuk kembali ke beranda dan untuk membuka form tambah buku.",
    links:[pages.home,pages.addBook],
    starter:"",
    hints:["Satu tujuan berada di folder yang sama. Tujuan lain berada satu folder di atasnya.","Gunakan ../ untuk naik satu folder. Untuk berkas di folder yang sama, cukup tulis nama berkasnya."],
    sources:[docs+"01-konsep-dasar.md",docs+"03-buku-list-html.md"],
  },
  8: {
    title:"Perbaiki menu halaman tambah buku",activity_type:"debugging",difficulty:0.5,page:"buku/tambah.html",
    prompt:"Menu ini disalin tanpa menyesuaikan lokasi berkas. Hanya satu tautan yang masih benar. Temukan dan perbaiki tautan lainnya.",
    links:[pages.home,pages.books,pages.addBook,pages.members],
    starter:`<nav>
  <ul>
    <li><a href="index.html">Beranda</a></li>
    <li><a href="buku/list.html">Daftar Buku</a></li>
    <li><a href="tambah.html">Tambah Buku</a></li>
    <li><a href="../../anggota/list.html">Daftar Anggota</a></li>
  </ul>
</nav>`,
    hints:["Mulailah dari folder buku untuk setiap tautan. Hitung berapa folder yang harus dinaiki.","Beranda memerlukan satu ../. Daftar Buku berada di folder yang sama. Daftar Anggota cukup naik satu folder sebelum masuk ke anggota."],
    sources:[docs+"03-buku-list-html.md",docs+"04-buku-tambah-html.md",jobsheet+"buku/tambah.html"],
  },
  9: {
    title:"Samakan menu halaman daftar buku",activity_type:"modification",difficulty:0.5,page:"buku/list.html",
    prompt:"Menu di setiap halaman SIMPUS-Mini harus memuat lima halaman yang sama. Halaman daftar buku belum memiliki tautan ke dua halaman anggota. Lengkapi menunya.",
    links:[pages.home,pages.books,pages.addBook,pages.members,pages.addMember],
    starter:`<nav>
  <ul>
    <li><a href="../index.html">Beranda</a></li>
    <li><a href="list.html">Daftar Buku</a></li>
    <li><a href="tambah.html">Tambah Buku</a></li>
  </ul>
</nav>`,
    hints:["Kedua halaman anggota berada di folder yang sejajar dengan buku.","Dari folder buku, naik satu folder dengan ../, lalu tulis anggota/ dan nama berkasnya."],
    sources:[docs+"05-anggota-list-html.md",docs+"07-rangkuman-latihan.md",jobsheet+"buku/list.html"],
  },
  10: {
    title:"Pasangkan teks dengan tujuannya",activity_type:"restructuring",difficulty:0.5,page:"anggota/list.html",
    prompt:"Semua path pada menu ini sudah benar, tetapi terpasang pada teks yang salah. Pasangkan kembali setiap teks dengan tujuannya.",
    links:[pages.home,pages.books,pages.addMember],
    starter:`<nav>
  <ul>
    <li><a href="tambah.html">Beranda</a></li>
    <li><a href="../index.html">Daftar Buku</a></li>
    <li><a href="../buku/list.html">Tambah Anggota</a></li>
  </ul>
</nav>`,
    hints:["Uraikan tujuan setiap href dari folder anggota sebelum memindahkannya.","../index.html menuju beranda, ../buku/list.html menuju daftar buku, dan tambah.html menuju form di folder yang sama."],
    sources:[docs+"05-anggota-list-html.md",jobsheet+"anggota/list.html"],
  },
  11: {
    title:"Buat menu halaman tambah anggota",activity_type:"from_scratch",difficulty:0.5,page:"anggota/tambah.html",
    prompt:"Buat menu untuk halaman tambah anggota dari awal. Perhatikan tujuan yang berada di folder yang sama dan di folder lain.",
    links:[pages.home,pages.books,pages.members,pages.addMember],
    starter:"",
    hints:["Kelompokkan tujuan menjadi tiga: folder utama, folder buku, dan folder anggota.","Dua halaman anggota cukup memakai nama berkas. Tujuan lain diawali ../ untuk keluar dari folder anggota."],
    sources:[docs+"05-anggota-list-html.md",docs+"06-anggota-tambah-html.md",jobsheet+"anggota/tambah.html"],
  },
  12: {
    title:"Perbaiki path yang tidak portabel",activity_type:"debugging",difficulty:0.7,page:"anggota/list.html",
    prompt:"Menu ini hanya berjalan di komputer pembuatnya dan rusak setelah proyek dipindahkan. Ubah semua alamat menjadi path relatif dan perbaiki teks yang tidak menjelaskan tujuan.",
    links:[pages.home,pages.books,pages.addBook,pages.members,pages.addMember],
    starter:`<nav>
  <ul>
    <li><a href="C:\\simpus\\index.html">Beranda</a></li>
    <li><a href="/buku/list.html">Daftar Buku</a></li>
    <li><a href="http://localhost/simpus/buku/tambah.html">Tambah Buku</a></li>
    <li><a href="list.html">Klik di sini</a></li>
    <li><a href="..\\anggota\\tambah.html">Tambah Anggota</a></li>
  </ul>
</nav>`,
    hints:["Cari alamat yang menyebut huruf drive, nama server, garis miring di awal, atau garis miring terbalik.","Tulis ulang setiap tujuan dari folder anggota memakai garis miring biasa. Halaman di folder yang sama tidak memerlukan nama folder."],
    sources:[docs+"01-konsep-dasar.md",docs+"05-anggota-list-html.md",jobsheet+"anggota/list.html"],
  },
  13: {
    title:"Sesuaikan menu untuk halaman arsip",activity_type:"modification",difficulty:0.7,page:"buku/arsip/2025.html",
    prompt:"Menu dari simpus/buku/list.html disalin ke halaman arsip yang letaknya satu folder lebih dalam. Sesuaikan setiap path agar tujuannya tetap sama.",
    links:[pages.home,pages.books,pages.addBook,pages.members],
    starter:`<nav>
  <ul>
    <li><a href="../index.html">Beranda</a></li>
    <li><a href="list.html">Daftar Buku</a></li>
    <li><a href="tambah.html">Tambah Buku</a></li>
    <li><a href="../anggota/list.html">Daftar Anggota</a></li>
  </ul>
</nav>`,
    hints:["Dari folder arsip, satu ../ sampai ke folder buku. Dua ../ sampai ke folder simpus.","Tambahkan satu ../ pada setiap path lama. Periksa kembali tujuan yang berada di folder buku."],
    sources:[docs+"01-konsep-dasar.md",docs+"03-buku-list-html.md",jobsheet+"buku/list.html"],
  },
  14: {
    title:"Satukan dua menu yang tumpang tindih",activity_type:"restructuring",difficulty:0.7,page:"buku/tambah.html",
    prompt:"Dua menu dari folder berbeda tergabung di halaman tambah buku. Satukan menjadi satu daftar tanpa tujuan ganda. Menu kedua berasal dari folder anggota, jadi sebagian path-nya perlu disesuaikan.",
    links:[pages.home,pages.books,pages.addBook,pages.members,pages.addMember],
    starter:`<nav>
  <a href="../index.html">Beranda</a>
  <a href="list.html">Daftar Buku</a>
  <a href="tambah.html">Tambah Buku</a>
</nav>
<nav>
  <a href="../index.html">Halaman Utama</a>
  <a href="../buku/list.html">Daftar Buku</a>
  <a href="list.html">Daftar Anggota</a>
  <a href="tambah.html">Tambah Anggota</a>
</nav>`,
    hints:["Tentukan dahulu tujuan yang muncul dua kali, termasuk yang ditulis dengan path berbeda.","Pertahankan tiga tautan pertama. Dari menu kedua, ambil dua halaman anggota dan ubah path-nya agar dihitung dari folder buku."],
    sources:[docs+"04-buku-tambah-html.md",docs+"05-anggota-list-html.md",docs+"07-rangkuman-latihan.md"],
  },
  15: {
    title:"Buat menu halaman riwayat peminjaman",activity_type:"from_scratch",difficulty:0.7,page:"peminjaman/riwayat.html",
    prompt:"Buat menu halaman riwayat peminjaman dari awal. Menu ini menghubungkan folder utama dan tiga folder lain di proyek.",
    links:[pages.home,pages.books,pages.members,["Peminjaman Baru","peminjaman/tambah.html"],["Pengembalian","peminjaman/kembali.html"]],
    starter:"",
    hints:["Tentukan folder berkas yang diedit, lalu bandingkan dengan folder setiap tujuan.","Dua tujuan berada di folder peminjaman. Tiga tujuan lain memerlukan ../ sebelum nama folder atau berkasnya."],
    sources:[docs+"01-konsep-dasar.md","KC/kode-praktikum/jobsheet-13/includes/header.php"],
  },
};

function relative(page:string,target:string) {
  const from=page.split("/").slice(0,-1), to=target.split("/");
  while(from.length && to.length>1 && from[0]===to[0]) {from.shift();to.shift();}
  return "../".repeat(from.length)+to.join("/");
}

function linkTask(t:LinkTask):HtmlTaskContract {
  const base="https://fixture.invalid/simpus/"+t.page, names=JSON.stringify(t.links.map(([name])=>name));
  const links=t.links.map(([name,target]):[string,string]=>[name,relative(t.page,target)]);
  return buildTask("H03",t,{
    kind:"links",expected:{title:t.title,base,links,showRoot:true},
    lines:[
      `Kamu mengedit simpus/${t.page}. Gunakan tepat ${inWords(links.length)} tautan.`,
      `Tujuan tautan: ${list(t.links.map(([name,target])=>`“${name}” membuka simpus/${target}`))}.`,
      "Tulis href sebagai path relatif dari berkas yang diedit. Jangan memakai alamat lengkap, huruf drive, garis miring di awal, atau garis miring terbalik.",
      "Heading, daftar, dan pembungkus nav hanya pendukung, jadi tidak dinilai.",
    ],
    solution:["<nav>","  <ul>",...links.map(([name,href])=>`    <li><a href="${href}">${name}</a></li>`),"  </ul>","</nav>"],
    tests:[
      ["Teks tautan sesuai",`${names}.every(name=>[...document.querySelectorAll('a')].filter(a=>a.textContent.trim()===name).length===1)`],
      ["Href relatif dan portabel",`document.querySelectorAll('a').length===${links.length} && [...document.querySelectorAll('a')].every(a=>{const h=a.getAttribute('href')?.trim();return h&&!/^[/?#]|[:\\\\]/.test(h);})`],
      ["Tujuan tautan sesuai",`${JSON.stringify(links)}.every(([name,path])=>{const a=[...document.querySelectorAll('a')].find(a=>a.textContent.trim()===name);return a&&new URL(a.getAttribute('href')?.trim()||'about:blank',${JSON.stringify(base)}).href===new URL(path,${JSON.stringify(base)}).href;})`],
    ],
  });
}

const analysis: Record<number,HtmlTaskContract> = {
  16: analysisTask("H03",{
    title:"Baca menu di beranda",difficulty:0.3,sources:[docs+"01-konsep-dasar.md",docs+"02-index-html.md"],
    snippet:`<!-- Berkas: simpus/index.html -->
<nav>
  <a href="index.html">Beranda</a>
  <a href="buku/list.html">Daftar Buku</a>
  <a href="anggota/list.html">Klik di sini</a>
</nav>`,
    hints:["Baca lokasi berkas pada baris pertama. Semua path dihitung dari sana.","Bayangkan hanya membaca teks tautan tanpa melihat href. Tautan mana yang tujuannya tidak jelas?"],
    questions:[
      {prompt:"Tautan mana yang teksnya belum menjelaskan tujuan?",options:["Beranda","Daftar Buku","Klik di sini"],answer:"C",explanation:"Teks tautan sebaiknya menyebut halaman yang dibuka, misalnya Daftar Anggota."},
      {prompt:"Mengapa buku/list.html disebut path relatif?",options:["Karena dihitung dari lokasi berkas yang berisi tautan","Karena diawali nama situs","Karena hanya dapat dibuka dari komputer tempat proyek dibuat"],answer:"A",explanation:"Path relatif tidak menyebut protokol, nama situs, atau folder komputer tertentu."},
      {prompt:"Berkas apa yang terbuka saat Daftar Buku dipilih?",options:["simpus/list.html","simpus/buku/list.html","simpus/anggota/list.html"],answer:"B",explanation:"Dari folder simpus, path itu masuk ke folder buku lalu membuka list.html."},
    ],
  }),
  17: analysisTask("H03",{
    title:"Telusuri tautan dari folder buku",difficulty:0.5,sources:[docs+"01-konsep-dasar.md",docs+"03-buku-list-html.md"],
    snippet:`<!-- Berkas: simpus/buku/tambah.html -->
<nav>
  <a href="index.html">Beranda</a>
  <a href="list.html">Daftar Buku</a>
  <a href="/anggota/list.html">Daftar Anggota</a>
  <a href="../anggota/tambah.html"></a>
</nav>`,
    hints:["Periksa setiap tautan dari folder buku. Garis miring di awal memiliki arti khusus.","Beranda berada di atas folder buku. Untuk tautan terakhir, periksa apa yang dilihat pengunjung."],
    questions:[
      {prompt:"Apa masalah pada tautan terakhir?",options:["Path-nya keluar dari folder proyek","Tidak memiliki teks yang dapat dipilih","Nama berkas harus diawali huruf kapital"],answer:"B",explanation:"Tujuannya benar, tetapi tautan tanpa teks tidak terlihat dan tidak bernama."},
      {prompt:"Mengapa /anggota/list.html dapat gagal saat proyek berada di folder simpus?",options:["Path itu terlalu pendek","Folder anggota berbeda dari folder buku","Garis miring di awal membuat path dihitung dari akar server"],answer:"C",explanation:"Browser mencari folder anggota di akar server, bukan di dalam simpus."},
      {prompt:"Apa href yang benar agar Beranda membuka simpus/index.html?",options:["../index.html","buku/index.html","./index.html"],answer:"A",explanation:"../ naik dari folder buku ke folder simpus."},
    ],
  }),
  18: analysisTask("H03",{
    title:"Audit menu setelah halaman dipindah",difficulty:0.7,sources:[docs+"01-konsep-dasar.md",docs+"05-anggota-list-html.md"],
    snippet:`<!-- Berkas: simpus/buku/arsip/2025.html -->
<nav>
  <a href="../index.html">Beranda</a>
  <a href="../list.html">Daftar Buku</a>
  <a href="..\\tambah.html">Tambah Buku</a>
  <a href="http://localhost/simpus/anggota/list.html">Daftar Anggota</a>
  <a href="../../anggota/tambah.html">Daftar Anggota</a>
</nav>`,
    hints:["Berkas ini berada dua folder di bawah simpus. Telusuri setiap ../ satu per satu.","Periksa teks yang sama pada dua tautan, lalu cari alamat yang terikat pada satu komputer atau memakai garis miring terbalik."],
    questions:[
      {prompt:"Tautan mana yang teksnya perlu diganti agar sesuai tujuannya?",options:["Tautan ke-5, menjadi Tambah Anggota","Tautan ke-2, menjadi Arsip Buku Tahun 2025","Tautan ke-1, menjadi Indeks"],answer:"A",explanation:"Tautan kelima membuka anggota/tambah.html, sedangkan teksnya sama dengan tautan keempat."},
      {prompt:"Dua tautan mana yang path-nya tidak portabel?",options:["Ke-1 dan ke-2","Ke-3 dan ke-4","Ke-2 dan ke-5"],answer:"B",explanation:"Tautan ketiga memakai garis miring terbalik. Tautan keempat terikat pada localhost."},
      {prompt:"Ke mana tautan Beranda mengarah sekarang, dan apa perbaikannya?",options:["Ke simpus/index.html, jadi tidak perlu diubah","Ke index.html di luar simpus, jadi gunakan index.html","Ke simpus/buku/index.html, jadi gunakan ../../index.html"],answer:"C",explanation:"Satu ../ baru sampai ke folder buku. Folder simpus memerlukan dua kali naik."},
    ],
  }),
};

export const h03Tasks=withIds("H03",{...mapTasks(tasks,linkTask),...analysis});
