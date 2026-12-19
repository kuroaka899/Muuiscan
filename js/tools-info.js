// Penjelasan, contoh input, dan jenis hasil tiap tool. Dipakai kartu, dialog, dan halaman ALL TOOLS.
export const SAMPLE_IMG = 'https://lunara.softbotz.my.id/f/F9a7zjjT3qcy.webp';
export const SONG = { title: 'Blankspace', artist: 'Taylor Swift', full: 'Blankspace - Taylor Swift', dur: '3:51' };

export const CAT_INFO = {
  'AI Image': { icon: '✦', d: 'Edit dan percantik foto lewat AI: naikin kualitas jadi HD, hapus watermark, ubah gaya (chibi, figurine, Roblox), bikin pasfoto, sampai bikin gambar dari teks.' },
  'Canvas':   { icon: '◧', d: 'Bikin gambar jadi dari data kamu: poster musik, tampilan chat/panggilan/profil, lobby game, meme, dan quotes. Beberapa hasilnya video.' },
  'Maker':    { icon: '❝', d: 'Generator teks bergaya Brat, lengkap dengan template Vermeil dan karakter anime.' },
  'Pap Cecan': { icon: '♥', d: 'Pap gambar langsung: cewek, cowok, femboy, plus cecan dari Brazil, Jepang, Rusia, India, Amerika, Italia, dan Kolombia. Tap lagi buat ganti gambar.' },
  'Search':   { icon: '⌕', d: 'Cari sesuatu dari satu link atau kata kunci: preset Alight Motion, lirik lagu, IHSG, dan stiker TikTok.' },
  'Tools':    { icon: '⚙', d: 'Alat serbaguna: cek operator nomor, cek link phishing, nilai website, video AI, deteksi gambar AI, email sementara, cek akun TikTok, dan ubah website jadi APK.' },
  'AMPREM':   { icon: '★', d: 'Kirim magic link ke email lalu verifikasi akun Alight Motion Pro dalam satu alur.' },
  'VIRAL':    { icon: '▶', d: 'Edit video pakai template viral dari TikTok. Tempel link, preset muncul, pilih template, tambah fotomu, lalu export HD.' }
};

// o: jenis hasil (img | vid | txt | apk) · e: contoh isi · v: durasi video (detik) · m: ada lagu
export const INFO = {
  'am-prem': { d: 'Kirim magic link Alight Motion ke emailmu, lalu verifikasi untuk mengaktifkan akun Pro/Member. Gratis, limit 10x per 24 jam.', o: 'txt', e: { email: 'nama@gmail.com' } },

  'ai-image/hd3': { d: 'Upscaler HD yang menaikkan foto sampai 2048 px, cocok buat foto buram.', o: 'img' },
  'ai-image/hd': { d: 'Tingkatkan kualitas foto 2x, 3x, atau 4x supaya tajam dan jernih.', o: 'img', e: { scale: '4' } },
  'ai-image/mirror-Macbook': { d: 'Ubah fotomu jadi mirror selfie di depan layar MacBook, hoodie hitam oversized, suasana kamar remang.', o: 'img' },
  'ai-image/nanobanana': { d: 'Edit gambar pakai AI sesuai perintah yang kamu tulis. Makin jelas perintahnya, makin pas hasilnya (maks 1000 karakter).', o: 'img', e: { prompt: 'Ubah dia berdiri' } },
  'ai-image/remove-wm': { d: 'Hapus watermark dari gambar otomatis. Cukup kirim gambar, sisanya dikerjakan AI.', o: 'img', e: { format: 'jpg' } },
  'ai-image/tobotak': { d: 'Ubah foto jadi versi botak, rambut dihilangkan.', o: 'img' },
  'ai-image/tochibi': { d: 'Ubah karakter di foto jadi gaya chibi yang imut.', o: 'img' },
  'ai-image/ihancer': { d: 'Tingkatkan kualitas gambar pakai Ihancer: standard, sharpen, restore, atau ultra.', o: 'img', e: { method: 'Ultra', size: 'Medium' } },
  'ai-image/imagetoprompt': { d: 'Ubah gambar jadi prompt teks yang bisa dipakai bikin gambar serupa di AI lain.', o: 'txt' },
  'ai-image/tofigure': { d: 'Ubah foto jadi figurine skala 1/7 di atas meja komputer, lengkap dengan box ala Bandai.', o: 'img' },
  'ai-image/tofunk': { d: 'Ubah foto jadi anak funk punk: rambut jabrik, tato, dan tindik. Wajah tetap sama.', o: 'img' },
  'ai-image/tohijab': { d: 'Tambahkan hijab pada karakter di foto.', o: 'img' },
  'ai-image/tohitam': { d: 'Ubah warna kulit karakter di foto jadi lebih gelap.', o: 'img' },
  'ai-image/tonikah': { d: 'Ubah foto jadi suasana pernikahan di pelaminan bersama pasangan.', o: 'img' },
  'ai-image/topacar': { d: 'Tambahkan pasangan di samping karakter pada foto.', o: 'img' },
  'ai-image/toroblox': { d: 'Ubah foto jadi gaya avatar Roblox 3D.', o: 'img' },
  'ai-image/tosma': { d: 'Ubah foto jadi pasfoto ijazah SMA: seragam putih, background merah.', o: 'img' },
  'ai-image/wink': { d: 'Edit dan percantik gambar pakai Wink AI: enhance, upscale 4K, hapus watermark, HD, dan perbaiki foto.', o: 'img', e: { mode: 'frame-interp', prompt: 'Warna lebih cerah' } },
  'ai-image/wink-text': { d: 'Bikin gambar HD hanya dari deskripsi teks pakai Wink AI.', o: 'img', e: { prompt: 'Kucing terbang' } },
  'ai-image/editimg': { d: 'Edit gambar dengan AI berdasarkan prompt (model Flux Kontext dan Nano Banana), bisa atur rasio.', o: 'img', e: { prompt: 'Ubah dia jadi realistis', ratio: '1:1' } },

  'canvas/afinitasml': { d: 'Bikin kartu afinitas Mobile Legends dari fotomu. Background 1 sampai 6, kosongkan kalau mau acak.', o: 'img', e: { bg: '3' } },
  'canvas/auralys': { d: 'Poster foto ala pemutar musik: kartu lagu 3D melayang di sekeliling karakter, cover dan info lagu diambil otomatis dari judul.', o: 'img', m: 1, e: { lagu1: 'Blank space - Taylor Swift', lagu2: 'Heavy - Linkin Park', lagu3: 'Justin Bieber', lagu4: 'Starboy' } },
  'canvas/call-andro': { d: 'Tampilan panggilan WhatsApp Android palsu dengan nama dan durasi sesukamu.', o: 'img', e: { nama: 'My bububs', durasi: '09:21:07' } },
  'canvas/call-ios': { d: 'Tampilan panggilan WhatsApp iOS palsu dengan nama dan durasi sesukamu.', o: 'img', e: { nama: 'Sayangchuu', durasi: '01:07:51' } },
  'canvas/derydnta': { d: 'Gambar quote bergaya Derydnta dari teksmu (maks 300 karakter), pilih template 1 sampai 3.', o: 'img', e: { text: 'Just friend', template: '1' } },
  'canvas/display': { d: 'Teks yang tampil di layar display mobil dengan efek menyala ala amber. Pakai \\n untuk baris baru.', o: 'img', e: { text: 'Online\\nNucup\\nNular' } },
  'canvas/fakech': { d: 'Tampilan saluran WhatsApp iOS palsu: foto, nama, pengikut, dan jam.', o: 'img', e: { nama: 'Muui', pengikut: '4.845', jam: '12.23' } },
  'canvas/fakech-andro': { d: 'Info saluran WhatsApp Android palsu lengkap dengan deskripsi, tanggal dibuat, dan insight.', o: 'img', e: { nama: 'Muui', pengikut: '9999', deskripsi: 'Welcome ygys', tanggal: '20-01-2026', akun_dijangkau: '9999', pengikut_bersih: '9999' } },
  'canvas/fakedana': { d: 'Tampilan saldo DANA palsu dengan nominal bebas. Hanya simulasi buat seru-seruan, bukan saldo asli.', o: 'img', e: { nominal: '20.230' } },
  'canvas/fakedev': { d: 'Kartu fake developer: foto bulat dengan nama melengkung di atasnya.', o: 'img', e: { name: 'Muui' } },
  'canvas/fakedev2': { d: 'Fake developer dari fotomu: foto bulat berbingkai putih dengan teks melengkung bergaris merah di bawah.', o: 'img', e: { text: 'Muui' } },
  'canvas/fakeff': { d: 'Lobby custom Free Fire kualitas HD, cocok buat bahan jj. Pilih lobby 1 sampai 30 atau acak.', o: 'img', e: { name: 'Muui', lobby: '12' } },
  'canvas/fakeff2': { d: 'Lobby Free Fire palsu versi 2 dari username, pilih template 1 sampai 60.', o: 'img', e: { name: 'Muui', template: '40' } },
  'canvas/fakeffduo': { d: 'Lobby Free Fire mode duo dengan dua nama pemain.', o: 'img', e: { name1: 'Muui', name2: 'Yemmiz' } },
  'canvas/fakegc': { d: 'Tampilan grup WhatsApp iOS palsu dengan foto, nama grup, dan jumlah anggota.', o: 'img', e: { nama: 'Muui', anggota: '9999' } },
  'canvas/fakeml': { d: 'Fake lobby Mobile Legends dari avatar, username, rank, dan border pilihan.', o: 'img', e: { username: 'Muui', rank: 'Mythic', border: '5' } },
  'canvas/fakengl': { d: 'Gambar pesan NGL palsu dari teks yang kamu tulis.', o: 'img', e: { text: 'Oi kamu imut' } },
  'canvas/faketiktok-profil': { d: 'Profil TikTok mode gelap berbahasa Indonesia: nama, username, mengikuti, pengikut, suka, dan status.', o: 'img', e: { nama: 'Muui', username: 'muuinakmujot', mengikuti: '1,5jt', pengikut: '200', suka: '9999', status: 'Apa yaa' } },
  'canvas/ffgirl': { d: 'Lobby cewek Free Fire dengan namamu. Pilih lobby 1 sampai 17 atau acak.', o: 'img', e: { name: 'Muui', lobby: '5' } },
  'canvas/ffsquad': { d: 'Lobby Free Fire squad 4 pemain, nama di tiap papan, HD 1920x3416, 17 pilihan lobby.', o: 'img', e: { name1: 'Muui', name2: 'Yemmiz', name3: 'Yummz', name4: 'Linsz', lobby: '8' } },
  'canvas/igprofil': { d: 'Profil Instagram palsu lengkap: foto, bio, lagu, statistik, dan highlight. Pakai \\n untuk baris baru di bio.', o: 'img', m: 1, e: { nama: 'Muui', postingan: '1', pengikut: '3210', mengikuti: '500', bio: 'Hallo\\nmaaf ya', lagu: 'Blankspace - Taylor Swift' } },
  'canvas/igqc': { d: 'Fake chat Instagram (quote chat) dengan reaksi emoji, bisa pakai gambar atau teks saja.', o: 'img', e: { text: 'Ehh kok cantik' } },
  'canvas/iqc': { d: 'Chat iPhone mode gelap dari teks, bisa ditambah gambar.', o: 'img', e: { text: 'Eh imut' } },
  'canvas/iqcpink': { d: 'Chat iPhone mode pink dari teks, jam bisa diatur.', o: 'img', e: { text: 'Imut', time: '12:30' } },
  'canvas/iqcreply': { d: 'Chat WhatsApp iPhone yang membalas pesan, lengkap dengan menu aksi.', o: 'img', e: { quote: 'Woii', text: 'Apa woii', name: 'Muui' } },
  'canvas/ketagihan': { d: 'Thumbnail meme "Ketagihan" dengan judul dan deskripsi sesukamu.', o: 'img', e: { judul: 'Main Ling', text: 'main ling' } },
  'canvas/meledak': { d: 'Tempel foto atau stiker (background dihapus otomatis) ke latar adegan ledakan.', o: 'img' },
  'canvas/meme-polisi': { d: 'Meme "timpa" dengan template kertas polisi.', o: 'img', e: { username: 'Muui', text: 'Katanya cantik, kok pelakor?' } },
  'canvas/meme-squidward': { d: 'Meme Squidward dua panel dengan teks atas dan bawah.', o: 'img', e: { text1: 'Besok minggu', text2: 'Besoknya lagi senin' } },
  'canvas/memespongebob': { d: 'Meme SpongeBob dua panel dengan teks atas dan bawah.', o: 'img', e: { text1: 'Besok senin', text2: 'BESOK SENIN' } },
  'canvas/mlduo': { d: 'Gambar matching duo Mobile Legends dengan dua nama, tersedia 3 template.', o: 'img', e: { name1: 'Muui', name2: 'Lues', tpl: '2' } },
  'canvas/noteig': { d: 'Gambar Instagram Note dengan foto profil, nama, dan catatan.', o: 'img', e: { name: 'Muui', note: 'Aku imup' } },
  'canvas/postermusik': { d: 'Poster musik HD 1080x1920 dari fotomu: teks besar di belakang orang, kartu pemutar lagu, info lagu otomatis dari judul.', o: 'img', m: 1, e: { text: 'Lagu favorite', song: 'Blankspace - Taylor Swift' } },
  'canvas/postermusik-vid': { d: 'Video poster musik animasi 720x1280 (MP4) dari fotomu, lengkap dengan preview audio lagu kalau ditemukan.', o: 'vid', m: 1, v: 20, e: { text: 'Lagu Favorite', song: 'Blankspace - Taylor Swift', duration: '20' } },
  'canvas/postervid': { d: 'Video poster musik animasi 720x1280 (MP4) dengan kartu lagu dan preview audio. Background orang dihapus otomatis.', o: 'vid', m: 1, v: 10, e: { song1: 'Blankspace - Taylor Swift', song2: 'Everything U Are - Hindia', song3: 'Kita Ke Sana - Hindia', song4: 'Secukupnya - Hindia', duration: '10' } },
  'canvas/qoutes-anime': { d: 'Gambar quotes dengan karakter anime pilihan, teks rata kiri-kanan, dan nama pembuat di bawahnya.', o: 'img', e: { text: 'Kau adalah sampah', username: 'Muui', background: 'naruto' } },
  'canvas/quotes': { d: 'Quotes estetik. Kata yang dibungkus [kurung siku] akan disorot warna.', o: 'img', e: { text: 'Hidup itu cuma [sekali], jangan lupa minum es', name: 'Muui' } },
  'canvas/quotes-char': { d: 'Quotes dengan teks hitam tebal bersusun miring dan ilustrasi karakter wanita berkerudung memegang lentera.', o: 'img', e: { text: 'Kau adalah sampah', author: 'Muui' } },
  'canvas/topixel': { d: 'Ubah foto jadi pixel art, tingkat kehalusan piksel 1 sampai 40. Hasilnya PNG.', o: 'img', e: { level: '20' } },
  'canvas/wanted': { d: 'Poster buronan "DICARI" bergaya kertas tua dengan foto sepia, nama, keterangan, dan hadiah.', o: 'img', e: { nama: 'Muui', hadiah: '999999999', keterangan: 'Dicari karena menamatkan One Piece 3 hari' } },

  'maker/brat-vermeil': { d: 'Gambar teks bergaya Brat dengan template Vermeil.', o: 'img', e: { text: 'Hallo imup' } },
  'maker/bratanime2': { d: 'Gambar teks bergaya Brat dengan berbagai template karakter anime.', o: 'img', e: { text: 'Hallo', template: 'qiqi' } },

  'search/amfinder': { d: 'Cari preset Alight Motion (link 5MB dan XML) dari link video edit TikTok, YouTube, atau Instagram. Begitu ketemu, langsung dibuka ke aplikasi Alight Motion.', o: 'txt', e: { url: 'https://vt.tiktok.com/ZSG98aTQR/' } },
  'search/ihsg': { d: 'Info IHSG terkini lengkap dengan grafik 30 hari terakhir.', o: 'img', e: { format: 'image' } },
  'search/lyrics': { d: 'Cari lirik lagu berdasarkan judul, boleh ditambah nama artis. Hasilnya lengkap dengan album dan durasi lagu.', o: 'txt', m: 1, e: { q: 'Blankspace Taylor Swift' } },
  'search/sticker-tiktok': { d: 'Ambil stiker yang dipakai di kolom komentar video TikTok, lengkap dengan pengirim dan teks komentar.', o: 'img', e: { url: 'https://vt.tiktok.com/ZSG9NQ72A/', limit: '20', pages: '20' } },

  'tools/ceknomor-operator': { d: 'Cek operator seluler Indonesia dari nomor HP: operator, brand, prefix, format internasional, dan status kartu.', o: 'txt', e: { number: '081234567890' } },
  'tools/cekphising': { d: 'Cek apakah sebuah link aman atau mengandung phishing, malware, dan situs berbahaya.', o: 'txt', e: { url: 'https://muuiscan.vercel.app/' } },
  'tools/createvid': { d: 'Bikin video dari teks (prompt) pakai AI. Prosesnya bisa agak lama.', o: 'vid', v: 5, e: { prompt: 'Kucing lagi tidur' } },
  'tools/rateweb': { d: 'Nilai kualitas website lewat PageSpeed Insights: performa, aksesibilitas, best practices, SEO, dan Core Web Vitals.', o: 'txt', e: { url: 'https://muuiscan.vercel.app/', strategy: 'mobile' } },
  'tools/reminivid': { d: 'Tingkatkan kualitas video 2x lebih tajam dan jernih ala Remini Video Enhancer.', o: 'vid', v: 10, e: { url: 'https://lunara.softbotz.my.id/f/pYHdQq4opojA.mp4' } },
  'tools/scan-ai-slopweb': { d: 'Periksa apakah gambar dibuat oleh AI atau bukan, lengkap dengan persentase AI generated dan deepfake.', o: 'txt' },
  'tools/tempmail': { d: 'Bikin alamat email sementara (@gmail.com) untuk terima kode verifikasi atau email singkat. Baca kotak masuknya lewat tool Inbox Email Sementara.', o: 'txt' },
  'tools/tiktok-checker': { d: 'Cek profil akun TikTok: info akun, statistik, status verified/private, dan region.', o: 'txt', e: { username: 'agus' } },
  'tools/txt2video': { d: 'Bikin video dari teks (prompt) pakai AI. Prosesnya bisa agak lama.', o: 'vid', v: 5, e: { prompt: 'Kucing main sama monyet' } },
  'tools/web2apk-v1': { d: 'Ubah website jadi aplikasi Android (APK), bisa pakai icon custom. Prosesnya 1 sampai 3 menit.', o: 'apk', e: { url: 'https://contoh.com', appName: 'Muui App', packageName: 'com.muui.app', versionName: '1.0.0', versionCode: '1' } },
  'tools/web2prompt': { d: 'Ubah website jadi prompt AI beserta design system-nya supaya tampilannya bisa dibuat ulang.', o: 'txt', e: { url: 'https://contoh.com' } },
  'tools/cekmail': { d: 'Baca kotak masuk email sementara yang kamu buat lewat tool Temporary Mail.', o: 'txt', e: { email: 'nama@gmail.com' } }
};

export const OPTIONS = {
  scale: ['2', '3', '4'], format: ['jpg', 'png'], strategy: ['mobile', 'desktop'],
  method: ['standard', 'sharpen', 'restore', 'Ultra'], template_derydnta: ['1', '2', '3'],
  tpl: ['1', '2', '3'], bg: ['1', '2', '3', '4', '5', '6']
};
