import type { HtmlTaskContract } from "./html-rubrics";

// Jobsheet 01 section 1.2 and the mobile document skeleton in the HTML cheatsheet.
// The same learning goal is tested with progressively less scaffolding.
type DocumentTask = {
  title: string;
  difficulty: 0.3 | 0.5 | 0.7;
  prompt: string;
  tab: string;
  text: string[];
  freeText?: boolean;
  viewport?: boolean;
  description?: string;
  starter: string;
  hints: [string, string];
};

const tasks: DocumentTask[] = [
  {
    title: "Beranda perpustakaan",
    difficulty: 0.3,
    prompt: "Beranda belum memiliki judul tab. Lengkapi bagian <head> pada kerangka yang tersedia.",
    tab: "SIMPUS-Mini | Beranda",
    text: ["Selamat datang di perpustakaan."],
    freeText: true,
    starter: `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <!-- Tambahkan judul tab di sini. -->
  </head>
  <body>
    <p>Selamat datang di perpustakaan.</p>
  </body>
</html>`,
    hints: ["Judul tab dan teks sambutan berada di bagian dokumen yang berbeda.", "Tambahkan satu pasang <title> dan </title> setelah deklarasi charset."],
  },
  {
    title: "Bahasa dan karakter pada katalog",
    difficulty: 0.3,
    prompt: "Halaman katalog memakai bahasa Indonesia dan memuat aksen pada nama buku. Perbaiki bahasa dokumen dan pengodean karakter.",
    tab: "SIMPUS-Mini | Katalog Buku",
    text: ["Koleksi baru", "Café di Ujung Jalan"],
    starter: `<!doctype html>
<html lang="en">
  <head>
    <title>SIMPUS-Mini | Katalog Buku</title>
  </head>
  <body>
    <h1>Koleksi baru</h1>
    <p>Café di Ujung Jalan</p>
  </body>
</html>`,
    hints: ["Bahasa dokumen dan cara membaca karakter diatur secara terpisah.", "Ganti nilai lang pada <html> dan tambahkan <meta charset=\"utf-8\"> di awal <head>."],
  },
  {
    title: "Judul tab dan petunjuk pendaftaran",
    difficulty: 0.3,
    prompt: "Judul tab dan petunjuk pendaftaran anggota tertukar tempat. Pindahkan keduanya ke bagian dokumen yang tepat.",
    tab: "SIMPUS-Mini | Pendaftaran Anggota",
    text: ["Bawa kartu mahasiswa saat mendaftar."],
    starter: `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <p>Bawa kartu mahasiswa saat mendaftar.</p>
  </head>
  <body>
    <title>SIMPUS-Mini | Pendaftaran Anggota</title>
  </body>
</html>`,
    hints: ["Bandingkan teks yang harus muncul di tab dengan teks yang dibaca pengunjung.", "Pindahkan <title> ke <head> dan paragraf ke <body>."],
  },
  {
    title: "Halaman jam layanan",
    difficulty: 0.5,
    prompt: "Ubah potongan jadwal berikut menjadi satu dokumen HTML yang dapat dibuka langsung sebagai halaman jam layanan.",
    tab: "Jam Layanan | Perpustakaan Kampus",
    text: ["Jam layanan", "Senin–Jumat pukul 08.00–16.00."],
    starter: `<h1>Jam layanan</h1>
<p>Senin–Jumat pukul 08.00–16.00.</p>`,
    hints: ["Pisahkan keterangan dokumen dan jadwal yang dilihat pengunjung.", "Tulis doctype dan elemen html. Tambahkan head berisi charset dan title, lalu bungkus jadwal dengan body."],
  },
  {
    title: "Deskripsi panduan peminjaman",
    difficulty: 0.5,
    prompt: "Halaman panduan masih memakai judul beranda. Sesuaikan judul tab dan tambahkan ringkasan halaman sebagai metadata.",
    tab: "Panduan Peminjaman | SIMPUS-Mini",
    text: ["Panduan peminjaman", "Tunjukkan kartu anggota kepada petugas."],
    description: "Cara meminjam buku di perpustakaan kampus.",
    starter: `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <title>Beranda</title>
  </head>
  <body>
    <h1>Panduan peminjaman</h1>
    <p>Tunjukkan kartu anggota kepada petugas.</p>
  </body>
</html>`,
    hints: ["Pengunjung membaca petunjuk di body. Ringkasan untuk mesin pencari masuk ke head.", "Gunakan satu <meta name=\"description\" content=\"…\"> dan ganti isi title yang lama."],
  },
  {
    title: "Katalog untuk layar ponsel",
    difficulty: 0.5,
    prompt: "Lebar katalog terkunci pada 980 piksel. Perbaiki pengaturan layar agar mengikuti lebar perangkat dan benahi posisi metadata.",
    tab: "Buku Terbaru | SIMPUS-Mini",
    text: ["Buku terbaru", "Dasar Pemrograman Web"],
    viewport: true,
    starter: `<!doctype html>
<html lang="id">
  <head>
    <title>Buku Terbaru | SIMPUS-Mini</title>
  </head>
  <body>
    <meta charset="utf-8">
    <meta name="viewport" content="width=980">
    <h1>Buku terbaru</h1>
    <p>Dasar Pemrograman Web</p>
  </body>
</html>`,
    hints: ["Pengaturan layar dan karakter harus sudah tersedia sebelum konten halaman.", "Pindahkan kedua meta ke head. Ganti lebar tetap dan tambahkan initial-scale pada viewport yang sama."],
  },
  {
    title: "Gabungkan dua pengumuman",
    difficulty: 0.7,
    prompt: "Dua halaman pengumuman tergabung dalam satu berkas. Susun ulang menjadi satu dokumen untuk ponsel dengan kedua pengumuman di dalamnya.",
    tab: "Pengumuman | Perpustakaan Kampus",
    text: ["Ruang baca tutup hari Sabtu.", "Pengembalian buku tetap dilayani."],
    viewport: true,
    starter: `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <title>Ruang Baca</title>
  </head>
  <body><p>Ruang baca tutup hari Sabtu.</p></body>
</html>
<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Pengembalian</title>
  </head>
  <body><p>Pengembalian buku tetap dilayani.</p></body>
</html>`,
    hints: ["Kedua paragraf dapat berbagi satu kerangka dan satu judul tab.", "Satukan isi kedua body. Sisakan satu doctype, satu pasangan html/head/body dan satu meta untuk setiap fungsi."],
  },
  {
    title: "Perbaiki halaman kontak",
    difficulty: 0.7,
    prompt: "Setelah pemindahan situs, halaman kontak mewarisi judul, bahasa dan pengaturan layar yang salah. Perbaiki dokumen dan tempatkan informasi kontak di dalam halaman.",
    tab: "Kontak | Perpustakaan Kampus",
    text: ["Hubungi perpustakaan", "Email layanan@perpustakaan.example"],
    description: "Alamat email layanan perpustakaan kampus.",
    viewport: true,
    starter: `<html lang="en">
  <head>
    <meta charset="iso-8859-1">
    <meta name="viewport" content="width=1024">
    <title>Untitled</title>
  </head>
  <body>
    <meta name="description" content="Beranda">
    <h1>Hubungi perpustakaan</h1>
  </body>
  <p>Email layanan@perpustakaan.example</p>
</html>`,
    hints: ["Periksa juga baris pertama dan teks setelah tag penutup body. Browser bisa memperbaiki tampilan secara otomatis.", "Pulihkan doctype dan bahasa. Satukan metadata yang sudah diperbaiki di head. Pindahkan alamat email sebelum </body>."],
  },
  {
    title: "Buat halaman koleksi digital",
    difficulty: 0.7,
    prompt: "Buat halaman koleksi digital dari awal. Halaman akan dibuka di komputer maupun ponsel dan perlu memiliki ringkasan untuk mesin pencari.",
    tab: "Koleksi Digital | Perpustakaan Kampus",
    text: ["Koleksi digital", "Baca jurnal dan buku elektronik dari rumah."],
    description: "Akses jurnal dan buku elektronik untuk mahasiswa.",
    viewport: true,
    starter: "",
    hints: ["Mulai dari kerangka dokumen, lalu pisahkan informasi tab dari isi yang dibaca pengunjung.", "Periksa tiga meta di head untuk charset, viewport dan description. Setelah title dan penutup head, tulis kedua teks di body."],
  },
];

const code = (html: string) => ({ html, css: "", js: "" });
function createTask(t: DocumentTask): HtmlTaskContract {
  const lines = [
    'Awali dengan <!doctype html>. Tulis satu <html lang="id">, satu <head> lalu satu <body>, lengkap dengan tag penutup.',
    `Di <head>, gunakan <meta charset="utf-8"> dan satu <title> berisi “${t.tab}”.`,
  ];
  const head = ['<meta charset="utf-8">'];
  const tests: [string, string][] = [
    ["Kerangka eksplisit dan lengkap", "sourceFacts.html.h01.structure"],
    ["Bahasa Indonesia dan UTF-8 di head", "sourceFacts.html.h01.language && sourceFacts.html.h01.encoding"],
    ["Satu judul tab yang sesuai di head", `sourceFacts.html.h01.title===${JSON.stringify(t.tab)}`],
  ];
  if (t.viewport) {
    lines.push('Di <head>, gunakan satu meta name="viewport" dengan content="width=device-width, initial-scale=1".');
    head.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
    tests.push(["Viewport mengikuti lebar perangkat dengan skala awal 1", "sourceFacts.html.h01.viewport"]);
  }
  if (t.description) {
    lines.push(`Di <head>, gunakan satu meta name="description" dengan content="${t.description}".`);
    head.push(`<meta name="description" content="${t.description}">`);
    tests.push(["Ringkasan halaman sesuai di head", `sourceFacts.html.h01.description===${JSON.stringify(t.description)}`]);
  }
  const requiredText = t.freeText ? [] : t.text;
  lines.push(t.freeText ? "Di <body>, tampilkan teks sambutan. Isinya bebas." :
    `Tampilkan ${requiredText.map(s => `“${s}”`).join(" dan ")} di dalam <body>. Pilihan tag untuk teks bebas.`);
  tests.push(["Teks halaman berada di dalam body", `sourceFacts.html.h01.content && ${JSON.stringify(requiredText)}.every(s=>sourceFacts.html.h01.bodyText.includes(s))`]);
  tests.push(["HTML tanpa JavaScript", "sourceFacts.js.statements===0 && !sourceFacts.js.syntaxError && sourceFacts.html.h01.scriptFree"]);
  const body = t.text.map((s,i) => i===0 && t.text.length>1 && !s.endsWith(".") ? `<h1>${s}</h1>` : `<p>${s}</p>`);
  const solution = ["<!doctype html>", '<html lang="id">', "  <head>", ...head.map(s=>"    "+s),
    `    <title>${t.tab}</title>`, "  </head>", "  <body>", ...body.map(s=>"    "+s), "  </body>", "</html>"].join("\n");
  return {
    kc_id:"H01", kind:"document", title:t.title, difficulty:t.difficulty, hints:t.hints,
    instructions:[t.prompt, ...lines.map((line,i)=>`${i+1}. ${line}`),
      "Gunakan HTML tanpa JavaScript. Jangan ulangi atribut atau metadata yang sama. Kutip nilai atribut, pisahkan baris tag pembuka dan gunakan indentasi konsisten."].join("\n"),
    expected:{title:t.tab, requiredText, viewport:t.viewport, description:t.description},
    starter_code:code(t.starter), solution:code(solution), tests,
  };
}

export const h01Tasks: Record<string,HtmlTaskContract> = Object.fromEntries(
  tasks.map((t,i) => [`simpus-h01-${i+1}-v3`, createTask(t)])
);
