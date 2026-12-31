# Spesifikasi KC HTML, penilaian, BKT, dan KNN

**Versi kerja 1.3 · 31 Desember 2026 · Live Code Pemrograman Web Adaptif**

Dokumen ini menjadi acuan pengembangan latihan HTML SIMPUS-Mini. **Diagram pembimbing menentukan peran algoritma selama latihan.** *Bayesian Knowledge Tracing* (BKT) melacak penguasaan tiap konsep. *K-Nearest Neighbors* (KNN) mencari mahasiswa dengan riwayat serupa. Sistem menggabungkan keduanya untuk memilih bantuan atau latihan berikutnya.

| Status | Cara menggunakan dokumen ini |
|---|---|
| **Acuan** | Peran algoritma mengikuti diagram pembimbing. Cakupan HTML dan bobot awal mengikuti rencana proyek terbaru. |
| **Saat ini** | Perilaku yang dapat diperiksa pada kode dan data bawaan repositori. Konfigurasi yang tersimpan di basis data dapat berbeda. |
| **Usulan v1** | Aturan operasional untuk bagian yang belum dirinci pada diagram. Uji dengan data pilot dan catat versinya sebelum dipakai dalam eksperimen. |

## 1. Siklus adaptif dan cakupan

| Tahap pada diagram | Proses | Keluaran |
|---|---|---|
| 1. Memantau | Catat mahasiswa, KC, versi soal, hasil tes, waktu, petunjuk dan riwayat pengiriman. Bedakan kegagalan jawaban dari kegagalan sistem. | Riwayat percobaan dan status validitas |
| 2. Menganalisis | BKT memperbarui penguasaan KC dari observasi yang sah. KNN membandingkan profil penguasaan terkini, riwayat kesalahan dan waktu dengan mahasiswa lain. | Probabilitas per KC dan bukti hasil belajar tetangga |
| 3. Menyesuaikan | Gabungkan penguasaan individu dengan tindakan yang berhasil pada tetangga. Periksa prasyarat, ketersediaan soal dan mode kelas. | Soal, petunjuk, materi remedial atau akhir latihan beserta alasan |
| 4. Belajar | Simpan hasil tindakan berikutnya dan perbarui profil. Kalibrasi parameter BKT dengan EM, pembangunan ulang referensi KNN dan pengelompokan ulang bila digunakan berlangsung terpisah secara offline. | Profil terbaru dan calon versi model yang dapat dievaluasi |

Pembaruan penguasaan mahasiswa berlangsung saat latihan. Parameter model yang dipakai untuk satu keputusan tetap dapat ditelusuri. KNN tidak menulis ulang probabilitas BKT. **Bayesian Network (BN) ditunda untuk MVP.** Relasi prasyarat HTML tetap dipakai sebagai aturan kurikulum. Kelas kontrol mengikuti urutan tetap, meskipun hasilnya dicatat untuk analisis.

**Saat ini.** [Layanan belajar](../src/lib/learning.ts) memakai KNN untuk penempatan awal dan BKT untuk penguasaan. [Pemilih latihan](../src/lib/adaptive/recommender.ts) memakai aturan prasyarat yang sama untuk H01–H05, lalu [modul penggabungan](../src/lib/adaptive/fusion.ts) memadukan BKT dengan KNN latihan. [Kode BN](../src/lib/adaptive/bayes-net.ts) disimpan untuk riwayat dan tidak memengaruhi pemilihan soal. Kelas simulasi memakai jawaban 300 mahasiswa buatan dari [simulasi H01](knn-h01-simulasi.md) dan [simulasi H02–H05](knn-html-simulasi.md). Kelas nyata hanya memakai data pilot yang layak.

## 2. Peta dan batas lima KC

Satu *Knowledge Component* (KC) mewakili satu kemampuan yang dapat diamati. Setiap latihan bawaan memiliki **satu KC utama dengan bobot 1**. Elemen pendukung boleh muncul lintas KC. Hanya KC utama yang menerima nilai dan observasi penguasaan dari latihan itu.

| ID dan nama | Prasyarat HTML | Indikator kebenaran sesuai instruksi soal | Batas penilaian |
|---|---|---|---|
| **H01 · Struktur dokumen HTML** | Tidak ada | C1 doctype, pasangan dan urutan `html/head/body`. C2 `lang="id"`, UTF-8, viewport dan deskripsi bila diminta. C3 judul tab di `head`. C4 teks yang diminta di `body`. | Bentuk widget, hierarki isi, tautan, tabel dan kontrol form bebas selama kontrak isi terpenuhi. |
| **H02 · HTML semantik dan aksesibilitas** | H01 | C1 elemen sesuai fungsi. C2 hierarki heading atau hubungan label–kontrol. C3 nama navigasi, bantuan dan konteks aksi yang dapat dipahami. | Jangan menilai tujuan tautan, tipe dan batas input atau pasangan data tabel. |
| **H03 · Teks tautan dan jalur relatif** | H01 | C1 teks setiap tautan. C2 `href` relatif dan portabel. C3 tujuan yang benar setelah jalur diuraikan dari lokasi dokumen. | Heading dan pembungkus navigasi disediakan. Penilaian berfokus pada tautan yang diminta. |
| **H04 · Tabel HTML** | H02 | C1 struktur eksplisit `table/thead/tbody/tr`. C2 nama dan urutan header. C3 isi sel sesuai baris dan kolom. C4 `caption` dan `scope="col"`. | Semantik khusus tabel dinilai di H04. Landmark halaman dan kerangka dokumen berada di luar tugas. |
| **H05 · Form HTML dan batas isian** | H02 | C1 form, `method`, `action` dan tombol kirim bila diminta. C2 kontrol aktif, pemilik form, `name` dan tipe. C3 `required` pada isian wajib dan tanpa `required` pada isian yang disebut boleh kosong. C4 `min/max/step`, `minlength/maxlength`, nilai tetap dan pilihan `select` sesuai kontrak. | Label tersedia sebagai pendukung. Abaikan kesalahan hubungan label–kontrol saat menilai H05. Tidak ada eksekusi PHP. |

**Pemetaan arsip.** H1 → H01, H2 → H03 dan sebagian H02, H3 → H05, H4 → H02. H04 tidak memiliki padanan langsung. Pertahankan ID dan bukti lama. Pemetaan konsep tidak membenarkan menggandakan observasi historis atau mengubah H3 menjadi H03. Lihat [versi kurikulum](../src/lib/curriculum.ts).

### Batas H02 dan H05 pada potongan yang sama

```html
<label for="stok">Stok</label>
<input id="stok" name="stok" type="number" min="0" step="1" required>
```

- Pada H02, periksa teks label dan hubungan melalui `for` dengan `id` unik atau kontrol yang dibungkus label. Jika diminta, periksa `aria-describedby` dan elemen bantuannya. Nilai `min` tidak memengaruhi hasil.
- Pada H05, periksa nama, tipe, keaktifan, kewajiban isi, batas angka dan pengiriman. Jika hanya `for` berubah menjadi `jumlah`, skor serta observasi H05 tetap sama. Tidak ada pembaruan H02.

### Bank latihan dan kontrak aktif

| KC | Latihan bawaan | Versi soal dan indikator |
|---|---|---|
| H01 | Kerangka, metadata, judul tab dan isi halaman | `simpus-h01-{1..18}-v3`, `h01-criteria-v4` atau `h01-analysis-v1` |
| H02 | Susunan halaman dan label form | `simpus-h02-{1..18}-v2`, `h02-criteria-v3` atau `h02-analysis-v1` |
| H03 | Menu dan path dari berbagai folder | `simpus-h03-{1..18}-v2`, `h03-criteria-v3` atau `h03-analysis-v1` |
| H04 | Tabel buku, anggota, stok dan peminjaman | `simpus-h04-{1..18}-v2`, `h04-criteria-v3` atau `h04-analysis-v1` |
| H05 | Form buku, anggota, login, pencarian dan peminjaman | `simpus-h05-{1..18}-v2`, `h05-criteria-v3` atau `h05-analysis-v1` |

Saat ini terdapat 10 materi dan 90 latihan aktif, yaitu 18 untuk setiap KC. Kesulitan awal 0,3 / 0,5 / 0,7 mewakili mudah / sedang / sulit. Setiap tingkat memuat enam jenis aktivitas. Lima jenis memakai editor HTML (soal 1–15) dan satu berupa analisis kode tanpa editor (soal 16–18). Lihat [matriks aktivitas](html-kc-assessment.md#3-kontrak-latihan). Jumlah ini memenuhi arahan 6–8 variasi per KC. Nilai kesulitan perlu dikalibrasi.

Kontrak mengikat ID soal, instruksi persis, KC tunggal, kode awal, target, tes, petunjuk dan solusi acuan. Tolak kontrak yang tidak cocok sebelum penilaian. H01 memeriksa sumber asli, termasuk tag yang diabaikan parser. H02–H05 memadukan tes DOM terisolasi dengan pemeriksaan sumber di server. Semua tugas HTML meminta penyelesaian tanpa JavaScript. Uji persyaratan fungsional dan terima variasi yang setara sejauh diizinkan kontrak.

Rujukan kode tersedia di [definisi rubrik dan kontrak](../src/lib/assessment/html-rubrics.ts), [bank H01](../src/lib/assessment/h01-tasks.ts), bank [H02](../src/lib/assessment/h02-tasks.ts), [H03](../src/lib/assessment/h03-tasks.ts), [H04](../src/lib/assessment/h04-tasks.ts) dan [H05](../src/lib/assessment/h05-tasks.ts), [pembentukan latihan](../src/lib/assessment/html-exercises.ts) dan [panduan penilaian saat ini](html-kc-assessment.md).

## 3. Rubrik tiga komponen

Rubrik ini berlaku untuk jawaban berupa kode. Pada soal analisis, setiap pertanyaan mewakili satu indikator kebenaran. H01, H04 dan H05 memiliki empat pertanyaan masing-masing 25 poin. H02 dan H03 memiliki tiga pertanyaan dengan nilai yang sama. Server menilai setiap pilihan. Pengiriman yang belum lengkap ditolak. Observasi pertama BKT bernilai 1 jika semua jawaban benar tanpa solusi lengkap. Efisiensi dan kualitas penulisan tidak diukur untuk analisis.

### Bobot awal untuk seluruh KC

| Komponen | Bobot | Bukti dan alasan pembobotan |
|---|---:|---|
| Kebenaran (C) | **60%** | C1–C3 atau C1–C4 pada bagian 2. Porsi terbesar diberikan pada keberhasilan menerapkan konsep yang diminta. |
| Efisiensi (E) | **20%** | E1 dan E2 mengukur pengulangan serta struktur yang tidak diperlukan. Durasi mengetik dan waktu eksekusi tidak dinilai di sini. |
| Kualitas kode (Q) | **20%** | Q1 dan Q2 mengukur konsistensi penulisan dan keterbacaan. Bobot yang sama dengan E memberi ruang bagi kedua aspek pendukung tanpa mendominasi tujuan utama. |

Pembagian 60/20/20 adalah keputusan desain awal proyek. Validitas pedagogisnya masih perlu ditelaah ahli. Dosen atau admin dapat menyimpan tiga bobot per KC, masing-masing 0–100 dengan total tepat 100. Simpan versi bobot dan versi indikator secara terpisah. Perubahan hanya berlaku untuk pengiriman berikutnya. Bekukan versi yang dipakai dalam perbandingan eksperimen.

| Indikator | Bukti yang diperiksa |
|---|---|
| E1 | H01 satu pasangan per `html/head/body/title`. H02 jumlah landmark, heading atau label. H03 tautan dengan nama dan tujuan unik. H04 jumlah tabel, header, baris dan sel. H05 satu form, satu kontrol per nama dan opsi unik. |
| E2 | H01 metadata secukupnya di `head`, tanpa duplikasi atau penutup `meta`. Evaluator saat ini memberi 0 jika deklarasi charset tidak tersedia. H02–H05 menghindari `div/span` kosong atau pembungkus tunggal tanpa fungsi di area tugas. |
| Q1 | Atribut sasaran tidak ganda dan nilainya ditulis dengan tanda kutip. Atribut boolean seperti `required` boleh hadir tanpa nilai. |
| Q2 | Tag pembuka sasaran ditulis pada baris terpisah. Indentasi konsisten mengikuti kedalaman. Pemeriksaan memerlukan struktur yang cukup untuk dibandingkan. |

### Skala dan perhitungan

| Skor per indikator | Kriteria | Contoh C3 pada H05 soal 1 |
|---:|---|---|
| 1 | Semua pemeriksaan terpenuhi | `judul` dan `stok` memiliki `required` |
| 0,5 | Sebagian pemeriksaan terpenuhi | Hanya `stok` memiliki `required` |
| 0 | Tidak ada pemeriksaan terpenuhi | Kedua kontrol tanpa `required` |

Indikator yang hanya memiliki satu pemeriksaan memberi 0 atau 1. Kode kosong, komentar saja, kode awal yang tidak dikerjakan atau perubahan pada bagian pendukung saja mendapat **0 pada semua indikator**. Kegagalan teknis mengikuti bagian 4.

```text
C = rata-rata indikator C pada KC utama
E = (E1 + E2) / 2
Q = (Q1 + Q2) / 2
nilai = bulatkan(wC × C + wE × E + wQ × Q, 2 desimal)
```

Bobot dinyatakan dalam poin dari 100. Jumlahkan kontribusi sebelum pembulatan. Pada bobot awal, tiap indikator C bernilai maksimum 20 poin di H02/H03 dan 15 poin di H01/H04/H05. Setiap indikator E atau Q bernilai maksimum 10 poin.

### Contoh jawaban H05 soal 1

```html
<form id="buku" method="post" action="proses_tambah.php">
  <label for="judul">Judul</label>
  <input id="judul" name="judul" required>
  <label for="stok">Stok</label>
  <input id="stok" name="stok" type="number" min="0" step="1" required>
  <button type="submit">Simpan</button>
</form>
```

| Perubahan terhadap jawaban di atas | C1, C2, C3, C4 | Poin C + E + Q | Nilai |
|---|---|---|---:|
| Tidak ada | 1 · 1 · 1 · 1 | 60 + 20 + 20 | **100** |
| Hapus `required` dari judul | 1 · 1 · 0,5 · 1 | 52,5 + 20 + 20 | **92,5** |
| Hapus kedua `required` | 1 · 1 · 0 · 1 | 45 + 20 + 20 | **85** |
| Kirim kode awal tanpa pengerjaan | 0 · 0 · 0 · 0 | 0 + 0 + 0 | **0** |

Contoh lain dari [evaluator statis](../src/lib/assessment/grade-html.ts) memakai solusi lengkap soal pertama tiap KC dan satu perubahan.

| Perubahan tunggal | Dampak | Nilai |
|---|---|---:|
| H01 judul tab diganti menjadi `Judul lain` | C3 = 0 | 85 |
| H01 deklarasi charset identik diulang pada baris baru dengan indentasi benar | E2 = 0,5 | 95 |
| H01 memakai `lang=id` tanpa tanda kutip | Q1 = 0,5 | 95 |
| H02 teks `h2` berubah dari Statistik menjadi Status | C2 = 0,5 | 90 |
| H03 tautan Anggota menuju `anggota/lain.html` | C3 = 0,5 | 90 |
| H04 stok HTML Dasar berubah dari 2 menjadi 20 | C3 = 0,5 | 92,5 |
| H05 hanya nilai `for` pada label stok keliru | Tidak ada perubahan | 100 |

### Pencegahan penalti ganda

**Usulan v1.** Tetapkan satu indikator utama untuk satu penyebab kesalahan. Ketidaksesuaian fungsi masuk C, pengulangan murni masuk E dan penulisan masuk Q. Jika duplikasi juga membatalkan struktur yang diwajibkan, prioritaskan C. Catat temuan turunan sebagai umpan balik tanpa pemotongan tambahan. Dua kesalahan independen tetap dapat mengurangi dua indikator. Jangan menambahkan penalti per tes yang gagal di luar rumus.

Contoh uji regresi H02 soal 2 menggunakan solusi lengkap dengan satu perubahan dari `for="nama"` menjadi `for="lainn"`. Evaluator saat ini menurunkan C2, E1, E2, Q1 dan Q2 menjadi 0,5 sehingga hasilnya **70**. Target v1 hanya menurunkan C2 menjadi 0,5 sehingga hasilnya **90**. Hubungan yang salah tidak mengubah jumlah label atau indentasi. Terapkan perubahan ini dengan versi indikator baru dan pertahankan skor historis.

## 4. Observasi dan pembaruan BKT

**Unit observasi adalah percobaan valid pertama setiap mahasiswa pada setiap ID latihan.** Jawaban pertama yang salah dapat ditambah satu observasi perbaikan. Soal lain dalam KC yang sama memberi kesempatan observasi baru. Muat ulang, pengiriman ulang lainnya dan perubahan versi bobot tidak membuka kesempatan baru. Versi soal yang benar-benar baru memiliki ID tersendiri.

```text
passed = seluruh tes wajib lulus DAN seluruh indikator C bernilai 1
observed_correct = passed DAN solusi penuh belum dibuka
perbaikan = passed DAN observasi pertama 0 DAN belum pernah diperbaiki DAN tidak ada petunjuk yang dibuka
```

Terapkan `observed_correct` pada percobaan pertama dan `perbaikan` pada pengiriman berikutnya, setelah validitasnya dipastikan. Petunjuk 1–2 memberi arahan. Petunjuk ke-3 pada bank saat ini membuka solusi lengkap. Gunakan riwayat petunjuk yang tersimpan di server, termasuk setelah halaman dimuat ulang.

| Kejadian | Observasi | Dampak pada penguasaan |
|---|---|---|
| Pertama, lulus, tanpa petunjuk atau hanya petunjuk 1–2 | 1 | Perbarui KC utama satu kali |
| Pertama, ada tes gagal karena jawaban atau C kurang dari 1 | 0 | Perbarui KC utama satu kali |
| Pertama, solusi penuh telah dibuka, termasuk jika lulus | 0 | Perbarui KC utama satu kali |
| Berikutnya, lulus tanpa membuka petunjuk apa pun setelah observasi pertama 0 | 1 | Perbarui KC utama satu kali lagi, paling banyak sekali per soal |
| Pengiriman valid lain untuk soal yang sama | Tidak ada | Simpan nilai dan umpan balik, pertahankan penguasaan |
| Pratinjau, simpan draf atau buka petunjuk tanpa mengirim | Tidak ada | Belum ada observasi |
| Tes tidak lengkap, evaluator rusak atau gangguan infrastruktur terkonfirmasi | Tidak valid | Abaikan untuk BKT dan KNN, izinkan percobaan valid pertama |

**Nilai, kelulusan teknis dan penguasaan adalah tiga keluaran berbeda.** Nilai 95 karena format kurang tepat dapat menghasilkan observasi 1 jika semua tes dan C sempurna. Nilai 100 setelah membuka solusi penuh menghasilkan 0. Waktu respons, E, Q dan nilai akhir tidak masuk rumus BKT. Waktu tetap dicatat untuk KNN dan evaluasi efisiensi belajar.

**Perbaikan tanpa petunjuk.** Observasi 0 tetap tersimpan. Perbaikan menambah satu observasi 1 dengan rumus dan parameter yang sama. Contoh H01 di kelas simulasi dari 20%: jawaban salah menjadi 15%, lalu perbaikan menjadi 39%. Jawaban pertama yang benar menghasilkan 46%. Mahasiswa yang selalu salah dulu lalu memperbaiki berhenti pada 70–85% menurut KC, sehingga ambang 95% tetap memerlukan jawaban pertama yang benar. Kalibrasi EM, AUC dan RMSE memakai observasi pertama saja.

**Perlu keputusan pembimbing.** Bimbingan 5 menit 09:21 hanya mencatat benar jika seluruh tes lulus pada percobaan pertama. Penambahan perbaikan diminta pemilik proyek pada 31 Desember 2026 dan belum disetujui pembimbing. Pada soal analisis, penjelasan jawaban tampil setelah pengiriman pertama. Perbaikannya tetap dihitung, tetapi merupakan bukti yang lebih lemah.

**Usulan v1 untuk gangguan.** Pisahkan kegagalan sistem dari jawaban salah yang dapat dibuktikan. Jika penyebab timeout belum jelas, tandai untuk pemeriksaan dan jangan habiskan kesempatan pertama. Simpan insiden teknis terpisah dari percobaan valid. Jika server sudah menyimpan pengiriman tetapi respons terputus, kembalikan hasil tersimpan saat permintaan yang sama diulang. Jangan memberikan transisi belajar kedua.

Saat ini [workspace](../src/components/workspace.tsx) dan [runner](../src/lib/sandbox/runner.ts) dapat mengirim kegagalan teknis sebagai tes gagal. Layanan belajar mencari semua pengiriman sebelumnya untuk menentukan percobaan pertama. Menyimpan gangguan sebagai baris `attempts` dengan `is_first=false` saja masih dapat menghabiskan kesempatan tersebut.

### Rumus untuk satu KC berbobot 1

Gunakan `p = P(L)` sebelum observasi, `S = P(S)` peluang salah saat menguasai, `G = P(G)` peluang menebak benar dan `T = P(T)` peluang belajar. Ambil parameter per KC dari versi aktif, dengan parameter umum sebagai cadangan.

```text
predicted_correct = p × (1 − S) + (1 − p) × G

jika y = 1, posterior = p × (1 − S) / predicted_correct
jika y = 0, posterior = p × S / [p × S + (1 − p) × (1 − G)]

p_after = posterior + (1 − posterior) × T
mastered = p_after ≥ 0,95
```

Simpan prediksi **sebelum** melihat hasil. Terapkan transisi belajar sesudah observasi 0 maupun 1. Tanpa observasi, pertahankan `p` dan lewati transisi. Gunakan presisi penuh untuk keputusan. Pembulatan hanya untuk tampilan.

Contoh dengan `p = 0,20`, `T = 0,15`, `S = 0,10`, `G = 0,20` menghasilkan prediksi 0,34. Jika benar, penguasaan menjadi 0,60. Jika salah dari keadaan awal yang sama, penguasaan menjadi sekitar 0,17576. Angka tersebut adalah contoh dari [fungsi BKT](../src/lib/adaptive/bkt.ts) dan parameter bawaan, belum merupakan hasil kalibrasi pilot.

### Parameter per KC dan kalibrasi EM

Bahan pembimbing meminta empat parameter untuk setiap konsep. `P(L₀)` mengikuti level awal mahasiswa. `P(T)`, `P(G)` dan `P(S)` dihitung per KC dengan algoritma *expectation–maximization* (EM) secara offline. Jalankan `npm run bkt:calibrate -- <ekspor percobaan.csv>` untuk membuat draf `bktByKc` beserta AUC dan RMSE. Tanpa berkas, skrip memakai data buatan bawaan. Skrip tidak membuka basis data dan tidak mengaktifkan model.

| Kelas | Parameter yang dipakai |
|---|---|
| Simulasi | `bkt-simulasi-v1`, hasil EM dari 300 mahasiswa buatan. `P(T)` sebesar 0,068–0,093 menurut KC, `P(G)` 0,30 dan `P(S)` 0,20. |
| Nyata | Nilai literatur `P(T) = 0,15`, `P(G) = 0,20` dan `P(S) = 0,10` sampai admin mengaktifkan `bktByKc` dari data pilot. |

Nilai literatur dihitung setara sepuluh jawaban tambahan agar data kecil tidak menghasilkan nilai ekstrem. Skrip membatasi `P(G)` paling tinggi 0,30 dan `P(S)` paling tinggi 0,20. Kedua batas ini keputusan proyek dan perlu ditinjau ahli. Pada data buatan kedua nilai berhenti tepat di batas tersebut.

Penguasaan 0,95 dari awal tercapai setelah 4, 3 dan 2 jawaban benar berturut-turut bagi pemula, menengah dan mahir di kelas simulasi. Dengan nilai literatur jumlahnya 3, 2 dan 2.

## 5. KNN untuk personalisasi latihan

### 5.1 Dua penggunaan KNN yang harus dibedakan

| Aspek | Penempatan pretest yang ada | Rekomendasi latihan sesuai diagram |
|---|---|---|
| Tujuan | Klasifikasi pemula, menengah, mahir | Mencari pola hasil belajar mahasiswa serupa |
| Saat dijalankan | Setelah pretest atau saat referensi penempatan tersedia | Setelah observasi valid baru, sebelum memilih tindakan berikutnya |
| Masukan | Skor HTML, waktu pretest, pengalaman, nilai prasyarat | Penguasaan H01–H05, waktu relatif, tingkat kesalahan |
| Keluaran | Level awal, inisialisasi penguasaan dan kesulitan pertama | Tetangga beserta bukti keberhasilan untuk pemilihan latihan atau bantuan |

**Saat ini.** Instrumen `simpus-html-mcq-v1` berisi lima pertanyaan pilihan ganda. [KNN pretest](../src/lib/adaptive/knn.ts) menormalisasi skor 0–1, waktu 0–1.800 detik, pengalaman 1–5 dan nilai prasyarat 0–100 dengan min–maks. Nilai prasyarat yang kosong diisi 50 dengan penanda data hilang. Klasifikasi memakai jarak Euclidean dan suara berbobot kebalikan jarak.

Konfigurasi bawaan repositori memakai `k=9`, `minTraining=15` dan `P(L₀)` sebesar 0,20 untuk pemula, 0,50 untuk menengah dan 0,75 untuk mahir. Nilainya mengikuti Bimbingan 5, kecuali 0,30 untuk KC lanjutan pada level menengah yang dibahas di akhir bagian 6. Konfigurasi yang sudah tersimpan di basis data tidak berubah sendiri. Nilai k ini hanya untuk penempatan awal. Jumlah tetangga latihan diatur terpisah pada `fusion.k`. Jika referensi kurang dari `max(k, minTraining)`, aplikasi menyimpan klasifikasi sementara berbasis skor dan menahan rekomendasi adaptif sampai referensi cukup. Data sintetis bawaan hanya diperuntukkan bagi kelas simulasi. Mahasiswa yang sedang dinilai selalu dikeluarkan dari referensi.

**Usulan v1 untuk inisialisasi.** Pertahankan penempatan awal sebagai proses terpisah. Untuk KC dengan observasi, gunakan penguasaan yang sudah tersimpan. Untuk KC tanpa observasi, gunakan nilai awal sesuai level jika tersedia, kemudian parameter awal per KC atau parameter umum sebagai cadangan. Kekurangan tetangga latihan tidak menghalangi pembaruan BKT. Jangan mengganti riwayat penguasaan ketika hasil penempatan diperbarui.

### 5.2 Vektor fitur latihan

Diagram menentukan kelompok fitur. **Usulan v1** berikut menetapkan cara pengukuran sehingga hasil dapat direproduksi. Hitung profil tepat sesudah observasi sah ke-`t`, termasuk hasil yang baru diketahui.

```text
X(t) = [P_H01, P_H02, P_H03, P_H04, P_H05, avg_time_rel, error_rate]
```

| Fitur | Definisi operasional | Rentang |
|---|---|---|
| `P_H01` … `P_H05` | Probabilitas terkini lima KC dalam urutan tetap. KC yang belum diuji memakai prior yang tercatat. | 0–1 |
| `avg_time_rel` | Rata-rata waktu relatif dari percobaan valid pertama pada KC yang sedang dianalisis hingga langkah t. | 0–1 |
| `error_rate` | Jumlah observasi BKT bernilai 0 dibagi jumlah seluruh observasi sah pada KC itu hingga t. Solusi penuh masuk pembilang. | 0–1 |

Gunakan riwayat sejak awal sesi latihan yang sama, termasuk soal terbaru. Keluarkan pretest, posttest, draf, insiden teknis dan pengiriman ulang tanpa observasi. Perbaikan tanpa petunjuk masuk penguasaan dan `error_rate`. Waktunya tidak dihitung karena mencakup percobaan pertama. Perbaikan milik mahasiswa referensi tidak pernah menjadi soal berikutnya. Penguasaan lima KC tetap membawa keadaan awal yang sah. Hitung profil referensi dengan aturan dan versi yang sama.

**Waktu relatif.** Ubah `duration_ms` menjadi detik. Untuk setiap soal versi `j`, hitung median durasi positif `m_j` hanya dari data latih yang layak sebelum batas waktu referensi. Bekukan median bersama versi fitur. Untuk durasi positif `d_j`, gunakan `r_j = d_j / (d_j + m_j)`. Rata-ratakan nilai `r_j` yang tersedia. Durasi sama dengan median memberi 0,5 dan dua kali median memberi 0,667. Abaikan durasi hilang atau median yang tidak tersedia pada perhitungan waktu saja. Jika tidak ada waktu terukur atau observasi sah, gunakan rekomendasi BKT tanpa KNN.

Contoh tiga observasi pada H05 dengan hasil `[1, 0, 1]`, durasi `[60, 120, 90]` detik dan median masing-masing `[60, 60, 90]` memberi `error_rate = 1/3` dan `avg_time_rel = (0,5 + 2/3 + 0,5) / 3 ≈ 0,556`. Jangan mengisi durasi yang hilang dengan nol.

ID, nama, email, kode mentah, kelompok eksperimen, nilai posttest dan kolom `next_*` tidak masuk perhitungan jarak. [Generator H01](../scripts/h01-simulation.ts) memakai 13 fitur termasuk rubrik, petunjuk dan durasi yang dibagi 1.200 detik. Pisahkan format simulasi itu dari vektor tujuh fitur lintas KC. Aplikasi menghitung vektor ini dengan versi `practice-7f-v1` di [practice.ts](../src/lib/adaptive/practice.ts). [Data H02–H05](knn-html-simulasi.md) dan [skrip pengujinya](../scripts/practice-knn.ts) memakai fungsi yang sama.

### 5.3 Referensi, jarak dan pemilihan k

**Saat ini.** Aplikasi memakai urutan berikut saat mencari tetangga. Jarak dan nilai k masih perlu divalidasi dengan data pilot.

1. Pisahkan data latih, validasi dan uji berdasarkan mahasiswa. Gunakan referensi pelatihan yang diizinkan, dengan persetujuan aktif untuk data penelitian. Keluarkan mahasiswa yang sedang dinilai. Pisahkan data nyata dari simulasi.
2. Gunakan satu titik per mahasiswa lain, yaitu saat keadaannya pada KC yang sama paling mirip dengan mahasiswa sekarang. Titik hanya sah jika prasyarat KC sudah dikuasai dan KC itu sendiri belum dikuasai. Hitung ulang penguasaan referensi dengan parameter BKT aktif agar kedua profil sebanding. Gunakan hanya informasi yang tersedia pada titik itu.
3. Ambil riwayat yang soal berikutnya dan hasil validnya sudah tercatat sebelum batas waktu referensi. Untuk kelas nyata, batasnya adalah waktu aktivasi versi model. Gunakan nilai hasil tersebut hanya setelah memilih tetangga. Jangan memakai hasil yang belum diketahui saat keputusan dibuat atau memperbarui referensi eksperimen dari data uji.
4. Hitung jarak Euclidean pada tujuh fitur berskala 0–1 dengan bobot fitur sama. Urutkan menurut jarak terkecil, lalu ID pseudonim stabil jika seri. Ambil k mahasiswa unik terdekat.
5. Nilai awal `k=5` mengikuti contoh pada bahan pendamping hlm. 7. Bandingkan `k ∈ {3, 5, 7, 9}` pada validasi per mahasiswa. Abaikan kandidat yang tidak memiliki cukup referensi. Laporkan cakupan rekomendasi dan hasil validasi. Bekukan pilihan sebelum pengujian akhir.

**Alasan memakai titik per KC.** Usulan awal meminta soal yang sama persis. Dengan 18 soal per KC, saran hanya muncul pada sekitar 24% keputusan simulasi. Pencocokan per KC dengan jenis aktivitas sebagai tindakan menaikkannya menjadi sekitar 40%. Cara ini juga sesuai dengan contoh pembimbing, yaitu menyarankan jenis latihan yang berhasil bagi mahasiswa serupa. Kedua angka itu memakai aturan dukungan `fusion-v1`. Dengan aturan `fusion-v2` yang lebih ketat, saran muncul pada sekitar 29% keputusan.

```text
d(x,z) = √(Σⱼ (xⱼ − zⱼ)²)       untuk dua profil dengan tujuh fitur
wᵢ = 1 / dᵢ                     jika seluruh jarak terpilih positif
wᵢ = 1 bila dᵢ = 0, 0 selainnya  jika terdapat kecocokan persis
hasil(a) = Σᵢ (wᵢ × yᵢ) / Σᵢ wᵢ  untuk tetangga yang menerima tindakan a
```

Tindakan `a` adalah jenis aktivitas soal berikutnya, misalnya melengkapi kode atau analisis. `yᵢ` adalah observasi pertama pada soal itu. Jika total bobot tindakan nol, abaikan tindakan itu. Aplikasi belum mencatat hasil belajar setelah materi dibaca. Karena itu tetangga tidak dipakai untuk menilai materi mana yang paling efektif. Jangan menyimpulkan efektivitas bantuan tanpa kaitan itu. Simpan jumlah mahasiswa pendukung bersama hasil berbobot. Kesamaan profil hanya memberi bukti pola historis.

## 6. Penggabungan keputusan BKT dan KNN

**Saat ini (`fusion-v2`).** BKT menentukan tingkat soal. KNN menentukan jenis aktivitas pada tingkat itu. Probabilitas penguasaan dan hasil tetangga tidak dijumlahkan menjadi skor penguasaan baru. Batas 0,50 dan 0,80 serta aturan dukungan di bawah ini merupakan nilai awal pengujian. Admin dapat mengubahnya pada bagian `fusion` di parameter model. Ambang penguasaan 0,95 mengikuti proyek.

| Keadaan KC | Dari BKT | Dari KNN |
|---|---|---|
| Rendah, `p < 0,50` | Soal mudah | Jenis soal yang paling berhasil. Jika sebagian besar tetangga juga gagal, tampilkan materi KC lebih dulu. |
| Sedang, `0,50 ≤ p < 0,80` | Soal sedang | Jenis soal yang paling berhasil bagi mahasiswa serupa. |
| Tinggi, `0,80 ≤ p < 0,95` | Soal sulit | Jenis soal menantang yang berhasil dikerjakan mahasiswa serupa. |
| Dikuasai, `p ≥ 0,95` | KC selesai | Tidak dipakai. Pindah ke KC berikutnya yang siap atau akhiri latihan jika semua KC dikuasai. |

1. Pada mode adaptif, H01–H05 mengikuti aturan yang sama untuk semua level awal. Ambil KC pertama menurut urutan katalog yang belum dikuasai, masih memiliki soal baru dan seluruh prasyarat HTML-nya mencapai 0,95. Untuk mode kontrol, ikuti urutan tetap.
2. Soal pertama setiap KC mengikuti level awal dari pretest. Setelah itu gunakan penggabungan ini. Pilih hanya soal yang belum pernah dinilai dengan kontrak penilaian aktif. Jika tingkat yang dibutuhkan habis, pilih tingkat terdekat. Jangan otomatis membuka solusi lengkap.
3. Sarankan jenis aktivitas bila sedikitnya dua tetangga berbobot positif **berhasil** pada jenis itu dan `hasil(a) > 0,50`. Satu keberhasilan tidak cukup, sekalipun berasal dari tetangga terdekat. Pilih hasil tertinggi, lalu tetangga berhasil terbanyak, lalu prediksi benar terdekat ke target konfigurasi, lalu ID soal.
4. Jika profil belum lengkap, jumlah tetangga kurang dari k atau bukti tindakan tidak cukup, gunakan BKT dan riwayat sendiri. Lakukan hal yang sama jika soal baru dari jenis yang disarankan sudah habis pada tingkat itu. Pilih soal baru pada tingkat yang sesuai dengan prediksi benar terdekat ke target, lalu ID soal. Bedakan kedua alasan itu pada layar dan catatan: bukti belum cukup, atau soal jenis yang disarankan sudah habis.
5. Tampilkan materi KC sebelum soal berikutnya jika dua jawaban terakhir pada KC itu salah. Arahan ini berasal dari Bimbingan 5. Tampilkan juga jika penguasaan rendah, jawaban terakhir salah dan bobot tetangga yang gagal lebih dari 0,50. Materi tidak menutup latihan dan tidak mengubah BKT.
6. Jika soal baru suatu KC habis sebelum 0,95, catat status belum mencapai penguasaan dan lanjutkan ke KC lain yang siap. Jika tidak ada, arahkan mahasiswa untuk membahasnya bersama dosen. Jangan memaksa penguasaan menjadi 0,95 atau merekomendasikan soal lama untuk menaikkan BKT.

**Contoh keputusan.** Penguasaan H01 seorang mahasiswa menjadi 0,25 setelah jawaban salah, sehingga BKT meminta soal mudah. Empat dari lima tetangga berjarak sama juga baru saja gagal, sehingga materi H01 ditampilkan. Pada soal berikutnya, tiga tetangga mengerjakan analisis kode dengan hasil 1, 1, 0. Dua lainnya melengkapi kode dengan hasil 1, 0. Sistem memilih soal analisis tingkat mudah karena dua dari tiga tetangga berhasil. Melengkapi kode tidak disarankan karena hanya satu tetangga yang berhasil. Penguasaan H01 tetap 0,25 sampai ada observasi valid baru.

**Perubahan dari `fusion-v1`.** Versi sebelumnya menghitung dua tetangga yang pernah mengerjakan suatu jenis, termasuk yang gagal. Versi itu juga menulis bukti belum cukup ketika soal jenis yang disarankan sudah habis. Rekomendasi lama tetap tersimpan dengan versinya dan soalnya tetap dapat dibuka.

**Perlu keputusan pembimbing.** Dua hal dari Bimbingan 5 belum diterapkan.

- **Batas soal per KC.** Bimbingan memberi contoh enam soal. Mahasiswa yang berhenti sebelum 0,95 tidak akan memenuhi prasyarat KC berikutnya, sehingga perlu diputuskan apa yang terjadi setelah batas tercapai.
- **Level menengah.** Bimbingan menyebut penguasaan awal 0,50 untuk KC dasar dan 0,30 untuk KC lanjutan. Pembagian dasar dan lanjutan untuk H01–H05 belum ditetapkan, sehingga semua KC memakai 0,50.

## 7. Pencatatan dan kriteria penerimaan

| Data | Yang harus dapat ditelusuri |
|---|---|
| Percobaan | ID internal, waktu, KC dan soal berversi, hasil tes, validitas, alasan kegagalan, petunjuk, percobaan pertama, perbaikan yang dihitung, nilai komponen dan versi rubrik |
| BKT | ID percobaan, KC utama, `p_before`, `predicted_correct`, `observed_correct`, `p_after` dan versi parameter |
| KNN dan rekomendasi | Mode kelas, waktu keputusan, versi fitur dan referensi, profil, k, jarak, dukungan per tindakan, pilihan, alasan dan status penggunaan cadangan |
| Tahap belajar | ID rekomendasi yang diikuti, hasil berikutnya, batas waktu data latih, versi kalibrasi, metrik validasi dan tanggal aktivasi |

Gunakan transaksi untuk perubahan yang saling bergantung. Pertahankan keunikan observasi pertama per pasangan mahasiswa–soal dan paling banyak satu perbaikan. Jangan tampilkan identitas tetangga kepada mahasiswa. Ekspor penelitian hanya memuat data yang diizinkan setelah persetujuan, memakai pseudonim dan mengecualikan kode mentah. Tinjau ulang kelayakan data saat persetujuan berubah.

| Uji penerimaan | Hasil yang diharapkan |
|---|---|
| Solusi, kode awal dan kode kosong seluruh 90 soal | 100, 0 dan 0 dengan bobot awal |
| Salah hubungan label saja | H05 tetap 100. H02 soal 2 menargetkan 90 sesuai usulan pencegahan penalti ganda. |
| Salah lalu benar tanpa petunjuk pada ID sama | Observasi 0 lalu 1, dua transisi, kedua hasil pengiriman tetap tersedia. Perbaikan berikutnya tidak dihitung. |
| Salah lalu benar setelah petunjuk dibuka | Satu observasi 0, satu transisi, kedua hasil pengiriman tetap tersedia |
| Dua pengiriman valid bersamaan pada ID sama | Diproses bergantian. Tercatat satu observasi pertama dan paling banyak satu perbaikan. |
| Gangguan sistem lalu jawaban benar tanpa solusi | Tidak ada observasi untuk gangguan. Jawaban sah pertama menghasilkan 1. |
| Jawaban dan prior identik, waktu berbeda | Penguasaan BKT identik. Fitur waktu KNN dapat berbeda. |
| Ubah hasil masa depan tanpa mengubah profil hingga t | Jarak dan urutan tetangga tetap sama untuk kumpulan referensi yang sama |
| Tetangga kurang, jarak nol, seri, data dicabut atau bank habis | Keputusan deterministik, tidak ada pembagian dengan nol, alasan tercatat dan sesi dapat berakhir |
| Dua jawaban terakhir pada satu KC salah | Materi KC ditampilkan sebelum soal berikutnya. Penguasaan tidak berubah karena materi. |
| Kelas kontrol | Urutan soal tetap meskipun penguasaan atau hasil tetangga berbeda |

Untuk evaluasi BKT, ukur AUC dan RMSE antara prediksi sebelum jawaban dan observasi sebenarnya pada mahasiswa uji terpisah. Untuk klasifikasi awal, laporkan akurasi, presisi, recall dan F1 per kelas. Untuk rekomendasi latihan, laporkan cakupan, frekuensi penggunaan cadangan dan keberhasilan pada soal berikutnya. Nilai dampak pembelajaran melalui perbandingan kelas adaptif dan kontrol. Pisahkan hasil simulasi, pilot dan eksperimen.

## 8. Dasar keputusan

- *Alur Diagram Adaptive Learning*, hlm. 1–3, Progres 6. Acuan utama pembimbing untuk siklus empat tahap dan penggabungan BKT dengan KNN.
- *KNN + BKT + KC*, hlm. 1–3 dan 5–10, Progres 6. Dasar fitur dan contoh personalisasi. Tabel empat komponen pada hlm. 4 tidak digunakan untuk penilaian HTML.
- *Transkrip Lengkap Bimbingan 5*, menit 06:36–07:56, 09:21–09:54, 13:00–13:59, 14:20–17:10 dan 24:50–26:00. Riwayat penempatan awal, aturan observasi, variasi bank, rancangan evaluasi dan pengacakan berstrata.
- *Perubahan v1*, Progres 6, 28 Desember 2026. Cakupan HTML, penundaan BN, bobot 60/20/20 dan kalibrasi offline. Metrik jarak latihan masih memerlukan validasi.
- [Jobsheet 01](../KC/kode-praktikum/jobsheet-01/Dokumentasi/01-konsep-dasar.md) dan [referensi HTML](../KC/Cheatsheet-PHP-HTML-CSS.md) menjadi acuan materi. SRS Oktober 2026 digunakan untuk menelusuri versi lama.
