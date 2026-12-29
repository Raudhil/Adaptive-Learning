import { analysisTask } from "./analysis";

// One decision per H01 indicator.
export const analysisTasks=[
  analysisTask("H01",{
    title:"Baca halaman kartu anggota",difficulty:0.3,
    snippet:`<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <title>Kartu Anggota</title>
  </head>
  <body>
    <p>Ambil kartu di loket.</p>
  </body>
</html>`,
    hints:["Bedakan informasi di tab dan di halaman.","Periksa baris pertama, atribut lang, lalu bandingkan isi title dan body."],
    questions:[
      {prompt:"Apa fungsi baris pertama?",options:["Mengatur bahasa","Mendeklarasikan dokumen HTML","Membuka isi halaman"],answer:"B",explanation:"Doctype menyatakan jenis dokumen HTML."},
      {prompt:"Bagian mana yang menyatakan bahasa Indonesia?",options:['lang="id"','charset="utf-8"',"<!doctype html>"],answer:"A",explanation:"Atribut lang pada html menyatakan bahasa, sedangkan charset menyatakan pengodean karakter."},
      {prompt:"Teks apa yang muncul di tab?",options:["Ambil kartu di loket.","utf-8","Kartu Anggota"],answer:"C",explanation:"Judul tab berasal dari title di head."},
      {prompt:"Teks apa yang dibaca pengunjung di dalam halaman?",options:["Kartu Anggota","Ambil kartu di loket.","Kedua teks sekaligus"],answer:"B",explanation:"Paragraf di body berisi petunjuk pengambilan kartu."},
    ],
  }),
  analysisTask("H01",{
    title:"Telusuri halaman daftar tunggu",difficulty:0.5,
    snippet:`<html lang="id">
  <head>
    <meta charset="utf-8">
    <title>Beranda</title>
  </head>
  <body>
    <h1>Daftar tunggu</h1>
  </body>
  <p>Hubungi petugas.</p>
</html>`,
    hints:["Bandingkan sumber dengan kerangka Jobsheet 01, termasuk baris sebelum html dan setelah penutup body.","Perhatikan perbedaan judul tab dan heading. Cari paragraf yang berada di luar batas konten."],
    questions:[
      {prompt:"Apa yang kurang pada awal dokumen menurut Jobsheet 01?",options:["Tag head","Tag html","Deklarasi <!doctype html>"],answer:"C",explanation:"Deklarasi doctype perlu ditulis sebelum pembuka html."},
      {prompt:"Manakah diagnosis metadata yang tepat?",options:["UTF-8 harus dipindah ke body","Bahasa dan pengodean sudah sesuai","Nilai lang harus utf-8"],answer:"B",explanation:"lang id dan charset UTF-8 di head sudah tepat untuk halaman ini."},
      {prompt:"Bagaimana mengubah judul tab menjadi Daftar tunggu?",options:["Ganti isi title","Hapus h1","Pindahkan h1 ke head"],answer:"A",explanation:"Mengubah heading halaman tidak mengubah isi title."},
      {prompt:"Agar instruksi petugas berada di dalam konten, ke mana paragraf dipindahkan?",options:["Sebelum </body>, setelah h1","Setelah </html>","Sebelum <body>"],answer:"A",explanation:"Di kode asli, paragraf berada setelah penutup body."},
    ],
  }),
  analysisTask("H01",{
    title:"Audit gabungan halaman rak baru",difficulty:0.7,
    snippet:`<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=980">
    <title>Beranda</title>
  </head>
  <body><p>Rak baru di lantai satu.</p></body>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Rak Baru</title>
  </head>
  <body><p>Mintalah peta di loket.</p></body>
</html>`,
    hints:["Audit kode sumber, termasuk tag yang mungkin digabung oleh browser.","Sisakan satu kerangka. Pilih pengaturan yang mengikuti lebar ponsel dan pertahankan kedua informasi lokasi."],
    questions:[
      {prompt:"Struktur akhir mana yang tepat untuk satu halaman?",options:["Satu head diikuti satu body dalam html","Dua head lalu satu body","Satu head lalu dua body"],answer:"A",explanation:"Satu dokumen hanya membutuhkan satu pasangan head dan satu pasangan body."},
      {prompt:"Viewport mana yang dipertahankan agar lebar mengikuti perangkat dengan skala awal 1?",options:["Keduanya","Hanya width=980","Hanya width=device-width, initial-scale=1 di head"],answer:"C",explanation:"Viewport kedua mengikuti lebar perangkat. Hapus pengaturan lebar tetap yang bertentangan."},
      {prompt:"Bagaimana memastikan hanya ada satu judul tab Rak Baru?",options:["Gunakan dua title dan dahulukan Rak Baru","Sisakan hanya title Rak Baru dalam head","Pindahkan title Rak Baru ke body"],answer:"B",explanation:"Simpan satu title yang sesuai di head dan hapus judul lama."},
      {prompt:"Bagaimana menjaga kedua pesan tetap menjadi konten halaman?",options:["Pindahkan pesan kedua ke title","Taruh pesan kedua setelah </body>","Satukan dua paragraf dalam body yang sama"],answer:"C",explanation:"Kedua paragraf untuk pengunjung ditempatkan di dalam satu body."},
    ],
  }),
];
