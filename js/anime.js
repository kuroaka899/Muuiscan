// Karakter anime + kata-kata, semuanya dibentuk dari spek akun (WR, rank, skin, hero andalan, role, match, MVP, diamond).
export const BATAS = { wrBadut: 55, wrBiasa: 65, wrLumayan: 70, wrMax: 85, skin: 100, diamond: 30000, rupiah: 5000000 };
export const TINGGI_PANEL = 470;

/* ---------- tier berdasarkan WR ---------- */
export function tentukanTier(m) {
  const wr = m && m.wr != null ? m.wr : null;
  const sultan = !!m && ((m.skin != null && m.skin >= BATAS.skin) || (m.diamond != null && m.diamond >= BATAS.diamond) || (m.rupiah != null && m.rupiah >= BATAS.rupiah));
  if (wr != null && wr < BATAS.wrBadut) return { id: 'badut', label: 'MODE BOT / BADUT', sultan, wr, gacor: false, kelas: 'badut' };
  if (wr != null && wr >= BATAS.wrMax) return { id: 'badas', label: 'PRO PLAYER + AURA MAX + 9999', sultan, wr, gacor: true, kelas: 'max' };
  if (wr != null && wr >= BATAS.wrLumayan) return { id: 'badas', label: 'PRO PLAYER + AURA TINGGI', sultan, wr, gacor: true, kelas: 'tinggi' };
  if (wr != null && wr >= BATAS.wrBiasa) return { id: 'culun', label: 'LUMAYAN + AURA NAIK', sultan, wr, gacor: true, kelas: 'lumayan' };
  if (wr != null) return { id: 'culun', label: 'PEMAIN SANTAI + AURA TIPIS', sultan, wr, gacor: false, kelas: 'biasa' };
  return { id: 'culun', label: 'DATA WR BELUM TERBACA', sultan, wr, gacor: false, kelas: 'unknown' };
}

/* ---------- gender dari nama ---------- */
const CEWEK = `ayu sari putri dewi siti nur nuri rina rini rani wati lestari indah fitri fitria mega sinta sintia ratna ratu intan citra cinta dian dina dinda lia lina lisa maya mira nadia nadya nia nina novi nova rara rizka rika sasa sakura salsa salma sarah sasha selly sela shinta tika tiara tari tia vina vera widya wulan yuni yulia zahra zara aisyah aisha amel amelia anisa annisa ani anna bella bunga cindy clara devi diana elsa erika gita hana hani ika ira jihan laras laila lulu mawar melati mila mimi mey mei nabila naura nayla nisa olivia rahma rosa salsabila sekar silvi sofia syifa tasya tiffany vanessa winda yanti kinan keisha jessica jesika angel angelina michelle kayla alya alia aurel aurora celine chelsea cheryl felicia gladys grace jasmine karina kirana lintang luna nara nadine naomi regina stella valerie viona yasmin layla miya kagura lesley odette selena angela esmeralda freya lunox cantik cewek cewe girl queen princess putri miss bunda ayang waifu hime chan kawaii senorita ibu mbak teteh neng cece kakak_cantik`.split(/\s+/);
const COWOK = `adi adit aditya agus ahmad akbar alex alfian ali andi andre andika angga anto arif aris ari arya bagas bagus bambang bayu budi bimo dani danu deni dedi dimas dika dito doni eko fajar farhan fauzi fikri galih hadi hendra hendri heru ilham imam indra irfan iwan joko rizki riski kevin krisna lukman malik muhammad mamat naufal nando putra rafi rafa raka rama rangga reza rendi rico ridho rian rio rizal robby rudi sandi satria septian surya taufik tegar teguh tono wahyu wawan yoga yudi yusuf zaki zidan zaidan bima gilang fadil fadli faris fariz haikal hafiz ivan jonathan kenzo leo marcel nathan oscar pras prasetyo radit raffi ryan samuel tomi vino alucard zilong gusion lancelot ling hayabusa cowok cowo boy king lord sultan prince mas bang abang kang bro om pak mister mr sir kun sama senpai raja pangeran gaming_boy rizky ramadhan ramadan hidayat nugroho saputra wijaya setiawan santoso firmansyah pratama_boy`.split(/\s+/);
const SETCEWEK = new Set(CEWEK), SETCOWOK = new Set(COWOK);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };

export function tebakGender(nama) {
  const raw = String(nama || '').toLowerCase();
  const toks = raw.replace(/[0-9]/g, c => LEET[c] || ' ').split(/[^a-z]+/).filter(Boolean);
  const joined = toks.join('');
  let c = 0, m = 0;
  for (const t of toks) {
    if (SETCEWEK.has(t)) c += 2; else if (SETCOWOK.has(t)) m += 2;
  }
  if (c === m) {                                   // nama panjang yang nempel: "dewiayu", "rizkyputra"
    for (const w of SETCEWEK) if (w.length >= 4 && joined.includes(w)) c++;
    for (const w of SETCOWOK) if (w.length >= 4 && joined.includes(w)) m++;
  }
  if (/(a|i)$/.test(toks[0] || '') && c === m && (toks[0] || '').length >= 5 && !/(ri|di|ki|ni)$/.test(toks[0])) c += 0.5;   // akhiran -a / -i condong ke cewek
  return c > m ? 'cewek' : m > c ? 'cowok' : null;
}

/* ---------- acak berbenih (hasilnya sama untuk akun yang sama) ---------- */
function rng(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;   // campur lagi supaya ID mirip tetap beda jauh
  const f = () => { h += 0x6D2B79F5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < 8; i++) f();
  return f;
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const kocok = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const tingkat = m => { const wr = m && m.wr != null ? m.wr : 0, sk = m && m.skin || 0; return wr >= 85 || sk >= 400 ? 3 : wr >= 70 || sk >= 250 ? 2 : 1; };
export const tentukanGender = (nama, seed) => tebakGender(nama) || (rng(seed + 'g')() < .5 ? 'cewek' : 'cowok');
const adaBot = nama => /(^|[^a-z])(bot|robot|ai|npc)([^a-z]|$)/i.test(String(nama || ''));

/* ---------- baca spek akun dari data hasil scan ---------- */
const angka = s => {
  if (typeof s === 'number') return Number.isFinite(s) ? s : null;
  let t = String(s == null ? '' : s).replace(/[^\d.,]/g, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t); return Number.isFinite(n) ? n : null;
};
const dapat = (a, re) => (a || []).find(x => x && re.test(x.label));
const nilaiDari = (a, re) => { const x = dapat(a, re); return x ? x.v : null; };

/* keluarga rank + warnanya (dipakai untuk warna lencana, bingkai, dan latar) */
const RANK = {
  warrior: ['#c9966b', 'WARRIOR'], elite: ['#d5dde8', 'ELITE'], master: ['#ffd666', 'MASTER'], grandmaster: ['#5fe0c8', 'GRANDMASTER'],
  epic: ['#b98cff', 'EPIC'], legend: ['#ff7eb0', 'LEGEND'], mythic: ['#ffb43a', 'MYTHIC'], honor: ['#ff8a4d', 'MYTHICAL HONOR'],
  glory: ['#ff5a78', 'MYTHICAL GLORY'], immortal: ['#ff3de0', 'MYTHICAL IMMORTAL']
};
const famRank = r => {
  const t = String(r || '').toLowerCase(); if (!t) return null;
  if (/immortal/.test(t)) return 'immortal'; if (/glory/.test(t)) return 'glory'; if (/honou?r/.test(t)) return 'honor';
  if (/mythic/.test(t)) return 'mythic'; if (/legend/.test(t)) return 'legend'; if (/epic/.test(t)) return 'epic';
  if (/grand/.test(t)) return 'grandmaster'; if (/master/.test(t)) return 'master'; if (/elite/.test(t)) return 'elite'; if (/warrior/.test(t)) return 'warrior';
  return null;
};

export function bacaSpek(D, m, nama) {
  D = D || {}; m = m || {};
  const rk = dapat(D.rank, /tertinggi/i) || (D.rank || [])[0], rn = dapat(D.rank, /saat ini/i);
  const hr = (D.hero || [])[0] || null;
  const rank = rk ? String(rk.v) : '', rankNow = rn && rn !== rk ? String(rn.v) : '';
  return {
    nick: String(nama || '').trim().slice(0, 18),
    wr: m.wr != null ? m.wr : null, skin: m.skin != null ? m.skin : null,
    diamond: m.diamond != null ? m.diamond : null, rupiah: m.rupiah != null ? m.rupiah : null,
    role: m.role || '', rank, rankNow, fam: famRank(rank) || famRank(rankNow),
    match: angka(nilaiDari(D.stat, /total\s*match|^match/i)),
    mvp: angka(nilaiDari(D.mvp, /total\s*mvp|^mvp/i)) ?? angka(nilaiDari(D.stat, /^mvp/i)),
    kda: nilaiDari(D.stat, /^kda/i),
    wrRank: nilaiDari(D.wrRank, /wr/i),
    hero: hr && hr.nama ? { nama: hr.nama, role: hr.role || '', rate: hr.rate != null ? hr.rate : null, match: hr.match != null ? hr.match : null } : null
  };
}

const fn = (n, d = 1) => n == null ? '' : (+n).toLocaleString('id-ID', { maximumFractionDigits: d });

/* chip di panel kanan: hanya yang datanya ada */
export function buatChips(s) {
  const c = [];
  if (s.wr != null) c.push('WR ' + fn(s.wr) + '%');
  if (s.skin != null) c.push(fn(s.skin, 0) + ' Skin');
  if (s.role) c.push(s.role);
  if (s.hero) c.push(s.hero.nama + (s.hero.rate != null ? ' ' + fn(s.hero.rate) + '%' : ''));
  if (s.match != null) c.push(fn(s.match, 0) + ' Match');
  if (s.mvp != null) c.push(fn(s.mvp, 0) + ' MVP');
  if (!c.length && s.rank) c.push(s.rank);
  return c.slice(0, 6);
}

/* ---------- potret anime (16 ilustrasi, dipilih sesuai tier + gaya akun) ---------- */
/* nilai = seberapa cocok ekspresi/gaya potret dengan tier WR (0 = tidak dipakai di tier itu) */
const POTRET = {
  cewek: [
    { f: 'cewek-01', w: { badut: 3, biasa: 3, lumayan: 2, tinggi: 1, unknown: 2, bot: 1 } },                  // kedip + peace, nakal
    { f: 'cewek-02', w: { badut: 1, biasa: 2, lumayan: 3, tinggi: 2, max: 1, unknown: 2 } },                    // mata merah, percaya diri
    { f: 'cewek-03', w: { badut: 4, biasa: 3, lumayan: 1, unknown: 1, bot: 2 } },                              // tertawa lebar
    { f: 'cewek-04', w: { biasa: 1, lumayan: 2, tinggi: 3, max: 3, unknown: 1 } },                             // dingin, ungu
    { f: 'cewek-05', w: { lumayan: 2, tinggi: 2, max: 3 }, sultan: 3 },                                        // elegan berenda
    { f: 'cewek-06', w: { badut: 1, biasa: 3, lumayan: 2, unknown: 4, bot: 4 } },                              // kacamata, analitis
    { f: 'cewek-07', w: { badut: 2, biasa: 2, lumayan: 3, tinggi: 3, max: 1, unknown: 1, bot: 1 } },           // telinga kucing + headset
    { f: 'cewek-08', w: { lumayan: 1, tinggi: 2, max: 4 }, sultan: 3 }                                         // pirang, mawar biru
  ],
  cowok: [
    { f: 'cowok-01', w: { biasa: 1, lumayan: 2, tinggi: 3, max: 2, unknown: 1 } },                             // smirk hoodie
    { f: 'cowok-02', w: { biasa: 1, lumayan: 2, tinggi: 3, max: 3, unknown: 2 } },                             // rambut putih, tenang
    { f: 'cowok-03', w: { badut: 1, biasa: 2, lumayan: 3, tinggi: 2, max: 1 }, sultan: 3 },                    // kacamata hitam, nyengir
    { f: 'cowok-04', w: { badut: 5, biasa: 1, bot: 5, unknown: 1 } },                                          // kaget konyol
    { f: 'cowok-05', w: { tinggi: 3, max: 4 } },                                                               // api biru
    { f: 'cowok-06', w: { badut: 1, biasa: 3, lumayan: 2, unknown: 4, bot: 2 } },                              // headphone, kalem
    { f: 'cowok-07', w: { lumayan: 1, tinggi: 3, max: 3 } },                                                   // merah, tajam
    { f: 'cowok-08', w: { badut: 3, biasa: 3, lumayan: 2, unknown: 1, bot: 2 } }                               // tertawa langit
  ]
};

export function pilihWajah(tier, gender, s, seed, namaAkun = '') {
  const g = gender === 'cewek' ? 'cewek' : 'cowok', kelas = adaBot(namaAkun) ? 'bot' : tier.kelas;
  const r = rng(seed + '|potret|' + g + '|' + kelas);
  const kand = POTRET[g].map(p => ({ p, w: (p.w[kelas] || 0) + (tier.sultan ? (p.sultan || 0) : 0) }));
  let tot = kand.reduce((a, c) => a + c.w, 0);
  if (!tot) { kand.forEach(c => c.w = 1); tot = kand.length; }
  let x = r() * tot, dipilih = kand[0].p;
  for (const c of kand) { x -= c.w; if (x <= 0) { dipilih = c.p; break; } }
  const rs = rng(seed + '|gaya|' + g);                       // gaya (zoom, flip, warna) bebas dari pilihan potret
  const zoom = pick(rs, [1, 1.05, 1.1, 1.16, 1.22]);
  return {
    src: 'assets/avatars/' + dipilih.f + '.webp', nama: dipilih.f,
    flip: rs() < .5, zoom, ox: rs(), oy: rs() * .45,
    hue: pick(rs, [-20, -12, -6, 0, 0, 6, 12, 20]), sat: +(1 + rs() * .16).toFixed(2), kontras: +(1.02 + rs() * .08).toFixed(2)
  };
}

/* ---------- kata-kata sesuai spek: dirakit dari spek akun, bukan 3 kalimat tetap ---------- */
const kel = (tier, bot) => bot || tier.kelas === 'badut' ? 'R' : tier.kelas === 'lumayan' ? 'P' : tier.kelas === 'max' || tier.kelas === 'tinggi' ? 'H' : 'N';

function fakta(s, tier) {
  const f = {};
  if (s.nick) f.nick = s.nick;
  if (s.wr != null) f.wr = fn(s.wr) + '%';
  if (s.skin != null) { f.skin = fn(s.skin, 0); if (s.skin <= 30) f.skinSedikit = true; }
  if (tier.sultan) f.kaya = true;
  const rank = s.rank || s.rankNow; if (rank) f.rank = rank;
  if (s.role) f.role = s.role;
  if (s.match != null) { f.match = fn(s.match, 0); if (s.match >= 3000) f.matchBanyak = true; if (s.match < 500) f.matchSedikit = true; }
  if (s.mvp != null) f.mvp = fn(s.mvp, 0);
  if (s.hero) { f.hero = s.hero.nama; if (s.hero.rate != null) f.heroRate = fn(s.hero.rate) + '%'; if (s.hero.match != null) f.heroMatch = fn(s.hero.match, 0); }
  if (s.diamond) f.dm = fn(s.diamond, 0);
  if (s.rupiah) f.rp = 'Rp ' + fn(s.rupiah, 0);
  if (s.wrRank) f.wrRank = String(s.wrRank);
  if (s.kda) f.kda = String(s.kda);
  return f;
}
const ada = (f, need) => !need || need.split(',').every(k => f[k] != null && f[k] !== false && f[k] !== '');

/* pembuka: berdasarkan WR. Tuple [syarat, fungsi] */
const BUKA = {
  Rparah: [
    ['wr', f => `WR ${f.wr}. Itu bukan statistik, itu cerita horor yang dibaca lawan sambil tertawa.`],
    ['wr', f => `WR ${f.wr} dan masih berani klik Mulai. Keberanian level legenda, hasil level NPC.`],
    ['wr', f => `Dengan WR ${f.wr}, minimap cuma jadi hiasan pojok layar.`],
    ['wr', f => `WR ${f.wr}. Bukan kalah terus, cuma rajin berbagi kemenangan ke lawan.`],
    ['wr', f => `Matchmaking sampai bingung: WR ${f.wr} ini mau dikasih lawan atau dikasih bimbingan?`],
    ['wr,nick', f => `${f.nick}: WR ${f.wr}. Tim yang kebagian akun ini biasanya ngetik "yah..." sebelum loading selesai.`],
    ['wr', f => `WR ${f.wr}. Kalau kekalahan dikoleksi seperti skin, ini sudah full set.`]
  ],
  Rsedang: [
    ['wr', f => `WR ${f.wr}, setengah jalan jadi pro, setengah lagi masih nyasar di jungle sendiri.`],
    ['wr', f => `WR ${f.wr}. Menang kalah hampir imbang, tapi kontribusinya sering cuma jadi saksi mata.`],
    ['wr', f => `WR ${f.wr} itu nanggung: belum parah buat jadi meme, belum bagus buat dipuji.`],
    ['wr', f => `WR ${f.wr}. Kalau menang itu hoki, kalau kalah "timnya yang parah". Klasik.`],
    ['wr', f => `WR ${f.wr}. Lord dibiarkan, turtle dibiarkan, yang dikejar malah kill satu biar tenang.`],
    ['wr,nick', f => `${f.nick} dengan WR ${f.wr}: bukan noob total, tapi juga belum ditakuti siapa-siapa.`]
  ],
  Rbot: [
    ['nick', f => `Nama akunnya sudah mengaku "${f.nick}". ${f.wr ? 'WR ' + f.wr + ' tinggal melengkapi pengakuan itu.' : 'Datanya tinggal menyusul.'}`],
    ['wr', f => `Sistem mendeteksi aktivitas, tapi insting gameplay belum ditemukan. WR ${f.wr}.`],
    ['wr', f => `Bukan AFK, cuma sedang riset cara berjalan ke arah yang salah. WR ${f.wr}.`],
    ['wr', f => `Mode autopilot menyala. WR ${f.wr}, minimap sudah menyapa tapi belum dibalas.`],
    ['', () => 'Server membaca akun ini sebagai NPC: ada, bergerak, tapi keputusannya masih loading.'],
    ['', () => 'Pola mainnya terlalu rapi untuk manusia, terlalu kacau untuk bot. Misteri level baru.']
  ],
  N: [
    ['wr', f => `WR ${f.wr}: lebih sering menang daripada kalah. Stabil dan nggak bikin malu.`],
    ['wr', f => `WR ${f.wr}. Belum bikin lawan gemetar, tapi cukup bikin tim tenang.`],
    ['wr', f => `WR ${f.wr}, tinggal naik beberapa persen lagi biar mulai disegani.`],
    ['wr', f => `WR ${f.wr}. Pemain santai yang menang lebih sering dari pengakuannya sendiri.`],
    ['wr', f => `WR ${f.wr}. Cukup buat percaya diri, belum cukup buat sombong. Pas.`],
    ['wr,nick', f => `${f.nick} main santai tapi hasilnya lumayan: WR ${f.wr}.`]
  ],
  U: [
    ['', () => 'Data WR belum terbaca, jadi penilaian belum bisa adil. Akun ini masih kotak misteri.'],
    ['', () => 'WR tidak terdeteksi. Bisa jadi akun baru, bisa juga pro yang menyembunyikan statistik.'],
    ['nick', f => `${f.nick} masih misterius: statistik WR belum bisa dibaca, jadi gelarnya sementara.`]
  ],
  P: [
    ['wr', f => `WR ${f.wr}. Fondasinya kuat, tinggal rapikan keputusan di late game.`],
    ['wr', f => `WR ${f.wr}, di atas kebanyakan pemain ranked. Aura-nya mulai terasa.`],
    ['wr', f => `WR ${f.wr} itu bukan hoki. Itu pola main yang sudah mulai matang.`],
    ['wr,nick', f => `${f.nick} lagi naik daun: WR ${f.wr} dan terus merambat.`],
    ['wr', f => `WR ${f.wr}. Lawan yang meremehkan akun ini biasanya belajar dengan cara yang mahal.`]
  ],
  Ht: [
    ['wr', f => `WR ${f.wr}. Performanya jelas di atas rata-rata; tim yang kebagian akun ini boleh lega.`],
    ['wr', f => `WR ${f.wr}. Lawan perlu waspada, tim boleh tenang.`],
    ['wr', f => `WR ${f.wr} itu hasil konsistensi, bukan keberuntungan satu season.`],
    ['wr,nick', f => `${f.nick} ada di jalur pro: WR ${f.wr}.`],
    ['wr', f => `WR ${f.wr}. Setiap match terasa seperti sesi pembuktian, dan lawan jadi saksinya.`]
  ],
  Hm: [
    ['wr', f => `WR ${f.wr}. Itu bukan angka, itu ancaman. Lawan lihat profil ini lalu diam di lobby.`],
    ['wr', f => `WR ${f.wr}. Statistik setinggi ini biasanya cuma muncul di mimpi, atau di akun ini.`],
    ['wr', f => `WR ${f.wr}. Ini bukan main ranked, ini kelas privat buat lawan.`],
    ['wr,nick', f => `${f.nick} di puncak: WR ${f.wr}. Yang lain kebagian sisanya.`]
  ]
};

/* kalimat spek: dipilih hanya kalau datanya ada di akun */
const FAKTA = {
  R: [
    ['hero,heroRate', f => `Hero andalan ${f.hero} cuma bawa WR ${f.heroRate}. Hero-nya sudah kerja keras, yang pegang tinggal belajar.`],
    ['hero,heroMatch', f => `${f.heroMatch}x main ${f.hero} dan hasilnya begini. Itu bukan pengalaman, itu kebiasaan salah yang konsisten.`],
    ['hero', f => `${f.hero} sebenarnya hero bagus. Sayang di tangan ini jadi hero percobaan.`],
    ['skin,kaya,wr', f => `Skin ${f.skin} tapi WR ${f.wr}: akun sultan yang dimainkan seperti akun baru. Duitnya jalan, otaknya belum nyusul.`],
    ['skin', f => `${f.skin} skin menempel di hero, kemenangan nggak ikut menempel. Efek recall-nya bagus, hasil match-nya nggak.`],
    ['skin,skinSedikit', f => `Skin cuma ${f.skin}, WR juga rendah. Hemat di dua sisi, boros di kekalahan.`],
    ['rank,wr', f => `Rank ${f.rank} di WR ${f.wr}? Entah timnya kuat banget atau bintangnya dapat hadiah.`],
    ['rank', f => `Sampai ${f.rank}: naik bareng keberuntungan, turun bareng harga diri.`],
    ['role', f => `Main ${f.role} tapi hasilnya mirip peserta tur: ikut jalan, jarang ikut menang.`],
    ['role', f => `Role ${f.role}. Tugasnya jelas, eksekusinya masih misteri.`],
    ['match,matchBanyak', f => `${f.match} match dan WR masih segini. Itu bukan belum belajar, itu setia sama kebiasaan lama.`],
    ['match,matchSedikit', f => `Baru ${f.match} match, jadi harapan masih ada. Asal berhenti ngejar kill sampai turret musuh.`],
    ['match', f => `${f.match} match sudah dilalui. Setiap kekalahan tercatat rapi di riwayat.`],
    ['mvp', f => `${f.mvp} MVP membuktikan akun ini bisa. Konsistensinya saja yang sering izin libur.`],
    ['dm', f => `Estimasi ${f.dm} diamond sudah keluar di akun ini. Uang jadi, kemenangan belum.`],
    ['rp', f => `Nilai akun kira-kira ${f.rp}. Mahal di etalase, murah di scoreboard.`],
    ['wrRank', f => `WR rank ${f.wrRank}. Rank itu tempat berjuang, bukan tempat wisata.`],
    ['kda', f => `KDA ${f.kda}. Angka itu menjelaskan kenapa tim sering kirim emoji ngamuk.`]
  ],
  N: [
    ['hero,heroRate', f => `Hero andalan ${f.hero} dengan WR ${f.heroRate}. Fokus ke satu hero itu jalan yang tepat.`],
    ['hero,heroMatch', f => `${f.heroMatch} match bersama ${f.hero}. Hero ini sudah jadi teman lama.`],
    ['hero', f => `${f.hero} jadi andalan. Kuasai satu hero sampai tuntas, rank akan menyusul.`],
    ['skin', f => `${f.skin} skin terkoleksi. Tampilan sudah oke, tinggal strategi yang dipoles.`],
    ['rank', f => `Rank ${f.rank} sudah di tangan. Jaga fokus, jangan buru-buru ngejar kill.`],
    ['role', f => `Role ${f.role} terdeteksi. Perbanyak baca map dan bantu objektif.`],
    ['match,matchBanyak', f => `${f.match} match: pengalaman sudah banyak, tinggal diasah.`],
    ['match', f => `${f.match} match dimainkan. Tiap match itu latihan gratis.`],
    ['mvp', f => `${f.mvp} MVP sudah dikumpulkan. Bukti akun ini bisa jadi pemain kunci.`],
    ['dm', f => `Estimasi ${f.dm} diamond tersimpan di akun ini.`],
    ['rp', f => `Nilai akun kira-kira ${f.rp}. Rawat baik-baik.`],
    ['wrRank', f => `WR rank ${f.wrRank}. Masih ada ruang buat dinaikkan.`],
    ['kda', f => `KDA ${f.kda}. Kurangi death sedikit lagi, makin mantap.`]
  ],
  P: [
    ['hero,heroRate', f => `${f.hero} (WR ${f.heroRate}) jadi senjata utama. Pola mainnya sudah kelihatan.`],
    ['hero,heroMatch', f => `${f.heroMatch} match di ${f.hero} bikin akun ini hafal setiap rotasi.`],
    ['skin', f => `${f.skin} skin dan performa lumayan: tampil rapi, main rapi.`],
    ['rank', f => `Rank ${f.rank} bukan kebetulan. Jaga ritme sampai akhir season.`],
    ['role', f => `Role ${f.role} mulai menunjukkan potensi besar.`],
    ['match,matchBanyak', f => `${f.match} match dan WR masih bertahan di atas. Itu konsistensi.`],
    ['mvp', f => `${f.mvp} MVP bukti kontribusi nyata di tim.`],
    ['dm', f => `Estimasi ${f.dm} diamond jadi bonus gaya; performa tetap yang utama.`],
    ['rp', f => `Akun bernilai kira-kira ${f.rp} dan permainannya mulai sebanding.`],
    ['wrRank', f => `WR rank ${f.wrRank} menunjukkan performa ranked mulai solid.`],
    ['kda', f => `KDA ${f.kda}. Keputusan di war mulai matang.`]
  ],
  H: [
    ['hero,heroRate', f => `${f.hero} dengan WR ${f.heroRate} jadi mesin kemenangan. Lawan yang lihat hero ini di draft pasti merinding.`],
    ['hero,heroMatch', f => `${f.heroMatch} match bareng ${f.hero}. Hero ini sudah jadi perpanjangan tangan.`],
    ['skin,kaya,wr', f => `${f.skin} skin, WR ${f.wr}: sultan yang beneran jago. Gaya dapat, kemenangan dapat.`],
    ['skin', f => `${f.skin} skin menemani permainan ini. Koleksi jalan, mekanik jalan.`],
    ['rank', f => `Rank ${f.rank}. Bukan hadiah, tapi hasil match demi match.`],
    ['role', f => `Spesialis ${f.role}: tahu kapan masuk, kapan keluar, kapan menutup game.`],
    ['match,matchBanyak', f => `${f.match} match dan WR tetap tinggi. Itu bukan hoki, itu mesin.`],
    ['mvp', f => `${f.mvp} MVP. Layar akhir match sering menampilkan wajah yang sama.`],
    ['dm', f => `Estimasi ${f.dm} diamond di akun ini, dan permainannya menjual dirinya sendiri.`],
    ['rp', f => `Nilai akun kira-kira ${f.rp}. Mahal tapi layak.`],
    ['wrRank', f => `WR rank ${f.wrRank}: bukti performa ranked bukan sekadar klaim.`],
    ['kda', f => `KDA ${f.kda}. Angka itu bicara lebih keras dari chat.`]
  ]
};
const TUTUP = {
  R: ['Tenang, badut juga bisa naik rank. Syaratnya lihat minimap, bukan lihat chat.', 'Resep naik: kurangi solo war, perbanyak baca map. Sisanya latihan.', 'Saran: duo bareng teman yang bisa diandalkan, jangan ambil hero yang belum dikuasai.', 'Predikat ini sementara; match berikutnya bisa mengubahnya.'],
  N: ['Pelan-pelan, tapi naik terus.', 'Fokus ke objektif dulu, kill menyusul sendiri.', 'Satu hero dikuasai, satu bintang menyusul.'],
  P: ['Sedikit lagi menuju level berikutnya.', 'Pertahankan ritme, jangan buru-buru.', 'Konsisten itu kunci; tinggal dijaga.'],
  H: ['Lawan, selamat berjuang.', 'Tinggal jaga mental dan terus gas.', 'Jangan kasih ruang buat comeback.']
};

const GELAR = {
  max: [['KING OF THE LOBBY', 'QUEEN OF THE LOBBY'], ['DEWA RANKED', 'DEWI RANKED'], 'MONSTER WINRATE', 'PENGUASA RANKED', 'AURA 9999'],
  tinggi: [['RAJA LOBBY', 'RATU LOBBY'], 'JAGOAN RANKED', 'CARRY SEJATI', 'MESIN KEMENANGAN', 'PRO PLAYER'],
  sultanJago: ['SULTAN GACOR', 'SULTAN CARRY', ['RAJA SULTAN', 'RATU SULTAN'], 'SULTAN SEJATI'],
  lumayan: ['PEJUANG SOLID', 'RISING STAR', 'KANDIDAT PRO', 'AURA NAIK DAUN'],
  biasa: ['PEMAIN SANTAI', 'PEJUANG HARIAN', 'CASUAL PLAYER', 'ANAK RANKED BIASA'],
  badut: ['BADUT RANKED', 'MAGANG RANKED', 'KORBAN RANKED', 'LANGGANAN KALAH', 'NOOB BERPRESTASI', 'PENDEKAR AFK'],
  badutSultan: ['SULTAN NYASAR', 'SULTAN MAGANG', 'KOLEKTOR SKIN', 'SULTAN SALAH JALAN'],
  bot: ['NPC SERVER', 'BOT RESMI', 'MODE AUTOPILOT', 'PENGHUNI LOBBY'],
  unknown: ['MISTERIUS', 'KOTAK PANDORA', 'DATA BELUM LENGKAP']
};

export function kataKata(tier, gender, m, seed, namaAkun = '', s) {
  s = s || bacaSpek(null, m, namaAkun);
  const r = rng(seed + '|kata'), cwk = gender === 'cewek', bot = adaBot(namaAkun), g = kel(tier, bot), f = fakta(s, tier);

  /* gelar */
  const kunciG = bot ? 'bot' : tier.kelas === 'badut' ? (tier.sultan ? 'badutSultan' : 'badut') : (tier.kelas === 'tinggi' || tier.kelas === 'max') && tier.sultan && r() < .5 ? 'sultanJago' : tier.kelas;
  let awal = pick(r, GELAR[kunciG] || GELAR.biasa); if (Array.isArray(awal)) awal = awal[cwk ? 1 : 0];
  const akhir = s.role && s.role.length <= 14 ? s.role.toUpperCase() : s.fam ? RANK[s.fam][1] : '';
  const gelar = akhir ? awal + ' • ' + akhir : awal;

  /* pembuka berdasarkan WR */
  const kunciB = bot ? 'Rbot' : tier.kelas === 'unknown' ? 'U' : g === 'R' ? (tier.wr < 45 ? 'Rparah' : 'Rsedang') : g === 'H' ? (tier.kelas === 'max' ? 'Hm' : 'Ht') : g;
  const bukaOk = BUKA[kunciB].filter(([n]) => ada(f, n));
  let teks = (bukaOk.length ? pick(r, bukaOk) : BUKA.U[0])[1](f);

  /* 1-2 kalimat spek: hero, skin, rank, role, match, dst. Tidak boleh dua dari topik yang sama */
  const topik = new Set(); let jml = 0;
  for (const [n, t] of kocok(r, FAKTA[g].filter(([n]) => ada(f, n)))) {
    const k = n.split(',')[0]; if (topik.has(k)) continue;
    const kal = t(f); if (!kal || (teks + ' ' + kal).length > 235) continue;
    teks += ' ' + kal; topik.add(k); if (++jml >= 2) break;
  }
  if (teks.length < 150) { const tt = pick(r, TUTUP[g]); if ((teks + ' ' + tt).length <= 235) teks += ' ' + tt; }
  return { gelar, quote: teks };
}

/* ---------- gambar ---------- */
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const bintang = (g, x, y, r, fill) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * .26 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = fill; g.fill(); };
const ell = (g, x, y, rx, ry, fill) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); };
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgb = (h, a = 1) => 'rgba(' + hexRgb(h).join(',') + ',' + a + ')';
const campur = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const FONT = 'Poppins, sans-serif';

/* warna aksen akun: dari rank kalau ada, kalau tidak dari tier */
const warnaAkun = (s, tier) => s && s.fam ? RANK[s.fam][0] : tier.id === 'badas' ? '#ffd23f' : tier.id === 'culun' ? (tier.gacor ? '#7fe8ff' : '#d8c8ff') : '#ffd23f';

/* latar panel: gradasi gelap bernuansa rank; gacor = sinar + bintang, badut = konfeti */
function latar(g, x, y, w, h, tier, seed, px, py, col) {
  const r = rng(seed + 'bg'), t = tier.id, gacor = tier.gacor;
  g.save(); rr(g, x, y, w, h, 30); g.clip();
  const dasar = t === 'badut' ? ['#4d0f3a', '#a3205f'] : [campur(col, '#12040c', .84), campur(col, '#2a0818', .6)];
  const bg = g.createLinearGradient(x, y, x + w, y + h); bg.addColorStop(0, dasar[0]); bg.addColorStop(1, dasar[1]); g.fillStyle = bg; g.fillRect(x, y, w, h);
  if (t === 'badas' || gacor) {
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9 + .1, b = a + .12; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * 800, py + Math.sin(a) * 800); g.lineTo(px + Math.cos(b) * 800, py + Math.sin(b) * 800); g.closePath(); g.fillStyle = rgb(col, .1); g.fill(); }
    const a = g.createRadialGradient(px, py, 20, px, py, 330); a.addColorStop(0, rgb(col, .42)); a.addColorStop(.5, rgb(col, .16)); a.addColorStop(1, rgb(col, 0)); g.fillStyle = a; g.fillRect(x, y, w, h);
    for (let k = 0; k < 20; k++) bintang(g, x + r() * w, y + r() * h, 3 + r() * 5, 'rgba(255,247,200,.32)');
  } else if (t === 'culun') {
    for (let k = 0; k < 12; k++) ell(g, x + r() * w, y + r() * h, 12 + r() * 36, 12 + r() * 36, rgb(col, .1));
    for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(255,255,255,.1)'; g.font = '800 ' + (22 + r() * 22) + 'px ' + FONT; g.fillText(['+', '=', '?', '1', '2', 'A'][k % 6], x + w * .45 + r() * w * .5, y + 40 + r() * (h - 50)); }
  } else {
    const cs = ['#ff4d4d', '#ffd23f', '#3ddc84', '#4da6ff', '#ff6bd6'];
    for (let k = 0; k < 70; k++) { g.save(); g.translate(x + r() * w, y + r() * h); g.rotate(r() * 6); g.globalAlpha = .28; g.fillStyle = cs[k % 5]; g.fillRect(-5, -2, 12, 5); g.restore(); }
  }
  g.restore();
}

/* aura di sekitar wajah: glow tepi, petir, percikan (kuat sesuai level 1-3), warna dari rank */
function auraWajah(g, fx, fy, fs, col, lv, seed) {
  const r = rng(seed + 'au'), c1 = hexRgb(col).join(','), c2 = hexRgb(campur(col, '#ff6b9d', .5)).join(','), c3 = '255,255,255', kuat = .55 + lv * .2;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const c = [c1, c2, c3][i];
    g.shadowColor = 'rgba(' + c + ',' + (.9 * kuat) + ')'; g.shadowBlur = 40 + i * 26 + lv * 10;
    rr(g, fx, fy, fs, fs, 26); g.strokeStyle = 'rgba(' + c + ',' + .5 * kuat + ')'; g.lineWidth = 6 - i; g.stroke();
  }
  g.restore(); g.save(); rr(g, fx, fy, fs, fs, 26); g.clip(); g.globalCompositeOperation = 'screen';
  const e = g.createRadialGradient(fx + fs / 2, fy + fs / 2, fs * .4, fx + fs / 2, fy + fs / 2, fs * .78);
  e.addColorStop(0, 'rgba(' + c2 + ',0)'); e.addColorStop(1, 'rgba(' + c1 + ',' + (.34 * kuat) + ')'); g.fillStyle = e; g.fillRect(fx, fy, fs, fs);
  g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 1 + lv; k++) {                                      // petir tipis di pinggir supaya wajah tetap kelihatan
    const kiri = k % 2 === 0, lo = kiri ? .02 : .9, hi = kiri ? .1 : .98;
    let lx = fx + fs * (lo + r() * (hi - lo)), ly = fy; g.beginPath(); g.moveTo(lx, ly);
    while (ly < fy + fs) { lx = Math.min(fx + fs * hi, Math.max(fx + fs * lo, lx + (r() - .5) * 26)); ly += 20 + r() * 20; g.lineTo(lx, ly); }
    g.strokeStyle = 'rgba(' + c1 + ',.55)'; g.lineWidth = 2.5; g.shadowColor = 'rgba(' + c1 + ',1)'; g.shadowBlur = 12; g.stroke();
  }
  g.restore();
}

function mahkota(g, cx, cy, w, col) {
  const h = w * .62; g.save(); g.translate(cx - w / 2, cy - h / 2);
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * .25); g.lineTo(w * .25, h * .6); g.lineTo(w * .5, 0); g.lineTo(w * .75, h * .6); g.lineTo(w, h * .25); g.lineTo(w, h); g.closePath();
  g.fillStyle = col; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.fill(); g.shadowBlur = 0; g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke();
  g.restore();
}

const STIKER = {
  badut: ['SKILL ISSUE', 'NOOB?', 'GG IZI', 'AFK?', '404 SKILL'], bot: ['BOT', 'NPC', 'LOADING…', 'AUTOPILOT'],
  biasa: ['KALEM', 'SANTAI', 'CHILL'], lumayan: ['NAIK TERUS', 'SOLID', 'RISING'], tinggi: ['GACOR', 'CARRY', 'NO MERCY'], max: ['AURA MAX', 'S-TIER', 'GOD MODE'], unknown: ['???']
};

/* potret anime + semua lencana spek: rank, cincin WR, mahkota sultan, stiker, aura */
function lukisWajah(g, fx, fy, fs, o) {
  const { wajah: w, tier, s, seed, col } = o, im = w && w.im, lv = o.lv || 1, kelas = adaBot(o.nama) ? 'bot' : tier.kelas, r = rng(seed + '|hias');
  g.save(); rr(g, fx, fy, fs, fs, 26); g.clip(); g.imageSmoothingQuality = 'high';
  if (im) {
    const sw = im.width / w.zoom, sh = im.height / w.zoom, sx = w.ox * (im.width - sw), sy = w.oy * (im.height - sh);
    g.save();
    if ('filter' in g) g.filter = 'hue-rotate(' + w.hue + 'deg) saturate(' + w.sat + ') contrast(' + w.kontras + ')';
    if (w.flip) { g.translate(fx + fs, fy); g.scale(-1, 1); g.drawImage(im, sx, sy, sw, sh, 0, 0, fs, fs); }
    else g.drawImage(im, sx, sy, sw, sh, fx, fy, fs, fs);
    g.restore();
  } else {
    g.fillStyle = '#6a1731'; g.fillRect(fx, fy, fs, fs); g.fillStyle = 'rgba(255,255,255,.4)'; g.font = '800 160px ' + FONT; g.textAlign = 'center';
    g.fillText((o.nama || '?').charAt(0).toUpperCase(), fx + fs / 2, fy + fs / 2 + 56);
  }
  /* warna rank menyatu ke gambar, lalu vignette dan bayangan bawah buat teks */
  g.globalCompositeOperation = 'soft-light';
  let tg = g.createLinearGradient(fx, fy + fs, fx + fs, fy); tg.addColorStop(0, rgb(col, .6)); tg.addColorStop(1, rgb(col, .12)); g.fillStyle = tg; g.fillRect(fx, fy, fs, fs);
  g.globalCompositeOperation = 'source-over';
  tg = g.createRadialGradient(fx + fs / 2, fy + fs / 2, fs * .42, fx + fs / 2, fy + fs / 2, fs * .78); tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = tg; g.fillRect(fx, fy, fs, fs);
  tg = g.createLinearGradient(0, fy + fs - 120, 0, fy + fs); tg.addColorStop(0, 'rgba(8,0,6,0)'); tg.addColorStop(1, 'rgba(8,0,6,.72)'); g.fillStyle = tg; g.fillRect(fx, fy + fs - 120, fs, 120);
  tg = g.createLinearGradient(0, fy, 0, fy + 100); tg.addColorStop(0, 'rgba(8,0,6,.5)'); tg.addColorStop(1, 'rgba(8,0,6,0)'); g.fillStyle = tg; g.fillRect(fx, fy, fs, 100);

  /* hiasan di pinggir (tengah dibiarkan kosong supaya wajah kelihatan) */
  const jauh = () => { for (let i = 0; i < 20; i++) { const x = fx + r() * fs, y = fy + r() * fs; if (Math.hypot(x - fx - fs / 2, y - fy - fs / 2) > fs * .36) return [x, y]; } return [fx + 20, fy + fs / 2]; };
  if (tier.gacor) {
    for (let k = 0; k < 6 + lv * 5; k++) { const [x, y] = jauh(); bintang(g, x, y, 4 + r() * 8, 'rgba(255,250,215,.92)'); }
  } else if (kelas === 'badut' || kelas === 'bot') {
    const cs = ['#ff4d4d', '#ffd23f', '#3ddc84', '#4da6ff', '#ff6bd6'];
    for (let k = 0; k < 26; k++) { const [x, y] = jauh(); g.save(); g.translate(x, y); g.rotate(r() * 6); g.fillStyle = cs[k % 5]; g.globalAlpha = .9; g.fillRect(-6, -2.5, 13, 5); g.restore(); }
    if (kelas === 'bot') { g.fillStyle = 'rgba(0,0,0,.14)'; for (let y = fy; y < fy + fs; y += 4) g.fillRect(fx, y, fs, 1.5); }
  } else {
    for (let k = 0; k < 7; k++) { const [x, y] = jauh(); ell(g, x, y, 2 + r() * 3, 2 + r() * 3, 'rgba(255,255,255,.5)'); }
  }

  /* lencana rank di kiri atas */
    if (s && (s.rank || s.rankNow)) {
    const teks = String(s.rank || s.rankNow).toUpperCase();
    g.font = '800 15px ' + FONT; g.textAlign = 'left';
    const maxW = fs - 14 * 2 - 100 - 34 - 14, tx = potongTeks(g, teks, g.font, maxW), pw = g.measureText(tx).width + 46;
    rr(g, fx + 14, fy + 14, pw, 38, 19); g.fillStyle = 'rgba(10,0,10,.62)'; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(fx + 33, fy + 33); g.rotate(Math.PI / 4); g.fillStyle = col; g.fillRect(-7, -7, 14, 14); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.strokeRect(-7, -7, 14, 14); g.restore();
    g.fillStyle = '#fff'; g.fillText(tx, fx + 50, fy + 38);
  }
  /* cincin WR di kanan atas */
  {
    const cx = fx + fs - 60, cy = fy + 62, rad = 40, wr = tier.wr;
    ell(g, cx, cy, rad + 5, rad + 5, 'rgba(10,0,10,.66)');
    g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(cx, cy, rad - 4, 0, Math.PI * 2); g.stroke();
    if (wr != null) { g.strokeStyle = col; g.beginPath(); g.arc(cx, cy, rad - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, Math.max(0, wr / 100))); g.stroke(); }
    g.lineCap = 'butt'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '800 11px ' + FONT; g.fillText('WIN RATE', cx, cy - 11);
    g.fillStyle = '#fff'; g.font = '800 ' + (wr != null && wr >= 99.5 ? 19 : 22) + 'px ' + FONT; g.fillText(wr != null ? fn(wr, wr % 1 ? 1 : 0) + '%' : '?', cx, cy + 12);
  }
  if (tier.sultan) mahkota(g, fx + fs - 60, fy + 22, 38, col);   // bertengger di atas cincin WR

  /* label + stiker di bawah */
  const tag = kelas === 'bot' ? 'MODE BOT' : tier.id === 'badas' ? 'SULTAN GACOR' : tier.gacor ? 'GACOR' : kelas === 'badut' ? 'NGELAWAK' : 'KALEM';
  g.font = '800 18px ' + FONT; g.textAlign = 'left'; const tw = g.measureText(tag).width + 30;
  rr(g, fx + 14, fy + fs - 54, tw, 36, 18); g.fillStyle = 'rgba(0,0,0,.62)'; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
  g.fillStyle = col; g.fillText(tag, fx + 29, fy + fs - 30);
  const stk = pick(r, STIKER[kelas] || STIKER.unknown); g.font = '800 16px ' + FONT;
  const sw2 = g.measureText(stk).width + 26;
  if (14 + tw + 10 + sw2 + 14 < fs) {
    g.save(); g.translate(fx + fs - 14 - sw2 / 2, fy + fs - 38); g.rotate(-.1);
    rr(g, -sw2 / 2, -17, sw2, 34, 10); g.fillStyle = kelas === 'badut' || kelas === 'bot' ? '#ffd23f' : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke();
    g.fillStyle = '#2a0818'; g.textAlign = 'center'; g.fillText(stk, 0, 6); g.restore();
  }
  g.restore();
  if (tier.gacor) auraWajah(g, fx, fy, fs, col, lv, seed);
  rr(g, fx, fy, fs, fs, 26); g.strokeStyle = col; g.lineWidth = 4; g.stroke();
}

function potongTeks(g, t, font, maxW) {
  g.font = font; if (g.measureText(t).width <= maxW) return t;
  while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}
function bungkus(g, teks, font, maxW) {
  g.font = font; const out = []; let baris = '';
  for (const k of teks.split(' ')) { const t = baris ? baris + ' ' + k : k; if (g.measureText(t).width > maxW && baris) { out.push(baris); baris = k; } else baris = t; }
  if (baris) out.push(baris); return out;
}

/* Panel utama: potret anime di kiri, gelar + kata-kata + spek di kanan */
export function panelHero(g, x, y, w, h, o) {
  const { tier, seed, gelar, quote, chips, wajah, s } = o, col = warnaAkun(s, tier), lv = o.lv || 1;
  const fs = h - 32, fx = x + 16, fy = y + 16;
  latar(g, x, y, w, h, tier, seed, fx + fs / 2, fy + fs / 2, col);
  lukisWajah(g, fx, fy, fs, { wajah, tier, s, seed, col, lv, nama: o.nama });

  const tx = fx + fs + 28, mw = x + w - 30 - tx;
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = '800 17px ' + FONT; const lw = g.measureText(tier.label).width + 34;
  rr(g, tx, y + 30, lw, 38, 19); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
  g.fillStyle = col; g.fillText(tier.label, tx + 17, y + 55);
  let sz = 32; g.font = '800 ' + sz + 'px ' + FONT; while (g.measureText(gelar).width > mw && sz > 16) { sz -= 2; g.font = '800 ' + sz + 'px ' + FONT; }
  g.fillStyle = '#fff6f9'; g.fillText(gelar, tx, y + 112);

  /* chip dihitung dulu dari bawah, lalu kata-kata dimuat di ruang yang tersisa */
  g.font = '800 19px ' + FONT;
  const baris = []; let row = [], cxp = 0;
  for (const c of chips) {
    const cw = g.measureText(c).width + 30;
    if (cxp + cw > mw && row.length) { baris.push(row); row = []; cxp = 0; }
    row.push([c, cxp, cw]); cxp += cw + 10;
  }
  if (row.length) baris.push(row);
  baris.length = Math.min(baris.length, 2);                       // maksimal dua baris supaya kata-kata tetap lega
  const chipTop = y + h - 26 - baris.length * 38 - Math.max(0, baris.length - 1) * 10;
  const q0 = y + 160, avail = chipTop - 16 - q0;
  let fsz = 25, ls = [], lh = 34;
  for (const sk of [25, 23, 21, 19, 17]) {
    fsz = sk; lh = Math.round(sk * 1.36);
    ls = bungkus(g, '“' + quote + '”', '700 ' + sk + 'px ' + FONT, mw);
    if (ls.length * lh <= avail) break;
  }
  g.font = '700 ' + fsz + 'px ' + FONT; g.fillStyle = '#ffe3ee';
  ls.slice(0, Math.max(1, Math.floor(avail / lh))).forEach((l, i) => g.fillText(l, tx, q0 + 20 + i * lh));
  const kosong = avail - ls.length * lh;
  if (kosong >= 70 && o.meter) {
    const by0 = q0 + ls.length * lh + 8, bar = (lb, p, yy, c) => {
      g.font = '800 15px ' + FONT; g.fillStyle = '#ffc9dc'; g.fillText(lb, tx, yy + 13);
      rr(g, tx + 92, yy, mw - 92, 16, 8); g.fillStyle = 'rgba(0,0,0,.4)'; g.fill();
      rr(g, tx + 92, yy, Math.max(16, (mw - 92) * Math.min(1, Math.max(0, p))), 16, 8); g.fillStyle = c; g.fill();
    };
    bar(o.meter[0].l, o.meter[0].p, by0, col); bar(o.meter[1].l, o.meter[1].p, by0 + 28, '#ff6b9d');
  }
  g.font = '800 19px ' + FONT;
  baris.forEach((rw, i) => rw.forEach(([c, cx, cw]) => {
    const cy = chipTop + i * 48;
    rr(g, tx + cx, cy, cw, 38, 19); g.fillStyle = 'rgba(0,0,0,.4)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fff'; g.fillText(c, tx + cx + 15, cy + 26);
  }));
}
