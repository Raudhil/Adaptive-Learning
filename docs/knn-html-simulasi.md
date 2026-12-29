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
| `referensi-latihan-300.json` | Referensi KNN latihan H01–H05 dari 300 mahasiswa, siap dimuat program |
| `contoh-tetangga.json` | Satu contoh pencarian lima tetangga untuk setiap KC, dari profil sampai soal yang disarankan |
| `ringkasan.json` | Jumlah data, hasil uji, rubrik dan parameter |

## Dua kegunaan KNN

| | Level awal (*cold start*) | Latihan berikutnya |
|---|---|---|
| Pertanyaan | Mahasiswa ini pemula, menengah atau mahir? | Setelah soal ini, mahasiswa serupa berhasil pada soal apa? |
| Kapan | Setelah pretest | Setelah setiap soal selesai dinilai |
| Fitur | `score_html`, `time_s`, `experience`, `prerequisite` | `P_H01` sampai `P_H05`, `avg_time_rel`, `error_rate` |
| Referensi | 300 profil pertama kelompok `train`, atau 8.000 profil di `referensi-pretest.json` | 9.291 baris di `referensi-latihan-300.json`, atau semua titik keputusan kelompok `train` |
| Status | Sudah berjalan di kelas simulasi. Level yang dihasilkan mengisi penguasaan awal H01–H05. | Data siap. **Rekomendasi aplikasi belum memakainya.** |

Kedua referensi memakai 300 mahasiswa yang sama, sehingga level awal dan riwayat latihannya saling cocok. Jangan mencampur fitur dari kedua kolom.

## Memakai data latihan untuk KNN

1. Ambil baris dengan `exercise_id` yang sama, `split=train` dan `decision_point=1`. Keluarkan mahasiswa yang sedang dinilai.
2. Hitung jarak Euclidean pada tujuh fitur. Semua fitur sudah berada pada rentang 0–1.
3. Ambil lima mahasiswa terdekat. Jika jarak sama, dahulukan ID terkecil.
4. Kelompokkan menurut `next_exercise_id`. Hitung rata-rata `next_observed_correct` dengan bobot `1 / jarak`. Jika ada profil yang persis sama (jarak 0), pakai profil itu saja.
5. Sarankan soal yang didukung sedikitnya dua tetangga dengan hasil di atas 0,50 dan tingkatnya sesuai penguasaan BKT: mudah di bawah 0,50, sedang di bawah 0,80, selain itu sulit.
6. Jika tidak ada soal yang memenuhi, gunakan BKT saja.

Aturan ini mengikuti [spesifikasi bagian 5–6](kc-html-spec.md#5-knn-untuk-personalisasi-latihan) dan tersedia di [practice-knn.ts](../scripts/practice-knn.ts). Untuk mahasiswa baru, hitung waktu relatif setiap soal dengan `durasi / (durasi + median)`. Median setiap soal tersimpan pada `time_medians_s` di `referensi-latihan-300.json`.

ID, label simulasi, jawaban, `variant_id`, nilai rubrik dan kolom `next_*` tidak boleh menjadi fitur jarak. Kolom `next_*` baru dibaca setelah tetangga terpilih.

## Kolom latihan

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

**Level awal.** Dengan 300 referensi dan `k=3`, level sesuai label simulasi pada 72% dari 1.000 mahasiswa uji.

**Latihan.** Cakupan adalah bagian keputusan yang mendapat saran dari tetangga. Sisanya memakai BKT. Ketepatan membandingkan perkiraan tetangga dengan hasil sebenarnya pada soal yang memang dikerjakan berikutnya.

| k (1.000 mahasiswa validasi) | Cakupan | Ketepatan |
|---:|---:|---:|
| 3 | 11,1% | 51,5% |
| 5 | 26,2% | 53,0% |
| 7 | 38,9% | 53,6% |
| 9 | 47,9% | 53,9% |

Pada mahasiswa uji dengan `k=5`, cakupannya 25,8% dan ketepatannya 54,4%. Dengan referensi 300 mahasiswa, hasilnya 23,9% dan 53,2%.

**Cara membacanya.** Bank berisi 18 soal per KC, sehingga lima tetangga jarang mengerjakan soal berikutnya yang sama. Karena itu saran tetangga hanya muncul pada sekitar satu dari empat keputusan. Ketepatannya juga hanya sedikit di atas tebakan. Angka ini membuktikan alurnya berjalan, bukan bahwa KNN meningkatkan hasil belajar. Nilai `k` untuk penelitian perlu dipilih ulang dengan data pilot.
