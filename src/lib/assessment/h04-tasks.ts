import { analysisTask } from "./analysis";
import type { HtmlTaskContract } from "./html-rubrics";
import { buildTask, docs, jobsheet, list, mapTasks, withIds, type TaskText } from "./task-builder";

// Jobsheet 01 sections 3.2-3.4, 5.1-5.3 and 7.4. Loan tables follow the Jobsheet 04 wireframe.
type TableTask = TaskText & { caption:string; headers:string[]; data:string[][] };
const wireframe="KC/kode-praktikum/jobsheet-04/docs/wireframe.md";

const tasks: Record<number,TableTask> = {
  4: {
    title:"Lengkapi header daftar buku",activity_type:"completion",difficulty:0.3,
    prompt:"Tabel daftar buku sudah berisi data, tetapi kepala tabelnya masih kosong. Tulis judul untuk setiap kolom.",
    caption:"Daftar Buku",headers:["Judul","Pengarang","Stok"],data:[["Laskar Pelangi","Andrea Hirata","4"],["Bumi Manusia","Pramoedya Ananta Toer","2"]],
    starter:`<table id="daftar">
  <caption>Daftar Buku</caption>
  <thead>
    <tr>
      <!-- Tulis tiga judul kolom di sini. -->
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Laskar Pelangi</td>
      <td>Andrea Hirata</td>
      <td>4</td>
    </tr>
    <tr>
      <td>Bumi Manusia</td>
      <td>Pramoedya Ananta Toer</td>
      <td>2</td>
    </tr>
  </tbody>
</table>`,
    hints:["Cocokkan setiap judul dengan jenis data di bawahnya.","Tulis tiga <th scope=\"col\"> di dalam baris header, dari kiri ke kanan sesuai urutan data."],
    sources:[docs+"03-buku-list-html.md",jobsheet+"buku/list.html"],
  },
  5: {
    title:"Perbaiki sel header tabel buku",activity_type:"debugging",difficulty:0.3,
    prompt:"Judul kolom tampil seperti data biasa karena memakai elemen yang salah. Perbaiki agar setiap judul dikenali sebagai header kolom.",
    caption:"Daftar Buku",headers:["Judul","Tahun","Stok"],data:[["Negeri 5 Menara","2009","0"],["Filosofi Teras","2018","5"]],
    starter:`<table id="daftar">
  <caption>Daftar Buku</caption>
  <thead>
    <tr>
      <td>Judul</td>
      <td>Tahun</td>
      <td>Stok</td>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Negeri 5 Menara</td>
      <td>2009</td>
      <td>0</td>
    </tr>
    <tr>
      <td>Filosofi Teras</td>
      <td>2018</td>
      <td>5</td>
    </tr>
  </tbody>
</table>`,
    hints:["Sel data dan sel judul kolom memakai tag yang berbeda.","Ganti <td> menjadi <th> pada baris di dalam <thead>, termasuk penutupnya. Tambahkan scope=\"col\" pada setiap header."],
    sources:[docs+"03-buku-list-html.md"],
  },
  6: {
    title:"Tambah dua buku baru",activity_type:"modification",difficulty:0.3,
    prompt:"Perpustakaan menerima dua judul baru. Tambahkan keduanya ke tabel dan pertahankan data yang sudah ada.",
    caption:"Daftar Buku",headers:["Judul","Pengarang","Stok"],data:[["Laskar Pelangi","Andrea Hirata","4"],["Cantik Itu Luka","Eka Kurniawan","3"],["Gadis Kretek","Ratih Kumala","4"]],
    starter:`<table id="daftar">
  <caption>Daftar Buku</caption>
  <thead>
    <tr>
      <th scope="col">Judul</th>
      <th scope="col">Pengarang</th>
      <th scope="col">Stok</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Laskar Pelangi</td>
      <td>Andrea Hirata</td>
      <td>4</td>
    </tr>
  </tbody>
</table>`,
    hints:["Satu buku memerlukan satu baris dengan jumlah sel yang sama seperti header.","Salin satu blok <tr> di dalam <tbody>, lalu ganti isi selnya. Ulangi untuk buku kedua."],
    sources:[docs+"03-buku-list-html.md",docs+"07-rangkuman-latihan.md","KC/kode-praktikum/jobsheet-06/data/buku.json"],
  },
  7: {
    title:"Pindahkan header ke kepala tabel",activity_type:"restructuring",difficulty:0.3,
    prompt:"Baris judul kolom tercampur dengan baris anggota. Kelompokkan judul kolom ke kepala tabel dan biarkan data anggota di badan tabel.",
    caption:"Daftar Anggota",headers:["No. Anggota","Nama"],data:[["A001","Siti Aminah"],["A002","Budi Santoso"]],
    starter:`<table id="daftar">
  <caption>Daftar Anggota</caption>
  <tbody>
    <tr>
      <th scope="col">No. Anggota</th>
      <th scope="col">Nama</th>
    </tr>
    <tr>
      <td>A001</td>
      <td>Siti Aminah</td>
    </tr>
    <tr>
      <td>A002</td>
      <td>Budi Santoso</td>
    </tr>
  </tbody>
</table>`,
    hints:["Tabel memiliki dua kelompok baris: kepala dan badan.","Tulis <thead> setelah caption, lalu pindahkan baris yang berisi <th> ke dalamnya. Dua baris lain tetap di <tbody>."],
    sources:[docs+"03-buku-list-html.md",docs+"05-anggota-list-html.md"],
  },
  8: {
    title:"Lengkapi data anggota",activity_type:"completion",difficulty:0.5,
    prompt:"Tabel anggota baru terisi sebagian. Lengkapi keterangan tabel, judul kolom, dan data yang belum ada.",
    caption:"Daftar Anggota",headers:["No. Anggota","Nama","Alamat","No. HP"],data:[["A001","Siti Aminah","Malang","0812xxxx"],["A002","Budi Santoso","Batu","0813xxxx"],["A003","Dewi Lestari","Malang","0814xxxx"]],
    starter:`<table id="daftar">
  <!-- Tambahkan keterangan tabel. -->
  <thead>
    <tr>
      <th>No. Anggota</th>
      <th>Nama</th>
      <!-- Tambahkan dua judul kolom. -->
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>A001</td>
      <td>Siti Aminah</td>
      <!-- Lengkapi alamat dan nomor HP. -->
    </tr>
    <!-- Tambahkan baris A002 dan A003. -->
  </tbody>
</table>`,
    hints:["Selesaikan kepala tabel dahulu agar jumlah sel di setiap baris mudah diperiksa.","Tulis <caption> tepat setelah pembuka tabel. Beri scope=\"col\" pada empat header, lalu pastikan setiap baris memiliki empat sel."],
    sources:[docs+"05-anggota-list-html.md",jobsheet+"anggota/list.html","KC/kode-praktikum/jobsheet-06/data/anggota.json"],
  },
  9: {
    title:"Perbaiki baris yang bergeser",activity_type:"debugging",difficulty:0.5,
    prompt:"Beberapa nilai pada tabel buku muncul di kolom yang salah. Letak keterangan dan cakupan salah satu header juga keliru. Perbaiki tabelnya.",
    caption:"Daftar Buku",headers:["Judul","Pengarang","Tahun","Stok"],data:[["Laskar Pelangi","Andrea Hirata","2005","4"],["Bumi Manusia","Pramoedya Ananta Toer","1980","2"],["Ronggeng Dukuh Paruk","Ahmad Tohari","1982","1"]],
    starter:`<table id="daftar">
  <thead>
    <tr>
      <th scope="col">Judul</th>
      <th scope="col">Pengarang</th>
      <th scope="row">Tahun</th>
      <th scope="col">Stok</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Laskar Pelangi</td>
      <td>Andrea Hirata</td>
      <td>2005</td>
      <td>4</td>
    </tr>
    <tr>
      <td>Bumi Manusia</td>
      <td>1980</td>
      <td>2</td>
    </tr>
    <tr>
      <td>Ronggeng Dukuh Paruk</td>
      <td>Ahmad Tohari</td>
      <td>1</td>
      <td>1982</td>
    </tr>
  </tbody>
  <caption>Daftar Buku</caption>
</table>`,
    hints:["Hitung jumlah sel di setiap baris, lalu baca nilainya bersama judul kolom.","Satu baris kekurangan nama pengarang. Baris lain memiliki tahun dan stok yang tertukar. Pindahkan caption ke awal tabel dan samakan semua scope."],
    sources:[docs+"03-buku-list-html.md",jobsheet+"buku/list.html"],
  },
  10: {
    title:"Tambah kolom Tanggal Bergabung",activity_type:"modification",difficulty:0.5,
    prompt:"Petugas ingin melihat kapan setiap anggota bergabung. Tambahkan satu kolom di ujung kanan beserta datanya.",
    caption:"Daftar Anggota",headers:["No. Anggota","Nama","Alamat","Tanggal Bergabung"],data:[["A001","Siti Aminah","Malang","05/01/2026"],["A002","Budi Santoso","Batu","12/01/2026"],["A003","Dewi Lestari","Malang","03/02/2026"]],
    starter:`<table id="daftar">
  <caption>Daftar Anggota</caption>
  <thead>
    <tr>
      <th scope="col">No. Anggota</th>
      <th scope="col">Nama</th>
      <th scope="col">Alamat</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>A001</td>
      <td>Siti Aminah</td>
      <td>Malang</td>
    </tr>
    <tr>
      <td>A002</td>
      <td>Budi Santoso</td>
      <td>Batu</td>
    </tr>
    <tr>
      <td>A003</td>
      <td>Dewi Lestari</td>
      <td>Malang</td>
    </tr>
  </tbody>
</table>`,
    hints:["Kolom baru mengubah setiap baris, termasuk baris header.","Tambahkan satu <th scope=\"col\"> di kepala tabel dan satu <td> di akhir setiap baris data."],
    sources:[docs+"05-anggota-list-html.md",docs+"07-rangkuman-latihan.md"],
  },
  11: {
    title:"Ubah kumpulan teks menjadi tabel",activity_type:"restructuring",difficulty:0.5,
    prompt:"Data buku ditulis sebagai paragraf dengan urutan yang tidak seragam. Susun ulang menjadi satu tabel agar setiap buku mudah dibandingkan.",
    caption:"Daftar Buku",headers:["Judul","Pengarang","Tahun"],data:[["Filosofi Teras","Henry Manampiring","2018"],["Negeri 5 Menara","Ahmad Fuadi","2009"],["Sang Pemimpi","Andrea Hirata","2006"]],
    starter:`<h2>Daftar Buku</h2>
<div>
  <p>Judul: Filosofi Teras</p>
  <p>Pengarang: Henry Manampiring</p>
  <p>Tahun: 2018</p>
</div>
<div>
  <p>Tahun: 2009</p>
  <p>Judul: Negeri 5 Menara</p>
  <p>Pengarang: Ahmad Fuadi</p>
</div>
<div>
  <p>Pengarang: Andrea Hirata</p>
  <p>Tahun: 2006</p>
  <p>Judul: Sang Pemimpi</p>
</div>`,
    hints:["Setiap div mewakili satu buku. Kata sebelum tanda titik dua adalah nama kolomnya.","Tulis nama kolom satu kali di <thead>. Di <tbody>, buat satu <tr> untuk setiap buku dan urutkan nilainya mengikuti header."],
    sources:[docs+"03-buku-list-html.md","KC/kode-praktikum/jobsheet-06/data/buku.json"],
  },
  12: {
    title:"Lengkapi tabel riwayat peminjaman",activity_type:"completion",difficulty:0.7,
    prompt:"Halaman riwayat baru memiliki pembungkus tabel. Lengkapi seluruh bagiannya. Tanda - menunjukkan buku yang belum dikembalikan.",
    caption:"Riwayat Peminjaman Siti Aminah",headers:["Buku","Pinjam","Kembali","Status"],data:[["Laskar Pelangi","01/07","10/07","Selesai"],["Bumi Manusia","15/07","-","Dipinjam"],["Filosofi Teras","18/07","-","Dipinjam"]],
    starter:`<table>
  <caption></caption>
  <!-- Kepala tabel dengan empat judul kolom -->
  <!-- Isi tabel dengan tiga baris riwayat -->
</table>`,
    hints:["Kerjakan dari luar ke dalam: identitas tabel, keterangan, kepala, lalu isi.","Setiap kelompok baris memerlukan pembungkus sendiri. Sel tanggal kembali yang belum ada tetap ditulis dengan tanda -."],
    sources:[docs+"03-buku-list-html.md",wireframe,"KC/kode-praktikum/jobsheet-13/peminjaman/riwayat.php"],
  },
  13: {
    title:"Audit tabel transaksi terbaru",activity_type:"debugging",difficulty:0.7,
    prompt:"Tabel transaksi di dashboard memuat baris ganda, sel gabungan, dan judul kolom yang tertukar. Susunan bagian tabelnya juga terbalik. Temukan dan perbaiki seluruh kesalahannya.",
    caption:"Transaksi Terbaru",headers:["Anggota","Buku","Tgl Pinjam","Status"],data:[["Siti Aminah","Laskar Pelangi","01/07","Selesai"],["Budi Santoso","Bumi Manusia","15/07","Dipinjam"],["Dewi Lestari","Filosofi Teras","18/07","Dipinjam"]],
    starter:`<table id="daftar">
  <tbody>
    <tr>
      <td>Siti Aminah</td>
      <td>Laskar Pelangi</td>
      <td>01/07</td>
      <td>Selesai</td>
    </tr>
    <tr>
      <td>Budi Santoso</td>
      <td colspan="2">Bumi Manusia</td>
      <td>Dipinjam</td>
    </tr>
    <tr>
      <td>Siti Aminah</td>
      <td>Laskar Pelangi</td>
      <td>01/07</td>
      <td>Selesai</td>
    </tr>
  </tbody>
  <thead>
    <tr>
      <th scope="col">Buku</th>
      <th scope="col">Anggota</th>
      <th scope="col">Tgl Pinjam</th>
      <th>Status</th>
    </tr>
  </thead>
  <caption>Daftar Buku</caption>
</table>`,
    hints:["Periksa urutan bagian tabel, lalu bandingkan setiap baris dengan data pada instruksi.","Urutannya adalah caption, thead, lalu tbody. Tukar dua header pertama, pecah sel gabungan menjadi buku dan tanggal, lalu ganti baris ganda."],
    sources:[docs+"03-buku-list-html.md",wireframe],
  },
  14: {
    title:"Ubah daftar buku menjadi laporan stok",activity_type:"modification",difficulty:0.7,
    prompt:"Daftar buku akan dipakai sebagai laporan stok. Hapus kolom yang tidak diperlukan, tambahkan kategori dan status, lalu sesuaikan keterangan tabel.",
    caption:"Laporan Stok Buku",headers:["Judul","Kategori","Stok","Status"],data:[["Laskar Pelangi","Fiksi","4","Tersedia"],["Negeri 5 Menara","Fiksi","0","Habis"],["Filosofi Teras","Non-Fiksi","5","Tersedia"]],
    starter:`<table id="daftar">
  <caption>Daftar Buku</caption>
  <thead>
    <tr>
      <th scope="col">Judul</th>
      <th scope="col">Pengarang</th>
      <th scope="col">Tahun</th>
      <th scope="col">Stok</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Laskar Pelangi</td>
      <td>Andrea Hirata</td>
      <td>2005</td>
      <td>4</td>
    </tr>
    <tr>
      <td>Negeri 5 Menara</td>
      <td>Ahmad Fuadi</td>
      <td>2009</td>
      <td>0</td>
    </tr>
    <tr>
      <td>Filosofi Teras</td>
      <td>Henry Manampiring</td>
      <td>2018</td>
      <td>5</td>
    </tr>
  </tbody>
</table>`,
    hints:["Tentukan kolom yang tetap, dihapus, dan ditambah sebelum menyunting sel.","Pertahankan Judul dan Stok. Letakkan Kategori di antara keduanya dan Status di ujung kanan, baik pada header maupun setiap baris."],
    sources:[docs+"03-buku-list-html.md",docs+"04-buku-tambah-html.md",jobsheet+"buku/list.html"],
  },
  15: {
    title:"Gabungkan dua tabel anggota",activity_type:"restructuring",difficulty:0.7,
    prompt:"Data anggota terpisah dalam dua tabel dengan urutan baris yang berbeda. Gabungkan menjadi satu tabel dengan mencocokkan nomor anggotanya.",
    caption:"Daftar Anggota",headers:["No. Anggota","Nama","Alamat","No. HP"],data:[["A001","Siti Aminah","Malang","0812xxxx"],["A002","Budi Santoso","Batu","0813xxxx"],["A004","Rizky Firmansyah","Lawang","0815xxxx"]],
    starter:`<table id="daftar">
  <caption>Nama Anggota</caption>
  <thead>
    <tr>
      <th scope="col">No. Anggota</th>
      <th scope="col">Nama</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>A001</td>
      <td>Siti Aminah</td>
    </tr>
    <tr>
      <td>A002</td>
      <td>Budi Santoso</td>
    </tr>
    <tr>
      <td>A004</td>
      <td>Rizky Firmansyah</td>
    </tr>
  </tbody>
</table>
<table id="kontak">
  <caption>Kontak Anggota</caption>
  <thead>
    <tr>
      <th scope="col">No. Anggota</th>
      <th scope="col">Alamat</th>
      <th scope="col">No. HP</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>A004</td>
      <td>Lawang</td>
      <td>0815xxxx</td>
    </tr>
    <tr>
      <td>A001</td>
      <td>Malang</td>
      <td>0812xxxx</td>
    </tr>
    <tr>
      <td>A002</td>
      <td>Batu</td>
      <td>0813xxxx</td>
    </tr>
  </tbody>
</table>`,
    hints:["Jangan menyalin baris tabel kedua berdasarkan urutannya. Gunakan nomor anggota sebagai kunci.","Tambahkan dua header ke tabel pertama. Pindahkan alamat dan nomor HP ke baris dengan nomor yang sama, lalu hapus tabel kedua."],
    sources:[docs+"05-anggota-list-html.md",jobsheet+"anggota/list.html","KC/kode-praktikum/jobsheet-06/data/anggota.json"],
  },
};

function tableTask({caption,headers,data,...t}:TableTask):HtmlTaskContract {
  const cells=(selector:string)=>`[...document.querySelectorAll('${selector}')]`;
  return buildTask("H04",t,{
    kind:"table",expected:{title:caption,headers,data},
    lines:[
      `Gunakan satu <table id="daftar"> dengan <caption> “${caption}” sebelum kepala tabel.`,
      `Di <thead>, tulis satu baris berisi ${list(headers.map(h=>`“${h}”`))}. Gunakan <th scope="col"> untuk setiap judul.`,
      `Di <tbody>, tulis satu baris untuk setiap data dengan urutan kolom yang sama:\n${data.map(row=>"• "+row.join(" | ")).join("\n")}`,
      "Hanya tabel yang dinilai. Kerangka dokumen dan bagian halaman lain tidak perlu ditulis.",
    ],
    solution:['<table id="daftar">',`  <caption>${caption}</caption>`,"  <thead>","    <tr>",...headers.map(h=>`      <th scope="col">${h}</th>`),"    </tr>","  </thead>","  <tbody>",
      ...data.flatMap(row=>["    <tr>",...row.map(v=>`      <td>${v}</td>`),"    </tr>"]),"  </tbody>","</table>"],
    tests:[
      ["Struktur tabel","document.querySelectorAll('table').length===1 && document.querySelectorAll('table#daftar > thead > tr').length===1 && document.querySelectorAll('table#daftar > tbody').length===1"],
      ["Header sesuai urutan",`JSON.stringify(${cells("#daftar thead th")}.map(n=>n.textContent.trim()))===${JSON.stringify(JSON.stringify(headers))}`],
      ["Pasangan data benar",`JSON.stringify(${cells("#daftar tbody tr")}.map(r=>[...r.children].filter(c=>c.tagName==='TD').map(n=>n.textContent.trim())))===${JSON.stringify(JSON.stringify(data))}`],
      ["Caption dan cakupan",`document.querySelector('#daftar caption')?.textContent.trim()===${JSON.stringify(caption)} && ${cells("#daftar thead th")}.length>0 && ${cells("#daftar th")}.every(n=>n.getAttribute('scope')==='col')`],
    ],
  });
}

const analysis: Record<number,HtmlTaskContract> = {
  16: analysisTask("H04",{
    title:"Baca tabel daftar buku",difficulty:0.3,sources:[docs+"03-buku-list-html.md"],
    snippet:`<table id="daftar">
  <caption>Daftar Buku</caption>
  <thead>
    <tr>
      <th scope="col">Judul</th>
      <th scope="col">Pengarang</th>
      <th scope="col">Stok</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Laskar Pelangi</td>
      <td>Andrea Hirata</td>
      <td>4</td>
    </tr>
    <tr>
      <td>Negeri 5 Menara</td>
      <td>Ahmad Fuadi</td>
      <td>0</td>
    </tr>
  </tbody>
</table>`,
    hints:["Baca kepala tabel untuk mengetahui arti setiap sel.","Cari baris buku yang ditanyakan, lalu hitung selnya dari kiri dan cocokkan dengan header."],
    questions:[
      {prompt:"Di bagian mana baris data buku ditulis?",options:["<thead>","<tbody>","<caption>"],answer:"B",explanation:"<thead> berisi judul kolom, sedangkan data berada di <tbody>."},
      {prompt:"Apa judul kolom kedua?",options:["Pengarang","Stok","Judul"],answer:"A",explanation:"Header dibaca dari kiri: Judul, Pengarang, lalu Stok."},
      {prompt:"Berapa stok Negeri 5 Menara?",options:["4","5","0"],answer:"C",explanation:"Sel ketiga pada baris Negeri 5 Menara berisi 0. Angka 5 adalah bagian dari judulnya."},
      {prompt:"Apa fungsi <caption>?",options:["Menjadi judul kolom pertama","Memberi keterangan isi tabel","Menambah satu baris data di awal tabel"],answer:"B",explanation:"Caption memberi nama pada tabel dan ditulis sebelum kepala tabel."},
    ],
  }),
  17: analysisTask("H04",{
    title:"Telusuri tabel anggota",difficulty:0.5,sources:[docs+"03-buku-list-html.md",docs+"05-anggota-list-html.md"],
    snippet:`<table id="daftar">
  <thead>
    <tr>
      <th>No. Anggota</th>
      <th>Nama</th>
      <th>Alamat</th>
    </tr>
  </thead>
  <tr>
    <td>A001</td>
    <td>Siti Aminah</td>
    <td>Malang</td>
  </tr>
  <tr>
    <td>Budi Santoso</td>
    <td>A002</td>
    <td>Batu</td>
  </tr>
</table>`,
    hints:["Bandingkan kode ini dengan anatomi tabel di Jobsheet 01.","Periksa pembungkus baris data, isi tiap baris terhadap header, lalu keterangan tabel."],
    questions:[
      {prompt:"Pembungkus apa yang perlu ditulis untuk baris data?",options:["<tbody> untuk kedua baris data","<thead> kedua","<table> baru untuk setiap baris"],answer:"A",explanation:"Baris data dikelompokkan dalam satu <tbody> setelah <thead>."},
      {prompt:"Kolom No. HP akan ditambahkan di ujung kanan. Di mana headernya ditulis?",options:["Sebagai <td> di setiap baris","Sebelum No. Anggota","Sebagai <th> setelah Alamat di dalam <thead>"],answer:"C",explanation:"Urutan header menentukan arti sel di setiap baris."},
      {prompt:"Baris mana yang nilainya tidak sesuai kolom?",options:["Baris Siti Aminah","Baris Budi Santoso","Kedua baris sudah sesuai"],answer:"B",explanation:"Nama Budi berada di kolom nomor, sedangkan A002 berada di kolom nama."},
      {prompt:"Apa yang ditambahkan agar tabel memiliki keterangan dan cakupan header yang jelas?",options:["<caption> dan scope=\"col\" pada setiap header","Satu <h1> di dalam tabel","scope=\"row\" pada semua sel data"],answer:"A",explanation:"Caption menamai tabel. scope=\"col\" menyatakan bahwa header berlaku untuk satu kolom."},
    ],
  }),
  18: analysisTask("H04",{
    title:"Audit tabel transaksi",difficulty:0.7,sources:[docs+"03-buku-list-html.md",wireframe],
    snippet:`<table id="daftar">
  <tbody>
    <tr>
      <th scope="col">Anggota</th>
      <th scope="row">Buku</th>
      <th scope="col">Status</th>
    </tr>
    <tr>
      <td>Siti Aminah</td>
      <td>Laskar Pelangi</td>
      <td>Selesai</td>
    </tr>
    <tr>
      <td>Budi Santoso</td>
      <td colspan="2">Dipinjam</td>
    </tr>
  </tbody>
  <caption>Transaksi Terbaru</caption>
</table>`,
    hints:["Pisahkan masalah susunan tabel dari masalah isi datanya.","Hitung kolom yang ditempati setiap sel pada baris Budi. Periksa juga nilai scope satu per satu."],
    questions:[
      {prompt:"Bagaimana memperbaiki pengelompokan baris?",options:["Ganti <tbody> menjadi <thead>","Hapus <tbody> dan biarkan semua baris langsung di <table>","Pindahkan baris header ke <thead> sebelum <tbody>"],answer:"C",explanation:"Baris header masuk ke <thead>. Dua baris transaksi tetap di <tbody>."},
      {prompt:"Kolom Tgl Pinjam ditambahkan di antara Buku dan Status. Urutan header mana yang tepat?",options:["Anggota, Tgl Pinjam, Buku, Status","Anggota, Buku, Tgl Pinjam, Status","Tgl Pinjam, Anggota, Buku, Status"],answer:"B",explanation:"Header baru berada setelah Buku. Setiap baris data juga memerlukan sel baru di posisi yang sama."},
      {prompt:"Apa masalah pada baris Budi Santoso?",options:["Judul buku tidak ada karena Dipinjam menempati dua kolom","Nama anggota menempati dua kolom","Jumlah selnya terlalu banyak"],answer:"A",explanation:"colspan=\"2\" membuat Dipinjam menutupi kolom Buku dan Status."},
      {prompt:"Perbaikan mana yang melengkapi keterangan dan cakupan header?",options:["Hapus caption dan semua scope","Pindahkan caption ke awal tabel dan ubah scope Buku menjadi col","Pindahkan caption ke dalam <tbody> dan ubah semua scope menjadi row"],answer:"B",explanation:"Caption ditulis tepat setelah pembuka tabel. Semua judul kolom memakai scope=\"col\"."},
    ],
  }),
};

export const h04Tasks=withIds("H04",{...mapTasks(tasks,tableTask),...analysis});
