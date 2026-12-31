# Live Code Pemrograman Web Adaptif

## 1. Ringkasan Proyek & Batas Cakupan

Proyek skripsi ini membantu mahasiswa belajar HTML melalui latihan kode SIMPUS-Mini. Aplikasi memberi umpan balik, melacak penguasaan tiap konsep dan memilih latihan berikutnya. Gunakan Bahasa Indonesia untuk antarmuka, dokumentasi dan penjelasan kepada pengguna.

- Baca [spesifikasi KC HTML](docs/kc-html-spec.md) sebelum mengubah kurikulum, evaluator, BKT, KNN atau rekomendasi. Bedakan acuan pembimbing, perilaku kode saat ini dan usulan pilot.
- Diagram pembimbing dalam Progres 6 menjadi acuan peran algoritma. SRS Oktober 2026 dan [proposal KC lama](docs/kc-mapping-proposal.md) berguna untuk riwayat desain.
- MVP hanya mengaktifkan **H01–H05**. Pertahankan katalog dan riwayat modul lain. Jangan memasukkan CSS, JavaScript, React, PHP atau materi algoritma umum ke penilaian HTML.
- Bank bawaan aktif memuat 10 materi dan 90 latihan. Setiap KC memiliki 18 soal, yaitu enam jenis aktivitas pada tiga tingkat kesulitan. Materi acuan utama ada di `KC/kode-praktikum/jobsheet-01/`.
- Mahasiswa mengerjakan latihan, dosen mengelola kelas dan rubrik, admin mengelola konfigurasi, peneliti mengekspor data yang diizinkan.
- Kelas adaptif menggunakan profil dan penguasaan. Kelas kontrol memakai urutan tetap. Pertahankan pemisahan mode pada API, rekomendasi dan analisis.

## 2. Tech Stack & Arsitektur Kode

Node.js ≥20.9, npm, Next.js 16 App Router dengan Webpack, React 19, TypeScript strict, CodeMirror 6, parse5, Zod, bcryptjs dan PostgreSQL. Alias `@/*` mengarah ke `src/*`.

| Area | Berkas utama dan tanggung jawab |
|---|---|
| Halaman | `src/app/(portal)/`, `src/app/login/`, `src/app/register/`, `src/app/globals.css` |
| Editor | `src/components/workspace.tsx`, `src/lib/sandbox/`, `src/app/sandbox-worker.js/route.ts` menangani pratinjau, draf, tes dan petunjuk |
| API | `src/app/api/[...path]/route.ts` merutekan permintaan. `src/lib/auth.ts`, `roles.ts` dan `validation.ts` mengatur akses dan validasi |
| Alur belajar | `src/lib/learning.ts` mengatur pretest, penugasan, percobaan, pembaruan penguasaan dan rekomendasi |
| Kurikulum | `src/lib/curriculum.ts` menyimpan cakupan dan versi instrumen. `curriculum-data.ts` menyimpan peta KC. `seed-data.ts` menyediakan data awal |
| Penilaian | `src/lib/assessment/` memuat kontrak di `html-rubrics.ts`, soal di `h01-tasks.ts` sampai `h05-tasks.ts`, evaluator di `grade-html.ts` dan versi bobot di `rubric-config.ts` |
| Adaptasi | `src/lib/adaptive/` memisahkan `knn.ts` (level awal), `bkt.ts`, `practice.ts` (KNN latihan), `fusion.ts`, `prerequisites.ts`, `recommender.ts` dan implementasi lama `bayes-net.ts` |
| Penyimpanan | `db/schema.sql`, `src/lib/db.ts` dan `src/lib/db-schema.ts` menyediakan SQL berparameter, transaksi dan versi skema |
| Penelitian | `src/lib/pilot.ts`, `analytics.ts`, `export.ts`, `scripts/calibrate_bkt.py` dan `scripts/evaluate_bkt.py` |

Target penerapan adalah PostgreSQL Supabase melalui `DATABASE_URL` dan driver `pg` di server. Tanpa URL, pengembangan lokal memakai PGlite di `.data/postgres`. Satu direktori PGlite hanya boleh dibuka satu proses. Hentikan server lokal yang memakai direktori itu sebelum menjalankan seed atau migrasi. Batasi `ALLOW_LOCAL_DB=true` untuk pengujian lokal.

## 3. Aturan Inti Domain & Algoritma

### KC dan penilaian

- Satu latihan HTML memiliki satu KC utama berbobot 1. H01 mengukur struktur dokumen. H02 mengukur semantik dan aksesibilitas. H03 mengukur tautan relatif. H04 mengukur tabel. H05 mengukur form dan batas isian.
- H02 dan H03 memerlukan H01. H04 dan H05 memerlukan H02. Hubungan label–kontrol dinilai hanya pada H02. Kesalahan `for/id` tidak mengurangi nilai H05.
- Bobot awal adalah **kebenaran 60%, efisiensi 20%, kualitas kode 20%**. Gunakan bobot aktif per KC dengan total 100%. Efisiensi mengukur redundansi markup. Waktu pengerjaan dicatat terpisah.
- Indikator bernilai 1, 0,5 atau 0. Rata-ratakan per komponen, kalikan bobot, jumlahkan, lalu bulatkan dua desimal. Kode kosong atau kode awal tanpa pengerjaan target bernilai 0.
- Periksa sumber asli H01 dan tes DOM H02–H05. Server menilai sumber semua KC secara statis. Tolak ketidakcocokan ID, instruksi dan KC dengan kontrak.
- Ikuti [contoh penilaian saat ini](docs/html-kc-assessment.md). Usulan penghapusan penalti ganda memerlukan versi indikator baru dan uji regresi. Jangan menulis ulang nilai lama.

### Siklus adaptif sesuai diagram pembimbing

1. **Memantau** — Catat percobaan, KC, ID soal, waktu, hasil tes dan penggunaan petunjuk. Pisahkan gangguan sistem dari kegagalan jawaban.
2. **Menganalisis** — BKT menghitung penguasaan individu per KC. KNN mencari mahasiswa lain yang serupa berdasarkan penguasaan H01–H05, waktu relatif dan tingkat kesalahan.
3. **Menyesuaikan** — Gunakan penguasaan dan prasyarat untuk menentukan kebutuhan. Gunakan hasil tetangga untuk memilih soal, petunjuk atau remedial yang relevan. Simpan alasan dan gunakan BKT bila bukti tetangga tidak cukup.
4. **Belajar** — Simpan hasil tindakan dan perbarui profil. Kalibrasi parameter BKT, pembaruan referensi model dan pengelompokan ulang bila diperlukan berlangsung offline dan berversi.

**Perbedaan implementasi yang perlu dijaga.** Rekomendasi latihan memakai `fusion-v2`. BKT menentukan tingkat soal, KNN latihan menentukan jenis aktivitas, dan prasyarat 0,95 menentukan KC. BN ditunda dan tidak memengaruhi pemilihan soal. Pertahankan prasyarat kurikulum. Perlakukan penempatan pretest sebagai proses terpisah. Kelas simulasi memakai jawaban 300 mahasiswa buatan dari [simulasi H01](docs/knn-h01-simulasi.md) dan [H02–H05](docs/knn-html-simulasi.md) serta parameter `bkt-simulasi-v1`. Kelas nyata hanya memakai data pilot yang layak dan memakai BKT saja bila riwayat latihan pilot belum ada.

### Observasi dan fitur

- BKT menerima satu observasi biner dari pengiriman valid pertama setiap mahasiswa pada setiap ID soal. Hasil 1 memerlukan semua tes lulus, seluruh indikator kebenaran penuh dan solusi akhir belum dibuka. Kegagalan jawaban atau penggunaan solusi penuh menghasilkan 0.
- Jika observasi pertama bernilai 0 lalu mahasiswa memperbaikinya sampai lulus tanpa membuka petunjuk apa pun, tambahkan satu observasi 1 beserta transisinya, paling banyak sekali per soal. Observasi 0 tetap tersimpan. Aturan ini sama untuk H01–H05, kelas adaptif dan kelas kontrol.
- Petunjuk 1–2 diperbolehkan pada jawaban pertama. Petunjuk terakhir bank bawaan membuka solusi lengkap. Simpan pengiriman ulang lainnya untuk umpan balik tanpa observasi atau transisi belajar tambahan. Kalibrasi serta AUC dan RMSE memakai observasi pertama saja.
- Target penanganan gangguan evaluator adalah melewati observasi dan mempertahankan kesempatan pertama. Sebagian timeout masih dapat tercatat gagal pada kode saat ini.
- Simpan prediksi benar sebelum observasi. Terapkan posterior lalu transisi `P(T)`. Ambang penguasaan `P(L) ≥ 0,95`. Waktu, nilai /100, efisiensi, kualitas dan suara tetangga tidak mengubah BKT secara langsung.
- Pretest `simpus-html-mcq-v1` menggunakan skor HTML, waktu, pengalaman dan nilai prasyarat. Jangan mencampur empat fitur ini dengan tujuh fitur latihan atau 13 fitur simulasi H01.
- Untuk KNN latihan, gunakan riwayat sampai waktu keputusan. Keluarkan diri sendiri, ID dan hasil masa depan dari fitur. Pisahkan peserta latih, validasi dan uji. Lihat bagian 5–6 spesifikasi untuk normalisasi, k, jarak, data minim dan penggabungan keputusan.

## 4. Aturan Teknis, Privasi & Cara AI Bekerja

- Baca [AGENTS.md](AGENTS.md) dan panduan yang relevan di `node_modules/next/dist/docs/` sebelum menulis kode. Ikuti API versi terpasang dan peringatan penghentian dukungan.
- Periksa `git status --short`, baca kode serta tes terkait, lalu ubah bagian yang diminta. Pertahankan pekerjaan pengguna. Hindari perubahan dependensi, migrasi atau perombakan di luar tugas.
- Validasi masukan di server dengan Zod. Periksa sesi, peran, kepemilikan kelas dan penugasan soal. Pertahankan cookie HttpOnly, pemeriksaan Origin dan header `X-CSRF-Protection`.
- Jalankan tes kode mahasiswa hanya di browser terisolasi. Pertahankan sandbox iframe tanpa `allow-same-origin`, CSP, pemeriksaan pesan dan batas waktu Worker. Perlakukan hasil klien sebagai masukan yang perlu diperiksa.
- Gunakan transaksi untuk menyimpan percobaan, penguasaan dan rekomendasi. Jaga indeks unik `attempts_first`. Perbarui `DB_SCHEMA_VERSION` bila perubahan skema memerlukan migrasi pada koneksi yang sudah terbuka.
- Pertahankan data lama. Versikan perubahan soal, instrumen, fitur, rubrik dan parameter sesuai dampaknya. Gunakan `superseded_by` untuk mengganti latihan sambil menjaga riwayat.
- Jangan menyalin isi berkas rahasia, token, kata sandi atau data pribadi ke log, dokumentasi, balasan atau Git. Gunakan `.env.example` untuk memahami konfigurasi.
- Gunakan hanya data penelitian dengan persetujuan aktif sejak waktu pengumpulan. Periksa ulang kelayakan referensi pilot sebelum prediksi. Pisahkan kelas nyata, data simulasi dan data uji.
- Ekspor melalui fungsi proyek dengan pseudonim HMAC dan `RESEARCH_SECRET` minimal 32 karakter. Kecualikan nama, email, kode mentah dan identitas tetangga. Pertahankan perlindungan injeksi formula CSV.
- Uji pada data terisolasi. Jangan menjalankan seed, migrasi atau aktivasi model terhadap basis data penelitian tanpa otorisasi. Laporkan perubahan, pengujian yang benar-benar dijalankan dan keterbatasannya.

## 5. Target Evaluasi & Pengujian

Gunakan perintah dalam [package.json](package.json). Di PowerShell, gunakan `npm.cmd`. Pilih pemeriksaan sesuai dampak perubahan.

| Perintah | Kegunaan |
|---|---|
| `npm.cmd run dev` | Server pengembangan lokal |
| `npm.cmd run typecheck` | Pemeriksaan TypeScript |
| `npm.cmd test` | Uji unit dan integrasi di `tests/*.test.ts` |
| `npm.cmd run test:grading` | Uji evaluator DOM dan Worker melalui Chrome dengan Playwright |
| `npm.cmd run build` lalu `npm.cmd run test:smoke` | Uji aplikasi hasil build, HTTP, akses, alur belajar dan ekspor pada basis data terisolasi di port 3107 |
| `npm.cmd run bkt:calibrate` | Hitung draf parameter BKT per KC dengan EM secara offline, tanpa membuka basis data |
| `npm.cmd run data:h01` | Buat ulang data sintetis di `output/knn-h01-simulasi/` bila dibutuhkan |
| `npm.cmd run data:html` | Buat ulang data sintetis dan lembar soal H02–H05 di `output/knn-html-simulasi/` bila dibutuhkan |

- Uji solusi lengkap, parsial, kosong, kode awal, batas H02/H05, kesalahan berulang dan versi rubrik. Periksa nilai historis setelah migrasi.
- Uji observasi pertama, perbaikan tanpa petunjuk, solusi penuh, pengiriman ulang, evaluator gagal, parameter BKT dan efek waktu. Uji data KNN minim, jarak nol, seri, kebocoran data, bank habis dan urutan kontrol.
- Evaluasi klasifikasi awal dengan akurasi, presisi, recall dan F1. Ukur prediksi BKT sebelum observasi dengan AUC dan RMSE pada mahasiswa uji. Laporkan cakupan dan hasil rekomendasi KNN latihan secara terpisah.
- Target penelitian satu sesi mencakup pretest, pengacakan berstrata menurut level awal, latihan adaptif atau kontrol dan posttest isomorfik tanpa petunjuk. Bandingkan N-Gain dengan uji Mann–Whitney U. Ukur waktu dan jumlah soal menuju penguasaan serta korelasi Spearman antara penguasaan akhir dan skor posttest.
- Posttest masih menjadi target pengembangan. Bedakan hasil simulasi, pilot dan penelitian nyata. Jangan menyatakan validasi ahli atau keberhasilan eksperimen tanpa bukti.
