# Live Code Pemrograman Web Adaptif

Implementasi lokal SRS draf 0.1 (22 Oktober 2026). Next.js App Router + TypeScript, CodeMirror 6, PostgreSQL, KNN, dan BKT. Bayesian Network ditunda. Antarmuka Bahasa Indonesia; empat peran: mahasiswa, dosen, admin, peneliti.

## Pemilihan latihan

- Setelah pretest, KNN berbobot jarak menggunakan referensi aktif yang lolos pemeriksaan. Kelas adaptif simulasi dengan daftar referensi kosong memakai [300 profil sintetis](docs/knn-h01-simulasi.md). Kelas data nyata tidak memakai profil simulasi ini.
- Profil awal berlaku untuk HTML secara keseluruhan. Saat pertama membuka setiap KC yang siap, pemula mendapat soal mudah, menengah mendapat soal sedang, dan mahir mendapat soal sulit. Sistem memilih kesulitan terdekat dengan 0,3, 0,5 atau 0,7 dan memakai ID sebagai pemecah seri.
- Setelah percobaan pertama pada KC tersebut, sistem menggabungkan BKT dan KNN latihan. BKT menentukan tingkat soal. KNN mencari lima mahasiswa serupa dan mendahulukan jenis soal yang berhasil bagi sedikitnya dua di antaranya. Jika buktinya belum cukup atau soal jenis itu sudah habis, BKT menentukan sendiri. Kelas kontrol mengikuti urutan tetap.
- KC berikutnya terbuka setelah semua prasyaratnya mencapai 95%. Aturan ini sama untuk H01–H05.
- Materi KC ditampilkan sebelum soal berikutnya setelah dua jawaban salah berturut-turut, atau ketika penguasaan rendah dan mahasiswa serupa juga gagal. Lihat [aturan lengkapnya](docs/kc-html-spec.md#6-penggabungan-keputusan-bkt-dan-knn).
- Tombol **Kerjakan latihan** meminta rekomendasi untuk KC yang dibuka. Server membatasi editor, draf, petunjuk, dan pengiriman ke soal yang pernah diberikan sistem kepada mahasiswa di kelas itu. Soal tersebut tetap dapat dicoba ulang.
- Pretest HTML yang sebelumnya hanya memakai skor sementara diproses kembali saat referensi KNN mencukupi. Keputusan awal disimpan di `audit.original`. Penguasaan yang sudah memiliki observasi tetap dipertahankan.

## Cakupan aktif HTML (24 Desember 2026)

Setiap KC memuat 18 latihan, yaitu enam jenis aktivitas pada tiga tingkat kesulitan. Lihat [daftar soal dan ketentuan penilaian](docs/html-kc-assessment.md).

Gunakan `npm run data:h01` untuk menghasilkan 10.000 profil pretest, 180.000 pengerjaan dan contoh pencarian tetangga di `output/knn-h01-simulasi/`. [Panduan data sintetis](docs/knn-h01-simulasi.md) menjelaskan penggunaan dan batasannya. Gunakan `npm run data:html` untuk membuat riwayat H02–H05 bagi mahasiswa yang sama, lembar tinjauan soal dan referensi KNN latihan di `output/knn-html-simulasi/`. Lihat [panduan data H02–H05](docs/knn-html-simulasi.md). Data simulasi hanya dipakai di kelas simulasi dan tidak bercampur dengan peserta pilot.

Jalur belajar sementara hanya **H01-H05**: 5 KC HTML, 10 materi dan 90 latihan bawaan (18 per KC). Modul lain dinonaktifkan dari katalog, akses latihan, rekomendasi, penguasaan aktif, dan pretest. Data dan riwayatnya tetap disimpan. Konfigurasi cakupan berada di `src/lib/curriculum.ts`; Pola evaluasi H05 sudah diperluas ke H01-H04. KC pertama tetap mengikuti penguasaan dan kesiapan mahasiswa. Mulai ulang server yang masih berjalan agar view asesmen menggunakan versi HTML. Jika cakupan diperluas lagi, beri instrumen versi baru dan sesuaikan view `current_pretests`; jangan mencampur data latih antarversi.

Pretest versi `simpus-html-mcq-v1` memakai 5 MCQ HTML yang sudah tersedia (satu per KC) dan 4 fitur KNN: skor HTML, waktu HTML, pengalaman, nilai prasyarat. Ini instrumen pengembangan yang belum divalidasi ahli; bukan instrumen penelitian final. Data latih versi 8/10 fitur tidak dipakai untuk instrumen ini. Jika referensi belum cukup, skor sementara tetap tersimpan. Kelas adaptif menunggu referensi KNN yang cukup sebelum membuka soal. Asesmen lama tetap tersedia di `/history`. Pretest HTML yang baru tidak menimpa penguasaan HTML atau riwayat percobaan yang sudah ada.

Katalog lengkap tetap tersimpan: 25 KC, 50 materi, dan 150 latihan versi aktif sesuai sumber dosen di `KC/`. `db:seed` tetap memasang katalog lengkap secara aditif; penyaringan cakupan dilakukan pada aplikasi. H01 memeriksa sumber asli, bukan metadata wrapper preview.

### Rubrik evaluasi H01-H05: 60:20:20

Sebanyak 75 latihan penulisan dan penyuntingan HTML memakai bobot awal **correctness 60%, efisiensi 20%, kualitas kode 20%**, dengan skor indikator **1 / 0,5 / 0**. Skor komponen adalah rata-rata indikator; nilai akhir = `60 × rata-rata C + 20 × rata-rata E + 20 × rata-rata Q`. Nilai dibulatkan sesudah kontribusi dijumlahkan.

| KC | Target correctness | Prasyarat |
|---|---|---|
| H01 | Kerangka dokumen, bahasa, metadata, judul tab dan penempatan teks | — |
| H02 | Landmark, hierarki heading, label–kontrol, nama/konteks aksesibel | H01 |
| H03 | Teks tautan, path relatif, resolusi tujuan | H01 |
| H04 | Struktur tabel, header, pasangan data, caption/scope | H02 |
| H05 | Form/pengiriman, kontrol/name/tipe, required, batas data/pilihan | H02 |

Setiap soal memiliki satu KC utama. Label dinilai pada H02 dan disediakan sebagai pendukung H05. Heading/pembungkus navigasi bukan indikator H03; widget isi body bukan indikator H01. Efisiensi dan kualitas kode diperiksa pada bagian target: pengulangan, metadata/wrapper seperlunya, penulisan atribut dan format/indentasi. Efisiensi bukan runtime atau waktu pengerjaan. Kode awal tanpa upaya pada target mendapat 0. Penilaian tidak menjalankan PHP.

H01 menggunakan [15 soal dokumen](src/lib/assessment/h01-tasks.ts) dengan ID `simpus-h01-1-v3` sampai `simpus-h01-15-v3` dan indikator `h01-criteria-v4`. [Tiga soal analisis](src/lib/assessment/h01-analysis.ts) nomor 16–18 memakai rubrik `h01-analysis-v1` dengan empat pertanyaan masing-masing 25 poin.

[H02](src/lib/assessment/h02-tasks.ts), [H03](src/lib/assessment/h03-tasks.ts), [H04](src/lib/assessment/h04-tasks.ts) dan [H05](src/lib/assessment/h05-tasks.ts) memakai susunan yang sama: 15 soal menulis atau menyunting HTML dan 3 soal analisis, dengan ID v2, indikator v3 dan rubrik analisis tersendiri. H02 dan H03 memiliki tiga pertanyaan analisis, H04 dan H05 empat. Definisi rubrik berada di `src/lib/assessment/html-rubrics.ts` dan evaluator di `grade-html.ts`. Setiap soal yang dinilai otomatis memerlukan kontrak yang sesuai.

H01 memeriksa pasangan tag pada kode asli, termasuk pembuka dan penutup berlebih yang diabaikan browser. Tanpa deklarasi charset di head, E2 bernilai 0. Q1 memeriksa nilai atribut kerangka serta metadata yang diminta. Hasil menampilkan perhitungan dan jumlah tag yang perlu diperbaiki. Perubahan berlaku pada pengiriman baru dan mempertahankan bobot dosen serta nilai lama.

H02–H05 memeriksa kode asli melalui `target-source.ts` dan `grade-targets.ts`. Hasil tes browser dilengkapi pemeriksaan ketepatan kode asli dari server. Rincian memuat jumlah pemeriksaan yang terpenuhi, skor dan kontribusi poin tiap indikator. Contoh kesalahan dan perhitungan tersedia dalam [panduan evaluasi](docs/html-kc-assessment.md).

Halaman KC mahasiswa memuat nama, Uji Pemahaman, penjelasan dan satu tombol **Kerjakan latihan**. Setelah pengiriman, workspace menampilkan nilai dan rincian sesuai jenis aktivitas. Dosen/admin mengelola rubrik melalui **Kelola konten → Konsep & rubrik → pilih H01-H05 → Bobot nilai evaluasi**. Definisi dan batas KC tampil bersama indikator. Bobot dapat diubah per KC dengan total wajib 100%; perubahan hanya berlaku untuk pengiriman berikutnya, dengan riwayat versi. Indikator tetap mengikuti evaluator.

Bagian **Prasyarat belajar** terpisah dari bobot nilai. KC terbuka setelah semua prasyaratnya dikuasai. Angka 0,9 disimpan untuk Bayesian Network yang sedang ditunda. Pembaruan penguasaan BKT memakai jawaban pertama tiap latihan dan aturan hint penuh. Jawaban pertama yang salah lalu diperbaiki tanpa hint menambah satu observasi benar. Observasi benar HTML mensyaratkan tes lulus dan correctness penuh. Nilai evaluasi /100 tidak langsung menjadi probabilitas BKT; pengiriman hanya memperbarui penguasaan KC utama.

Migrasi H01 menandai tiga latihan v1 dan v2 sebagai versi terdahulu melalui `superseded_by`. Riwayat percobaan, draf, penguasaan dan bobot aktif dosen tetap tersimpan. Buka katalog setelah server memuat versi baru. Setiap soal H01 v3 mempunyai satu kesempatan observasi BKT per mahasiswa.

Lihat [definisi, indikator, batas dan alur penilaian HTML](docs/html-kc-assessment.md) untuk rincian. Rubrik dan level kesulitan awal masih memerlukan penelaahan ahli/pilot sebelum menjadi instrumen penelitian final.

Rincian perubahan, bukti uji, pemetaan ID dan batas hasil: [Laporan implementasi KC25](docs/kc25-implementation-report.md). Proposal awal tetap tersedia sebagai dokumen desain historis.

Untuk database PGlite yang sudah berisi data, hentikan aplikasi lalu jalankan `npm.cmd run db:migrate:kc25`. Skrip membuat backup dan memeriksa hash riwayat sebelum/sesudah transaksi. `db:seed` menginstal versi aktif secara aditif/idempoten; jangan menjalankan skrip database bersamaan dengan server PGlite.

## Panduan penggunaan

Baca [Panduan Penggunaan untuk Dosen dan Mahasiswa](docs/PANDUAN-PENGGUNAAN.md) untuk urutan klik, letak pretest, cara menentukan level awal, membaca progres, serta mencocokkan fitur dengan SRS. Versi cetak tersedia di [PDF panduan](output/pdf/panduan-penggunaan-live-code.pdf) setelah dibuat di workspace ini; folder `output/` tidak dilacak Git.

**Alur saat ini:** dosen membuat kelas → mahasiswa bergabung → **Asesmen awal (pretest)** → profil awal → materi/latihan → **Jalankan tes & kirim** → penguasaan diperbarui → dosen melihat heatmap. **Posttest, input nilai manual dosen, dan rekap nilai akhir belum tersedia.** Label pemula/menengah/mahir tersimpan dan ditampilkan di profil awal; persentase penguasaan bukan nilai ujian.

## Menjalankan di Windows / PowerShell

Node.js 20.9+ diperlukan; lingkungan pengembangan ini memakai Node 24. Gunakan `npm.cmd` bila PowerShell memblokir `npm.ps1`.

```powershell
npm.cmd install
Copy-Item .env.example .env.local
npm.cmd run db:seed
npm.cmd run dev
```

Buka **http://localhost:3000**. Basis data awal sudah disiapkan di folder ini, sehingga `db:seed` dapat dijalankan kembali tanpa menimpa konten yang diedit.

Tanpa `DATABASE_URL`, aplikasi memakai **PGlite**, PostgreSQL tertanam dengan data persisten di `.data/postgres`. Ini untuk **satu proses lokal**. Hentikan server sebelum menjalankan seed atau skrip akun pada basis data yang sama. Untuk deployment dan beberapa proses, isi `DATABASE_URL` dengan PostgreSQL terpisah. Skema yang sama dipakai keduanya melalui query berparameter; ORM Prisma pada SRS adalah usulan dan tidak ditambahkan sebagai lapisan kedua yang tidak digunakan.

Tidak ada akun atau password bawaan. Di halaman **Daftar akun**, pilih **Mahasiswa** atau **Dosen** pada dropdown **Daftar sebagai**. Role disimpan di tabel `users`; login menggunakan email dan kata sandi yang sama tanpa memilih role lagi. Mahasiswa diarahkan ke `/dashboard`, dosen ke `/classes`, admin ke `/settings`, dan peneliti ke `/research`. Persetujuan penelitian saat pendaftaran hanya ditampilkan untuk mahasiswa.

Akun **admin** dan **peneliti** dibuat lewat terminal, sebelum menyalakan server. Skrip ini juga tetap dapat digunakan untuk membuat akun dosen:

```powershell
# Masukkan password tanpa mencatatnya sebagai argumen command line.
$accountSecure = Read-Host 'Password baru (minimal 12 karakter)' -AsSecureString
$env:ACCOUNT_PASSWORD = [System.Net.NetworkCredential]::new('', $accountSecure).Password
npm.cmd run account:create -- dosen@kampus.ac.id "Dosen Pengampu" lecturer
# Ganti email, nama, dan peran untuk akun admin / researcher.
Remove-Item Env:ACCOUNT_PASSWORD
```

Alur awal: dosen membuat kelas → membagikan kode → mahasiswa mendaftar dan bergabung → pretest → dasbor rekomendasi → materi / editor → tes & submit → penguasaan diperbarui. Peneliti hanya dapat mengekspor peserta dengan consent aktif. Set `RESEARCH_SECRET` acak minimal 32 karakter di `.env.local` untuk mengaktifkan ekspor; simpan kunci yang sama untuk mempertahankan pseudonim antarekspor.

## Yang tersedia

- Login email/password bcrypt, cookie httpOnly, CSRF Origin + header, pembatasan percobaan login, dan otorisasi API per peran.
- Kelas adaptif atau kontrol; satu mahasiswa satu kelas eksperimen agar kelompok tidak tercampur.
- Pretest HTML + profil pengalaman, normalisasi 4 fitur, weighted KNN atau fallback skor, audit tetangga, dan CV k ganjil melalui admin.
- Editor HTML/CSS/JS, autocomplete, pratinjau debounce 400 ms, konsol, draft server dan pemulihan lokal, hint bertingkat, tes DOM/JS.
- Cakupan aktif 5 KC HTML, 10 materi dan 90 latihan. Katalog lengkap 25 KC tetap tersimpan; modul lain dinonaktifkan sementara. Instrumen tetap memerlukan validasi ahli/pilot.
- BKT memakai observasi pertama tiap latihan; hint penuh menghasilkan observasi salah. Jawaban pertama yang salah lalu diperbaiki tanpa hint menambah satu observasi benar, paling banyak sekali per latihan. Parameter tersedia per KC dan dihitung dengan EM secara offline. Riwayat menyimpan versi parameter. Bobot Q-matrix memakai fractional likelihood; perlu disepakati dalam metodologi.
- Gabungan KNN dan BKT (`fusion-v2`) untuk memilih soal berikutnya, materi sebelum mencoba lagi, dan aturan prasyarat 95%. Kode Bayesian Network disimpan untuk riwayat tanpa memengaruhi pemilihan soal. Graf prasyarat menolak siklus.
- Rekomendasi deterministik, mode kontrol urutan tetap, serta log input, jarak tetangga, snapshot graf/latihan, dan versi model.
- Heatmap kelas dan penanda risiko; CRUD konsep/prasyarat, materi, latihan/test case; konfigurasi model berversi dan manajemen peran.
- Ekspor CSV percobaan, pretest/audit KNN, dan keputusan rekomendasi tanpa kolom nama/email, menggunakan HMAC pseudonim, tanggal UTC inklusif, serta filter consent. Kode mentah tidak diekspor karena dapat mengandung identitas dalam komentar.

## Pemeriksaan

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run test:smoke
```

`test:smoke` membutuhkan hasil build dan memakai basis data terpisah di `.tmp`, port 3107, serta akun sintetis. Ia menguji autentikasi/CSRF/hak akses, kelas, pretest, draft, hint, attempt, BKT, analitik, rollback graf siklik, versi model, ekspor consent, serta respons SSR. Tidak ada akun uji pada basis data utama.

Build lokal produksi:

```powershell
$env:ALLOW_LOCAL_DB = 'true' # hanya untuk mencoba build produksi dengan PGlite lokal
npm.cmd run start
```

Untuk produksi sungguhan, gunakan PostgreSQL, `APP_URL=https://...`, `CAMPUS_EMAIL_DOMAINS`, `RESEARCH_SECRET`, HTTPS, dan backup. Jangan set `ALLOW_LOCAL_DB=true` di deployment kampus.

## Batas verifikasi dan keamanan

Iframe memakai `sandbox="allow-scripts"` tanpa same-origin, CSP menolak jaringan/subframe/form, HTML dibersihkan dari script dan event inline, dan channel pesan diperiksa berdasarkan source, origin, serta token per render. Kode mahasiswa tidak pernah dijalankan server.

**NFR-07 baru terpenuhi sebagian:** tes JavaScript murni berjalan pada Worker yang dapat di-terminate. Tes DOM/CSS berjalan pada iframe native, dengan instrumentasi AST untuk loop dan fungsi serta timer pengujian. Ini bukan jaminan penghentian semua kode berbahaya: operasi native yang memblokir, konsumsi memori, dan bypass instrumentasi perlu pengujian lebih lanjut. Worker tidak mempunyai DOM native sehingga klaim semua tes DOM dijalankan dalam Worker tidak dibuat. Jangan membuka aplikasi ke publik sebelum audit sandbox lintas browser. Hasil tes dilaporkan klien sebagaimana arsitektur SRS; bukan sistem ujian anti-kecurangan.

Build dan tes lokal sudah diperiksa; QA visual/DOM interaktif melalui browser belum selesai karena alat computer-use tidak dapat memverifikasi URL aktif. WCAG AA, kompatibilitas tiga browser, target beban, uptime, dan SUS belum dapat dinyatakan terpenuhi.

Nilai parameter `pilot-v1` adalah asumsi eksplisit, bukan hasil kalibrasi. Detail implementasi dan status tiap FR: [docs/SRS-TRACEABILITY.md](docs/SRS-TRACEABILITY.md). Daftar yang perlu Anda lengkapi: [docs/TINDAK-LANJUT.md](docs/TINDAK-LANJUT.md).

## Kalibrasi / evaluasi penelitian

`npm run bkt:calibrate` menghitung parameter BKT per KC dengan EM tanpa pemasangan tambahan. Berikan CSV percobaan dari halaman Penelitian. Tanpa berkas, perintah ini memakai data dummy bawaan. Hasilnya berupa tabel AUC dan RMSE serta draf `bktByKc` untuk **Model & pengguna → Parameter (JSON)**. Basis data tidak dibuka dan model tidak diaktifkan.

```powershell
npm.cmd run bkt:calibrate -- interaksi-penelitian.csv
```

`scripts/calibrate_bkt.py` adalah alat pembanding opsional berbasis pyBKT + pandas, dipasang pada environment riset terpisah. Script memisahkan **peserta**, mengeluarkan draft `bktByKc`, dan menolak parameter di luar batas aplikasi; fitting dengan data pilot nyata belum dilakukan. Tinjau hasil sebelum mengaktifkan versi baru. Tidak ada pemasangan dependensi riset ke aplikasi.

```powershell
python scripts/calibrate_bkt.py interaksi-penelitian.csv --output output/bkt-draft.json
python scripts/evaluate_bkt.py heldout-interaksi.csv --output output/bkt-evaluation.json
```

Evaluasi menghitung AUC, RMSE, dan interval bootstrap peserta dari prediksi yang diekspor. Ekspor harus berasal dari peserta held-out yang tidak dipakai fitting; skrip evaluasi tidak dapat membuktikan pemisahan itu. Kalibrasi `initial` per KC disimpan untuk audit; siswa baru saat ini diinisialisasi dari `initialByLevel` sesuai klasifikasi global KNN. Tetapkan pemetaan level/KC bersama ahli sebelum penelitian.

Rujukan implementasi: [Next.js App Router](https://nextjs.org/docs/app/getting-started), [CodeMirror](https://codemirror.net/examples/autocompletion/), [PGlite filesystem](https://pglite.dev/docs/filesystems), [pyBKT](https://github.com/CAHLR/pyBKT). Sumber kebutuhan: dokumen lokal `D:\Kuliah\Skripsi\SRS.pdf`.
