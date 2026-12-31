# Definisi dan penilaian KC HTML

Pembaruan bank soal pada 29 Desember 2026. Bank H01 tercantum di `src/lib/assessment/h01-tasks.ts` dan `h01-analysis.ts`. Bank H02–H05 tercantum di `h02-tasks.ts` sampai `h05-tasks.ts` pada folder yang sama. Definisi dan indikator seluruh KC HTML ada di `src/lib/assessment/html-criteria.ts`. Evaluator `grade-html.ts` memeriksa H01 melalui `document-source.ts` dan H02–H05 melalui `target-source.ts` serta `grade-targets.ts`.

## 1. Pembagian kemampuan

Setiap latihan bawaan mempunyai **satu KC utama**. Materi prasyarat boleh muncul sebagai kode pendukung, tetapi tidak mendapat skor KC kedua. Hubungan prasyarat mengikuti graf yang sudah ada; pembobotan nilai tidak mengubahnya.

| KC | Kemampuan yang diukur | Indikator keberhasilan correctness | Prasyarat awal | Batas penilaian |
|---|---|---|---|---|
| H01 | Menyusun kerangka dokumen dan metadata | C1 kerangka eksplisit; C2 bahasa dan metadata; C3 judul pada head; C4 konten pada body | — | Bentuk widget isi body, landmark, tautan, tabel dan kontrol form bukan target H01. |
| H02 | Menyusun struktur semantik dan hubungan aksesibilitas | C1 elemen sesuai fungsi; C2 hierarki heading atau hubungan label–kontrol; C3 nama dan konteks aksesibel | H01 | Label–kontrol dinilai di sini. Tujuan href, tipe/constraints input dan pasangan data tabel bukan target H02. |
| H03 | Membuat tautan berteks dengan path relatif sesuai tujuan | C1 teks tautan; C2 path relatif portabel; C3 resolusi tujuan | H01 | Heading dan pembungkus navigasi disediakan sebagai pendukung. |
| H04 | Merepresentasikan data berkolom melalui tabel HTML | C1 struktur tabel; C2 header kolom; C3 pasangan data; C4 caption dan scope | H02 | Semantik khusus tabel dinilai di sini; landmark umum dan kerangka dokumen tidak diuji ulang. |
| H05 | Menyusun kontrol form, pengiriman dan constraints | C1 form/pengiriman; C2 kontrol/name/tipe; C3 isian wajib dan isian yang boleh kosong; C4 batas data/pilihan | H02 | Label disediakan sebagai pendukung. Kesalahan hubungan label–kontrol tidak mengurangi skor H05 atau memperbarui penguasaan H02. |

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
| Kualitas kode | Q1 penulisan atribut | Atribut target tidak berulang dan nilai atribut memakai tanda kutip. H01 memeriksa lang, charset dan atribut meta yang diminta. |
| Kualitas kode | Q2 format dan indentasi | Tag pembuka target pada baris terpisah dengan indentasi mengikuti kedalaman elemen. H01 memerlukan minimal dua elemen target untuk membandingkan format. |

Efisiensi mengukur redundansi markup, bukan waktu pengerjaan atau kecepatan runtime. Kualitas kode bukan validasi HTML menyeluruh. Pemeriksaan struktur dan HTML tanpa JavaScript berada pada correctness. Kode awal yang belum diubah pada bagian target, komentar saja, atau kode kosong mendapat **0 pada semua indikator**; merapikan format scaffold saja tidak dianggap menyelesaikan target latihan.

### Cara membaca nilai H01 versi 4

Parser HTML dapat menggabungkan dua tag `<html>` atau mengabaikan penutup berlebih ketika menyusun halaman. Pemeriksa H01 mencatat tag saat membaca kode asli. Teks serupa tag dalam komentar, nilai atribut, dan isi textarea tidak dihitung sebagai elemen.

- **C1** memeriksa doctype, pasangan html/head/body, urutan dan ketiadaan skrip. **C2** memeriksa bahasa, charset, viewport untuk soal 6–9 dan meta description untuk soal 5, 8 dan 9. **C3** memeriksa satu judul tab yang sesuai di head. **C4** memeriksa teks bebas di soal 1 atau kehadiran setiap teks yang diminta di soal 2–9, di dalam body. Perbedaan spasi diabaikan. Struktur elemen dalam body bebas.
- **E1** memeriksa html, head, body, dan title masing-masing satu kali buka dan satu kali tutup. Empat pasangan benar mendapat 1, satu sampai tiga pasangan benar mendapat 0,5, dan tanpa pasangan benar mendapat 0. Pengulangan html dapat memengaruhi C1 karena kerangka menjadi tidak valid dan E1 karena terjadi pengulangan.
- **E2** mendapat 0 bila tidak ada nilai charset di dalam head. Bila ada, skor menjadi 0,5 jika deklarasi berulang, ada meta tanpa pengenal, ada meta di luar head, atau ada tag penutup meta. Skor penuh memerlukan metadata yang memenuhi seluruh pemeriksaan.
- **Q1** memeriksa nilai lang, charset dan atribut metadata yang diminta dalam tanda kutip serta atribut duplikat pada tag target. **Q2** memeriksa pemisahan baris dan konsistensi indentasi.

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
| H05 | Form dan pengiriman, kontrol milik form yang tepat, name, tipe dan status aktif, required, batas angka dan panjang, nilai tetap, pilihan select | Form bersarang, nama ganda, tombol nonaktif, min kosong, opsi duplikat atau nonaktif |

E1 memeriksa jumlah dan pengulangan elemen yang diminta. Tag yang diabaikan parser atau penutup wajib yang hilang dapat mengurangi C1 dan E1. Untuk input, tag penutup justru salah. Penutup opsi dan sel tabel boleh dihilangkan selama strukturnya sah. H04 tetap memerlukan pembuka thead, tbody, dan tr yang ditulis sendiri.

E2 memeriksa div/span kosong dan pembungkus berlebih di bagian tugas. Q1 memeriksa atribut target, tanda kutip, dan duplikasi. Atribut boolean seperti `required` boleh ditulis tanpa nilai. Q2 memeriksa baris dan kedalaman indentasi. Kelengkapan bagian tugas menjadi syarat skor penuh E2, Q1, dan Q2. Menghapus sebagian kode awal tanpa menambahkan elemen, atribut atau isi yang dinilai tidak membuka poin untuk kode bawaan.

Kode awal soal 4–15 dapat sudah memenuhi sebagian syarat. Nilai baru muncul setelah ada syarat lain yang terpenuhi. Sebelum itu semua indikator bernilai 0, dan rincian tetap menyebutkan bagian yang masih perlu dikerjakan.

**Contoh dengan bobot 60/20/20** berikut memakai solusi lengkap latihan pertama tiap KC dengan satu perubahan. Sebuah indikator yang hanya terpenuhi sebagian mendapat 0,5 berapa pun jumlah pemeriksaan yang gagal di dalamnya. Setiap indikator correctness H02 dan H03 bernilai maksimal 20 poin, sedangkan H04 dan H05 maksimal 15 poin. Setiap indikator efisiensi atau kualitas kode bernilai maksimal 10 poin.

| Perubahan | Indikator parsial | Correctness | Efisiensi | Kualitas | Total |
|---|---|---:|---:|---:|---:|
| H02 menambahkan satu main di baris baru | C1 dan E1 | 50 | 15 | 20 | 85 |
| H03 mengarahkan Anggota ke `./buku/list.html`, sama dengan Buku | C3 dan E1 | 50 | 15 | 20 | 85 |
| H04 mengganti stok HTML Dasar dari 2 menjadi 20 | C3 | 52,5 | 20 | 20 | 92,5 |
| H05 menambahkan pembuka form kedua sebelum label pertama di baris terpisah | C1 dan E1 | 52,5 | 15 | 20 | 87,5 |

Ringkasan menampilkan maksimal lima saran. Buka **Rincian indikator** untuk melihat semua pemeriksaan dan kontribusi tiap indikator. Penilaian terbatas pada syarat yang dapat diperiksa secara statis. Misalnya, untuk teks tombol H02 soal 2, evaluator memeriksa minimal lima karakter dan keberadaan huruf. Makna pedagogis teks tersebut masih perlu ditinjau manusia. Soal 4–15 menyebutkan teks yang harus muncul, sehingga evaluator mencocokkannya langsung.

## 3. Kontrak latihan

Setiap KC memiliki 18 soal, yaitu enam jenis aktivitas pada tiga tingkat kesulitan. Setiap sel memuat nomor soal dan konteksnya.

**H01**

| Aktivitas | Mudah | Sedang | Sulit |
|---|---|---|---|
| Melengkapi kode | 1 · Judul beranda | 4 · Jam layanan | 10 · Reservasi ruang |
| Memperbaiki kesalahan | 2 · Bahasa dan karakter | 6 · Katalog ponsel | 8 · Halaman kontak |
| Menyusun ulang | 3 · Judul dan petunjuk | 11 · Pengembalian | 7 · Dua pengumuman |
| Memodifikasi | 12 · Bantuan | 5 · Panduan peminjaman | 13 · Buku audio |
| Menulis dari awal | 14 · Sambutan | 15 · Lokasi rak | 9 · Koleksi digital |
| Analisis kode | 16 · Kartu anggota | 17 · Daftar tunggu | 18 · Audit halaman rak |

**H02**

| Aktivitas | Mudah | Sedang | Sulit |
|---|---|---|---|
| Melengkapi kode | 4 · Label kotak pencarian buku | 2 · Form anggota yang berlabel | 12 · Lengkapi label form registrasi |
| Memperbaiki kesalahan | 5 · Perbaiki label form login | 8 · Perbaiki struktur halaman daftar buku | 13 · Audit halaman daftar anggota |
| Menyusun ulang | 1 · Landmark beranda | 10 · Ganti div dengan elemen semantik | 3 · Hierarki katalog |
| Memodifikasi | 6 · Pakai ulang halaman buku untuk anggota | 9 · Ubah beranda menjadi dashboard petugas | 14 · Tambah email dan bantuan pada form anggota |
| Menulis dari awal | 7 · Buat halaman pengumuman | 11 · Buat form login berlabel | 15 · Buat beranda dengan kartu ringkasan |
| Analisis kode | 16 · Baca susunan halaman beranda | 17 · Telusuri label form anggota | 18 · Audit halaman pencarian buku |

**H03**

| Aktivitas | Mudah | Sedang | Sulit |
|---|---|---|---|
| Melengkapi kode | 1 · Menu beranda | 2 · Menu halaman buku | 3 · Kembali dari form anggota |
| Memperbaiki kesalahan | 4 · Perbaiki tautan di beranda | 8 · Perbaiki menu halaman tambah buku | 12 · Perbaiki path yang tidak portabel |
| Menyusun ulang | 6 · Masukkan teks ke dalam tautan | 10 · Pasangkan teks dengan tujuannya | 14 · Satukan dua menu yang tumpang tindih |
| Memodifikasi | 5 · Tambahkan tautan Tambah Anggota | 9 · Samakan menu halaman daftar buku | 13 · Sesuaikan menu untuk halaman arsip |
| Menulis dari awal | 7 · Buat tautan dari daftar buku | 11 · Buat menu halaman tambah anggota | 15 · Buat menu halaman riwayat peminjaman |
| Analisis kode | 16 · Baca menu di beranda | 17 · Telusuri tautan dari folder buku | 18 · Audit menu setelah halaman dipindah |

**H04**

| Aktivitas | Mudah | Sedang | Sulit |
|---|---|---|---|
| Melengkapi kode | 4 · Lengkapi header daftar buku | 8 · Lengkapi data anggota | 12 · Lengkapi tabel riwayat peminjaman |
| Memperbaiki kesalahan | 5 · Perbaiki sel header tabel buku | 9 · Perbaiki baris yang bergeser | 13 · Audit tabel transaksi terbaru |
| Menyusun ulang | 7 · Pindahkan header ke kepala tabel | 11 · Ubah kumpulan teks menjadi tabel | 15 · Gabungkan dua tabel anggota |
| Memodifikasi | 6 · Tambah dua buku baru | 10 · Tambah kolom Tanggal Bergabung | 14 · Ubah daftar buku menjadi laporan stok |
| Menulis dari awal | 1 · Katalog buku | 2 · Daftar anggota | 3 · Riwayat peminjaman |
| Analisis kode | 16 · Baca tabel daftar buku | 17 · Telusuri tabel anggota | 18 · Audit tabel transaksi |

**H05**

| Aktivitas | Mudah | Sedang | Sulit |
|---|---|---|---|
| Melengkapi kode | 1 · Form stok buku | 2 · Identitas anggota | 3 · Tahun dan kategori |
| Memperbaiki kesalahan | 4 · Perbaiki isian stok buku | 8 · Perbaiki form tambah anggota | 12 · Perbaiki form tambah buku |
| Menyusun ulang | 6 · Masukkan isian login ke dalam form | 10 · Satukan dua form tambah buku | 14 · Rapikan pilihan form peminjaman |
| Memodifikasi | 5 · Tambahkan isian email anggota | 9 · Ubah pencarian menjadi filter riwayat | 13 · Ubah form tambah menjadi form edit |
| Menulis dari awal | 7 · Buat form pencarian buku | 11 · Buat form registrasi petugas | 15 · Buat form tambah buku lengkap |
| Analisis kode | 16 · Baca form tambah buku | 17 · Telusuri form tambah anggota | 18 · Audit form tambah buku |

Soal 1–15 memakai editor dan rubrik tiga komponen. Soal 16–18 menampilkan sumber tetap dan pertanyaan pilihan ganda, satu untuk setiap indikator correctness. H01, H04 dan H05 memiliki empat pertanyaan masing-masing 25 poin. H02 dan H03 memiliki tiga pertanyaan dengan nilai yang sama. Tidak ada nilai format atau efisiensi untuk jawaban pilihan ganda. Semua jawaban wajib diisi sebelum pengiriman. Server memeriksa pilihan dan mengembalikan penjelasan per indikator. Seperti pada soal kode, observasi pertama BKT bernilai benar jika lulus penuh tanpa hint solusi.

H01 memakai ID `simpus-h01-1-v3` sampai `simpus-h01-18-v3`, dengan indikator `h01-criteria-v4` untuk kode dan `h01-analysis-v1` untuk analisis. H02–H05 memakai ID berakhiran v2, misalnya `simpus-h02-1-v2` sampai `simpus-h02-18-v2`, dengan indikator v3 untuk kode dan `h02-analysis-v1` sampai `h05-analysis-v1` untuk analisis. ID, instruksi dan solusi H01 nomor 1–9 serta H02–H05 nomor 1–3 tidak berubah. Nilai kesulitan 0,3/0,5/0,7 adalah usulan yang masih perlu dikalibrasi.

Pada H01, soal 1–3 meminta perbaikan terarah pada kode yang tersedia. Soal 4–6 memerlukan penyusunan dokumen dari fragmen atau penyesuaian metadata. Soal 7–9 meminta penggabungan dua halaman, perbaikan beberapa kesalahan, dan penulisan dokumen dari editor kosong. Soal tetap mengukur kerangka HTML walaupun memakai nama halaman katalog atau pendaftaran.

Acuan utama adalah [Jobsheet 01 bagian 1.2](../KC/kode-praktikum/jobsheet-01/Dokumentasi/01-konsep-dasar.md) dan [cheatsheet bagian 1.1](../KC/Cheatsheet-PHP-HTML-CSS.md). Deskripsi halaman ditambahkan sebagai pengayaan. Jalankan `npm run data:h01` untuk membuat lembar tinjauan soal lengkap di `output/knn-h01-simulasi/bank-soal-h01.md` dan [data KNN sintetis](knn-h01-simulasi.md).

Soal 4–18 pada H02–H05 disusun dari halaman SIMPUS-Mini di folder `KC/`, seperti beranda, daftar buku, form anggota dan riwayat peminjaman. Setiap soal menyimpan berkas acuannya. Jalankan `npm run data:html` untuk membuat lembar tinjauan `bank-soal-h02.md` sampai `bank-soal-h05.md` di `output/knn-html-simulasi/`, lengkap dengan acuan, kode awal, petunjuk dan contoh jawaban, beserta [data KNN sintetis](knn-html-simulasi.md).

Instruksi soal harus cocok dengan kontrak aktif dan mempunyai satu KC utama yang sesuai. Mengganti instruksi bawaan atau membuat soal HTML baru memerlukan penambahan kontrak dan pemeriksaannya; pengiriman yang tidak cocok ditolak dengan pesan konfigurasi, agar tidak memakai rubrik soal lain.

## 4. Alur penggunaan

**Dosen:** Kelola konten → Konsep & rubrik → pilih H01–H05 → Bobot nilai evaluasi. Definisi kemampuan, batas penilaian, indikator dan rumus tampil untuk KC terpilih. Dosen/admin dapat mengubah tiga bobot dengan total wajib 100%. Form prasyarat belajar terpisah: angka 0,9 adalah kekuatan hubungan prasyarat, bukan bobot nilai tugas.

**Mahasiswa:** Belajar → pilih KC → Uji Pemahaman → Kerjakan latihan → lengkapi kode awal → Jalankan tes & kirim. Halaman KC hanya memuat nama, penjelasan pengujian dan satu tombol untuk menerima soal dari sistem. Setelah pengiriman, workspace menampilkan nilai /100, kontribusi tiga komponen, dan rincian indikator 1/0,5/0. Dosen dapat melihat hasil melalui detail mahasiswa pada kelas.

Server menghitung skor dari kode mahasiswa. Nilai dan rubrik disimpan dalam `attempts.context.assessment`. CSV attempts memuat versi bobot, skor komponen, nilai evaluasi dan versi indikator (`criteria_version`).

## 5. Penguasaan BKT dan riwayat

Nilai evaluasi /100 dan probabilitas penguasaan BKT merupakan keluaran berbeda. Untuk HTML bawaan, observasi benar memerlukan seluruh tes lulus **dan** seluruh indikator correctness terpenuhi. Efisiensi dan kualitas kode tidak langsung mengubah observasi benar/salah BKT. Jawaban pertama tiap latihan menjadi observasi dan hint penuh membuatnya salah. Jawaban pertama yang salah lalu diperbaiki tanpa hint menambah satu observasi benar, paling banyak sekali per latihan. Pengiriman H05 hanya memperbarui penguasaan H05; kesiapan KC lain dapat berubah melalui hubungan prasyarat, tanpa mengubah probabilitas penguasaannya.

Rekomendasi latihan menggabungkan BKT dan KNN. BKT menentukan tingkat soal dan KNN menentukan jenis aktivitas. Keduanya tidak mengubah nilai evaluasi. Lihat [aturan penggabungan](kc-html-spec.md#6-penggabungan-keputusan-bkt-dan-knn).

Migrasi menandai versi sebelumnya dengan `superseded_by`. H01 v1 dan v2 digantikan oleh H01 v3 pada katalog aktif. Draf, kode, hasil tes dan observasi lama tidak ditimpa. ID baru menghitung observasi pertama baru tanpa menghapus penguasaan yang sudah ada.

Bobot aktif yang telah disimpan dosen untuk indikator H01 v2 dan v3 dipertahankan saat memakai indikator v4. Rubrik baru hanya memengaruhi penilaian selanjutnya. Muat ulang halaman KC setelah server diperbarui.

Perubahan bobot berikutnya membuat versi baru pada `kc_assessment_rubrics` dan hanya berlaku bagi pengiriman selanjutnya. Penyimpanan dari draf versi lama ditolak agar perubahan dosen lain tidak tertimpa. Jangan menjalankan seed/migrasi dari proses kedua ketika server PGlite lokal masih memegang database yang sama.

## 6. Verifikasi

- Unit evaluator: seluruh 90 solusi lengkap bernilai 100, kode awal/kosong bernilai 0; kesalahan target mendapat skor parsial; cara penulisan yang setara tetap bernilai 100; batas H01/H02/H03/H05 diuji.
- Integrasi database: hasil dihitung server, perubahan penguasaan hanya pada KC utama, nilai historis tidak berubah, versi bobot independen per KC, migrasi aditif dan idempoten.
- Browser: tes kode asli H01, tes DOM KC lain, kesesuaian tes browser dengan penilaian server pada jawaban benar H02–H05, rincian indikator mahasiswa, lima rubrik dosen dan penyimpanan bobot dengan validasi total 100%.

Rubrik dan level kesulitan masih memerlukan penelaahan dosen/ahli sebelum dipakai sebagai instrumen penelitian final.
