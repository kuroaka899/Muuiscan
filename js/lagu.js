// Pemutar lagu di kartu developer. Naik-turunnya nada tiap lagu sudah dihitung dari file aslinya
// (5 pita nada, 12 titik per detik, skala 0-9), jadi animasinya pas dengan musik tanpa membebani HP.
// Yang bergerak: peri joget, pita cahaya, gelombang, piringan, dan sinar tombol. Foto developernya diam.
import { diam } from './pegas.js';
import { Taman, jelajah, PALET, acak, klem } from './peri.js';
const DATA = {
  muui:{d:14.94,b:["86232322131213932211200004111131109312322212211398422124217521644335210953623112212223431321221111009521220000712101100121210000510012110200001110009500020115422232403932112411128","86675788869961877865000003756565717878989978788682786446721761975743100630799549625878788879998674100577763520998776621558755620798756860500588747000435388731987467400817765616568","55787677566511986785100005987776003366999733554551988136433720897763220910642117201411768522554431001675882300855630000843964310765532830801997563002323467211644384100723564211645","43897646774501799865314735998277005445774510332259987174397612577775440510510265232600889621443223102553663911644310010631555921554301636223775542004363376541421054101541566440322","22333112232300344432101301332023003444322100333339444492286312444432210322410994971310334300433222001671554400334420071450544510343207322269433222001582322330211032000592433330211"]},
  jelan:{d:23.64,b:["0000000002283394443496645368555540439448654454955564965553355774697565296445386173214437549655438435455952553121454573100474311086156442137448642129433336854644130953752101461334295095342372257044437434439635644212741953310564430784265423085376320147443329627431013634742010620100620","0000000000120030000092101063001111017118021227211222510113100900442112061200193374545345345145569423536543334677966955565743445884497677595677653479446659657765766657845777966676764555667796682136474224338438445845436667657955656855656876384594566694565576338568989546455787868668954","0000000000001120111040212250000001122027101114001033100111011000410001121212063343446545557454667767678446676877776957789888878866766666464466656776554458445455765557857667977887776767878786795668787789999877678878689778897977899965667686776695555795675666556668646458577654554322423","0000000000001453221110001230000000110019322101001111001201200100643101110001075555566554588567678668666445555877667977888865677856764565554589666567456667444445777777976678977787867777888777897888687677786566557977789987878876767966668898787898878898787776555648775659755544566633544","0000000000000572110010000010000001000019321001001001000110200100852100010000032131132221259434225212223222222422222953432422222222232242121199433324222224221122221223943333423433522222343242395443233222333222224323228943333422322422222243232395343243232223222224423329632222333322423"]}};


const mnt = d => Math.floor(d / 60) + ':' + String(Math.floor(d % 60)).padStart(2, '0');
const TAU = Math.PI * 2, semua = [], BATANG = 44;

/* tinggi pita ke-j di detik t, dihaluskan di antara dua titik */
const nada = (n, j, t) => { const a = n[j], x = t * 12, i = Math.floor(x), f = x - i, h = f * f * (3 - 2 * f); return ((a[i % a.length] || 0) * (1 - h) + (a[(i + 1) % a.length] || 0) * h) / 9; };

function not(c, x, y, s, miring, ganda) {                    // not balok kecil
  c.save(); c.translate(x, y); c.rotate(miring); c.scale(s, s); c.lineWidth = .14; c.lineCap = c.lineJoin = 'round';
  const kepala = k => { c.beginPath(); c.ellipse(k, .5, .3, .22, -.35, 0, TAU); c.fill(); c.beginPath(); c.moveTo(k + .27, .42); c.lineTo(k + .27, -.72); c.stroke(); };
  kepala(0); if (ganda) { kepala(.86); c.lineWidth = .24; c.beginPath(); c.moveTo(.27, -.66); c.lineTo(1.13, -.72); c.stroke(); } else { c.beginPath(); c.moveTo(.27, -.72); c.quadraticCurveTo(.4, -.36, .74, -.24); c.stroke(); }
  c.restore();
}

document.querySelectorAll('.lagu').forEach(el => {
  const q = s => el.querySelector(s), k = el.dataset.lagu, { d, b } = DATA[k], P = PALET[k], n = b.map(s => [...s].map(Number));
  const kartu = el.closest('.dev'), dalam = kartu.querySelector('.dev-in'), foto = kartu.querySelector('.dev-foto'), judul = q('.lg-judul').textContent, tombol = q('.lg-main'), geser = q('input'), waktu = q('.lg-waktu span');
  const audio = new Audio(); audio.preload = 'none'; audio.loop = true; audio.src = `assets/lagu/${k}.mp3`;
  let mau = false, menggeser = false, jam = 0, energi = 0, hidup = false;      // energi: 0 diam, 1 sedang bunyi (naik-turun halus)

  /* ---------- gelombang: seluruh lagu dalam 44 batang, yang dekat titik putar ikut goyang ---------- */
  const kg = q('.lg-gel canvas'), cg = kg.getContext('2d');
  const tinggi = Array.from({ length: BATANG }, (_, i) => { const a = Math.floor(i * n[0].length / BATANG), z = Math.floor((i + 1) * n[0].length / BATANG); let s = 0; for (let j = a; j < z; j++) s += n[1][j] + n[2][j] + n[3][j] + n[0][j] * .7; return s / (z - a) / 33; });
  const puncak = Math.max(...tinggi);
  let gw = 0, gh = 0;
  const ukurGelombang = () => { const r = Math.min(3, devicePixelRatio || 1); gw = kg.clientWidth; gh = kg.clientHeight; if (!gw) return; kg.width = gw * r; kg.height = gh * r; cg.setTransform(r, 0, 0, r, 0, 0); gelombang(); };
  const pita = [0, 0, 0, 0, 0];                                // tinggi tiap pita nada: naik cepat, turun pelan
  function gelombang() {
    if (!gw) return;
    const maju = jam / d, px = maju * gw, y = gh / 2, jarak = gw / BATANG;
    cg.clearRect(0, 0, gw, gh); cg.lineCap = 'round'; cg.lineWidth = Math.min(3, jarak * .56);
    for (let i = 0; i < BATANG; i++) {
      const x = (i + .5) * jarak, dekat = Math.exp(-(((x - px) / (gw * .075)) ** 2)) * energi, t = 1.5 + (tinggi[i] / puncak) * (gh * .29) * (1 - dekat * .35) + dekat * pita[i % 5] * gh * .3, lewat = klem((px - x) / jarak + .5, 0, 1);
      cg.strokeStyle = 'rgba(255,255,255,.26)'; cg.globalAlpha = 1 - lewat; cg.beginPath(); cg.moveTo(x, y - t); cg.lineTo(x, y + t); if (lewat < 1) cg.stroke();
      if (lewat) { cg.strokeStyle = dekat > .25 ? `rgb(${P.isi})` : `rgb(${P.c})`; cg.globalAlpha = lewat; cg.stroke(); }
    }
    cg.globalAlpha = 1;
    if (jam || energi) { const r = 3 + pita[0] * 2.2 * energi, g = cg.createRadialGradient(px, y, 0, px, y, r * 3.6); g.addColorStop(0, `rgba(${P.tepi},.95)`); g.addColorStop(.28, `rgba(${P.isi},.75)`); g.addColorStop(1, `rgba(${P.c},0)`); cg.fillStyle = g; cg.fillRect(px - r * 4, y - r * 4, r * 8, r * 8); cg.fillStyle = '#fff'; cg.beginPath(); cg.arc(px, y, r, 0, TAU); cg.fill(); }
  }
  new ResizeObserver(ukurGelombang).observe(kg);

  /* ---------- panggung: satu canvas di antara foto dan tulisan ---------- */
  let T = null, bintang, tepi = 0, garis = 0, tb = { x: 0, y: 0 }, fasa = 0, ketuk = 0, hitung = 0, lalu = 0;
  const notnot = [], sinar = new Float32Array(32);
  const piringan = q('.lg-piringan b').animate({ transform: ['rotate(0)', 'rotate(360deg)'] }, { duration: 1500, iterations: Infinity }); piringan.playbackRate = 0;
  const tulisan = kartu.querySelector('.dev-tx'), ukurKartu = () => { tepi = foto.offsetHeight; garis = tulisan.offsetTop + tulisan.querySelector('p').offsetTop - 3; const a = dalam.getBoundingClientRect(), r = tombol.getBoundingClientRect(), z = dalam.offsetWidth / (a.width || 1); tb = { x: (r.left + r.width / 2 - a.left) * z, y: (r.top + r.height / 2 - a.top) * z }; };

  function langkah(c, t, T) {
    const dt = klem(t - lalu, 0, .05); lalu = t;
    energi += ((hidup ? 1 : 0) - energi) * (1 - Math.exp(-dt / (hidup ? .35 : .5))); if (!hidup && energi < .004) energi = 0;
    // jam dihaluskan: ikut detik layar, dikoreksi pelan ke posisi lagu yang sebenarnya
    if (hidup && !menggeser) { jam += dt; let s = audio.currentTime % d - jam; if (Math.abs(s) > d / 2) s -= Math.sign(s) * d; jam = Math.abs(s) > .25 ? audio.currentTime % d : (jam + s * .12 + d) % d; }
    for (let j = 0; j < 5; j++) { const v = hidup ? nada(n, j, jam) : 0; pita[j] += (v - pita[j]) * (1 - Math.exp(-dt / (v > pita[j] ? .035 : .16))); }
    // piringan: mulai pelan lalu stabil, berhentinya juga pelan, seperti meja putar
    const laju = energi > .985 && hidup ? 1 : energi; if (Math.abs(piringan.playbackRate - laju) > .004) piringan.playbackRate = laju;
    // ketukan: bas yang tiba-tiba naik
    ketuk = Math.max(0, ketuk - dt); const bas = hidup ? nada(n, 0, jam) : 0;
    if (hidup && bas > .42 && bas - pita[0] > .05 && !ketuk) {
      ketuk = .24; hitung++; bintang.vy -= 90 + bas * 120;
      if (hitung % 4 === 0) bintang.pusing = TAU;
      if (notnot.length < 9) notnot.push({ x: bintang.x + acak(-8, 8), y: bintang.y - bintang.s * .4, a: 0, u: acak(1.5, 2.3), s: acak(9, 14), g: hitung % 3 === 0, f: acak(0, TAU), v: acak(26, 44), w: Math.random() < .4 ? P.tepi : P.isi });
      T.letus(bintang.x, bintang.y, P.c, 3, 60, .8);
    }
    T.tahan = energi ? 11 : 24;                                // santai: 30 gambar per detik cukup; lagu jalan: penuh
    if (!energi) return;

    // pita cahaya: tiga lapis, muncul dari atas baris about supaya tulisannya tidak tercoret
    c.save(); c.globalCompositeOperation = 'lighter';
    const W = T.w, alas = garis;
    [[0, 1.5, 62, .9, P.c, .34], [2, 2.6, 46, -1.3, P.isi, .24], [4, 4.3, 30, 1.9, P.tepi, .16]].forEach(([j, gel, amp, kec, warna, al], i) => {
      const kuat = (.16 + pita[j] * .62 + pita[Math.max(0, j - 1)] * .34) * energi; c.beginPath(); c.moveTo(0, alas);
      for (let x = 0; x <= W; x += 6) { const u = x / W, amplop = Math.sin(u * Math.PI) ** .7, o = .55 + .3 * Math.sin(u * gel * TAU + t * kec) + .15 * Math.sin(u * gel * 2.3 * TAU - t * kec * 1.7 + i); c.lineTo(x, alas - amp * kuat * amplop * o * 1.25); }
      c.lineTo(W, alas);
      const g = c.createLinearGradient(0, alas - amp, 0, alas); g.addColorStop(0, `rgba(${warna},${al * 1.5})`); g.addColorStop(1, `rgba(${warna},0)`); c.fillStyle = g; c.fill();
      c.strokeStyle = `rgba(${warna},${al * 2.2 * energi})`; c.lineWidth = 1.4 - i * .3; c.stroke();
    });

    // sinar melingkar di sekeliling tombol putar
    c.lineCap = 'round'; c.lineWidth = 2.1; c.strokeStyle = `rgb(${P.c})`;
    for (let i = 0; i < 32; i++) {
      const j = Math.abs(((i / 32 * 10) % 10) - 5), a0 = Math.min(4, Math.floor(j)), f = j - a0, v = pita[a0] * (1 - f) + pita[Math.min(4, a0 + 1)] * f; sinar[i] += (v - sinar[i]) * .5;
      const a = i / 32 * TAU - Math.PI / 2 + t * .25, r = 25.5, l = 1 + sinar[i] * 8 * energi; c.globalAlpha = (.35 + sinar[i] * .65) * energi;
      c.beginPath(); c.moveTo(tb.x + Math.cos(a) * r, tb.y + Math.sin(a) * r); c.lineTo(tb.x + Math.cos(a) * (r + l), tb.y + Math.sin(a) * (r + l)); c.stroke();
    }
    c.restore();
    // not-not yang keluar dari perinya
    for (let i = notnot.length; i--;) { const o = notnot[i]; o.a += dt; if (o.a > o.u) { notnot.splice(i, 1); continue; } const m = o.a / o.u; c.globalAlpha = Math.min(1, m * 6) * (1 - m) * .95; c.fillStyle = c.strokeStyle = `rgb(${o.w})`; not(c, o.x + Math.sin(o.a * 3 + o.f) * 9, o.y - o.v * o.a, o.s * (.7 + Math.min(.3, m * 2)), Math.sin(o.a * 2.4 + o.f) * .3, o.g); }
    c.globalAlpha = 1;
    gelombang();
  }

  function siapkan() {
    if (T || diam() || !dalam.offsetWidth) return;
    ukurKartu();
    T = new Taman([kartu.querySelector('.dev-peri')], { ukuran: dalam, sebelum: langkah, bara: 90, tahan: 24 });
    new ResizeObserver(ukurKartu).observe(dalam);
    // bintangnya: santai di belakang tulisan; begitu lagu jalan, dia joget di garis bawah foto
    const santai = jelajah(T => [.1, tepi / T.h * .98, .92, .9], [1.8, 4]);
    bintang = T.tambah({ jenis: k, s: 40, x: T.w * .8, y: tepi + 30, kaku: 12, redam: 4.6, lambat: .5, debu: .7, alfa: .66, otak(p, t, dt, T) {
      const e = energi; p.s = 40 + e * 14; p.tampak = 1 + e * .5; p.debu = .7 + e * .7;
      if (!hidup) { p.kaku = 12; p.redam = 4.6; p.lambat = .5; return santai(p, t, dt, T); }
      p.kaku = 34; p.redam = 6.2; p.lambat = .12; fasa += dt * (.75 + pita[1] * 1.5 + pita[2] * .8);
      p.tx = T.w * (.5 + .37 * Math.sin(fasa)); p.ty = garis - 40 - Math.sin(fasa * 2) * 20;                                    // angka delapan
    } });
    for (let i = 0; i < 3; i++) T.tambah({ jenis: i === 1 ? 'emas' : k, s: acak(15, 22), x: acak(0, T.w), y: acak(tepi, T.h), kaku: 7, redam: 3.6, lambat: .6, debu: .6, alfa: .5, otak(p, t, dt, T) { p.kaku = 7 + energi * 9; (p.jj ||= jelajah(T => [.05, tepi / T.h * (energi > .3 ? .62 : .96), .96, .95], [1.4, 3.6]))(p, t, dt, T); } });
  }
  // hanya digambar selama kartunya kelihatan
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { siapkan(); T?.mulai(); } else if (!hidup) T?.henti(); }).observe(dalam);

  const tulis = () => {
    const t = Math.min(audio.currentTime, d); waktu.textContent = mnt(t);
    if (!menggeser) geser.value = t;
    geser.setAttribute('aria-valuetext', `${mnt(t)} dari ${mnt(d)}`);
    if (!T) { jam = t; gelombang(); }                            // tanpa panggung (kurangi gerakan): posisi lagu tetap maju
  };
  const keadaan = s => {
    el.dataset.s = s; hidup = s === 'main';
    tombol.setAttribute('aria-pressed', s === 'main' || s === 'muat'); tombol.setAttribute('aria-label', (s === 'main' || s === 'muat' ? 'Jeda ' : 'Putar ') + judul);
  };
  const jeda = () => { mau = false; audio.pause(); keadaan(''); };
  const gagal = () => { jeda(); q('.lg-judul').textContent = 'Lagunya gagal dimuat, coba lagi'; };
  function putar() {
    semua.forEach(x => x !== jeda && x());                      // satu lagu saja yang bunyi
    siapkan(); T?.mulai(); if (T) ukurKartu();
    mau = true; q('.lg-judul').textContent = judul; keadaan('muat');
    if (audio.error) audio.load();
    audio.play().catch(e => { if (mau && e.name !== 'AbortError') gagal(); });
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: judul, artist: 'Muui', artwork: [{ src: `assets/dev-${k}.webp`, type: 'image/webp' }] });
      navigator.mediaSession.setActionHandler('play', putar); navigator.mediaSession.setActionHandler('pause', jeda);
    }
  }
  semua.push(jeda);

  audio.addEventListener('playing', () => { if (mau) keadaan('main'); });
  audio.addEventListener('waiting', () => { if (mau) keadaan('muat'); });
  audio.addEventListener('pause', () => { if (mau && !audio.ended) jeda(); });        // dijeda sistem, misal ada telepon
  audio.addEventListener('timeupdate', tulis);
  audio.addEventListener('seeked', () => { jam = audio.currentTime % d; tulis(); gelombang(); });
  tombol.addEventListener('click', () => mau ? jeda() : putar());
  geser.addEventListener('input', () => {
    menggeser = true; const t = Math.min(+geser.value, d - .05);
    jam = t; gelombang(); waktu.textContent = mnt(t); audio.currentTime = t;
  });
  geser.addEventListener('change', () => { menggeser = false; });
});

/* keluar dari halaman Developer: lagu berhenti, karena tombolnya sudah tidak kelihatan */
addEventListener('hashchange', () => { if (document.body.dataset.view !== 'developer') semua.forEach(f => f()); });
