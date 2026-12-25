// Gerbang "bukan bot": Cloudflare Turnstile, muncul setiap web dibuka.
// Dua peri (Muui pink, Jelan biru) jaga di depan gerbang; begitu lolos, mereka buka kuncinya dan narik dua daun gerbangnya.
import { $, reduced } from './utils.js';
import { Taman, jelajah, PALET, acak } from './peri.js';

const SITEKEY = '0x4AAAAAAGomETTxK9ZZZW9O';
let sesi = '', exp = 0, menunggu = null;

export const token = () => sesi;
export const kedaluwarsa = () => { sesi = ''; exp = 0; };

const muatSkrip = () => new Promise((ok, gagal) => {
  if (window.turnstile) return ok();
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.async = true; s.onload = ok;
  s.onerror = () => { s.remove(); gagal(new Error('Pengecekannya nggak kebuka. Cek internet kamu, terus coba lagi.')); };
  document.head.append(s);
});

const pesanKode = c => /^1102/.test(c) ? 'Alamat web ini belum didaftarin di Turnstile (kode ' + c + ').'
  : /^1101/.test(c) ? 'Site key Turnstile salah (kode ' + c + ').'
  : 'Pengecekannya gagal' + (c ? ' (kode ' + c + ')' : '') + '. Coba sekali lagi.';

/* ---------- teks tiap tahap: muat -> tantang -> periksa -> ok / gagal ---------- */
const TEKS = {
  muat: ['Bentar ya', 'Gerbangnya lagi disiapin.'],
  tantang: ['Ketuk dulu gerbangnya', 'Kalau disuruh centang, centang aja. Cuma mau mastiin kamu bukan bot.'],
  periksa: ['Lagi dicek', 'Perinya lagi nyocokin kuncinya.'],
  ok: ['Silakan masuk', 'Kuncinya cocok.'],
  gagal: ['Kuncinya macet', '']
};
let morf = null;                                                  // judul berganti huruf demi huruf (torph); kalau belum termuat, teks biasa
import('./pustaka/torph.js').then(m => { if (!reduced()) { morf = new m.TextMorph({ element: $('gt'), locale: 'id', duration: 460 }); morf.update(TEKS[$('gate').dataset.state][0]); } }).catch(() => {});
const tahap = (k, ket) => {
  $('gate').dataset.state = k;
  if (morf) morf.update(TEKS[k][0]); else $('gt').textContent = TEKS[k][0];
  $('gd').textContent = ket || TEKS[k][1];
};
const jeda = ms => new Promise(ok => setTimeout(ok, ms));

/* ---------- adegan ---------- */
function adegan() {
  const gate = $('gate'), T = new Taman([$('gBelakang'), $('gDepan')], { ukuran: gate }), hp = T.w < 760, pendek = T.h < 521;
  // titik kunci dan lebar daun, dihitung dari ukuran aslinya di layar
  let K = {}; const ukur = () => { const r = $('gKunci').getBoundingClientRect(), d = document.querySelector('.g-daun').offsetWidth; K = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2, d }; };
  ukur();
  let mode = 'jaga', sejak = 0, buka = 0;
  const S = pendek ? 58 : hp ? 82 : 100, tengah = K.x;
  const otak = sisi => {
    const kotakSisi = () => { const a = (K.x + sisi * K.d * .3) / T.w, b = (K.x + sisi * Math.min(K.d * 1.05, T.w * .5 - 30)) / T.w; return [Math.min(a, b), .12, Math.max(a, b), K.y / T.h - .02]; };
    const santai = jelajah(() => Math.random() < .22 ? [.12, .16, .88, .34] : kotakSisi(), [1.5, 3.4]);
    return (p, t) => {
      p.lihat = 0;
      if (mode === 'jaga') { p.kaku = 24; p.redam = 6; p.lambat = .3; santai(p, t, 0, T); if (p.laju < .15) p.lihat = K.x; }
      else if (mode === 'periksa') {                               // muterin kunci: jejak cahayanya jadi tanda sedang memuat
        const a = (t - sejak) * 5.2 + (sisi > 0 ? 0 : Math.PI), R = K.r + S * .52;
        p.kaku = 120; p.redam = 15; p.lambat = .05; p.tx = K.x + Math.cos(a) * R * 1.12; p.ty = K.y + Math.sin(a) * R * .82;
      } else if (mode === 'kaget') { p.kaku = 30; p.redam = 6; p.lambat = .06; p.tx = K.x + sisi * K.d * .72; p.ty = K.y - S * .5; p.lihat = K.x; }
      else if (mode === 'buka') {                                  // megang kunci -> narik daunnya -> terbang lewat depan layar
        const u = buka, tarik = Math.min(1, u / .62), lepas = Math.max(0, (u - .5) / .5);
        p.kaku = 150; p.redam = 20; p.lambat = .03; p.ulur = lepas ? 0 : 1; p.lihat = lepas ? 0 : K.x + sisi * 999 * (u > .02 ? 1 : -1);
        p.tx = K.x + sisi * (S * .2 + tarik * tarik * K.d * .8 + lepas * lepas * T.w * .9); p.ty = K.y - S * .1 - lepas * T.h * .3;
        p.s = S * (1 + lepas * 1.5); p.debu = 1.6;
      }
    };
  };
  const muui = T.tambah({ jenis: 'muui', s: S, lapis: 1, x: -60, y: T.h * .2, otak: otak(-1) });
  const jelan = T.tambah({ jenis: 'jelan', s: S * 1.03, lapis: 1, x: T.w + 60, y: T.h * .3, otak: otak(1) });
  // peri kecil di kejauhan, terbang di belakang jeruji
  for (let i = 0; i < (hp ? 4 : 7); i++) T.tambah({ jenis: i % 3 === 1 ? 'emas' : 'merah', s: acak(20, 33), lapis: 0, x: acak(0, T.w), y: acak(.1, .5) * T.h, kaku: 9, redam: 4, lambat: .6, alfa: .92, otak: jelajah([.03, .08, .97, .56], [1.6, 5]) });
  T.hujanKelopak(hp ? 9 : 16);

  if (reduced()) { muui.x = muui.gx = K.x - K.d * .6; jelan.x = jelan.gx = K.x + K.d * .6; muui.arah = 1; jelan.arah = -1; muui.otak = p => { p.tx = K.x - K.d * .6; p.ty = K.y - S * 1.4; }; jelan.otak = p => { p.tx = K.x + K.d * .6; p.ty = K.y - S * .9; }; T.diam(); }
  else T.mulai();
  const putarLayar = () => ukur(); addEventListener('resize', putarLayar);

  return {
    mode(m) { if (mode !== m) sejak = T.t; mode = m; },
    async kaget() { mode = 'kaget'; T.letus(K.x, K.y, '255,120,110', 16, 130, .8, 1); await jeda(900); if (mode === 'kaget') mode = 'jaga'; },
    /* kunci terbuka -> daun mengayun ke dalam -> kamera maju menembus gerbang -> isi web kelihatan */
    async buka(terlihat) {
      const q = s => gate.querySelector(s), hidup = [];
      if (reduced()) { await jeda(350); terlihat(); const a = gate.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); await a.finished; return () => a.cancel(); }
      const main = (el, titik, o) => { const a = el.animate(titik, { fill: 'both', ...o }); hidup.push(a); return a; };
      const ayun = 'cubic-bezier(.62,.02,.22,1)', lama = 1250;
      mode = 'buka'; sejak = T.t; await jeda(300);
      T.letus(K.x, K.y, PALET.muui.c, 34, 330, 1.1, 1); T.letus(K.x, K.y, PALET.jelan.c, 34, 330, 1.1, 1); T.letus(K.x, K.y, '255,226,200', 22, 200, 1.3, 1);
      main(q('.g-kunci'), [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.22)', opacity: 1, offset: .35 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
      await jeda(190); gate.classList.add('buka');
      const mulai = performance.now(); T.sebelum = () => { buka = Math.min(1, (performance.now() - mulai) / lama); };
      main(q('.g-daun.kiri'), { transform: ['rotateY(0)', 'rotateY(84deg)'] }, { duration: lama, easing: ayun });
      main(q('.g-daun.kanan'), { transform: ['rotateY(0)', 'rotateY(-84deg)'] }, { duration: lama, easing: ayun });
      main(q('.g-sinar'), [{ opacity: 0, transform: 'scale(.12,.5)' }, { opacity: 1, transform: 'scale(.55,.8)', offset: .42 }, { opacity: 0, transform: 'scale(1.7)' }], { duration: lama, easing: 'ease-in-out' });
      main(q('.g-dunia'), { transform: ['scale(1)', 'scale(1.06)', 'scale(2.3)'], offset: [0, .35, 1] }, { duration: lama + 150, easing: 'cubic-bezier(.5,0,.4,1)' });
      main(q('.g-kabut'), { opacity: [1, 0] }, { duration: 620, delay: 380, easing: 'ease-out' });
      await jeda(560); terlihat();
      main(q('.g-langit'), { opacity: [1, 0] }, { duration: 480, easing: 'ease-out' }); main($('gBelakang'), { opacity: [1, 0] }, { duration: 300 });
      main(q('.g-dunia'), { opacity: [1, 1, 0], offset: [0, .5, 1] }, { duration: 760 });
      await jeda(620); await main($('gDepan'), { opacity: [1, 0] }, { duration: 260 }).finished;
      return () => hidup.forEach(a => a.cancel());
    },
    tutup() { removeEventListener('resize', putarLayar); T.buang(); }
  };
}

function tantangan(kotak) {
  return new Promise((ok, gagal) => {
    kotak.replaceChildren();
    let id;
    const akhir = f => v => { try { window.turnstile.remove(id); } catch (_) {} kotak.replaceChildren(); f(v); };
    id = window.turnstile.render(kotak, {
      sitekey: SITEKEY, theme: 'dark', language: 'id', retry: 'never', size: 'normal',
      callback: akhir(ok),
      'error-callback': c => { akhir(gagal)(new Error(pesanKode(c))); return true; },
      'expired-callback': () => akhir(gagal)(new Error('Kelamaan nunggu, pengecekannya kedaluwarsa. Ulang ya.'))
    });
  });
}

async function jalan() {
  const gate = $('gate'), ulang = $('gulang');
  document.body.classList.add('gated'); gate.classList.remove('buka'); gate.hidden = false;
  const layar = adegan();
  for (;;) {
    ulang.hidden = true; tahap('muat'); layar.mode('jaga');
    try {
      await muatSkrip();
      tahap('tantang');
      const tk = await tantangan($('ts'));
      tahap('periksa'); layar.mode('periksa');
      const r = await fetch('/api/verifikasi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tk }) });
      const d = await r.json().catch(() => ({}));
      if (!d.ok) throw new Error(d.error || 'Pengecekannya gagal. Coba sekali lagi.');
      sesi = d.sesi; exp = d.exp;
      tahap('ok');
      break;
    } catch (e) {
      tahap('gagal', e.message || 'Pengecekannya gagal. Coba sekali lagi.'); layar.kaget();
      ulang.hidden = false;
      await new Promise(ok => ulang.addEventListener('click', ok, { once: true }));
    }
  }
  const beres = await layar.buka(() => {
    document.body.classList.remove('gated');
    dispatchEvent(new Event('muui:masuk'));                      // isi web masuk selagi gerbang terbuka
  });
  gate.hidden = true; layar.tutup(); beres();
}

/* selesai kalau sudah lolos verifikasi (atau setelah pengunjung menyelesaikannya) */
export function pastikan() {
  if (sesi && Date.now() < exp - 60000) return Promise.resolve();
  return menunggu || (menunggu = jalan().finally(() => { menunggu = null; }));
}
