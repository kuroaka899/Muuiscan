// Navigasi (#home, #tools, #tools/Kategori, #cek, #activity, #developer), info perangkat, dan animasi
import * as riwayat from './history.js';
import { buatSheet } from './sheet.js';
import { diam } from './pegas.js';
import { Taman, jelajah, acak as acakPeri } from './peri.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RECENT = 'muui.recent';
const baca = () => { try { const a = JSON.parse(localStorage.getItem(RECENT)); return Array.isArray(a) ? a : []; } catch { return []; } };
const tulis = a => { try { localStorage.setItem(RECENT, JSON.stringify(a)); } catch {} };

/* ---------- halaman ---------- */
// urutannya sama dengan bilah menu, supaya arah geser halaman cocok dengan letak tombolnya
const URUT = { home: 0, cek: .5, tools: 1, activity: 2, developer: 3 };
const posisi = new Map(); let kini = null, maju = true, kunci = '';
history.scrollRestoration = 'manual';
const pergi = hash => { maju = true; location.hash = hash; };
document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) maju = true; }, true);

// kartu developer masuk bergantian saat pertama dibuka; berikutnya langsung tampil
function kenalan() {
  const v = $('#v-developer'); if (v.dataset.sudah) return;
  v.dataset.sudah = 1; v.classList.add('kenalan'); setTimeout(() => v.classList.remove('kenalan'), 1600);
}
$$('.dev-foto img').forEach(i => { const rusak = () => i.remove(); i.complete && !i.naturalWidth && i.currentSrc ? rusak() : i.addEventListener('error', rusak); });   // foto gagal: tampil huruf depan

function rute() {
  let [hal, cat] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (hal === 'profile') hal = 'developer';        // tautan lama tetap jalan
  if (!(hal in URUT)) hal = 'home';
  const dari = kini, pindah = dari !== hal; kini = hal;
  $$('.view').forEach(v => { v.hidden = v.dataset.view !== hal; });
  const nav = hal === 'cek' ? 'home' : hal;
  $$('.dock a').forEach((a, i) => {
    const on = a.dataset.nav === nav;
    if (on) { a.setAttribute('aria-current', 'page'); $('.dock').style.setProperty('--at', i); } else a.removeAttribute('aria-current');
  });
  document.body.dataset.view = hal;
  if (hal === 'tools') dispatchEvent(new CustomEvent('muui:cat', { detail: { cat: cat || 'Semua', cari: '' } }));
  if (hal === 'activity') aktivitas();
  if (hal === 'developer') kenalan();
  kunci = location.hash;
  scrollTo({ top: maju ? 0 : posisi.get(kunci) || 0, behavior: 'instant' });   // tombol back: kembali ke posisi terakhir
  maju = false;
  if (dari && pindah) {
    const arah = Math.sign(URUT[hal] - URUT[dari]) * 18, tegak = innerWidth >= 980;
    $('#v-' + hal).animate(diam() ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ opacity: 0, transform: tegak ? `translate3d(0,${arah}px,0)` : `translate3d(${arah}px,0,0)` }, { opacity: 1, transform: 'none' }],
      { duration: diam() ? 140 : 240, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
}
addEventListener('hashchange', rute);

/* ---------- menu & cari ---------- */
const menu = $('#menu'), btnMenu = $('#btnMenu');
const laci = buatSheet($('.menu-panel'), $('.menu-back'), () => { menu.hidden = true; document.body.style.overflow = ''; }, { sumbu: 'x' });
btnMenu.onclick = () => { menu.hidden = false; document.body.style.overflow = 'hidden'; btnMenu.setAttribute('aria-expanded', 'true'); laci.buka(); };
menu.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a && !e.target.closest('[data-x]')) return;
  btnMenu.setAttribute('aria-expanded', 'false');
  if (a) { e.preventDefault(); if (a.getAttribute('href') !== (location.hash || '#home')) { maju = true; return laci.pindah(a.getAttribute('href')); } }
  laci.tutup();
});
$('#btnSearch').onclick = () => {
  if (kini !== 'tools') { history.pushState(null, '', '#tools'); maju = true; rute(); }
  $('#toolSearch').focus();
};

/* ---------- aktivitas ---------- */
$('#toolGrid').addEventListener('click', e => {
  const c = e.target.closest('[data-open]'); if (!c) return;
  const x = { p: c.dataset.open, n: c.querySelector('h3').textContent, c: c.querySelector('.tcat').textContent };
  tulis([x, ...baca().filter(y => y.p !== x.p)].slice(0, 8));
}, true);

function baris(judul, ket, aksi) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'row-item';
  const s = document.createElement('b'), k = document.createElement('small'); s.textContent = judul; k.textContent = ket;
  b.append(s, k); b.onclick = aksi; return b;
}
function isiList(el, items, kosong) {
  if (items.length) return el.replaceChildren(...items);
  const p = document.createElement('p'); p.className = 'mu-empty'; p.textContent = kosong; el.replaceChildren(p);
}
function aktivitas() {
  $('#btnWipe').hidden = !baca().length && !riwayat.semua().length;
  isiList($('#recentTools'), baca().map(x => baris(x.n, x.c, () => {
    pergi('tools');
    setTimeout(() => {          // buka lagi tool-nya lewat kotak cari
      const q = $('#toolSearch'); q.value = x.n; q.dispatchEvent(new Event('input'));
      [...$$('#toolGrid [data-open]')].find(c => c.dataset.open === x.p)?.click();
    }, 60);
  })), 'Belum ada tool yang dibuka.');
  isiList($('#recentCek'), riwayat.semua().map(x => baris(x.n || x.u, x.u + ' (' + x.z + ')', () => {
    pergi('cek');
    setTimeout(() => { $('#u').value = x.u; $('#z').value = x.z; $('#f').requestSubmit(); }, 60);
  })), 'Belum ada akun yang dicek.');
}
$('#btnWipe').onclick = () => { tulis([]); riwayat.kosongkan(); $('#history').hidden = true; aktivitas(); };

/* ---------- info perangkat ---------- */
const isi = (k, t) => { const e = $('#i-' + k); if (e) e.textContent = t; };
const ua = navigator.userAgent;
isi('device', /Android/i.test(ua) ? 'Android' : /iPhone/i.test(ua) ? 'iPhone'
  : /iPad/i.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad'
  : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Lainnya');
isi('browser', [[/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung'],
  [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']].find(([r]) => r.test(ua))?.[1] || 'Lainnya');
function status() {
  const e = $('#i-status'), dot = document.createElement('i'); dot.className = navigator.onLine ? 'mu-ok' : 'mu-ok off';
  e.replaceChildren(dot, navigator.onLine ? 'Online' : 'Offline');
}
addEventListener('online', status); addEventListener('offline', status); status();
const tanpaBatre = () => { isi('batre', 'N/A'); $('.batt').hidden = true; };
if (navigator.getBattery) navigator.getBattery().then(b => {
  const up = () => { const n = Math.round(b.level * 100); isi('batre', n + '%' + (b.charging ? ' ⚡' : '')); $('#i-bar').style.transform = `scaleX(${b.level})`; };
  b.addEventListener('levelchange', up); b.addEventListener('chargingchange', up); up();
}).catch(tanpaBatre); else tanpaBatre();
fetch('/api/info').then(r => r.json()).then(d => {
  if (!d.negara) throw 0;
  const bendera = [...d.negara].map(c => String.fromCodePoint(127397 + c.charCodeAt())).join('');
  isi('negara', bendera + ' ' + new Intl.DisplayNames(['id'], { type: 'region' }).of(d.negara));
}).catch(() => isi('negara', 'N/A'));

/* ---------- latar: bara api (CSS, jalan di compositor, tanpa JavaScript tiap frame) ---------- */
{
  const acak = (a, b) => a + Math.random() * (b - a), kotak = $('.bara');
  kotak.append(...Array.from({ length: innerWidth < 700 ? 9 : 13 }, () => {
    const i = document.createElement('i'), t = acak(9, 18);
    i.style.cssText = `left:${acak(0, 100).toFixed(1)}%;width:${acak(8, 19).toFixed(1)}px;--geser:${acak(-50, 50).toFixed(0)}px;--naik:${acak(-95, -55).toFixed(0)}vh;animation-duration:${t.toFixed(1)}s;animation-delay:${(-t * Math.random()).toFixed(1)}s`;
    return i;
  }));
}

/* ---------- latar: peri terbang di belakang isi web ---------- */
if (!diam()) {
  const hp = innerWidth < 700, T = new Taman([$('#periLatar')], { ukuran: $('.fx'), rapat: 1.5, bara: 60, tahan: 24 });
  ['merah', 'emas', 'muui', 'jelan', 'merah', 'emas'].slice(0, hp ? 4 : 6).forEach((jenis, i) => T.tambah({ jenis, s: acakPeri(30, hp ? 42 : 54), x: acakPeri(0, innerWidth), y: acakPeri(0, innerHeight), kaku: 7, redam: 3.6, lambat: .7, debu: .8, alfa: .9, otak: jelajah([.02, .06, .98, .94], [1.8, 5]) }));
  const cocokkan = () => /\b(gated|modal-on)\b/.test(document.body.className + ' ' + document.documentElement.className) || document.hidden ? T.henti() : T.mulai();
  const lihat = new MutationObserver(cocokkan), o = { attributes: true, attributeFilter: ['class'] };
  lihat.observe(document.body, o); lihat.observe(document.documentElement, o); document.addEventListener('visibilitychange', cocokkan); cocokkan();
}

/* ---------- kartu & banner mengikuti kursor (hanya perangkat ber-kursor) ---------- */
if (!diam() && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  // Nilai mengejar kursor seperti pegas; transform ditulis langsung ke elemennya, dan berhenti sendiri kalau sudah diam.
  const ikut = (el, tulis, ...lapis) => {
    const layer = v => lapis.forEach(n => { n.style.willChange = v; });   // layer GPU hanya selama bergerak
    let r, x = 0, y = 0, tx = 0, ty = 0, id = 0, akhir = 0;
    const langkah = t => {
      const k = 1 - Math.exp(-Math.min(40, t - (akhir || t - 16)) / 70); akhir = t;
      x += (tx - x) * k; y += (ty - y) * k;
      const jalan = Math.abs(tx - x) + Math.abs(ty - y) > .002;
      if (!jalan) { x = tx; y = ty; }
      tulis(x, y, r); id = jalan ? requestAnimationFrame(langkah) : (akhir = 0);
      if (!jalan && !tx && !ty) layer('');
    };
    const mulai = () => { if (!id) id = requestAnimationFrame(langkah); };
    el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); layer('transform'); });
    el.addEventListener('pointermove', e => { r ||= el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; mulai(); });
    el.addEventListener('pointerleave', () => { tx = ty = 0; mulai(); });
  };
  $$('.ft').forEach(el => {
    const c = document.createElement('i'); c.className = 'ft-cahaya'; el.prepend(c);
    ikut(el, (x, y, r) => {
      el.style.transform = x || y ? `perspective(700px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)` : '';
      c.style.transform = `translate3d(${((x + .5) * r.width).toFixed(1)}px,${((y + .5) * r.height).toFixed(1)}px,0)`;
    }, el, c);
  });
  const foto = $('.hero-img');
  ikut($('.hx'), (x, y) => { foto.style.transform = `translate3d(${(-x * 14).toFixed(1)}px,${(-y * 10).toFixed(1)}px,0)`; }, foto);
}

/* ---------- mulai ---------- */
rute();
// isi beranda muncul bergantian sekali saja saat baru masuk, bukan tiap kali balik ke beranda
addEventListener('muui:masuk', () => { document.body.classList.add('masuk'); setTimeout(() => document.body.classList.remove('masuk'), 1800); }, { once: true });

/* header & bilah cari jadi gelap saat menempel: diamati browser, bukan dihitung tiap kali scroll */
addEventListener('scroll', () => { clearTimeout(gulir.t); gulir.t = setTimeout(gulir, 120); }, { passive: true });
function gulir() { if (kunci === location.hash) posisi.set(kunci, scrollY); }
const tempel = (tanda, el, kelas, atas) => new IntersectionObserver(([e]) => el.classList.toggle(kelas, !e.isIntersecting && e.boundingClientRect.top < atas + 1), { rootMargin: `-${atas}px 0px 0px 0px` }).observe(tanda);
tempel($('#tandaAtas'), $('.mu-top'), 'turun', 0);
tempel($('#tandaCari'), $('.tool-controls'), 'nempel', Math.round($('.mu-top').offsetHeight || 52));
