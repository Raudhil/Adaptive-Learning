# Data simulasi H02–H05 untuk KNN

Paket ini melanjutkan [data H01](knn-h01-simulasi.md) untuk 10.000 mahasiswa buatan yang sama. Isinya dipakai untuk menguji alur KNN sebelum data nyata tersedia. **Semua angka di sini buatan.** Jangan melaporkannya sebagai hasil penelitian atau mencampurnya dengan data pilot.

Jalankan `npm run data:html` untuk membuat ulang paket di `output/knn-html-simulasi/`. Prosesnya sekitar satu menit dan memerlukan ruang sekitar 200 MB. Hasilnya selalu sama karena memakai seed tetap. Database aplikasi tidak dibaca atau diubah.

## Isi paket

| Berkas | Isi |
|---|---|
| `bank-soal-h02.md` … `bank-soal-h05.md` | Lembar tinjauan 18 soal per KC: acuan materi, kode awal, petunjuk, contoh jawaban dan pemeriksaan. Memuat kunci jawaban. |
| `pretest.csv` | Satu baris per mahasiswa: jawaban pretest, empat fitur, label simulasi dan level awal |
| `latihan-h02.csv` … `latihan-h05.csv` | 18 pengerjaan per mahasiswa untuk setiap KC, total 720.000 baris |
| `bukti-jawaban.jsonl` | 15.031 jawaban berbeda beserta skor dan pemeriksaan yang gagal. Cari `variant_id` dari CSV pada kolom `id`. |
| `referensi-pretest.json`, `contoh-parameter-300.json` | Referensi KNN untuk level awal |
| `referensi-latihan-300.json` | Jawaban latihan H01–H05 dari 300 mahasiswa. Isinya sama dengan [referensi bawaan aplikasi](../src/lib/adaptive/simulated-practice.json). |
| `contoh-tetangga.json` | Satu contoh keputusan untuk setiap KC, dari profil dan lima tetangga sampai soal yang dipilih |
| `ringkasan.json` | Jumlah data, hasil uji, rubrik dan parameter |

## Dua kegunaan KNN

| | Level awal (*cold start*) | Latihan berikutnya |
|---|---|---|
| Pertanyaan | Mahasiswa ini pemula, menengah atau mahir? | Setelah soal ini, mahasiswa serupa berhasil pada jenis soal apa? |
| Kapan | Setelah pretest | Setelah setiap soal selesai dinilai |
| Fitur | `score_html`, `time_s`, `experience`, `prerequisite` | `P_H01` sampai `P_H05`, `avg_time_rel`, `error_rate` |
| Referensi | 300 profil pertama kelompok `train`, atau 8.000 profil di `referensi-pretest.json` | Riwayat 300 mahasiswa yang sama di `referensi-latihan-300.json` |
| Jumlah tetangga | 9 | 5 |
| Status | Berjalan di kelas simulasi. Level yang dihasilkan mengisi penguasaan awal H01–H05. | Berjalan di kelas adaptif simulasi, digabung dengan BKT. |

Kedua referensi memakai 300 mahasiswa yang sama, sehingga level awal dan riwayat latihannya saling cocok. Jangan mencampur fitur dari kedua kolom.

## Cara aplikasi memilih soal berikutnya

1. Jawaban 300 mahasiswa dihitung ulang dengan parameter BKT aktif. Hanya titik saat prasyarat KC sudah dikuasai, KC itu belum dikuasai dan masih ada soal berikutnya yang dipakai.
2. Dari setiap mahasiswa diambil satu titik pada KC yang sama yang paling mirip. Kemiripan dihitung dengan jarak Euclidean pada tujuh fitur. Semua fitur berada pada rentang 0–1.
3. Lima mahasiswa terdekat dipilih. Jika jarak sama, ID terkecil didahulukan.
4. Hasil soal mereka berikutnya dikelompokkan menurut jenis aktivitas dengan bobot `1 / jarak`. Jika ada profil yang persis sama (jarak 0), hanya profil itu yang dipakai.
5. BKT menentukan tingkat soal: mudah di bawah 0,50, sedang di bawah 0,80, selain itu sulit. Pada tingkat itu, sistem mendahulukan jenis yang berhasil bagi sedikitnya dua tetangga dengan hasil berbobot di atas 0,50.
6. Jika tidak ada jenis yang memenuhi, atau soal baru jenis itu sudah habis pada tingkat tersebut, BKT dan riwayat mahasiswa itu sendiri yang menentukan.

Aturan ini mengikuti [spesifikasi bagian 5–6](kc-html-spec.md#5-knn-untuk-personalisasi-latihan). Kodenya berada di [practice.ts](../src/lib/adaptive/practice.ts) dan [fusion.ts](../src/lib/adaptive/fusion.ts). Uji offline di [practice-knn.ts](../scripts/practice-knn.ts) menjalankan kode yang sama. Waktu relatif setiap soal adalah `durasi / (durasi + median)`.

ID, label simulasi, jawaban, `variant_id`, nilai rubrik dan kolom `next_*` tidak boleh menjadi fitur jarak. Kolom `next_*` baru dibaca setelah tetangga terpilih.

## Kolom latihan

Kolom BKT pada CSV memakai pengaturan saat data dibuat, yaitu nilai literatur, K = 3 dan penguasaan awal mahir 0,80. Pengaturan itu dipertahankan agar data lama tetap sama. Aplikasi menghitung ulang penguasaan dengan parameter aktif, sehingga angkanya dapat berbeda.

| Kolom | Arti |
|---|---|
| `student_id`, `split` | Identitas buatan dan kelompok `train`, `validation` atau `test` (8.000 / 1.000 / 1.000). Seluruh riwayat satu mahasiswa berada di satu kelompok. Awalan `sim-h01-` dipertahankan karena aplikasi mengenalinya sebagai data simulasi. |
| `kc_id`, `step`, `exercise_id`, `activity_type`, `difficulty` | KC, urutan pengerjaan dan keterangan soal |
| `initial_level`, `p_before`, `predicted_correct`, `p_after`, `mastered` | Level awal, penguasaan BKT sebelum dan sesudah jawaban, prediksi benar sebelum jawaban, dan 1 bila `p_after ≥ 0,95` |
| `duration_s`, `hints_used`, `hint_norm` | Waktu, jumlah petunjuk 0–3, dan petunjuk dibagi tiga |
| `passed`, `observed_correct` | Semua indikator kebenaran terpenuhi. Observasi BKT bernilai 1 bila lulus tanpa membuka solusi lengkap. |
| `C1`–`C4`, `E1`, `E2`, `Q1`, `Q2` | Skor indikator dari penilai aplikasi. H02 dan H03 tidak memiliki C4. Soal analisis tidak memiliki E dan Q. Sel kosong berarti tidak berlaku, bukan nol. |
| `correctness`, `efficiency`, `quality`, `total` | Rata-rata komponen dan nilai 0–100 |
| `P_H01`–`P_H05`, `avg_time_rel`, `error_rate` | Profil tepat setelah soal ini. KC yang sudah dilalui memakai penguasaan saat pertama kali dikuasai. KC yang belum dimulai memakai nilai level awal. |
| `prerequisites_mastered`, `decision_point` | Prasyarat sudah dikuasai. Titik keputusan juga memerlukan KC ini belum dikuasai dan masih ada soal berikutnya. |
| `next_exercise_id`, `next_activity_type`, `next_difficulty`, `next_observed_correct` | Soal berikutnya dan hasilnya. Kosong pada langkah terakhir. |

## Cara data dibuat

- **Soal dan nilai.** Jawaban dibuat dengan mengubah contoh jawaban, misalnya menghapus `for`, menukar isi sel atau salah menulis `../`. Setiap jawaban dinilai oleh penilai yang sama dengan aplikasi, sehingga skornya bukan angka karangan.
- **Kemampuan.** Kemampuan per KC berasal dari kemampuan umum mahasiswa, jawaban pretest pada KC itu dan variasi acak.
- **Peluang salah.** Naik pada soal sulit dan menulis dari awal. Turun pada mahasiswa berkemampuan tinggi dan setelah lebih banyak latihan. Peluang berhasil yang dihasilkan sekitar 0,74 untuk soal mudah, 0,66 sedang dan 0,54 sulit.
- **Urutan soal.** Sebanyak 75% pilihan mengikuti tingkat yang sesuai dengan penguasaan, sisanya acak. Pilihan acak memberi variasi soal berikutnya untuk dibandingkan.
- **Cakupan penuh.** Setiap mahasiswa mengerjakan seluruh soal meskipun KC sudah dikuasai. Gunakan `decision_point` untuk mengambil bagian yang menyerupai sesi sebenarnya.
- **Riwayat H01.** Pengerjaan H01 sama persis dengan paket H01.

Kemampuan, peluang salah, waktu dan penggunaan petunjuk adalah asumsi. Ganti dengan data pilot ketika tersedia.

## Hasil uji pada data buatan

Seluruh referensi berasal dari 300 mahasiswa. Mahasiswa validasi dan uji tidak pernah menjadi referensi.

**Level awal.** Dengan `k=9`, level sesuai label simulasi pada 76,4% dari 1.000 mahasiswa uji. Dengan nilai lama `k=3`, hasilnya 72%.

**BKT.** Parameter hasil EM dibandingkan dengan nilai literatur pada 1.000 mahasiswa uji. AUC makin besar makin baik. RMSE makin kecil makin baik.

| KC | AUC literatur | AUC hasil EM | RMSE literatur | RMSE hasil EM |
|---|---:|---:|---:|---:|
| H01 | 0,695 | 0,704 | 0,474 | 0,455 |
| H02 | 0,696 | 0,704 | 0,476 | 0,456 |
| H03 | 0,702 | 0,710 | 0,472 | 0,454 |
| H04 | 0,703 | 0,712 | 0,474 | 0,455 |
| H05 | 0,695 | 0,701 | 0,477 | 0,457 |

**Soal berikutnya.** Cakupan adalah bagian keputusan yang mendapat saran dari tetangga. Sisanya memakai BKT. Ketepatan membandingkan perkiraan tetangga dengan hasil sebenarnya pada soal yang memang dikerjakan berikutnya.

| k (1.000 mahasiswa validasi) | Cakupan | Ketepatan |
|---:|---:|---:|
| 3 | 10,9% | 52,4% |
| 5 | 28,4% | 53,8% |
| 7 | 44,6% | 54,5% |
| 9 | 57,7% | 54,7% |

Pada mahasiswa uji dengan `k=5`, cakupannya 29,2% dan ketepatannya 55,1%. Dengan aturan lama `fusion-v1`, cakupannya 39,8%. Ketika soal yang dikerjakan kebetulan sesuai saran, 62,2% dijawab benar. Rata-rata semua soal berikutnya 57,5%. Sebagian selisihnya dapat berasal dari tingkat soal yang lebih sesuai.

**Cara membacanya.** Data buatan tidak memuat pola khusus antara mahasiswa dan jenis soal, sehingga perkiraan tetangga hanya sedikit di atas tebakan. Angka ini membuktikan alurnya berjalan, bukan bahwa gabungan KNN dan BKT meningkatkan hasil belajar. Nilai `k` dan batas aturan perlu dipilih ulang dengan data pilot.
