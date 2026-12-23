# Panduan lengkap menjalankan dataset publik untuk KNN dan BKT

Dokumentasi: 12 November 2026, diperbarui 18 November 2026 pada bagian instalasi BKT. Ditujukan untuk menjalankan notebook sendiri di VS Code pada Windows, dengan Google Colab sebagai alternatif.

Panduan ini disusun dari pembacaan notebook dan dokumentasi sumber. Penyusunan panduan ini tidak menjalankan pelatihan atau pengujian model baru. Angka performa diisi dari hasil eksekusi Anda sendiri.

## Daftar isi

1. [Tujuan dan hubungan dengan skripsi](#1-tujuan-dan-hubungan-dengan-skripsi)
2. [Sumber dan cara mengunduh dataset](#2-sumber-dan-cara-mengunduh-dataset)
3. [Susunan folder](#3-susunan-folder)
4. [Arti kolom dataset KNN](#4-arti-kolom-dataset-knn)
5. [Pengaturan dan alur eksperimen KNN](#5-pengaturan-dan-alur-eksperimen-knn)
6. [Arti kolom dataset BKT](#6-arti-kolom-dataset-bkt)
7. [Parameter dan alur eksperimen BKT](#7-parameter-dan-alur-eksperimen-bkt)
8. [Persiapan VS Code](#8-persiapan-vs-code)
9. [Menjalankan notebook di VS Code](#9-menjalankan-notebook-di-vs-code)
10. [Menjalankan di Google Colab](#10-menjalankan-di-google-colab)
11. [Membaca metrik dan berkas hasil](#11-membaca-metrik-dan-berkas-hasil)
12. [Memperluas eksperimen BKT](#12-memperluas-eksperimen-bkt)
13. [Menjaga eksperimen dapat diulang](#13-menjaga-eksperimen-dapat-diulang)
14. [Mengatasi kendala](#14-mengatasi-kendala)
15. [Mencatat hasil dan menjelaskan kepada dosen](#15-mencatat-hasil-dan-menjelaskan-kepada-dosen)
16. [Rujukan](#16-rujukan)

## 1. Tujuan dan hubungan dengan skripsi

Eksperimen ini menjawab dua pertanyaan yang terpisah:

- **KNN:** seberapa tepat metode memprediksi kategori pengetahuan peserta dari fitur dataset publik?
- **BKT:** seberapa baik metode memprediksi jawaban berikutnya berdasarkan riwayat jawaban pada suatu keterampilan?

Cara mengukur performa tersebut dapat dipakai kembali pada data penelitian. Nilai parameter boleh berbeda mengikuti data latihnya. Hasil publik berlaku untuk dataset dan konfigurasi yang dilaporkan.

Notebook yang disediakan merupakan implementasi eksperimen Python:

| Aspek | Notebook publik | Aplikasi skripsi |
|---|---|---|
| Implementasi KNN | `KNeighborsClassifier` dari scikit-learn | TypeScript pada `src/lib/adaptive/knn.ts` |
| Masukan KNN | Lima fitur dataset UCI | Delapan fitur pretest HTML/CSS/JS dan profil |
| Target KNN | Empat kategori asli dataset | Pemula, menengah, mahir |
| Implementasi BKT | pyBKT untuk fitting, lalu replay rumus BKT standar | TypeScript pada `src/lib/adaptive/bkt.ts` |
| Inisialisasi BKT | Prior hasil fitting per skill | Penguasaan awal mahasiswa berdasarkan level KNN |
| Bobot observasi | BKT standar, Q=1 | Mendukung pembaruan berbobot Q; latihan baru satu KC memakai Q=1 |
| Bayesian Network | Tidak dievaluasi oleh dua notebook ini | Digunakan untuk prasyarat dan rekomendasi |

Jadi, Anda dapat menyebutnya **benchmark awal metode pada dataset publik**. Untuk mengevaluasi implementasi aplikasi, gunakan kode asli atau implementasi eksperimen yang kesetaraannya telah diperiksa. Untuk mengevaluasi manfaat belajar, diperlukan pengujian mahasiswa dengan rancangan penelitian yang sesuai.

Dataset UCI tidak boleh sekadar diganti nama kolomnya menjadi delapan fitur aplikasi. Parameter skill matematika dari ASSISTments juga tidak otomatis berlaku untuk KC pemrograman web.

## 2. Sumber dan cara mengunduh dataset

### 2.1 Dataset KNN: UCI User Knowledge Modeling

Sumber dan unduhan:

- [Halaman resmi, metadata, dan sitasi UCI](https://archive.ics.uci.edu/dataset/257/user+knowledge+modeling).
- [Unduh CSV langsung](https://archive.ics.uci.edu/static/public/257/data.csv).
- [Unduh ZIP asli berisi Excel .xls](https://archive.ics.uci.edu/static/public/257/user%2Bknowledge%2Bmodeling.zip).

Untuk notebook, pilih **CSV**. Simpan dengan nama `knn_user_knowledge_modeling.csv` di folder `data`. Jika browser memberi nama `data.csv`, ubah namanya sesuai nama tersebut. Excel asli tidak diperlukan untuk menjalankan notebook.

Dataset berasal dari pembelajaran mesin listrik DC. Penerbit menyatakan label pengetahuannya dibuat dengan classifier yang melibatkan KNN. Karena itu, hasilnya memiliki keterbatasan sebagai bukti kesesuaian terhadap label ahli independen. Lisensi pada halaman UCI adalah CC BY 4.0; cantumkan sumber saat melaporkan penggunaannya.

### 2.2 Dataset BKT: ASSISTments 2009–2010 Skill Builder

Gunakan **versi corrected collapsed**:

- [Halaman penerbit yang menjelaskan versi koreksi](https://sites.google.com/site/assistmentsdata/home/2009-2010-assistment-data/skill-builder-data-2009-2010).
- [Buka file di Google Drive](https://drive.google.com/file/d/1NNXHFRxcArrU0ZJSb9BIL56vmUt5FhlE/view?usp=sharing).
- [Unduhan langsung CSV](https://drive.usercontent.google.com/download?id=1NNXHFRxcArrU0ZJSb9BIL56vmUt5FhlE&export=download&confirm=t).
- [Definisi kolom dari penerbit](https://sites.google.com/site/assistmentsdata/home/2009-2010-assistment-data).

Simpan sebagai `skill_builder_data_corrected_collapsed.csv` di folder `data`. Jika unduhan langsung menampilkan halaman konfirmasi, gunakan halaman Google Drive dan tombol Download. Pastikan berkas yang diperoleh adalah CSV, bukan halaman HTML.

Penerbit melaporkan duplikasi pada rilis sebelumnya; versi koreksi menggabungkan beberapa tag skill dalam satu baris. Cantumkan URL rilis yang dipakai dan ikuti permintaan sitasi pada halaman penerbit. Materinya matematika.

### 2.3 Salinan yang sudah tersedia

Anda sudah memiliki salinan lokal di `output/research-datasets/data`. Catatan unduhan terdahulu terdapat pada [sources.json](../output/research-datasets/sources.json): URL, waktu unduh, ukuran, dan SHA-256.

| Berkas lokal | Ukuran byte pada salinan tersedia | Gambaran isi |
|---|---:|---|
| `knn_user_knowledge_modeling.csv` | 12.577 | 403 baris, 6 kolom termasuk target |
| `user_knowledge_modeling_original.zip` | 58.056 | Workbook Excel asli |
| `skill_builder_data_corrected_collapsed.csv` | 64.412.812 | 346.860 baris mentah, 4.217 siswa, 31 kolom termasuk indeks |

Jumlah tersebut berasal dari pemeriksaan salinan lokal sebelumnya. Jumlah baris eksperimen BKT akan berkurang setelah penyaringan. Jika sumber berubah, catat versi dan hitung kembali metadata ketika Anda menjalankan notebook.

Notebook mengunduh otomatis bila nama berkas yang diharapkan belum ditemukan. Jika salinan lokal sudah ada, notebook menggunakan berkas tersebut.

## 3. Susunan folder

Folder kerja yang disarankan:

```text
D:\Kuliah\Skripsi\Adaptive-Learning\output\research-datasets\
├── 01_uji_knn.ipynb
├── 02_uji_bkt.ipynb
├── requirements.txt
├── sources.json
├── data\
│   ├── knn_user_knowledge_modeling.csv
│   └── skill_builder_data_corrected_collapsed.csv
├── results\                 ← keluaran terdahulu mungkin sudah ada
└── results_pribadi\          ← disarankan untuk hasil eksekusi Anda
```

File `.ipynb` berisi kode dan penjelasan; CSV berisi data. **Anda membuka dan menjalankan `.ipynb`.** CSV dibaca oleh kode di notebook.

Panduan ini sesuai dengan notebook yang sudah tersedia, bukan skrip kalibrasi ekspor aplikasi. Berkas `scripts/calibrate_bkt.py` dan `scripts/evaluate_bkt.py` mengharapkan skema ekspor penelitian aplikasi; jangan langsung memberikan CSV mentah ASSISTments kepada kedua skrip tersebut.

## 4. Arti kolom dataset KNN

Satu baris memuat profil belajar peserta. Lima fitur menjadi `X`; `UNS` menjadi jawaban acuan `y`.

| Kolom | Arti singkat | Peran |
|---|---|---|
| `STG` | Tingkat waktu belajar materi sasaran | Fitur |
| `SCG` | Tingkat pengulangan materi sasaran | Fitur |
| `STR` | Tingkat waktu belajar materi terkait | Fitur |
| `LPR` | Performa ujian materi terkait | Fitur |
| `PEG` | Performa ujian materi sasaran | Fitur |
| `UNS` | Kategori pengetahuan | Target |

Definisi mengikuti [metadata UCI](https://archive.ics.uci.edu/dataset/257/user+knowledge+modeling). Angka fitur pada salinan CSV berada dalam [0,1]; jangan mengartikannya langsung sebagai menit atau detik.

Notebook menyeragamkan ejaan `Very Low` dan `very_low`. Salinan lokal setelah penyeragaman mempunyai distribusi berikut:

| Target bersih | Jumlah |
|---|---:|
| `very low` | 50 |
| `low` | 129 |
| `middle` | 122 |
| `high` | 102 |
| Total | 403 |

Halaman UCI menuliskan jumlah High yang berbeda dari CSV; laporan Anda sebaiknya menggunakan hitungan berkas yang benar-benar dipakai. Empat kelas dipertahankan, tidak dipaksa menjadi tiga level aplikasi.

Pembersihan label pada notebook:

```python
frame['UNS'] = (
    frame['UNS'].str.strip().str.lower()
    .str.replace('_', ' ', regex=False)
)
```

## 5. Pengaturan dan alur eksperimen KNN

### 5.1 Pengaturan bawaan notebook

| Pengaturan | Nilai | Arti |
|---|---|---|
| Fitur | STG, SCG, STR, LPR, PEG | Informasi untuk mencari peserta yang mirip |
| Target | UNS, empat kelas | Kategori yang diprediksi |
| `n_neighbors` | Kandidat 3, 5, 7, 9, 11 | Jumlah tetangga KNN |
| `weights` | `distance` | Tetangga lebih dekat berpengaruh lebih besar |
| `metric`, `p` | `minkowski`, 2 | Setara jarak Euclidean |
| Skala | Rentang tetap [0,1] pada fitur yang tersedia | Tidak melatih scaler pada seluruh data |
| Pembagian | 80% train, 20% test, stratified | Menjaga proporsi kelas sejauh memungkinkan |
| `SEED` | 42 | Mengatur pembagian acak agar dapat diulang |
| Cross-validation | 5 fold, shuffle, seed 42 | Memilih k dari train saja |
| `scoring` | `f1_macro` | Dasar pemilihan k terbaik |
| `refit` | `True` | K terbaik dipasang kembali pada seluruh train |
| `n_jobs` | 1 | Satu proses pekerjaan grid search |

Arti pengaturan classifier mengacu pada [KNeighborsClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.KNeighborsClassifier.html); nilai eksperimen di atas berasal dari kode notebook.

**k tetangga berbeda dengan jumlah fold.** Misalnya k=7 berarti memakai tujuh tetangga, sedangkan CV 5-fold berarti membagi train menjadi lima bagian untuk validasi bergantian.

### 5.2 Urutan proses

1. Baca CSV, seragamkan label, periksa data kosong dan rentang fitur.
2. Sisihkan test; pada 403 baris, pembagian notebook menghasilkan 322 train dan 81 test.
3. Di dalam train, coba kandidat k melalui cross-validation.
4. Pilih k dengan rata-rata macro-F1 validasi tertinggi.
5. Latih ulang konfigurasi terpilih pada seluruh train.
6. Prediksi test, lalu hitung metrik dan bandingkan baseline.

Notebook menggunakan split baru dari CSV. Pembagian ini tidak diklaim sama dengan split asli pada workbook Excel.

Baseline KNN adalah `DummyClassifier(strategy='most_frequent')`: selalu memprediksi kelas terbanyak pada train. KNN sebaiknya dinilai terhadap pembanding ini pada test yang sama.

Jangan memilih k dari skor test lalu melaporkan skor yang sama sebagai evaluasi independen. Pemilihan model dan evaluasi akhir perlu dipisahkan. [Rujukan cross-validation](https://scikit-learn.org/stable/modules/cross_validation.html).

## 6. Arti kolom dataset BKT

Satu baris mewakili interaksi siswa dengan soal. Notebook membaca delapan kolom berikut, bukan seluruh 31 kolom mentah:

| Kolom | Makna | Kegunaan |
|---|---|---|
| `user_id` | ID siswa | Membentuk riwayat dan split siswa |
| `problem_id` | ID soal | Menentukan observasi pertama siswa-soal |
| `skill_id` | ID keterampilan | Menentukan KC yang dilacak |
| `skill_name` | Nama keterampilan | Menjelaskan skill dalam laporan |
| `order_id` | Urutan kronologis log | Mengurutkan observasi |
| `correct` | Benar pada percobaan pertama; 0 juga mencakup bantuan | Target 0/1 |
| `original` | Soal utama atau langkah bantuan | Memilih soal utama bernilai 1 |
| `answer_type` | Bentuk jawaban | Mengecualikan `open_response` yang selalu ditandai benar |

Definisi bersumber dari [kamus kolom ASSISTments](https://sites.google.com/site/assistmentsdata/home/2009-2010-assistment-data).

Kolom lain seperti waktu respons, jumlah hint, serta identitas kelas tersedia dalam CSV, tetapi tidak dijadikan fitur pada BKT standar notebook ini. ID siswa/soal adalah pengenal, bukan skor kemampuan.

`skill_id` dibaca sebagai teks karena versi koreksi dapat berisi gabungan seperti `1_13`. Notebook membatasi eksperimen pada skill tunggal berbentuk angka. Satu jawaban multi-skill tidak dipecah dan dinilai berulang sebagai observasi independen.

Baca file dengan konfigurasi berikut; notebook sudah menyediakannya:

```python
raw = pd.read_csv(
    path,
    encoding='latin-1',
    dtype={'skill_id': 'string'},
    usecols=COLUMNS,
    low_memory=False,
)
```

Encoding tersebut diperlukan untuk membaca byte non-UTF-8 pada salinan yang tersedia. Mengganti encoding tidak mengubah definisi jawaban.

## 7. Parameter dan alur eksperimen BKT

### 7.1 Empat parameter yang dipelajari

Parameter BKT bukan kolom CSV. Nilainya diestimasi per skill dari urutan jawaban train menggunakan pyBKT.

| Simbol | Kunci berkas hasil | Makna |
|---|---|---|
| P(L0) | `initial` | Peluang menguasai skill sebelum observasi pertama |
| P(T) | `learn` | Peluang berpindah dari belum menguasai menjadi menguasai setelah kesempatan belajar |
| P(G) | `guess` | Peluang benar ketika belum menguasai |
| P(S) | `slip` | Peluang salah ketika sudah menguasai |

Contoh interpretasi saja: jika suatu hasil fitting menghasilkan `guess=0.20`, model memperkirakan peluang benar 20% pada keadaan belum menguasai. Angka ilustrasi ini bukan hasil eksperimen Anda.

P(L) adalah estimasi penguasaan yang berubah sepanjang riwayat siswa. **P(L) berbeda dari peluang jawaban benar**. Notebook menghitung:

```text
P(benar berikutnya) = P(L) × (1 − slip) + (1 − P(L)) × guess
```

Simpan prediksi ini terlebih dahulu. Setelah jawaban diketahui, lakukan update Bayes dan transisi belajar. Semua siswa test memulai dari prior skill terlatih. Jawaban test yang sudah terjadi boleh memperbarui state siswa untuk prediksi berikutnya; parameter global tidak dilatih ulang pada test.

pyBKT digunakan untuk fitting dan pembanding perhitungan. Notebook juga memeriksa kesamaan prediksi replay dengan `model.predict`. Pemeriksaan itu memeriksa konsistensi perhitungan BKT standar, bukan seluruh sistem aplikasi. [Dokumentasi pyBKT](https://github.com/CAHLR/pyBKT).

### 7.2 Pengaturan eksperimen bawaan

| Pengaturan | Nilai | Makna |
|---|---:|---|
| `SEED` | 42 | Seed sampling, split, dan inisialisasi fitting |
| `MAX_STUDENTS` | 400 | Maksimum siswa yang disampel setelah preprocessing |
| `MAX_SKILLS` | 3 | Maksimum skill terpilih dari dukungan train |
| `NUM_FITS` | 3 | Jumlah inisialisasi fitting EM; bukan jumlah fold |
| `MIN_TRAIN_STUDENTS_PER_SKILL` | 20 | Minimum siswa train yang memiliki observasi skill |
| `MIN_TRAIN_OBSERVATIONS_PER_SKILL` | 100 | Minimum interaksi train per skill |
| Kelas jawaban train per skill | 0 dan 1 | Skill harus memiliki kedua hasil jawaban |
| Pembagian siswa | 80%/20% | Siswa train dan test tidak tumpang tindih |
| `forgets` | `False` | BKT standar tanpa transisi lupa |
| `parallel` | `False` | Perhitungan pyBKT tanpa paralelisasi |
| Bootstrap evaluasi | 200 pengambilan ulang siswa | Perkiraan interval ketidakpastian |

Nilai batas 400, tiga skill, dan minimum dukungan adalah konfigurasi demo pada notebook, bukan ketentuan universal atau hasil penentuan kebutuhan sampel penelitian.

### 7.3 Urutan proses dan penyaringan

1. Keluarkan baris dengan identitas, urutan, skill, atau target yang hilang.
2. Pilih soal utama, jawaban 0/1, skill tunggal, dan tipe jawaban yang dinilai.
3. Urutkan berdasarkan siswa dan `order_id`.
4. Pertahankan observasi paling awal per pasangan siswa-soal. Ini keputusan preprocessing untuk mengikuti aturan first-only proyek.
5. Sampel maksimum 400 siswa tanpa menggunakan nilai jawaban sebagai dasar sampling.
6. Pisahkan identitas siswa menjadi train/test.
7. Pilih skill berdasarkan dukungan **train saja**. Bawaan mengambil tiga skill dengan interaksi train terbanyak yang memenuhi syarat.
8. Fit parameter BKT pada train untuk skill terpilih.
9. Prediksi urutan test; hitung metrik dan baseline pada observasi yang sama.
10. Bootstrap siswa utuh untuk interval, bukan menganggap setiap jawaban sebagai sampel independen.

Setelah pembatasan skill, sebagian siswa yang telah disampel bisa tidak memiliki observasi relevan. Karena itu, jumlah siswa yang dievaluasi dapat lebih kecil daripada 400. Lihat `evaluated_train_students`, `evaluated_test_students`, `train_rows`, dan `test_rows` dalam laporan.

Baseline BKT menggunakan proporsi jawaban benar per skill pada train. Parameter tetap untuk tiap skill; baseline tidak memperbarui state siswa.

Jika muncul `parameter_warnings`, tinjau parameter yang berada di luar batas validasi aplikasi atau `guess + slip >= 1`. Notebook memberikan peringatan, tidak otomatis memperbaiki atau membuang hasil tersebut. Simpan peringatan dalam laporan.

## 8. Persiapan VS Code

### 8.1 Perangkat lunak

Siapkan:

- Python 3.11 atau lebih baru untuk notebook ini; fungsi checksum menggunakan `hashlib.file_digest`.
- VS Code dengan ekstensi **Python** dan **Jupyter** dari Microsoft.
- Koneksi internet untuk pemasangan paket dan unduhan bila data belum tersedia.
- Ruang penyimpanan untuk environment, dataset, serta hasil.

CPU cukup untuk kode yang disediakan. GPU tidak digunakan oleh notebook ini. Komputer lokal memerlukan waktu sesuai perangkat dan backend pyBKT; tidak ada jaminan durasinya sama dengan Colab.

### 8.2 Buka folder kerja

Di VS Code pilih **File → Open Folder**, lalu buka:

```text
D:\Kuliah\Skripsi\Adaptive-Learning\output\research-datasets
```

Buka **Terminal → New Terminal**. Perintah berikut ditujukan untuk PowerShell. Jalankan satu baris sampai selesai sebelum baris berikutnya.

Periksa versi:

```powershell
python --version
```

Jika `python` tidak dikenali tetapi Python Launcher tersedia, coba `py --version`. Pastikan interpreter yang dipakai memenuhi versi minimum. Jika perlu, pasang Python dari [python.org](https://www.python.org/downloads/).

### 8.3 Buat environment terpisah dan pasang dependensi

```powershell
cd D:\Kuliah\Skripsi\Adaptive-Learning\output\research-datasets
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt ipykernel
```

Jika memakai launcher, ganti **perintah pembuatan** dengan `py -m venv .venv`; perintah berikutnya tetap menggunakan `.venv\Scripts\python.exe`.

Environment menyimpan pustaka eksperimen tersendiri. Pemanggilan executable secara langsung di atas tidak memerlukan aktivasi `Activate.ps1`. [Penjelasan virtual environment Python](https://docs.python.org/3/library/venv.html).

Paket notebook:

| Paket | Kegunaan |
|---|---|
| pandas | Membaca dan menyiapkan tabel data |
| NumPy | Operasi numerik dan sampling |
| scikit-learn | KNN, CV, baseline, dan metrik |
| matplotlib | Grafik confusion matrix |
| pyBKT 1.4.3 | Fitting dan prediksi BKT |
| ipykernel | Menjalankan Python sebagai kernel notebook |
| JupyterLab | Alternatif antarmuka lokal; ada dalam requirements |

`requirements.txt` mengunci pyBKT ke 1.4.3, tetapi tidak mengunci semua versi pustaka lain. Simpan versi yang benar-benar Anda pakai setelah instalasi. Menyalin kode tidak menjamin angka identik jika lingkungan berbeda.

Pada Windows, pyBKT dapat menggunakan implementasi Python yang lebih lambat daripada backend terkompilasi. Lihat [petunjuk pemasangan pyBKT](https://github.com/CAHLR/pyBKT) jika ada kendala.

## 9. Menjalankan notebook di VS Code

### 9.1 Pilih kernel dan hapus tampilan keluaran lama

1. Buka [01_uji_knn.ipynb](../output/research-datasets/01_uji_knn.ipynb).
2. Klik **Select Kernel** di kanan atas.
3. Pilih **Python Environments**, lalu interpreter `.venv\Scripts\python.exe` dari folder kerja tadi. Nama menu dapat mengikuti versi ekstensi.
4. Pilih **Clear All Outputs**, lalu **Restart Kernel** untuk memulai state baru.

Jika kernel tidak ditemukan, gunakan pilihan untuk memilih interpreter lalu tunjukkan executable `.venv`. VS Code mendukung kernel Python dan eksekusi sel melalui ekstensi Jupyter. [Petunjuk resmi VS Code](https://code.visualstudio.com/docs/datascience/jupyter-notebooks).

### 9.2 Siapkan folder hasil pribadi

Pada sel kode yang memuat `SEED`, `DATA`, dan `RESULTS`, ganti:

```python
RESULTS = Path('results')
```

menjadi:

```python
RESULTS = Path('results_pribadi')
```

Lakukan pada masing-masing notebook sebelum menjalankannya. Folder dibuat oleh kode. Dengan demikian, berkas hasil Anda terpisah dari folder hasil terdahulu. Menjalankan ulang dengan nama folder sama akan menimpa berkas hasil bernama sama.

### 9.3 Urutan eksekusi KNN

Jalankan sel dengan tombol ▶ dari atas ke bawah:

| Tahap | Yang Anda lihat |
|---|---|
| Instalasi paket | Dependensi dipasang jika diperlukan |
| Import dan konfigurasi | Seed, folder, dan fungsi unduh disiapkan |
| Pembacaan data | Ukuran tabel, label mentah, contoh baris, distribusi kelas |
| Split dan CV | Ukuran train/test, kandidat k dan skor validasinya |
| Evaluasi | Accuracy, macro-F1, laporan precision/recall/F1 per kelas, confusion matrix |

Jika dependensi sudah dipasang melalui terminal, sel `%pip install` boleh dilewati agar paket tidak diperbarui lagi; mulai dari sel import. Pada lingkungan baru, jalankan instalasi dahulu. Jika diminta restart setelah instalasi, restart kernel lalu mulai lagi dari import.

Kode bertanda `[*]` sedang berjalan. Tunggu selesai sebelum menjalankan tahap berikutnya. `Run All` juga tersedia setelah kernel dan konfigurasi siap.

### 9.4 Urutan eksekusi BKT

Buka [02_uji_bkt.ipynb](../output/research-datasets/02_uji_bkt.ipynb), pilih kernel yang sama, hapus keluaran lama, restart, dan atur folder hasil.

| Tahap | Yang Anda lihat |
|---|---|
| Instalasi dan pemeriksaan lingkungan BKT | Versi Python, NumPy, pandas, scikit-learn, matplotlib, pyBKT, dan status impor |
| Kompatibilitas log-likelihood | Ekstraksi `.item()` untuk nilai tunggal E-step pada pyBKT 1.4.3 |
| Import dan konfigurasi | Folder dan seed |
| Pembacaan data | Jumlah baris mentah, siswa, contoh interaksi |
| Preprocessing dan split | Audit baris/siswa, daftar skill terpilih, dukungan train |
| Fitting | Tabel `initial`, `learn`, `guess`, `slip` per skill |
| Replay prediksi | Prediksi test dan pemeriksaan kesamaan dengan pyBKT |
| Evaluasi | AUC, RMSE, log loss, baseline, hasil per skill, interval bootstrap |

Untuk pertama kali, pertahankan konfigurasi demo. Fitting merupakan tahap yang dapat memakan waktu lebih lama. Tidak perlu menjalankan website Next.js, PostgreSQL, atau `npm run dev` untuk eksperimen notebook ini.

### 9.5 Periksa lokasi kerja jika data atau hasil sulit ditemukan

Anda dapat menambahkan sel kecil untuk dijalankan sendiri:

```python
from pathlib import Path
print(Path.cwd())
```

Folder `data` dan folder hasil bersifat relatif terhadap lokasi tersebut. Jika tidak sesuai, tambahkan sel sebelum import/konfigurasi utama:

```python
import os
os.chdir(r'D:\Kuliah\Skripsi\Adaptive-Learning\output\research-datasets')
```

Lalu restart dan jalankan berurutan dari sel pengaturan lokasi tersebut.

### 9.6 Simpan

Tekan **Ctrl+S** setelah selesai. Simpan notebook beserta output dan seluruh `results_pribadi`. Ambil gambar confusion matrix dari berkas PNG yang dihasilkan, bukan hanya tangkapan layar terminal.

## 10. Menjalankan di Google Colab

1. Buka [Google Colab](https://colab.research.google.com/).
2. Pilih **File → Upload notebook**, lalu unggah salah satu `.ipynb`.
3. Hubungkan runtime CPU. GPU tidak diperlukan untuk implementasi ini.
4. Hapus keluaran terdahulu; mulai sesi dengan state baru.
5. Atur `RESULTS = Path('results_pribadi')` bila ingin nama keluaran konsisten.
6. Jalankan sel instalasi, kemudian sel berikutnya secara berurutan.
7. Biarkan notebook mengunduh CSV otomatis. Folder `data` di laptop tidak otomatis tersedia di runtime Colab.
8. Jika unduhan otomatis gagal, unduh manual lewat tautan pada Bagian 2, buat folder `data` di panel Files Colab, lalu unggah dengan nama yang tepat.
9. Simpan/download notebook dan hasil sebelum mengakhiri sesi; penyimpanan runtime tidak boleh dianggap sebagai arsip permanen.

Untuk mengunduh seluruh hasil, Anda bisa menambahkan dan menjalankan sel berikut sendiri setelah evaluasi selesai:

```python
import shutil
from google.colab import files

archive = shutil.make_archive('hasil_pribadi', 'zip', root_dir=str(RESULTS))
files.download(archive)
```

Sel ini khusus Colab. Di VS Code, folder hasil langsung berada di komputer Anda. Kode model dan dataset yang sama dapat memberi hasil sama atau sangat mendekati; simpan versi, seed, serta konfigurasi untuk membandingkan kedua lingkungan.

### 10.1 Memulihkan konflik NumPy pada runtime Colab

Jika pesan instalasi menyebut paket membutuhkan `numpy>=2` tetapi yang terpasang `numpy 1.26.4`, environment memiliki persyaratan paket yang bertentangan. Pada Python 3.13, NumPy 1.26.4 juga berada di luar rentang dukungan Python 3.9–3.12 pada rilis tersebut. [Catatan rilis NumPy](https://numpy.org/doc/stable/release/1.26.4-notes.html).

Lakukan langkah berikut untuk memulihkan sesi yang sudah mengalami downgrade:

1. Simpan notebook dan unduh hasil yang masih dibutuhkan dari penyimpanan sementara.
2. Hapus sel tambahan yang memasang `numpy<2.0.0` dan memanggil `os.kill`.
3. Pilih **Runtime → Disconnect and delete runtime**, lalu hubungkan kembali. Tindakan ini mengembalikan paket bawaan serta menghapus file sementara runtime. [Penjelasan Google Colab](https://research.google.com/colaboratory/faq.html).
4. Buka notebook BKT yang diperbarui. Jalankan sel instalasinya:

```python
%pip install -q --only-binary=pyBKT "pyBKT==1.4.3" pandas scikit-learn matplotlib
```

5. Setelah instalasi selesai, pilih **Runtime → Restart session** melalui menu.
6. Mulai dari sel **Pemeriksaan lingkungan sebelum membaca data**. Sel tersebut mencetak versi dan mengimpor pustaka sebelum Anda melanjutkan ke data serta fitting.

Restart session memuat ulang paket yang sudah terpasang. Disconnect and delete runtime menyediakan pemulihan environment yang telah berubah akibat pemasangan paket. Pilih sesuai tahap di atas.

Opsi `--only-binary=pyBKT` memilih wheel pyBKT 1.4.3 yang disediakan penerbit. Paket NumPy mengikuti persyaratan environment. Metadata rilis pyBKT 1.4.3 mencantumkan NumPy sebagai dependensi tanpa batas `numpy<2`. [Rilis pyBKT](https://pypi.org/project/pyBKT/1.4.3/).

Jika pemeriksaan impor atau fitting kemudian gagal, simpan traceback lengkap beserta versi yang dicetak. Untuk traceback pada baris log-likelihood EM, gunakan penyesuaian yang dijelaskan pada Bagian 10.2.

### 10.2 Error log-likelihood saat fitting dengan NumPy 2.4+

Traceback yang memuat `TypeError: only 0-dimensional arrays can be converted to Python scalars`, kemudian `ValueError: setting an array element with a sequence`, pada baris `log_likelihoods[i][0] = result['total_loglike']` mengarah pada konversi skalar internal pyBKT. Implementasi Python pyBKT 1.4.3 menghasilkan `total_loglike` dengan bentuk `(1, 1)`, sedangkan tempat penyimpanannya membutuhkan skalar.

NumPy 2.4 menyelesaikan masa deprekasi konversi array berdimensi lebih dari nol ke skalar. Rilis tersebut meminta pengambilan elemen secara eksplisit. [Catatan rilis NumPy](https://numpy.org/doc/stable/release/2.4.0-notes.html#raise-typeerror-on-attempt-to-convert-array-with-ndim-0-to-scalar).

Notebook BKT menyediakan sel **Kompatibilitas log-likelihood pyBKT dengan NumPy 2.4+** setelah pemeriksaan lingkungan. Sel itu menyesuaikan keluaran `EM_fit.run` menjadi skalar melalui `np.asarray(result['total_loglike']).item()` selama sesi notebook. Catat penyesuaian dependensi ini dalam dokumentasi eksperimen.

Jika data train sudah tersedia di sesi saat error terjadi, Anda dapat menyalin dan menjalankan sel kompatibilitas tersebut, kemudian menjalankan kembali sel fitting yang gagal. Setelah restart kernel, jalankan sel kompatibilitas lagi sebelum fitting.

## 11. Membaca metrik dan berkas hasil

### 11.1 KNN

| Metrik | Makna | Arah |
|---|---|---|
| Accuracy | Proporsi seluruh prediksi yang benar | Lebih tinggi |
| Precision per kelas | Dari prediksi suatu kelas, berapa yang benar | Lebih tinggi |
| Recall per kelas | Dari anggota suatu kelas, berapa yang ditemukan | Lebih tinggi |
| F1 per kelas | Gabungan harmonik precision dan recall | Lebih tinggi |
| Macro-F1 | Rata-rata F1 dengan bobot sama untuk tiap kelas | Lebih tinggi |
| Confusion matrix | Hitungan label aktual versus prediksi | Periksa pola kesalahan |

Rentang metrik di atas selain hitungan matrix adalah 0–1. Nilai 0,80 setara 80%. Precision dan F1 adalah dua ukuran berbeda. Precision/recall/F1 per kelas terdapat pada classification report, sedangkan tabel ringkas menampilkan accuracy dan macro-F1.

### 11.2 BKT

| Metrik | Makna | Arah |
|---|---|---|
| ROC-AUC | Kemampuan mengurutkan peluang benar dibanding salah | Lebih tinggi |
| RMSE | Besarnya kesalahan probabilitas terhadap hasil 0/1 | Lebih rendah |
| Log loss | Kesalahan probabilitas; prediksi yakin yang keliru mendapat penalti besar | Lebih rendah |

AUC sekitar 0,5 menunjukkan daya pemeringkatan sekitar acak. AUC membutuhkan kedua kelas jawaban; `None`/kosong pada suatu skill bisa berarti test skill itu hanya berisi satu kelas. AUC bukan persentase jawaban benar. Rujukan definisi metrik: [scikit-learn model evaluation](https://scikit-learn.org/stable/modules/model_evaluation.html).

Untuk setiap model, lihat pembanding pada data uji yang sama. Jangan membandingkan angka accuracy KNN dengan AUC BKT untuk menentukan algoritma mana lebih baik; tugasnya berbeda. Tidak ada satu ambang angka yang otomatis membuktikan efektivitas aplikasi.

Interval bootstrap BKT mengambil siswa utuh sebanyak 200 pengambilan ulang. `delta = BKT − baseline`: arah yang diharapkan positif untuk AUC dan negatif untuk RMSE/log loss. Interval tersebut bersyarat pada model, split, dan skill yang dipilih; variasi fitting antar-split belum tercakup.

### 11.3 Berkas keluaran

Jika memakai saran nama folder, keluaran berikut berada di `results_pribadi`:

| Berkas | Isi |
|---|---|
| `knn_cross_validation.csv` | Skor validasi setiap kandidat k |
| `knn_split.csv` | Indeks baris dan bagian train/test |
| `knn_metrics.csv` | Accuracy dan macro-F1 model serta baseline |
| `knn_classification_report.csv` | Precision, recall, F1, dan dukungan kelas |
| `knn_confusion_matrix.png` | Grafik kesalahan klasifikasi |
| `knn_predictions.csv` | Label aktual dan prediksi setiap baris test |
| `knn_report.json` | Konfigurasi, checksum data, k terpilih, versi pustaka, metrik |
| `bkt_student_split.csv` | ID siswa sampel beserta bagian train/test |
| `bkt_parameters_benchmark.json` | Empat parameter hasil fitting tiap skill |
| `bkt_heldout_predictions.csv` | Jawaban aktual, probabilitas BKT, dan baseline pada test |
| `bkt_metrics.csv` | AUC, RMSE, log loss model serta baseline |
| `bkt_metrics_per_skill.csv` | Metrik dan dukungan setiap skill |
| `bkt_bootstrap_intervals.csv` | Interval BKT dan selisih terhadap baseline |
| `bkt_report.json` | Audit data, konfigurasi, peringatan, versi, dan metrik |

Notebook juga menulis `knn_labels_bersih.csv`, `bkt_demo_train.csv`, dan `bkt_demo_test.csv` ke folder `data`. Nama `bkt_demo_*` tetap digunakan kode meskipun pembatasan sampel diubah.

Untuk membaca CSV di Excel, gunakan impor **Data → From Text/CSV**, delimiter koma, serta encoding yang sesuai. File asli ASSISTments memakai pengaturan baca Latin-1 pada notebook; hasil CSV baru ditulis oleh pandas dengan UTF-8. Jangan menyimpan ulang data mentah dari Excel lalu tanpa catatan mengganti berkas sumber.

## 12. Memperluas eksperimen BKT

Untuk seluruh siswa dan seluruh skill tunggal yang memenuhi minimum dukungan **train**, ubah:

```python
MAX_STUDENTS = None
MAX_SKILLS = None
```

Perubahan dilakukan sebelum preprocessing/fitting. Pilih nama folder hasil baru, restart kernel, lalu jalankan ulang dari awal. Contoh nama folder: `results_bkt_cakupan_luas`.

Mode ini tetap mengeluarkan baris yang tidak memenuhi preprocessing; tidak berarti semua 346.860 baris mentah pasti dievaluasi. Minimum 20 siswa dan 100 observasi train per skill tetap berlaku kecuali Anda menetapkan protokol lain.

Tetapkan cakupan, jumlah inisialisasi, dan kriteria sebelum melihat test. Jika memilih model atau konfigurasi lebih lanjut, gunakan validasi di dalam train. Memilih konfigurasi dari skor test berulang dapat membuat laporan terlalu optimistis.

## 13. Menjaga eksperimen dapat diulang

Catat dataset dan rilisnya, SHA-256, tanggal eksekusi, versi Python/paket, fitur, aturan preprocessing, seed, split, parameter, serta cakupan siswa/skill.

Setelah instalasi di lokal, simpan versi paket lewat terminal:

```powershell
.\.venv\Scripts\python.exe -m pip freeze | Set-Content -Encoding utf8 requirements-lokal-terkunci.txt
```

Jalankan setelah instalasi selesai. Simpan file ini bersama hasil; jangan menimpa `requirements.txt` paket tanpa alasan. Perangkat lain dapat mencoba membuat environment baru menggunakan file versi terkunci, dengan tetap mempertimbangkan kompatibilitas OS dan Python.

Seed mengurangi variasi acak. Seed tidak menjamin kesamaan angka persis antar-versi pustaka, backend, atau sistem operasi. Jangan mengubah seed berulang untuk mencari hasil paling tinggi.

## 14. Mengatasi kendala

| Kendala | Langkah pemeriksaan |
|---|---|
| `python` tidak dikenali | Periksa pemasangan/PATH atau gunakan Python Launcher `py` |
| Kernel tidak tersedia | Pasang ipykernel ke `.venv`; pilih executable environment yang benar |
| `No module named ...` | Pastikan paket dipasang pada Python yang dipakai kernel, bukan interpreter lain |
| `hashlib` tidak punya `file_digest` | Pilih kernel Python 3.11+ |
| `%pip` dianggap sintaks salah | Buka file sebagai notebook dengan kernel Jupyter; jangan menjalankannya sebagai skrip `.py` biasa |
| `UnicodeDecodeError` saat membaca BKT | Gunakan `encoding='latin-1'` seperti notebook |
| Paket meminta NumPy 2.x setelah downgrade ke 1.26.4 | Pulihkan runtime Colab mengikuti Bagian 10.1, kemudian jalankan pemeriksaan impor notebook BKT |
| `only 0-dimensional arrays...` pada log-likelihood EM | Jalankan sel kompatibilitas skalar pada notebook yang diperbarui, kemudian ulangi fitting, lihat Bagian 10.2 |
| CSV tidak terbaca atau isinya HTML | Periksa unduhan Drive dan nama berkas; unduh CSV dari tautan rilis resmi |
| Notebook mengunduh lagi padahal file ada | Periksa `Path.cwd()`, nama berkas, folder `data`, dan ekstensi ganda `.csv.csv` |
| Tidak ada skill memenuhi syarat | Periksa ukuran sampel dan audit train; jangan menurunkan syarat hanya demi skor lebih tinggi |
| Fitting BKT terasa lama | Mulai dengan demo 400 siswa/3 skill; tunggu sel selesai atau interrupt jika ingin mengubah konfigurasi lalu restart |
| Ada `parameter_warnings` | Periksa nilai parameter; jangan langsung mengimpor ke aplikasi atau menyembunyikan peringatan |
| Hasil berubah antar-run | Periksa seed, versi, konfigurasi, data, dan apakah state kernel dimulai ulang |
| Hasil terlihat sebelum Anda menjalankan | Hapus keluaran tersimpan, restart kernel, dan gunakan folder hasil pribadi |
| File hasil tidak ditemukan | Lihat lokasi absolut `RESULTS.resolve()` yang dicetak notebook |
| Perintah instalasi Windows gagal | Simpan pesan error lengkap dan periksa dokumentasi pyBKT/kompatibilitas interpreter; jangan mengganti algoritma diam-diam |

Jika ada error, catat nama notebook, tahap yang gagal, traceback lengkap, dan interpreter yang dipakai. Informasi itu lebih berguna daripada hanya menyebut "tidak bisa running".

## 15. Mencatat hasil dan menjelaskan kepada dosen

Isi tabel ini dari eksekusi Anda:

| Yang dicatat | Isian Anda |
|---|---|
| Tanggal dan tempat menjalankan | ... |
| Dataset, rilis, dan checksum | ... |
| Python dan versi pustaka | ... |
| Preprocessing | ... |
| Jumlah train/test setelah preprocessing | ... |
| Seed dan aturan split | ... |
| KNN: kandidat k dan k terpilih | ... |
| KNN: accuracy, macro-F1, per kelas | ... |
| KNN: baseline | ... |
| BKT: siswa, skill, interaksi yang dievaluasi | ... |
| BKT: parameter per skill dan peringatan | ... |
| BKT: AUC, RMSE, log loss | ... |
| BKT: baseline dan interval | ... |
| Kesimpulan dan batas data | ... |

Contoh penjelasan tujuan:

> Pengujian awal dilakukan pada dataset publik untuk mengevaluasi kemampuan prediksi weighted KNN dan BKT standar serta menyiapkan prosedur evaluasi. Parameter dipilih atau diestimasi menggunakan data latih. KNN dinilai dengan accuracy, precision, recall, dan F1-score; BKT dengan AUC dan RMSE, disertai log loss. Hasil berlaku untuk dataset serta konfigurasi eksperimen yang dilaporkan. Evaluasi aplikasi pada mahasiswa pemrograman web dilakukan terpisah dengan data yang sesuai.

Dalam laporan, jelaskan bahwa notebook menggunakan pustaka eksperimen, sementara aplikasi memiliki implementasi TypeScript. KNN publik memiliki empat kelas, aplikasi tiga kelas; BKT publik menggunakan prior per skill, aplikasi menginisialisasi berdasarkan KNN. Pengujian ini juga tidak menguji aturan rekomendasi BN atau membuktikan peningkatan hasil belajar.

Sebelum menggunakan data mahasiswa, siapkan label ahli/rubrik untuk delapan fitur KNN dan log latihan per KC yang sesuai dengan aturan first-attempt/hint aplikasi. Kesetaraan implementasi dan validitas instrumen perlu diperiksa sebagai pekerjaan tersendiri. Besarnya sampel final mengikuti desain penelitian bersama pembimbing, bukan mengikuti ukuran demo.

## 16. Rujukan

- [UCI User Knowledge Modeling](https://archive.ics.uci.edu/dataset/257/user+knowledge+modeling), DOI dataset [10.24432/C5231X](https://doi.org/10.24432/C5231X).
- [ASSISTments Skill Builder: rilis dan koreksi](https://sites.google.com/site/assistmentsdata/home/2009-2010-assistment-data/skill-builder-data-2009-2010).
- [ASSISTments: definisi kolom](https://sites.google.com/site/assistmentsdata/home/2009-2010-assistment-data).
- [pyBKT: dokumentasi dan rujukan penelitian](https://github.com/CAHLR/pyBKT).
- [scikit-learn: KNeighborsClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.KNeighborsClassifier.html).
- [scikit-learn: cross-validation](https://scikit-learn.org/stable/modules/cross_validation.html).
- [scikit-learn: metrik evaluasi](https://scikit-learn.org/stable/modules/model_evaluation.html).
- [VS Code: Jupyter Notebooks](https://code.visualstudio.com/docs/datascience/jupyter-notebooks).
- [Python: virtual environments](https://docs.python.org/3/library/venv.html).

Nilai konfigurasi, nama output, dan urutan langkah dalam panduan ini dicocokkan dengan isi `01_uji_knn.ipynb` dan `02_uji_bkt.ipynb` yang tersedia di proyek pada tanggal dokumentasi.
