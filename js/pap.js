// Pap Cecan (kategori di ALL TOOLS): panel penampil gambar, bisa "pap lagi", simpan, dan bagikan.
import * as sfx from './sfx.js';
import { toast } from './utils.js';
import { buatSheet } from './sheet.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const PAP = [
  { k: 'pap-cewek',  name: 'Cewek',  em: '👩', hue: 336, d: 'Pap cewek' },
  { k: 'pap-cowok',  name: 'Cowok',  em: '👨', hue: 214, d: 'Pap cowok' },
  { k: 'pap-femboy', name: 'Femboy', em: '🎀', hue: 288, d: 'Pap femboy' }
];
export const CECAN = [
  { k: 'cecan-brazil',   name: 'Brazil',   em: '🇧🇷', hue: 142, d: 'Cecan Brazil' },
  { k: 'cecan-jepang',   name: 'Jepang',   em: '🇯🇵', hue: 352, d: 'Cecan Jepang' },
  { k: 'cecan-rusia',    name: 'Rusia',    em: '🇷🇺', hue: 220, d: 'Cecan Rusia' },
  { k: 'cecan-india',    name: 'India',    em: '🇮🇳', hue: 28,  d: 'Cecan India' },
  { k: 'cecan-amerika',  name: 'Amerika',  em: '🇺🇸', hue: 232, d: 'Cecan Amerika' },
  { k: 'cecan-italia',   name: 'Italia',   em: '🇮🇹', hue: 160, d: 'Cecan Italia' },
  { k: 'cecan-kolombia', name: 'Kolombia', em: '🇨🇴', hue: 46,  d: 'Cecan Kolombia' }
];
const SEMUA = [...PAP, ...CECAN];
const MAX_RIWAYAT = 12;

/* ---------- panel penampil ---------- */
let sheet = null, ov = null, cur = null, ctrl = null, hitung = 0, riwayat = [], aktif = null, tLink = 0;

function bangun() {
  ov = document.createElement('div');
  ov.className = 'pp-ov';
  ov.innerHTML = `<div class="pp-back" data-x="1"></div>
  <section class="pp-dialog glass" role="dialog" aria-modal="true" aria-labelledby="ppTitle">
    <div class="result-head"><div><span class="eyebrow" id="ppEye">PAP</span><h3 id="ppTitle"></h3></div><button type="button" class="result-close" id="ppClose" aria-label="Tutup">×</button></div>
    <div class="pp-stage" id="ppStage" data-s="load">
      <img class="pp-img" id="ppImg" alt="">
      <div class="pp-skel" aria-hidden="true"><div class="pp-pulse"><i></i><i></i><i></i></div><p>Mengambil gambar…</p></div>
      <div class="pp-err"><p id="ppErr"></p><button type="button" id="ppRetry">Coba lagi</button></div>
      <span class="pp-no" id="ppNo"></span>
    </div>
    <div class="pp-acts">
      <button type="button" class="pp-main" id="ppNext"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0113.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 01-13.7 5.6L4 15.3M4 20v-4.7h4.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Pap lagi</button>
      <a class="pp-sub" id="ppSave" download hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Simpan</a>
      <button type="button" class="pp-sub" id="ppShare" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4l4 4M6 12v6a2 2 0 002 2h8a2 2 0 002-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Bagikan</button>
    </div>
    <div class="pp-chips" id="ppChips" role="tablist" aria-label="Ganti pilihan">${SEMUA.map(it => `<button type="button" role="tab" data-k="${it.k}" style="--h:${it.hue}"><span aria-hidden="true">${it.em}</span>${esc(it.name)}</button>`).join('')}</div>
    <div class="pp-hist" id="ppHist" hidden><span class="pp-hl">Barusan dilihat</span><div class="pp-strip" id="ppStrip"></div></div>
  </section>`;
  document.body.append(ov);
  sheet = buatSheet(ov.querySelector('.pp-dialog'), ov.querySelector('.pp-back'), () => { ov.hidden = true; document.body.style.overflow = ''; });
  const q = id => ov.querySelector('#' + id);
  q('ppClose').onclick = tutup;
  ov.querySelector('[data-x]').onclick = tutup;
  q('ppNext').onclick = () => muat();
  q('ppRetry').onclick = () => muat();
  q('ppChips').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { cur = SEMUA.find(x => x.k === b.dataset.k); muat(); } };
  q('ppStrip').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { ctrl?.abort(); ctrl = null; lihat(riwayat.find(x => x.id === +b.dataset.i)); } };
  q('ppShare').onclick = bagikan;
}

function status(s, pesan) {
  const st = ov.querySelector('#ppStage'); st.dataset.s = s;
  if (s === 'err') sfx.gagal();
  if (s === 'err') ov.querySelector('#ppErr').textContent = pesan || 'Gagal mengambil gambar.';
  ov.querySelector('#ppNext').disabled = s === 'load';
}
function tandaiChip() {
  ov.querySelectorAll('#ppChips [data-k]').forEach(b => { const on = b.dataset.k === cur.k; b.setAttribute('aria-selected', String(on)); b.classList.toggle('on', on); if (on) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); });
  ov.querySelector('#ppTitle').textContent = cur.d;
  ov.querySelector('#ppEye').textContent = cur.k.startsWith('pap') ? 'PAP' : 'CECAN';
  ov.querySelector('.pp-dialog').style.setProperty('--h', cur.hue);
}
function gambarBaru(blob) {
  const id = ++hitung, url = URL.createObjectURL(blob);
  const e = { id, k: cur.k, name: cur.d, url, type: blob.type, blob };
  riwayat.unshift(e);
  while (riwayat.length > MAX_RIWAYAT) { const x = riwayat.pop(); if (x !== aktif) URL.revokeObjectURL(x.url); }
  return e;
}
function ext(t) { return /png/.test(t) ? 'png' : /webp/.test(t) ? 'webp' : /gif/.test(t) ? 'gif' : 'jpg'; }
function lihat(e) {
  if (!e) return;
  aktif = e;
  clearTimeout(tLink); tLink = setTimeout(() => siapkanLink(e), 1200);   // link foto dibuat diam-diam, jadi tombol Bagikan langsung jalan
  const img = ov.querySelector('#ppImg');
  img.onload = () => { status('ok'); sfx.sukses(); };
  img.onerror = () => status('err', 'Gambar tidak bisa ditampilkan. Coba lagi.');
  img.alt = e.name; img.src = e.url;
  if (img.complete && img.naturalWidth) status('ok');   // gambar yang sama dibuka lagi: onload tidak terpicu
  const sv = ov.querySelector('#ppSave'); sv.href = e.url; sv.download = `pap-${e.k}-${e.id}.${ext(e.type)}`; sv.hidden = false;
  ov.querySelector('#ppShare').hidden = false;
  ov.querySelector('#ppNo').textContent = '#' + e.id;
  const c = SEMUA.find(x => x.k === e.k); if (c) { cur = c; tandaiChip(); }
  strip();
}
function strip() {
  const h = ov.querySelector('#ppHist'), s = ov.querySelector('#ppStrip');
  h.hidden = riwayat.length < 2;
  s.innerHTML = riwayat.map(x => `<button type="button" data-i="${x.id}" class="${aktif === x ? 'on' : ''}" aria-label="Lihat #${x.id}"><img src="${x.url}" alt=""></button>`).join('');
}

async function muat() {
  if (!cur) return;
  ctrl?.abort();
  const my = ctrl = new AbortController();
  const habis = setTimeout(() => { my.timedOut = true; my.abort(); }, 45000);
  tandaiChip(); status('load');
  try {
    const r = await fetch('/api/pap?k=' + encodeURIComponent(cur.k) + '&_=' + Date.now(), { signal: my.signal, cache: 'no-store' });
    if (!r.ok) {
      let m = `Server mengembalikan HTTP ${r.status}.`;
      try { const d = await r.json(); m = d.error || m; } catch (_) { }
      throw new Error(m);
    }
    const blob = await r.blob();
    if (!/^image\//.test(blob.type)) throw new Error('Balasan server bukan gambar. Coba lagi.');
    if (my !== ctrl) return;
    lihat(gambarBaru(blob));
  } catch (e) {
    if (my !== ctrl) return;                       // diganti permintaan yang lebih baru
    status('err', my.timedOut ? 'Kelamaan menunggu server sumber. Coba lagi.' : (e.name === 'TypeError' ? 'Koneksi putus. Cek internet lalu coba lagi.' : e.message));
  } finally { clearTimeout(habis); }
}

// Unggah gambar sekali (lewat /api/upload) supaya punya link publik di domain MuuiScan. Hasilnya disimpan di entri gambarnya.
function siapkanLink(e) {
  if (e.link) return Promise.resolve(e.link);
  if (e.linkP) return e.linkP;
  if (!e.blob || e.blob.size > 8 * 1024 * 1024) return Promise.resolve('');
  e.linkP = (async () => {
    try {
      const fd = new FormData();
      fd.append('file', e.blob, `pap-${e.k}-${e.id}.${ext(e.type)}`);
      const r = await fetch('/api/upload', { method: 'POST', body: fd, signal: AbortSignal.timeout(50000) });
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && d.url) { e.link = d.url; return e.link; }
    } catch (_) { /* gagal: nanti dibagikan link web saja */ }
    e.linkP = null;
    return '';
  })();
  return e.linkP;
}

async function bagikan() {
  if (!aktif) return;
  const e = aktif, situs = location.origin + '/';
  let foto = e.link || '';
  if (!foto) { toast('Menyiapkan link foto…'); foto = await siapkanLink(e); }
  if (!foto) toast('Link foto belum bisa dibuat, yang dibagikan link web saja');
  // link web ditaruh paling atas supaya preview Open Graph (gambar, judul, deskripsi) yang muncul di chat
  const teks = `Intip isi akun Mobile Legends dan pap cecan di MuuiScan\n${situs}` + (foto ? `\n\nFoto: ${foto}` : '');
  try {
    if (navigator.share) { await navigator.share({ title: 'MuuiScan', text: teks }); return; }
  } catch (err) { if (err.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(teks); toast(foto ? 'Link web dan link foto disalin' : 'Link disalin'); }
  catch (_) { toast('Tidak bisa membagikan link'); }
}

function buka(it) {
  if (!it) return;
  cur = it;
  if (!ov) bangun();
  const baru = ov.hidden || !sheet.terbuka;
  ov.hidden = false; document.body.style.overflow = 'hidden';
  aktif = null; ov.querySelector('#ppSave').hidden = true; ov.querySelector('#ppShare').hidden = true; ov.querySelector('#ppNo').textContent = '';
  strip(); muat();
  if (baru) sheet.buka();
}
function tutup() {
  if (!ov) return;
  ctrl?.abort(); ctrl = null; clearTimeout(tLink);
  sheet.tutup();
}

export const bukaPap = k => buka(k === 'acak' ? SEMUA[Math.floor(Math.random() * SEMUA.length)] : SEMUA.find(x => x.k === k));
addEventListener('keydown', e => {
  if (!ov || ov.hidden) return;
  if (e.key === 'ArrowRight' && !e.target.closest?.('input,textarea')) { e.preventDefault(); if (!ov.querySelector('#ppNext').disabled) muat(); }
});
