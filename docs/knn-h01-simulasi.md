# Data simulasi H01 untuk KNN

Paket ini berisi contoh buatan untuk menguji alur aplikasi. Seluruh identitas berawalan `sim-h01-`. Tidak ada data pribadi, label ahli atau hasil pilot di sini. Jangan melaporkan akurasi simulasi sebagai hasil penelitian.

## Mulai di sini

1. Buka `bank-soal-h01.md` untuk membaca soal, kode awal, petunjuk, contoh solusi dan daftar tes. Berkas ini memuat kunci jawaban untuk peninjau.
2. Buka `pretest.csv` untuk melihat satu baris per mahasiswa. Cocokkan `student_id` dengan `latihan-h01.csv` untuk melihat 18 pengerjaannya.
3. Pilih sebuah `variant_id` dan cari nilai itu di kolom `id` dalam `bukti-jawaban.jsonl` untuk melihat kode HTML atau pilihan analisis beserta alasan penilaian. Satu baris JSON berisi satu variasi jawaban untuk satu soal. Banyak mahasiswa dapat memakai variasi yang sama.
4. Baca `contoh-tetangga.json` untuk melihat satu contoh pencarian lima tetangga pada soal deskripsi panduan peminjaman. `ringkasan.json` memuat hitungan, daftar fitur, rubrik dan parameter.

Jalankan `npm run data:h01` di direktori proyek untuk membuat ulang data di `output/knn-h01-simulasi/`. Generator memakai seed tetap 20261224 tanpa membaca atau mengubah database aplikasi.

## Pemakaian pada aplikasi

Kelas adaptif simulasi memakai 300 profil pertama dari kelompok latih ketika konfigurasi model tidak berisi data latih. Aplikasi dan generator memakai [fungsi yang sama](../src/lib/adaptive/simulated-pretest.ts) dengan seed tetap. Berkas keluaran tidak perlu diimpor. Data validasi dan uji tidak dipakai untuk menentukan level awal.

Jika admin telah mengatur referensi, aplikasi memakai baris yang memenuhi syarat tanpa menambahkan data bawaan. Sistem memerlukan sedikitnya `max(k, minTraining)` baris. Pretest disimpan meskipun referensi belum cukup. Mahasiswa dapat kembali setelah referensi tersedia tanpa mengisi ulang pretest.

## Data pretest

Instrumen `simpus-html-mcq-v1` berisi lima pertanyaan HTML yang sudah ada. Paket ini hanya memuat latihan H01. Riwayat H02–H05 untuk mahasiswa yang sama tersedia di [paket H02–H05](knn-html-simulasi.md). Setiap profil memiliki empat fitur pretest dalam urutan berikut.

| Kolom | Arti |
|---|---|
| score_html | Jumlah benar dari lima kolom correct_H01 sampai correct_H05 dibagi lima |
| time_s | Waktu pretest HTML dalam detik |
| experience | Pengalaman pemrograman dari 1 hingga 5 |
| prerequisite | Nilai prasyarat dari 0 hingga 100 |

`label` adalah kategori simulasi pemula, menengah atau mahir. Generator memilih kemampuan dasar sintetis untuk tiap kategori, lalu menyimulasikan jawaban, durasi, pengalaman dan nilai prasyarat dengan variasi acak. Antarkategori bisa memiliki skor pretest sama. `knn_level` adalah hasil klasifikasi dengan K = 3 pada contoh 300 profil latih, dengan diri sendiri dikecualikan. `p_initial` mengikuti level hasil klasifikasi, masing-masing 0,20, 0,50 atau 0,80. Angka-angka ini adalah pengaturan saat data dibuat dan dipertahankan agar data lama tetap sama. Aplikasi sekarang memakai K = 9 dan penguasaan awal mahir 0,75.

- `referensi-pretest.json` memuat 8.000 baris kelompok train pada properti `training` dengan empat fitur yang diterima aplikasi. Gunakan untuk pengujian lokal atau pemanggilan `classify`. Ukuran permintaan API dibatasi 1 MiB.
- `contoh-parameter-300.json` adalah contoh lengkap parameter bawaan dengan 300 profil simulasi. Untuk uji manual pada instalasi percobaan, admin dapat memuat isinya di editor Parameter (JSON) dan menjalankan validasi KNN. Menyimpan versi baru akan mengubah model aktif untuk pengguna berikutnya. Generator tidak melakukan aktivasi.
- Data latih buatan diberi penanda `simulation`. Hindari mencampurnya dengan referensi pilot atau model eksperimen. Fitur latihan memakai format terpisah dari pretest.

## Riwayat latihan

Ada 180.000 baris untuk 10.000 profil. Setiap profil mengerjakan 18 soal berbeda, satu kali per soal. Langkah 1–9 mempertahankan riwayat lama dengan ID bukti berawalan `v`. Langkah 10–18 memakai soal tambahan dengan ID bukti berawalan `a` dan seed 20261225. Kolom `next_*` langkah kesembilan menghubungkan kedua bagian. Karena urutan dua bagian ini tetap, hindari menyimpulkan efektivitas aktivitas dari perbedaan hasil antarkelompok soal. Ini skenario cakupan penuh agar setiap soal memiliki 10.000 contoh. Urutan memprioritaskan soal yang mendekati tingkat penguasaan saat itu dengan sebagian pemilihan acak. Kesulitan dan peluang kesalahan, penggunaan petunjuk serta waktu pengerjaan merupakan asumsi simulasi. Sesi ini dapat berlanjut sesudah ambang penguasaan tercapai. Untuk meniru sesi yang berhenti pada penguasaan pertama, potong setiap riwayat tepat setelah `mastered=1` yang pertama.

| Kolom | Cara membaca |
|---|---|
| student_id, split | Identitas sintetis dan kelompok train, validation atau test. Semua percobaan satu mahasiswa berada di satu kelompok. |
| kc_id, step, exercise_id | H01, urutan dalam riwayat dan ID soal. Setiap baris adalah percobaan pertama pada soal tersebut. |
| activity_type, next_activity_type | Jenis aktivitas saat ini dan berikutnya. Kode yang tersedia adalah `completion`, `debugging`, `restructuring`, `modification`, `from_scratch`, dan `analysis`. |
| difficulty | 0,3 mudah, 0,5 sedang, 0,7 sulit. Angka pengembangan ini masih perlu diuji. |
| initial_level, p_before, p_after | Level KNN awal dan probabilitas penguasaan BKT sebelum dan sesudah pengamatan. |
| duration_s, avg_time_s, avg_time_norm | Durasi soal, rata-rata durasi sampai soal ini dan rata-rata dibagi 1.200 detik, batas durasi simulasi. |
| hints_used, hint_norm | Jumlah petunjuk 0–3 dan proporsinya terhadap tiga tingkat petunjuk. |
| passed | Seluruh tes dan indikator kebenaran terpenuhi. |
| observed_correct | 1 jika lulus tanpa membuka solusi lengkap, 0 jika gagal atau membuka solusi lengkap. Ini observasi BKT. |
| mastered, error_rate | 1 saat p_after ≥ 0,95 dan proporsi observasi salah sampai langkah saat ini. |
| C1, C2, C3, C4 | Kerangka dokumen, bahasa dan metadata, judul tab, penempatan teks halaman. |
| E1, E2 | Jumlah pasangan tag kerangka dan penggunaan metadata tanpa redundansi. |
| Q1, Q2 | Penulisan atribut serta pemisahan baris dan indentasi. |
| check_* | Hasil tiap pemeriksaan dari evaluator. 1 terpenuhi, 0 gagal, kosong jika tidak berlaku atau belum ada pekerjaan yang dapat dinilai. |
| correctness, efficiency, quality, total | Rata-rata tiga kelompok indikator pada skala 0–1 dan nilai tugas pada skala 0–100. |
| next_exercise_id, next_difficulty, next_observed_correct | Soal setelahnya, tingkat kesulitannya dan hasil observasi mandiri pada soal tersebut. Kosong di akhir riwayat. |

Untuk `analysis`, bukti JSONL memuat `answers` berupa empat huruf A/B/C sesuai urutan pertanyaan di bank soal. Kolom C1–C4 bernilai 0 atau 1. Nilai total adalah 25 kali jumlah jawaban benar. E1–E2, Q1–Q2, efficiency dan quality dibiarkan kosong karena tidak ada kode yang ditulis. Lewati fitur tersebut saat menghitung jarak pada soal analisis. Hasil evaluasi kosong tidak berarti nol.

Untuk 15 soal lain, generator mengubah contoh HTML, lalu menjalankan evaluator H01 yang sama dengan aplikasi. Skor setiap indikator adalah 1, 0,5 atau 0. Nilai tugas dihitung dengan `60 × correctness + 20 × efficiency + 20 × quality`. Kode awal tanpa perubahan yang dinilai mendapat nol. Setiap variasi juga diperiksa dengan ekspresi tes bawaan. BKT memakai fungsi pembaruan aplikasi dengan learn 0,15, slip 0,10 dan guess 0,20.

## Contoh KNN saat latihan

Contoh terpisah ini memakai kondisi tepat setelah sebuah jawaban dinilai. Pilih mahasiswa lain pada soal yang sama dari kelompok train. Hitung jarak Euclidean memakai daftar `practiceFeatures` di `ringkasan.json`. Semua fitur berada pada rentang 0–1 dan diberi bobot sama untuk demonstrasi. Jangan gunakan identitas, label simulasi, kode jawaban, `variant_id` maupun kolom `next_*` sebagai fitur kemiripan.

Setelah mendapatkan tetangga, lihat `next_exercise_id` dan `next_observed_correct` untuk mengetahui soal yang mereka kerjakan berikutnya beserta hasilnya. Hubungan ini belum membuktikan bahwa soal tertentu menyebabkan kemajuan. Contoh hanya mencakup penguasaan H01, tanpa profil penguasaan KC lain. Untuk KNN latihan dengan profil lima KC, gunakan [paket H02–H05](knn-html-simulasi.md), yang juga memuat referensi H01. Rekomendasi aplikasi memakai cara di paket tersebut.

Kelompok train memuat 8.000 mahasiswa, validation 1.000, dan test 1.000. Gunakan pemisahan per mahasiswa saat menguji metode agar riwayat mahasiswa yang sama tidak muncul di data latih dan data uji.
