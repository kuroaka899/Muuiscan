## UI Baru (merah-hitam)
Bagian ini menggantikan catatan lama di bawah soal tampilan, navigasi, banner, dan Template Viral.
- Halaman: `#home`, `#tools`, `#tools/<Kategori>`, `#cek`, `#activity`, `#developer` (`js/app.js`, `css/muui.css`).
- Banner tunggal `assets/banner-muui.webp`. Banner video dihapus.
- Template Viral dihapus (`viral.js`, `vedit.js`, `api/tpl.js` beserta CSS-nya). Slotnya di beranda dipakai Cek Mole.
- Halaman Developer (Muui & Jelan): teks di `index.html` bagian `v-developer`, foto di `assets/dev-*.webp`, warna di `.dev` / `.dev-jelan`.
- Lagu developer: `assets/lagu/muui.mp3` & `jelan.mp3`, pemutarnya `js/lagu.js`. Kalau lagunya diganti, cukup hitung ulang `DATA` (panjang dan nada); gelombangnya digambar otomatis dari situ. Foto developer sengaja diam, yang ikut musik cuma peri, pita cahaya, gelombang, piringan, dan sinar tombol.
- Peri terbang: `js/peri.js`, dipakai di gerbang, latar web (`#periLatar`), dan kartu developer. Warna tiap peri ada di `PALET`.
- Gerbang masuk: tampilan di `css/gate.css`, teks (`TEKS`) dan urutan bukanya di `js/gate.js`, gambarnya di `assets/gerbang/*.svg`. Domain tidak ditampilkan lagi.
- Judul gerbang berganti huruf demi huruf pakai torph (`js/pustaka/torph.js`, lisensi MIT, disimpan lokal). Font judulnya Grenze Gotisch (`assets/fonts`, lisensi OFL).
- Tiga studio AI tampil di kategori AI Image.
- Ukuran ringkas: semua ukuran UI (kartu, teks, form) diatur di `css/muui.css`. Kelas milik UI baru diawali `mu-` supaya tidak bentrok dengan kartu hasil cek akun.

# MuuiScan

```
index.html        halaman utama
css/              base (warna, latar), layout, components, animations
js/               main (alur), render (hasil), api, history (riwayat), share (tautan + gambar), utils
assets/           logo.svg, banner.mp4
api/cek.js        fungsi serverless Vercel (ambil data dari server sumber)
api/verifikasi.js cek token Cloudflare Turnstile ("bukan bot"), beri sesi 30 menit
js/gate.js        layar verifikasi yang muncul setiap web dibuka
js/anime.js        wajah anime (assets/wajah) per tier + aura gacor + kata-kata di gambar simpan
js/stat.js        rank tertinggi, WR rank, WR per mode, MVP menang/kalah untuk gambar
```

Deploy: push ke Vercel seperti biasa, tanpa build.
Lokal: JS-nya modul, jadi harus lewat server (bukan buka file langsung), mis. `vercel dev` atau `npx serve`.
Palet: maroon, pink, putih. Ubah di `css/base.css` (`:root`).

Turnstile: site key ada di `js/gate.js`. Secret key sebaiknya diisi di Vercel > Settings > Environment Variables dengan nama `TURNSTILE_SECRET` (cadangan ada di `api/_turnstile.js`). Domain web wajib ada di daftar Hostname widget Turnstile.

Anime di gambar simpan: WR < 50 = badut, sultan + WR > 65 = badas, selain itu culun. Sultan = skin >= 100, atau estimasi diamond >= 30.000, atau estimasi rupiah >= 5 juta. Ambang ada di `BATAS` (js/anime.js). Cewek/cowok ditebak dari nama (daftar nama di js/anime.js); kalau tidak ketebak, karakternya campur.

### Aturan animasi
- Yang boleh digerakkan terus-menerus cuma `transform` dan `opacity`. Jangan animasikan `width`, `box-shadow`, `background-position`, atau `backdrop-filter`.
- `js/pegas.js`: gerakan pegas lewat Web Animations API. `js/sheet.js`: semua panel (tool, studio AI, Pap, pemilih daftar, menu samping), termasuk tarik-tutup, tombol back HP, Escape, dan fokus keyboard. Panel baru cukup `buatSheet(panel, latar, buang).buka()`.
- Latar (`.fx`): cahaya dan pita digambar sekali, bara api murni CSS. Berhenti sendiri selama ada panel terbuka.
- Gaya `:hover` dibungkus `@media(hover:hover)` supaya tidak nyangkut di HP.

## Karakter anime + kata-kata (V30)

- Potret: 16 ilustrasi anime di `assets/avatars` (8 cowok, 8 cewek). Dipilih sesuai gender nama dan tier WR (badut/bot dapat ekspresi konyol, WR tinggi dapat yang keren/elegan), lalu dibedakan per akun lewat crop, flip, hue, warna rank, lencana rank, cincin WR, mahkota sultan, stiker, dan aura. Ini bukan 100.000 gambar unik: wajah dasarnya tetap 16.
- Kata-kata: dirakit di `js/anime.js` dari spek akun (WR, rank, skin, hero andalan + WR hero, role, match, MVP, diamond, KDA, WR rank). WR rendah / nama bot = diroasting, WR tinggi = dipuji. Kalimat tiap akun beda karena angka dan topiknya diambil dari datanya.
- Tambah kalimat baru di tabel `BUKA`, `FAKTA`, `TUTUP`, `GELAR` (format `['syarat,data', f => \`teks\`]`; kalimat hanya dipakai kalau datanya ada).
- Gerbang verifikasi: kartu kaca dengan status muat, verifikasi, periksa, berhasil, gagal (`index.html`, `css/gate.css`, `js/gate.js`).


## Muui Tools
- Katalog 79 tools dikelompokkan per kategori (AI Image, Canvas, Maker, Search, Tools, dan AM PREM) dan setiap endpoint memiliki form parameter tersendiri.
- Request tools diteruskan melalui `api/tools.js` agar browser tidak perlu mengakses host API lintas-origin.
- Deploy ke Vercel dengan Node.js dan dependency `axios` terpasang.
- Endpoint gambar mendukung URL publik atau unggah file gambar (maksimal 8 MB) melalui `api/upload.js`; upload sementara memakai Catbox. Video tetap memakai URL publik.
- Form tool dibuka sebagai panel modal di tengah layar, jadi tidak melompat atau scroll ke bagian bawah halaman.
- AM PREM menggabungkan pengiriman magic link dan verifikasi akun dalam satu alur.
- Hasil TikTok Sticker ditampilkan sebagai kartu gambar dengan opsi unduh dan bagikan file; pemasangan langsung ke paket sticker WhatsApp tidak bisa dilakukan oleh browser biasa.
- Endpoint eksternal tetap dapat mengembalikan HTTP 403, 429, timeout, atau error layanan. Proxy tidak dapat menjamin atau melewati pembatasan dari penyedia API.
- Proses video dapat lebih lama dari batas durasi function yang diizinkan paket hosting.

## V33: dua halaman, tema kaca + grain
- Halaman dipisah: **CEK MOLE** (cek ID) dan **ALL TOOLS**. Pindah lewat bilah di atas, tanpa reload (`js/nav.js`, hash `#cek` / `#tools`).
- ALL TOOLS punya penjelasan tiap kategori (geser kartunya) dan tiap tool punya penjelasan, contoh isian (mis. Blankspace - Taylor Swift, durasi 3:51 / 10 dtk), serta gambaran hasil gambar/video. Datanya di `js/tools-info.js`. Nama endpoint tidak ditampilkan lagi.
- Kolom gambar: pilih foto dari galeri atau tempel URL, dua-duanya opsional kecuali tool butuh salah satunya. Tombol "Isi contoh" mengisi form otomatis.
- Upload foto: `api/upload.js` mencoba Catbox, Litterbox, Uguu, Tmpfiles, Qu.ax berurutan. Kalau server semua ditolak, browser mencoba upload langsung (`uploadImage` di `js/tools.js`). Error "Penyedia upload tidak mengembalikan URL gambar yang valid" sudah diatasi.
- AM Preset Finder: hasil preset tampil sebagai kartu, dan di HP langsung membuka aplikasi Alight Motion (intent Android `com.alightcreative.motion`; iOS lewat universal link). Ada tombol manual dan salin link.
- Tema: `css/theme.css` (kaca blur + grain, font Bricolage Grotesque + Figtree). Animasi blur besar dan teks bergerak dihapus supaya halus. Kartu tool dimuat bertahap (18 per muat) dan tanpa elemen canvas.

## V34/V35
- Kartu tools tidak lagi pakai gambar placeholder (gunung/matahari). Kartu cuma teks: kategori, nama, penjelasan, contoh isian.
- Foto dari galeri diubah ke JPG (maks 2048 px) di browser sebelum diunggah, dan `api/upload.js` mengecek isi file (jpg/png/webp) lalu menamai file sesuai isinya. URL yang ditempel dicek lewat `GET /api/upload?url=`; kalau bukan gambar langsung, muncul pesan jelas, kalau ekstensinya salah diunggah ulang dengan nama yang benar. Ini untuk error "File dari link bukan gambar yang didukung (jpg, png, webp)".
- Header menempel di atas (`.pin`): banner, nama MuuiScan, lalu bilah CEK MOLE | ALL TOOLS. Banner tetap kelihatan saat scroll, cuma isi di bawahnya yang bergerak. Tinggi header dipakai bilah pencarian lewat `--bar` (js/nav.js).
- Kotak kategori AI Image, Canvas, Maker, dst. di ALL TOOLS jalan sebagai marquee. Berhenti saat disentuh atau di-hover.

## V36
- Error "Link yang dikirim bukan file gambar" datang dari server API tool (bukan dari web ini) saat link hasil upload ditolak. Sekarang `api/upload.js` mengecek dulu bahwa link hasil upload benar-benar melayani gambar langsung (content-type image/* dan isi jpg/png/webp), penyedia yang link-nya salah dilewati.
- Kalau server tool tetap menolak gambar, `js/tools.js` otomatis memindahkan gambar ke penyedia upload lain dan mengulang request (sampai 5 kali). Berlaku untuk semua tool bergambar (kolom image, url, pp, avatar), baik foto dari galeri maupun URL yang ditempel.
- Balasan HTTP 200 dengan isi `status:false` dari server tool sekarang diperlakukan sebagai error (jadi bisa dicoba ulang dan pesannya jelas).
- Upload: error format/ukuran dari server (413/415) sekarang benar-benar ditampilkan, tidak lagi diam-diam jatuh ke upload langsung.
- AM Finder tidak lagi membuka Alight Motion otomatis. Aplikasi baru dibuka kalau tombol "Buka di Alight Motion" ditekan.
- Nama file unduhan hasil gambar mengikuti tipe aslinya (jpg/webp/png).

## V37
- Upload gambar: link yang dikirim ke server tool sekarang lewat domain sendiri (`/i/<kode>/foto.jpg`, `api/img.js`, rewrite di `vercel.json`). Gambar diambil ulang dari penyedia lalu disajikan dengan content-type dan ekstensi yang benar, tanpa redirect dan tanpa masalah hotlink. Hanya host penyedia upload yang boleh lewat (`HOST_OK` di `api/_util.js`).
- Kalau server tool tetap menolak, urutan cadangannya: link domain sendiri, link langsung penyedia yang sama, lalu penyedia lain (tanpa upload ulang dulu, jadi cepat).
- `api/upload.js` mengunggah ke semua penyedia sekaligus (paralel), yang pertama berhasil dipakai. Sebelumnya berurutan dan bisa lewat 60 detik, itu yang bikin "Memproses…" menggantung.
- Semua fetch di browser punya batas waktu, foto > 3 MB dikompres ulang (batas body Vercel 4,5 MB).
- Header (banner + nama + bilah) tidak lagi punya bayangan hitam di bawahnya; latarnya sama persis dengan latar halaman, jadi menyatu (tanpa mask/fixed, karena itu bikin Chrome HP gagal render).
- Animasi unggah: foto berwajah loncat ke awan dengan kilau dan teks berganti; kotak unggah loncat kecil saat foto dipilih (`showUpload` di `js/tools.js`, gaya di `css/tools.css`).
- V37b: foto dari galeri dulu ditolak server tool sementara link tempelan bisa, artinya server tool pilih-pilih host. Sekarang upload memakai 9 penyedia (catbox, litterbox, uguu, tmpfiles, telegraph, graph, pomf, lunara, qu.ax), semua hasil valid dikumpulkan, lalu browser mencoba satu per satu ke server tool (link domain sendiri dan link langsung tiap penyedia) tanpa unggah ulang, sampai ada yang diterima. Foto diperkecil ke maks 1600 px.
- V37c: panel tool dan animasi unggah diperkecil (css/tools.css, bagian paling bawah).
- V37d: banner tampil penuh 16:9 dan ikut scroll (hanya nama + bilah CEK MOLE/ALL TOOLS yang menempel); viewport dikunci (tanpa zoom) dan text-size-adjust 100% supaya UI tidak membesar.
- V37e: HTTP 504 di tool video/APK (Poster Musik Video, Poster Video, AI Create Video, Remini Video, Text to Video, Website to APK) karena batas 60 detik. `api/tools.js` kini maxDuration 300 (di vercel.json), tool lambat diberi waktu sampai 285 dtk, dan hasilnya di-stream (tidak kena batas 4,5 MB). Kalau proxy tetap 504/502/413, browser mencoba langsung ke server API. Kalau deploy menolak maxDuration 300, aktifkan Fluid Compute di Vercel (Settings > Functions) atau turunkan jadi 60.
- V38 (di v37.zip): tombol "Edit gambar" di semua hasil gambar (js/editor.js): tambah teks, geser, ukuran, warna, font, tebal/garis/bayangan, filter (terang, kontras, warna, blur), simpan PNG atau bagikan. Video tidak bisa diedit di browser.
- V38b: Poster Lagu Studio (tool lokal di kategori Canvas) dan tab "Kartu lagu" di editor: kartu pemutar musik melayang yang bisa digeser dan diatur (judul, artis, durasi, progress, lebar, transparansi, lengkung, warna aksen, tema kaca gelap/terang/solid, cover, tombol kontrol, mode play/jeda, bayangan), ganti foto latar, lalu simpan PNG.


## Auralys Maker
- Maker **Auralys v1** memakai endpoint `api/maker/auralys` untuk poster musik frosted-glass dan menerima foto.
- Maker **Auralys** memakai endpoint `api/maker/auvalys-v2` untuk poster live dari foto/video, pilihan audio internal 1–5, enam model, rasio, dan durasi.
- Request multipart diteruskan melalui `api/auralys.js`; API key disimpan di sisi server dan tidak perlu ditulis ulang di browser.
- Parameter lagu dan opsi tata letak/model bersifat opsional. File media diperlukan sebagai bahan poster.
- Informasi reset kuota menjelaskan jadwal pembaruan kuota dari penyedia API; aplikasi tidak dapat memaksa reset kuota di sisi penyedia.

## V39: Auralys dirapikan + menu PAP CECAN
- **Auralys v1 dan Auralys (live)** di kategori Maker punya tampilan baru (`auralysForm` di `js/tools.js`, gaya di bagian "Auralys Studio" `css/tools.css`): kepala bergradasi dengan gelombang suara, bagian bernomor (foto/video, info lagu, tata letak, rasio, audio, durasi), pilihan berbentuk chip dengan ikon (tata letak, rasio, audio 1–5), slider durasi, pratinjau foto/video di kotak unggah (plus ukuran file), tombol buat yang menempel di bawah panel, dan layar tunggu gelombang dengan teks tahapan. Nama field dan alur request ke `api/auralys.js` tidak berubah.
- **Kategori baru PAP CECAN** di ALL TOOLS (setelah Maker, bilah atas tetap 2 tab; `js/pap.js`, `css/pap.css`, `api/pap.js`). Bisa dicari lewat kolom cari dan tab kategori.
  - Pap: Cewek, Cowok, Femboy (`apiii-xrina.my.id/fun/pap?type=...`, hasilnya gambar langsung), plus kartu Pap Acak.
  - Cecan dunia: Brazil, Jepang, Rusia, India, Amerika, Italia, Kolombia (`api.theresav.eu/api/cecan/<negara>`, pakai header `x-apikey`).
  - Tap kartu membuka panel gambar: "Pap lagi", Simpan, Bagikan (kalau perangkat mendukung), chip untuk ganti pilihan, dan jejak 12 gambar terakhir.
  - `api/pap.js` mengambil gambar di server, jadi API key tidak terlihat di browser. Sumber boleh membalas gambar langsung, redirect, atau JSON berisi link gambar. Key bisa diganti lewat env `THERESAV_APIKEY` di Vercel (cadangan ada di file). Gambar dikirim bertahap supaya tidak kena batas respons 4,5 MB.

## V43/V44: kategori TEMPLATE VIRAL (di samping AM PREM)
- Kategori **TEMPLATE VIRAL** di ALL TOOLS (`js/viral.js`, `css/viral.css`, `api/tpl.js`). Dua kartu: **Preset dari Link TikTok** dan **Template Viral** (jelajah).
- Jelajah: daftar, info (slot foto, durasi, rasio), dan cover diambil server-side lewat `api/tpl.js` (id harus angka, sumber daftar dari whitelist). Browser hanya melihat `/api/tpl`, tidak pernah melihat atau diarahkan ke situs lain. Daftar cadangan ada di `CADANGAN` (`js/viral.js`).
- **Editor di dalam web (V44, `js/vedit.js`, `css/vedit.css`)**: tombol "Pakai template ini" membuka editor layar penuh: loading (Mengunduh template, Menyiapkan), preview kanvas dengan garis waktu, slot foto bernomor (tap untuk pilih, bisa pilih banyak foto sekaligus), Ganti, Crop (geser + cubit/slider zoom), Teks per slot, tiga efek gerak (Zoom, Denyut, Geser), lalu Export 720p/1080p. Video direkam di browser (kanvas + MediaRecorder): MP4 kalau browser mendukung, kalau tidak WebM. Prosesnya real-time (durasi video = lama export), jadi halaman harus tetap terbuka; kalau pindah tab export dihentikan dengan pesan jelas.
- Catatan: efek di editor adalah render bawaan MuuiScan (foto + gerak + teks), bukan mesin render file template Alight Motion/CapCut aslinya.
- Link CapCut / Alight Motion yang ditempel dibuka langsung (tab baru). Preset dari link TikTok tetap lewat `search/amfinder` di `api/tools.js`.

## V45: tab TEMPLATE VIRAL langsung menampilkan semua template
- Tab **TEMPLATE VIRAL** tidak lagi berisi dua kartu tool. Isinya langsung: kolom tempel link (cari preset) dan **grid semua template** dengan video preview yang **autoplay** (muted, loop), seperti di situs sumber. Kolom cari di atas tab ikut mencari template saat tab ini aktif.
- Video hanya diputar untuk kartu yang kelihatan di layar (maks 8 sekaligus), yang keluar layar dihentikan dan dibuang dari memori; cover tetap tampil kalau preview gagal. Daftar dimuat otomatis saat di-scroll.
- Tap template: detail dengan video contoh besar (autoplay, tombol suara) lalu "Pakai template ini" ke editor.
- `api/tpl.js?a=preview&id=<angka>` meneruskan video preview dari server sumber (streaming, mendukung Range, di-cache CDN). Browser tetap hanya melihat `/api/tpl`.
- Dua kartu lama (Preset dari Link TikTok, Template Viral) dihapus dari daftar tool. Kolom link preset dan grid template menyatu di tab TEMPLATE VIRAL.

## V45b: editor memakai mesin template asli (tanpa zoom/denyut/geser buatan)
- `js/vedit.js` ditulis ulang. Efek Zoom/Denyut/Geser, crop, dan teks buatan MuuiScan dihapus. Pengguna cuma menambahkan foto.
- Sebelum ada foto, yang diputar adalah **video contoh template asli** (`/api/tpl?a=preview`). Setelah foto masuk, tombol "Lihat hasil dengan fotomu" (otomatis kalau semua slot terisi) merender di server template (480p, 30 fps) dan hasilnya diputar di panggung. Tab "Template asli" / "Hasil fotomu" untuk membandingkan.
- Export 720p / 1080p memakai render server yang sama (fps sumber), lalu tombol Simpan video. Slot yang kosong diisi ulang dari foto yang ada (sama seperti plugin bot).
- Alur server (`api/tpl.js`), mengikuti plugin bot templateviral: `blobcheck` (POST) -> `blobput` (PUT, foto ke-hash SHA-256, diverifikasi server) -> `render` (POST, membuat job dari slot template) -> `state` (polling tiap ~2 dtk) -> `result` (stream MP4, mendukung Range). Semua id/hash/job divalidasi, host dikunci. `maxDuration` api/tpl.js dinaikkan ke 60.
- Foto diperkecil ke maks 1600 px (JPEG) di browser sebelum dikirim (batas body Vercel 4,5 MB).
- Belum didukung: teks per slot dan crop manual (server template dipanggil dengan `crop: null`, `texts: {}`).

## V45c
- Tata letak dirapikan: bilah cari + tab kini solid (konten tidak lagi tembus di belakangnya); editor: tombol suara di pojok panggung, tab "Template asli / Hasil fotomu" berbentuk segmen, bagian "Foto kamu" dengan hitungan slot, tombol utama di bawah.
- Kartu template punya tombol suara kanan bawah (satu kartu bersuara dalam satu waktu).
- Lebih cepat: foto langsung diunggah di latar belakang begitu dipilih (paralel, cek+unggah satu panggilan `blobput`), preview dirender 360p/24 fps, polling 1 dtk, dan layar proses menampilkan detik berjalan. Waktu render sendiri ditentukan server template.

## V47: alur link seperti situs sumber (templateviral)
- Kolom link di tab TEMPLATE VIRAL sekarang "Bikin template dari link": progres detik berjalan ("Mencari template…", "Masih mencari template, tunggu sebentar…"), lalu kartu **"Sudah ada di Template Viral"** (cover, jumlah foto, durasi). Tap kartu, langsung masuk editor. Preset Alight Motion yang ketemu dilipat di bawahnya ("Preset yang ketemu").
- Link `templateviral.web.id/t/<id>` yang ditempel langsung membuka editor. Link CapCut / Alight Motion tetap dibuka di aplikasinya.
- Penyebab "Preset ini belum ada di daftar template web" sebelumnya: daftar template cuma 60 dari beranda situs sumber, jadi template yang ada di halaman berikutnya tidak pernah dicocokkan. `api/tpl.js` kini: (1) mengambil beranda + halaman berikutnya + semua kategori dan menggabungnya, (2) punya `a=cari&q=` yang mencari ke situs template. Pola paging dan pencarian situs sumber dideteksi otomatis (beberapa pola URL dicoba, yang menghasilkan template baru dipakai; pencarian yang cuma membalas beranda dibuang). Diagnosa: buka `/api/tpl?a=cari&q=heaven&debug=1`, field `probe` menunjukkan pola mana yang jalan.
- Judul preset yang masih berupa entity HTML ("heaven &#128157;") didecode jadi emoji aslinya.
- Pencocokan judul: kecocokan persis disebut "Sudah ada"; yang cuma mirip diberi label "mirip" (judul satu kata tidak lagi dianggap cocok hanya karena terkandung di judul lain).
- Tap template di daftar langsung membuka editor (halaman detail dihapus). Kartu bertanda busy selagi info dimuat.
- Tab baru **Template saya**: template yang pernah dibuka (disimpan di browser, maks 40).
- Pencarian di atas tab ikut mencari ke situs template kalau hasil lokal < 6.
- Editor: slot foto yang kosong menampilkan potongan frame template (bagian video yang berbeda per slot) dengan ikon pensil; kalau frame gagal diambil, memakai cover.

## V48: semua link TikTok diproses seperti situs sumber
- Kolom link menerima apa saja yang ditempel (`ambilLink` di `js/viral.js`): teks share TikTok lengkap dengan hashtag, link pendek `vt.tiktok.com` / `vm.tiktok.com` / `tiktok.com/t/…`, link tanpa `https://`, tanda baca di ujung. Link dirapikan otomatis saat ditempel. Tombol sekarang "Buat template".
- Dua jalur berjalan bersamaan: (1) `api/tpl.js?a=link&url=` mencari resolver link milik server template (endpoint `/api/...` dicari dari file JS beranda situs sumber, lalu dicoba GET `?url=` dan POST `{url}`; yang berhasil di-cache 6 jam), (2) cara lama: ambil preset dari komentar video (`search/amfinder`) lalu cocokkan ke daftar template. Yang selesai lebih dulu dipakai.
- Tidak lagi buntu: kalau tidak ada yang cocok, dicari lewat keterangan video, lalu ditawarkan 6 template populer yang bisa langsung dibuka di editor.
- Editor: layar memuat memakai cover blur + "Downloading NN%", catatan "Preview bisa terlihat kurang tajam dibanding hasil export HD", dan panah geser di barisan slot foto.
- Diagnosa resolver: buka `/api/tpl?a=link&url=<link tiktok>&debug=1`. Field `probe` menunjukkan endpoint yang ditemukan, kode HTTP tiap percobaan, dan jumlah template yang dikembalikan; `via` = endpoint yang dipakai.

## V48b: cover & video contoh kosong
- Editor menampilkan layar hitam (video contoh dan potongan frame slot kosong) karena path media situs sumber tidak selalu `/api/t/<id>/preview.mp4` dan `/cover`, atau tipe file-nya bukan `video/*` / `image/*`. `api/tpl.js` kini mencoba beberapa path standar, lalu membaca halaman `/t/<id>` untuk mencari og:image / og:video / `<video src>` / `/api/t/<id>/...`. Tipe `application/octet-stream` diterima, gambar dicek lewat isi file. Hanya path di host sumber.
- Diagnosa: `/api/tpl?a=media&id=<id template>` menampilkan semua path yang dicoba, kode HTTP, dan tipe isinya.
- Kalau video contoh tetap gagal, editor menampilkan pesan dan tombol "Coba lagi" (bukan layar hitam).

## V48c: gambar template ikut preset, bukan logo hijau
- Cover dari server sumber ternyata sering cuma logo bawaan (logo TikTok hijau) yang sama untuk banyak template. Sekarang gambar kartu diurutkan: (1) gambar preset (`thumb` dari hasil AM Finder, dipasang ke template yang judulnya cocok), (2) cover asli, (3) potongan frame video contoh (kartu hasil link dan "versi lain"), (4) kotak polos. Logo generik tidak dipakai lagi.
- Deteksi logo generik: server menolak cover yang byte-nya sama persis di 2 template berbeda (dan yang sama dengan cover id yang tidak ada) lewat 404; browser juga membandingkan tanda gambar tiap kartu (canvas 12x12) dan mengingat tanda generik di localStorage (`mu_cv_generik`). Cover cache dipendekkan jadi 1 jam supaya hasil belajar ini cepat berlaku.
- Editor: poster video dan slot kosong memakai gambar preset (atau frame video), tidak lagi cover generik.
- Video contoh: `api/tpl.js` sekarang juga membaca JSON `/api/t/<id>` dan `/api/t/<id>/job` (field preview/video/cover) dan boleh memakai alamat https di subdomain `*.templateviral.web.id` (CDN sumber). Path dicoba 4 sekaligus (bukan satu-satu) dengan batas total 40 detik, tipe video asli diteruskan (mp4/webm). Editor mencoba ulang sekali otomatis sebelum menampilkan "Coba lagi".
- Diagnosa: `/api/tpl?a=media&id=1502` (path yang dicoba + status + tipe, termasuk yang ditolak karena generik).

## V50: tema (maroon asli + ungu, hitam, putih)
- Tombol ganti tema ada di kanan nama MuuiScan (hati = maroon asli, bulan = ungu, setengah lingkaran = hitam, matahari = putih). Tampilan asli (maroon + pink) tetap jadi default dan tidak diubah. Pilihan disimpan di `localStorage` (`muui-tema`).
- `css/themes.css`: definisi tema lewat `<html data-theme="ungu|hitam|putih">`. Tiap tema ganti warna, font, radius, latar, dan animasi:
  - Ungu "Nebula": Bricolage Grotesque + Figtree, aurora melayang + bintang berkedip, teks gradien berkilau, tombol bernapas.
  - Hitam "Noir": Space Grotesk + JetBrains Mono, sudut tajam, grid + scanline, kursor `_` berkedip, judul glitch, kartu bergeser bergaya brutalist.
  - Putih "Paper": Fraunces (serif) + Plus Jakarta Sans, kaca putih lembut, garis bawah judul yang menggambar sendiri, kartu terangkat saat hover.
- Semua warna di CSS lama sudah jadi variabel (`--ac`, `--ac2`, `--dk`, `--wh`, `--bur*`, `--s0..s3`, `--hi`, dst). Mau bikin tema baru: salin satu blok `html[data-theme=...]` di `themes.css`, tambah nama di `js/theme.js` dan tombol di `index.html`.
- Banner video ikut tema: `assets/banner-{maroon,ungu,hitam,putih}.mp4` (1472x828, di-upscale 2x + denoise + sharpen dari video asli 736x414) + `banner-poster-*.jpg` (hasil recolor dari `banner.mp4`, karakter tetap, cuma latar maroon yang diganti). `banner.mp4` lama tidak dipakai lagi, boleh dihapus.
- Gambar simpan (canvas di share.js / anime.js) masih memakai palet lama.

## V53
- Tema ungu / hitam / putih dihapus (tombol ganti tema, `js/theme.js`, video + poster banner tema itu). Tinggal tema maroon asli di `css/themes.css`. Font tema yang tidak dipakai ikut dibuang.
- Animasi gradien di teks "Mobile Legends" (dan judul aksen di ALL TOOLS) dikembalikan (`css/theme.css`, keyframes `shine` di `css/layout.css`).
- UI studio AI dibuat ulang: kartu studio baru di ALL TOOLS, bottom-sheet pembuat gambar (`js/ai-studio.js`, `css/studio.css`) dengan dropzone foto + pratinjau, pemilih style (cari + grid), pilihan rasio, slider, ide cepat, loading skeleton, dan hasil dengan tombol simpan/bagikan. Payload ke `/api/creative` tidak berubah.

## V54
- Banner: pakai video default `assets/banner.mp4` + poster `assets/banner-poster.jpg` (frame yang ada karakternya). Ada fallback play() kalau autoplay ditahan, dan poster jadi latar `.hero` supaya banner tidak pernah kosong. `banner-maroon.mp4` (2 MB) dihapus.
- Semua dialog tool (form tool, Pap, Viral, Auralys, studio AI) sekarang bottom-sheet ala iPhone: ikon lencana, aksen warna per kategori, tarik ke bawah untuk menutup, animasi tutup. Logika di `js/ios.js`, gaya di `css/ios.css`.
- Semua `<select>` di form tool diganti pemilih bottom-sheet (ada kolom cari kalau pilihannya banyak). `<select>` aslinya tetap ada (tersembunyi), jadi pengiriman form tidak berubah.
- Upload foto tetap seperti sebelumnya (preview di latar, nama + ukuran, "tap untuk ganti"); studio AI sekarang memakai komponen `.drop` yang sama.
- Halus: tekan mengecil lalu memantul (pegas), peralihan CEK MOLE <-> ALL TOOLS pakai View Transitions, blur besar di kartu dibuang, hanya transform/opacity yang dianimasikan.

## V54b
- Banner "bolong" diperbaiki: video asli kosong (maroon polos) sekitar 2,25 dari 6,1 detik tiap loop. `assets/banner.mp4` sekarang dipotong ke bagian yang ada karakternya (4 dtk, tanpa audio), `banner-poster.jpg` diambil dari frame karakter.
- Tepi banner memudar ke latar halaman (`css/theme.css`): HP = tepi bawah, layar lebar = kiri/kanan/atas/bawah. Latar `.hero` jadi transparan (`css/themes.css`).
- Header `.pin` memakai `background-attachment:fixed` supaya gradiennya sejajar dengan latar halaman (tidak ada kotak di desktop).


## Perbaikan AI Art Generator
- Memperbaiki payload generate dengan menghilangkan parameter opsional bernilai `null`/`undefined` yang dapat ditolak server.
- Memvalidasi respons signed-upload (URL upload dan photo ID) sebelum generate.
- Menangani variasi nama field respons upload/hasil.
- Menampilkan pesan HTTP dan detail error dari server AI Art, bukan hanya `Request failed with status code 400`.
- Memastikan polling generation memakai ID yang di-encode dan interval yang dibatasi.
