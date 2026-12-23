# Definisi dan penilaian KC HTML

Pembaruan H01–H05 pada 22 Desember 2026. Definisi, indikator, instruksi, kode awal dan tes tersedia di `src/lib/assessment/html-rubrics.ts`. Evaluator di `src/lib/assessment/grade-html.ts` memakai `document-source.ts` untuk H01 serta `target-source.ts` dan `grade-targets.ts` untuk H02–H05.

## 1. Pembagian kemampuan

Setiap latihan bawaan mempunyai **satu KC utama**. Materi prasyarat boleh muncul sebagai kode pendukung, tetapi tidak mendapat skor KC kedua. Hubungan prasyarat mengikuti graf yang sudah ada; pembobotan nilai tidak mengubahnya.

| KC | Kemampuan yang diukur | Indikator keberhasilan correctness | Prasyarat awal | Batas penilaian |
|---|---|---|---|---|
| H01 | Menyusun kerangka dokumen dan metadata | C1 kerangka eksplisit; C2 bahasa dan encoding; C3 judul pada head; C4 konten pada body | — | Bentuk widget isi body, landmark, tautan, tabel dan kontrol form bukan target H01. |
| H02 | Menyusun struktur semantik dan hubungan aksesibilitas | C1 elemen sesuai fungsi; C2 hierarki heading atau hubungan label–kontrol; C3 nama dan konteks aksesibel | H01 | Label–kontrol dinilai di sini. Tujuan href, tipe/constraints input dan pasangan data tabel bukan target H02. |
| H03 | Membuat tautan berteks dengan path relatif sesuai tujuan | C1 teks tautan; C2 path relatif portabel; C3 resolusi tujuan | H01 | Heading dan pembungkus navigasi disediakan sebagai pendukung. |
| H04 | Merepresentasikan data berkolom melalui tabel HTML | C1 struktur tabel; C2 header kolom; C3 pasangan data; C4 caption dan scope | H02 | Semantik khusus tabel dinilai di sini; landmark umum dan kerangka dokumen tidak diuji ulang. |
| H05 | Menyusun kontrol form, pengiriman dan constraints | C1 form/pengiriman; C2 kontrol/name/tipe; C3 required; C4 batas data/pilihan | H02 | Label disediakan sebagai pendukung. Kesalahan hubungan label–kontrol tidak mengurangi skor H05 atau memperbarui penguasaan H02. |

Contoh: `<input id="stok" name="stok" type="number" min="0" required>` dengan `<label for="stok">Stok</label>` melibatkan dua konsep. Soal H02 menguji label yang terhubung; soal H05 menguji name, tipe dan batas isian. Penggunaan elemen form pada kedua KC tidak berarti indikator yang sama dihitung dua kali.

## 2. Bobot dan skala

Bobot awal **setiap KC**: correctness **60%**, efisiensi **20%**, kualitas kode **20%**. Setiap indikator mendapat:

- **1**: semua pemeriksaan indikator terpenuhi.
- **0,5**: sebagian pemeriksaan terpenuhi.
- **0**: tidak ada pemeriksaan terpenuhi.

Skor komponen = rata-rata indikator dalam komponen. Nilai akhir = `60 × rata-rata C + 20 × rata-rata E + 20 × rata-rata Q`. Nilai dibulatkan dua desimal sesudah kontribusi dijumlahkan. Contoh H01/H04/H05: C=(1;1;0,5;1), E=(1;1), Q=(1;1) menghasilkan **92,5**. H02/H03 memiliki tiga indikator correctness; kontribusi per indikator mengikuti jumlah indikator di komponen masing-masing.

| Komponen | Indikator bersama | Ruang pemeriksaan |
|---|---|---|
| Efisiensi | E1 pengulangan target | H01 memeriksa satu pasang tag per elemen kerangka. H02–H05 memeriksa pengulangan elemen, field atau data target. |
| Efisiensi | E2 metadata dan pembungkus | H01 memerlukan deklarasi charset untuk menilai metadata. H02–H05 memeriksa div/span kosong atau pembungkus satu target tanpa fungsi. |
| Kualitas kode | Q1 penulisan atribut | Atribut target tidak berulang dan nilai atribut memakai tanda kutip. Pada H01 pemeriksaan memerlukan bukti penulisan lang atau charset. |
| Kualitas kode | Q2 format dan indentasi | Tag pembuka target pada baris terpisah dengan indentasi mengikuti kedalaman elemen. H01 memerlukan minimal dua elemen target untuk membandingkan format. |

Efisiensi mengukur redundansi markup, bukan waktu pengerjaan atau kecepatan runtime. Kualitas kode bukan validasi HTML menyeluruh. Pemeriksaan struktur dan HTML tanpa JavaScript berada pada correctness. Kode awal yang belum diubah pada bagian target, komentar saja, atau kode kosong mendapat **0 pada semua indikator**; merapikan format scaffold saja tidak dianggap menyelesaikan target latihan.

### Cara membaca nilai H01 versi 3

Parser HTML dapat menggabungkan dua tag `<html>` atau mengabaikan penutup berlebih ketika menyusun halaman. Pemeriksa H01 mencatat tag saat membaca kode asli. Teks serupa tag dalam komentar, nilai atribut, dan isi textarea tidak dihitung sebagai elemen.

- **C1** memeriksa satu doctype HTML, pasangan html/head/body yang eksplisit, urutan dan penempatan yang benar, serta ketiadaan skrip. Ketiadaan skrip saja tidak menghasilkan poin. **C2** memeriksa bahasa dan encoding. **C3** memerlukan satu judul yang sesuai di head. **C4** memerlukan teks di dalam body.
- **E1** memeriksa html, head, body, dan title masing-masing satu kali buka dan satu kali tutup. Empat pasangan benar mendapat 1, satu sampai tiga pasangan benar mendapat 0,5, dan tanpa pasangan benar mendapat 0. Pengulangan html dapat memengaruhi C1 karena kerangka menjadi tidak valid dan E1 karena terjadi pengulangan.
- **E2** mendapat 0 bila tidak ada nilai charset di dalam head. Bila ada, skor menjadi 0,5 jika deklarasi berulang, ada meta tanpa pengenal, ada meta di luar head, atau ada tag penutup meta. Skor penuh memerlukan metadata yang memenuhi seluruh pemeriksaan.
- **Q1** memeriksa nilai lang dan charset dalam tanda kutip serta atribut duplikat pada tag target. Tanpa kedua atribut tersebut, tidak ada bukti untuk memberi poin Q1. **Q2** memeriksa pemisahan baris dan konsistensi indentasi.

Contoh latihan SIMPUS-Mini dengan dua pasangan html, satu head, satu body berisi teks, judul “Makanan”, tanpa doctype, lang, dan meta. Tag pembuka berada di baris terpisah dengan indentasi yang belum konsisten.

| Komponen | Skor indikator dan bobot | Poin |
|---|---|---:|
| Correctness | (0,5 + 0 + 0 + 1) ÷ 4 × 60 | 22,5 |
| Efisiensi | (0,5 + 0) ÷ 2 × 20 | 5 |
| Kualitas kode | (0 + 0,5) ÷ 2 × 20 | 5 |
| **Total** | | **32,5** |

Jika jawaban lengkap dan rapi hanya memiliki satu pasangan html tambahan tanpa atribut, C1 dan E1 masing-masing bernilai 0,5. Komponen lain tetap penuh sehingga nilainya 52,5 + 15 + 20 = **87,5**.

### Cara membaca nilai H02–H05 versi 3

Tes di browser memeriksa halaman yang terbentuk. Server juga memeriksa tag asli, atribut, dan hubungan antarelemen. Misalnya, browser dapat mengabaikan pembuka form kedua. Dalam keadaan ini tes browser bisa lulus, tetapi baris **Ketepatan kode asli** menunjukkan indikator correctness yang gagal. Mahasiswa perlu memenuhi keduanya untuk lulus.

| KC | Pemeriksaan utama | Contoh kesalahan yang diidentifikasi |
|---|---|---|
| H02 | Jumlah landmark, urutan h1 dan h2, nama nav, ID bagian, label berteks dengan for/id unik atau pembungkus input, bantuan, teks tombol | Dua main, dua label untuk input yang sama, referensi bantuan ganda, judul bagian sebelum judul utama |
| H03 | Teks masing-masing tautan, href relatif, resolusi dari lokasi dokumen, jumlah tautan dan keunikan tujuan | Tautan kosong atau tambahan, tujuan tertukar, dua path yang mengarah ke halaman sama |
| H04 | Struktur eksplisit tabel, posisi caption, header dan scope, jumlah baris dan kolom, isi setiap sel dan penggabungan sel | Tbody buatan browser, data ganda, nilai salah pada baris dan kolom tertentu |
| H05 | Form dan pengiriman, kontrol milik form yang tepat, name, tipe dan status aktif, required, batas angka dan panjang, pilihan select | Form bersarang, nama ganda, tombol nonaktif, min kosong, opsi duplikat atau nonaktif |

E1 memeriksa jumlah dan pengulangan elemen yang diminta. Tag yang diabaikan parser atau penutup wajib yang hilang dapat mengurangi C1 dan E1. Untuk input, tag penutup justru salah. Penutup opsi dan sel tabel boleh dihilangkan selama strukturnya sah. H04 tetap memerlukan pembuka thead, tbody, dan tr yang ditulis sendiri.

E2 memeriksa div/span kosong dan pembungkus berlebih di bagian tugas. Q1 memeriksa atribut target, tanda kutip, dan duplikasi. Atribut boolean seperti `required` boleh ditulis tanpa nilai. Q2 memeriksa baris dan kedalaman indentasi. Kelengkapan bagian tugas menjadi syarat skor penuh E2, Q1, dan Q2. Menghapus sebagian kode awal tanpa menambahkan elemen, atribut atau isi yang dinilai tidak membuka poin untuk kode bawaan.

**Contoh dengan bobot 60/20/20** berikut memakai solusi lengkap latihan pertama tiap KC dengan satu perubahan. Sebuah indikator yang hanya terpenuhi sebagian mendapat 0,5 berapa pun jumlah pemeriksaan yang gagal di dalamnya. Setiap indikator correctness H02 dan H03 bernilai maksimal 20 poin, sedangkan H04 dan H05 maksimal 15 poin. Setiap indikator efisiensi atau kualitas kode bernilai maksimal 10 poin.

| Perubahan | Indikator parsial | Correctness | Efisiensi | Kualitas | Total |
|---|---|---:|---:|---:|---:|
| H02 menambahkan satu main di baris baru | C1 dan E1 | 50 | 15 | 20 | 85 |
| H03 mengarahkan Anggota ke `./buku/list.html`, sama dengan Buku | C3 dan E1 | 50 | 15 | 20 | 85 |
| H04 mengganti stok HTML Dasar dari 2 menjadi 20 | C3 | 52,5 | 20 | 20 | 92,5 |
| H05 menambahkan pembuka form kedua sebelum label pertama di baris terpisah | C1 dan E1 | 52,5 | 15 | 20 | 87,5 |

Ringkasan menampilkan maksimal lima saran. Buka **Rincian indikator** untuk melihat semua pemeriksaan dan kontribusi tiap indikator. Penilaian terbatas pada syarat yang dapat diperiksa secara statis. Misalnya, untuk teks tombol H02, evaluator memeriksa minimal lima karakter dan keberadaan huruf. Makna pedagogis teks tersebut masih perlu ditinjau manusia.

## 3. Kontrak latihan

| KC | Latihan 1 | Latihan 2 | Latihan 3 |
|---|---|---|---|
| H01 | Dokumen SIMPUS-Mini | Dokumen Katalog Buku | Dokumen Pendaftaran Anggota |
| H02 | Landmark beranda | Form anggota yang berlabel | Hierarki katalog |
| H03 | Menu beranda | Menu halaman buku | Kembali dari form anggota |
| H04 | Katalog buku | Daftar anggota | Riwayat peminjaman |
| H05 | Form stok buku | Identitas anggota | Tahun dan kategori |

ID aktif menggunakan pola `simpus-h01-1-v2` sampai `simpus-h05-3-v2`. Seluruh KC HTML memakai indikator v3 dengan bobot bawaan 60/20/20. Tiga nilai kesulitan awal 0,3/0,5/0,7 masih merupakan konfigurasi pengembangan, belum kalibrasi empiris.

Instruksi soal harus cocok dengan kontrak aktif dan mempunyai satu KC utama yang sesuai. Mengganti instruksi bawaan atau membuat soal HTML baru memerlukan penambahan kontrak dan pemeriksaannya; pengiriman yang tidak cocok ditolak dengan pesan konfigurasi, agar tidak memakai rubrik soal lain.

## 4. Alur penggunaan

**Dosen:** Kelola konten → Konsep & rubrik → pilih H01–H05 → Bobot nilai evaluasi. Definisi kemampuan, batas penilaian, indikator dan rumus tampil untuk KC terpilih. Dosen/admin dapat mengubah tiga bobot dengan total wajib 100%. Form prasyarat belajar terpisah: angka 0,9 adalah kekuatan hubungan prasyarat, bukan bobot nilai tugas.

**Mahasiswa:** Belajar → pilih KC → Uji Pemahaman → pilih latihan → lengkapi kode awal → Jalankan tes & kirim. Halaman KC hanya memuat nama, penjelasan pengujian dan pilihan latihan. Setelah pengiriman, workspace menampilkan nilai /100, kontribusi tiga komponen, dan rincian indikator 1/0,5/0. Dosen dapat melihat hasil melalui detail mahasiswa pada kelas.

Server menghitung skor dari kode mahasiswa. Nilai dan rubrik disimpan dalam `attempts.context.assessment`. CSV attempts memuat versi bobot, skor komponen, nilai evaluasi dan versi indikator (`criteria_version`).

## 5. Penguasaan BKT dan riwayat

Nilai evaluasi /100 dan probabilitas penguasaan BKT merupakan keluaran berbeda. Untuk HTML bawaan, observasi benar memerlukan seluruh tes lulus **dan** seluruh indikator correctness terpenuhi. Efisiensi dan kualitas kode tidak langsung mengubah observasi benar/salah BKT. Aturan observasi pertama per latihan serta penggunaan hint penuh tetap berlaku. Pengiriman H05 hanya memperbarui penguasaan H05; kesiapan KC lain dapat berubah melalui hubungan prasyarat, tanpa mengubah probabilitas penguasaannya.

Perubahan ini tidak menambah KNN rekomendasi selama latihan. KNN pretest dan algoritma adaptasi yang sudah ada tetap berjalan; penggabungan KNN–BKT lanjutan merupakan pekerjaan berikutnya.

Migrasi memasang latihan v2 dan memberi penanda `superseded_by` pada latihan HTML v1. Kode, tes, percobaan, snapshot penilaian dan penguasaan lama tidak dihapus atau dinilai ulang. Riwayat percobaan v1 tetap terbaca, tetapi katalog/rekomendasi memakai v2. Versi bobot dengan indikator lama diarsipkan; indikator baru dimulai pada 60:20:20. Bobot yang sudah disimpan dosen untuk indikator v2 tetap dipertahankan ketika aplikasi dimulai ulang.

Pembaruan H01–H05 v3 mempertahankan bobot aktif yang disimpan dosen untuk v2. Saat koneksi aplikasi diperbarui, hanya skrip tes H01 bawaan yang masih sama persis dengan versi lama yang diganti. H02–H05 tetap menjalankan tes browser yang tersimpan, lalu server menilai kode asli. Tes kustom perlu ditinjau terpisah. Nilai, observasi pertama BKT, dan riwayat pengiriman sebelumnya tetap tersimpan. Muat ulang halaman latihan sebelum mengirim jawaban baru.

Perubahan bobot berikutnya membuat versi baru pada `kc_assessment_rubrics` dan hanya berlaku bagi pengiriman selanjutnya. Penyimpanan dari draf versi lama ditolak agar perubahan dosen lain tidak tertimpa. Jangan menjalankan seed/migrasi dari proses kedua ketika server PGlite lokal masih memegang database yang sama.

## 6. Verifikasi

- Unit evaluator: seluruh 15 solusi lengkap bernilai 100, kode awal/kosong bernilai 0; kesalahan target mendapat skor parsial; batas H01/H02/H03/H05 diuji.
- Integrasi database: hasil dihitung server, perubahan penguasaan hanya pada KC utama, nilai historis tidak berubah, versi bobot independen per KC, migrasi aditif dan idempoten.
- Browser: tes kode asli H01, tes DOM KC lain, rincian indikator mahasiswa, lima rubrik dosen dan penyimpanan bobot dengan validasi total 100%.

Rubrik dan level kesulitan masih memerlukan penelaahan dosen/ahli sebelum dipakai sebagai instrumen penelitian final.
