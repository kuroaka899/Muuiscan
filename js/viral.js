// Template Viral (kategori di ALL TOOLS): daftar template tampil langsung di tab dengan video preview yang autoplay.
// Tempel link TikTok -> "Sudah ada di Template Viral" (kartu template yang cocok) -> tap -> editor & export HD.
// Tap template di daftar -> langsung editor.
import { toast } from './utils.js';
import { bukaEditor } from './vedit.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HALAMAN = 20;
const SVG_MUTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SVG_VOL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 010 6M17.7 6.8a7 7 0 010 10.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MAKS_PUTAR = 8;   // batas video yang jalan bersamaan (HP tidak kuat kalau semua diputar)

// Daftar cadangan (dipakai kalau server template lagi tidak bisa dibaca)
const CADANGAN = [[208, '#Ryzenzkidss: Pak Ko Di'], [118, 'zauriprst 9:16 || #120'], [173, 'New Project 19'], [59, 'kau tersenyum mesra'], [68, 'Datang Lagi Lagi'], [197, 'Prstdap || 1203'], [221, 'zyunprst'], [111, '#Ruzenzkidss: Melody Unknow'], [1176, 'Project gabut by'], [110, 'Proyek Baru 201'], [278, 'Kau pikir'], [145, 'Yuraprst 9:16'], [238, 'dentzy_prst | kalau di ceritain mah'], [1505, 'oh adek sayang - prstcuyz'], [69, 'yuraprst instinct 404 hardtekk'], [117, 'zauriprst 1:1 || #120'], [355, 'cr dong bg'], [196, '9:16 | jj tolong aku'], [295, 'Yukaapleset 1:1 #285'], [101, 'Mutzz Cr@CelzPredet 9:16'], [50, 'dulu something sekarang nothing'], [301, 'wiro - vallzy'], [218, 'project Hanzz - 495'], [282, 'YinxzWangyy 1:1'], [292, 'gratata kadang bernyanyi'], [252, 'XXZY || BAGIAN 527'], [328, 'Project chisato || 1:1 || #5'], [109, 'Bayu || db'], [286, 'MY MINE GW'], [116, 'berempat'], [264, '9:16 || boxing again'], [262, 'FaJaruzumaki | 9:16'], [331, 'prejet kei 9:16'], [232, 'Colyneprst || 9:16 || #227'], [372, 'kasih tau rcti bos'], [9946, '#Ryzenzkidss: Merindukanmu'], [288, 'Axell - bosan dengan goyanganmu'], [144, 'Yuraprst 1:1'], [186, 'is ok | wddprst'], [281, 'YinxzWangyy 9:16'], [38, '100c/o CINTAKU'], [830, 'Meu Amor By'], [222, 'paizz - 0_0 slowed reverb'], [327, 'Project chisato || 9:16 || #5'], [294, 'Yukaapleset 9:16 #285'], [134, 'China Timur'], [165, 'apa aku pernah mengeluh'], [195, '1:1 | jj tolong aku']].map(([id, title]) => ({ id: String(id), title }));

let host = null, semua = [], sumber = 'semua', cari = '', tampilJml = HALAMAN, ctrlLink = null, pakaiCadangan = false, ioMore = null, tCari = null, editorBuka = false;
const cache = {};   // sumber -> daftar

const q = id => document.getElementById(id);
// teks dari server sumber kadang masih berupa entity HTML ("heaven &#128157;"): ubah jadi karakter aslinya
const ent = s => { let t = String(s ?? ''); for (let i = 0; i < 2 && /&(#\d+|#x[0-9a-f]+|[a-z]+);/i.test(t); i++) { const a = document.createElement('textarea'); a.innerHTML = t; t = a.value; } return t; };
const fmtDur = d => { d = Math.round(+d || 0); return Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0'); };
const IC_FOTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="1.6" fill="currentColor"/><path d="M5 17l4.5-4.5 3 3L15 13l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

/* ---------- "Template saya": template yang pernah dibuka (disimpan di browser) ---------- */
const KUNCI_SAYA = 'mu_tpl_saya';
function bacaSaya() { try { const a = JSON.parse(localStorage.getItem(KUNCI_SAYA) || '[]'); return Array.isArray(a) ? a.filter(t => t && /^\d{1,7}$/.test(String(t.id))).map(t => ({ id: String(t.id), title: String(t.title || '') })).slice(0, 40) : []; } catch (_) { return []; } }
function simpanSaya(id, title) { try { const a = bacaSaya().filter(t => t.id !== String(id)); a.unshift({ id: String(id), title: String(title || 'Template #' + id) }); localStorage.setItem(KUNCI_SAYA, JSON.stringify(a.slice(0, 40))); } catch (_) { /* penyimpanan opsional */ } }
const cover = id => '/api/tpl?a=cover&id=' + encodeURIComponent(id);
const preview = id => '/api/tpl?a=preview&id=' + encodeURIComponent(id);

/* ---------- gambar kartu: ikut gambar presetnya, bukan logo generik ----------
   Cover dari server sumber kadang cuma logo bawaan (mis. logo TikTok hijau) yang sama untuk banyak template.
   Urutan: (1) gambar preset dari hasil link (thumb), (2) cover asli, (3) potongan frame video contoh, (4) kotak polos. */
const thumbs = {};          // id template -> gambar preset / frame video
const buruk = new Set();    // id template yang cover-nya generik (sama persis dengan template lain)
const SIG = new Map();      // tanda gambar -> Set id
const KUNCI_GEN = 'mu_cv_generik';   // tanda gambar generik yang pernah ketahuan (diingat di browser, jadi kartu tunggal pun langsung dikenali)
const generikLama = new Set((() => { try { return JSON.parse(localStorage.getItem(KUNCI_GEN) || '[]'); } catch (_) { return []; } })());
const simpanGenerik = sig => { if (generikLama.has(sig)) return; generikLama.add(sig); try { localStorage.setItem(KUNCI_GEN, JSON.stringify([...generikLama].slice(-20))); } catch (_) { /* opsional */ } };
const cv = id => thumbs[id] || cover(id);
const thAttr = id => (thumbs[id] ? ' data-th="1"' : '') + ' referrerpolicy="no-referrer"';
const idDari = el => { const h = el.closest?.('[data-id],[data-open]'); return h ? (h.dataset.id || h.dataset.open || '') : ''; };
function tandaGambar(img) {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 12;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 12, 12);
    const d = g.getImageData(0, 0, 12, 12).data; let t = '';
    for (let i = 0; i < d.length; i += 4) t += String.fromCharCode(48 + (d[i] >> 5), 48 + (d[i + 1] >> 5), 48 + (d[i + 2] >> 5));
    return t;
  } catch (_) { return ''; }
}
function pasangGambar(id, url) {
  thumbs[id] = url;
  if (!host) return;
  host.querySelectorAll('img[data-cv]').forEach(i => {
    if (idDari(i) !== String(id)) return;
    i.dataset.th = '1'; i.referrerPolicy = 'no-referrer'; i.hidden = false;
    i.parentElement.classList.remove('nocv'); i.src = url;
  });
}
const antrean = []; let frameJalan = 0;
const tunggu = (el, ev, ms) => new Promise((ok, no) => { const t = setTimeout(() => { el.removeEventListener(ev, h); no(new Error('t')); }, ms); const h = () => { clearTimeout(t); ok(); }; el.addEventListener(ev, h, { once: true }); });
async function frameVideo(id) {
  const v = document.createElement('video');
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = preview(id);
    await tunggu(v, 'loadeddata', 14000);
    const d = v.duration || 0;
    if (d > 1) { v.currentTime = Math.min(d - .05, Math.max(.4, d * .12)); await tunggu(v, 'seeked', 6000); }
    const vw = v.videoWidth, vh = v.videoHeight; if (!vw || !vh) return '';
    const c = document.createElement('canvas'); c.width = 180; c.height = 280;
    const g = c.getContext('2d'), k = Math.max(c.width / vw, c.height / vh), w = vw * k, h = vh * k;
    g.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h);
    return c.toDataURL('image/jpeg', .72);
  } catch (_) { return ''; }
  finally { v.removeAttribute('src'); v.load(); }
}
function antreFrame(id) {
  id = String(id);
  if (!id || thumbs[id] || antrean.includes(id)) return;
  antrean.push(id); jalanFrame();
}
async function jalanFrame() {
  while (frameJalan < 2 && antrean.length) {
    const id = antrean.shift(); frameJalan++;
    frameVideo(id).then(u => { if (u && !thumbs[id]) pasangGambar(id, u); }).finally(() => { frameJalan--; jalanFrame(); });
  }
}
// cover kosong / generik: untuk kartu hasil link & pilihan versi lain, ambil frame dari video contohnya
function coverBuruk(i) {
  const id = idDari(i); if (!id) return;
  buruk.add(id);
  i.hidden = true; i.parentElement.classList.add('nocv');
  if (!thumbs[id] && i.closest('.vr-hit, .vr-tile')) antreFrame(id);
}
function cekCover(i) {
  if (!i.dataset.cv || i.dataset.th) return;
  const id = idDari(i); if (!id) return;
  const sig = tandaGambar(i); if (!sig) return;
  i.dataset.sig = sig;
  const set = SIG.get(sig) || new Set(); set.add(id); SIG.set(sig, set);
  if (generikLama.has(sig)) { coverBuruk(i); return; }
  if (set.size >= 2) { simpanGenerik(sig); host.querySelectorAll('img[data-cv]:not([data-th])').forEach(x => { if (x.dataset.sig === sig) coverBuruk(x); }); }
}
// gambar preset dari hasil AM Finder -> pasang ke template yang judulnya cocok
function pasangThumbPreset(ms, ps) {
  const lst = (ps || []).filter(p => p && /^https?:\/\//i.test(String(p.thumb || '')));
  if (!lst.length || !ms.length) return;
  for (const t of ms) {
    let best = null, bs = 0;
    for (const p of lst) { const sc = skor(p.title, t.title); if (sc > bs) { bs = sc; best = p; } }
    if (best && bs >= .5) pasangGambar(t.id, best.thumb);
  }
  if (!ms.some(t => thumbs[t.id])) pasangGambar(ms[0].id, lst[0].thumb);   // judul tidak ada yang cocok: template hasil link pakai gambar preset pertama
}

async function getJson(url, ms = 25000, signal) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  signal?.addEventListener('abort', () => c.abort(), { once: true });
  try {
    const r = await fetch(url, { signal: c.signal });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.ok === false || d.status === false || d.success === false) throw new Error((d && (d.error || d.message)) || 'Server membalas HTTP ' + r.status + '.');
    return d;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Kelamaan menunggu server. Coba lagi.');
    if (e instanceof TypeError) throw new Error('Koneksi putus. Cek internet lalu coba lagi.');
    throw e;
  } finally { clearTimeout(t); }
}

/* ---------- video preview autoplay (hanya yang kelihatan di layar) ---------- */
const hidup = new Set();   // video yang sedang diberi src
let ioVid = null, tahan = false;
function nyalakan(v) {
  if (!v.dataset.id || v.dataset.err) return;
  if (!v.getAttribute('src')) {
    while (hidup.size >= MAKS_PUTAR) { const lama = hidup.values().next().value; matikan(lama); }   // buang yang paling lama
    v.src = preview(v.dataset.id); hidup.add(v);
  }
  if (!tahan) v.play?.().catch(() => {});
}
function ikonSuara(v) {
  const b = v.parentElement?.querySelector('[data-snd]'); if (!b) return;
  b.innerHTML = v.muted ? SVG_MUTE : SVG_VOL; b.classList.toggle('on', !v.muted);
  b.setAttribute('aria-label', v.muted ? 'Nyalakan suara' : 'Matikan suara');
}
function suara(v) {
  const nyala = v.muted;
  hidup.forEach(x => { if (x !== v && !x.muted) { x.muted = true; ikonSuara(x); } });   // hanya satu yang bersuara
  v.muted = !nyala; ikonSuara(v);
  if (nyala) { if (!v.getAttribute('src')) nyalakan(v); v.play?.().catch(() => {}); }
}
function matikan(v) {
  hidup.delete(v);
  v.pause?.(); v.classList.remove('on');
  if (!v.muted) { v.muted = true; ikonSuara(v); }
  if (v.getAttribute('src')) { v.removeAttribute('src'); v.load?.(); }
}
function pantau(root) {
  if (!('IntersectionObserver' in window)) { root.querySelectorAll('video[data-id]').forEach(nyalakan); return; }
  ioVid ||= new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? nyalakan(e.target) : matikan(e.target)), { rootMargin: '120px 0px' });
  root.querySelectorAll('video[data-id]:not([data-w])').forEach(v => { v.dataset.w = '1'; ioVid.observe(v); });
}
function jedaSemua() { tahan = true; hidup.forEach(v => v.pause?.()); }
function lanjutSemua() { tahan = false; hidup.forEach(v => v.play?.().catch(() => {})); }
document.addEventListener('visibilitychange', () => { document.hidden ? jedaSemua() : (editorBuka ? 0 : lanjutSemua()); });
// video yang mulai jalan: tampilkan di atas cover; yang gagal: tetap cover saja
document.addEventListener('playing', e => { const v = e.target; if (v.tagName === 'VIDEO' && v.closest('.vr-cv, .vr-dcv')) v.classList.add('on'); }, true);
document.addEventListener('error', e => { const v = e.target; if (v.tagName === 'VIDEO' && v.closest('.vr-cv, .vr-dcv') && v.getAttribute('src')) { v.dataset.err = '1'; matikan(v); } }, true);


// ambil link dari teks tempelan: teks share TikTok ("Lihat video ini https://vt.tiktok.com/xxx/ #fyp"), tanpa https://, spasi, tanda baca di ujung
const BUANG_UJUNG = /[)\]}>.,;!?'"”’]+$/;
function ambilLink(teks) {
  const t = String(teks || '').trim(); if (!t) return '';
  let m = t.match(/https?:\/\/[^\s<>"'“”]+/i);
  if (!m) m = t.match(/(?:^|\s)((?:[a-z0-9-]+\.)?(?:tiktok\.com|capcut\.com|alightcreative\.com|alightmotion\.com|youtube\.com|youtu\.be|instagram\.com|templateviral\.web\.id)\/[^\s<>"'“”]*)/i);
  if (!m) return '';
  let u = (m[1] || m[0]).replace(BUANG_UJUNG, '');
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  try { const x = new URL(u); if (!/\./.test(x.hostname)) return ''; return x.href; } catch (_) { return ''; }
}

/* ---------- tampilan di dalam tab ---------- */
export function pasangViral(el) {
  host = el;
  if (host.dataset.siap) { pantau(host); return; }
  host.dataset.siap = '1';
  host.innerHTML = `<form class="vr-link vr-box" id="vrForm" autocomplete="off">
      <label for="vrUrl">Bikin template dari link</label>
      <div class="vr-row"><input id="vrUrl" type="text" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="Tempel link video atau template…" required><button class="go" id="vrGo" type="submit">Buat template</button></div>
      <p class="vr-hint">Tempel link TikTok / YouTube / CapCut / Alight Motion. Kalau templatenya sudah ada, langsung bisa diedit di sini.</p>
    </form>
    <div id="vrFound" hidden></div>
    <button type="button" class="vr-jump" id="vrJump"><span>Belum punya link?</span><b>Pilih template yang sudah ada</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="vr-sec" id="vrSec"><h4>Pakai template yang sudah ada</h4><span id="vrCount"></span></div>
    <p class="vr-sub">Pilih template di bawah, ganti dengan fotomu sendiri, lalu simpan jadi MP4.</p>
    <div class="vr-chips" id="vrChips" role="tablist" aria-label="Sumber template">
      <button type="button" role="tab" data-s="semua" class="on" aria-selected="true">Semua</button>
      <button type="button" role="tab" data-s="saya" aria-selected="false">Template saya</button>
      <button type="button" role="tab" data-s="alight-motion" aria-selected="false">Alight Motion</button>
      <button type="button" role="tab" data-s="capcut" aria-selected="false">CapCut</button>
      <button type="button" role="tab" data-s="am-9-16" aria-selected="false">AM 9:16</button>
      <button type="button" role="tab" data-s="am-3-foto" aria-selected="false">AM 3 foto</button>
    </div>
    <div id="vrGrid" class="vr-grid" aria-live="polite"></div>
    <div id="vrMore" class="vr-more" hidden></div>`;
  q('vrForm').onsubmit = e => { e.preventDefault(); const l = ambilLink(q('vrUrl').value); if (!l) { toast('Tempel link video, mis. https://vt.tiktok.com/…'); return; } q('vrUrl').value = l; cariLink(l); };
  q('vrUrl').addEventListener('paste', () => setTimeout(() => { const l = ambilLink(q('vrUrl').value); if (l) q('vrUrl').value = l; }, 0));
  q('vrJump').onclick = () => q('vrSec').scrollIntoView({ behavior: 'smooth', block: 'start' });
  q('vrChips').onclick = e => { const b = e.target.closest('[data-s]'); if (b) pilihSumber(b.dataset.s); };
  q('vrGrid').onclick = e => {
    const sd = e.target.closest('[data-snd]');
    if (sd) { e.stopPropagation(); const v = sd.parentElement.querySelector('video'); if (v) suara(v); return; }
    const c = e.target.closest('.vr-card'); if (c) bukaTemplate(c.dataset.id, c.dataset.t, c);
  };
  q('vrGrid').addEventListener('keydown', e => { const c = e.target; if ((e.key === 'Enter' || e.key === ' ') && c.matches?.('.vr-card') && !e.target.closest('[data-snd]')) { e.preventDefault(); bukaTemplate(c.dataset.id, c.dataset.t, c); } });
  q('vrMore').onclick = e => { if (e.target.closest('button')) tambah(); };
  // cover yang gagal dimuat diganti kotak polos (error tidak boleh merusak tampilan)
  host.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset.cv) { if (i.dataset.th) { delete i.dataset.th; delete thumbs[idDari(i)]; } coverBuruk(i); } }, true);
  host.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG') cekCover(i); }, true);
  pilihSumber(sumber);
}
export function cariViral(teks) {
  const t = String(teks || '').trim().toLowerCase();
  if (t === cari) return;
  cari = t; tampilJml = HALAMAN;
  if (host?.dataset.siap && (semua.length || sumber === 'saya')) gambar();
  clearTimeout(tCari);
  if (t.length >= 3 && sumber !== 'saya') tCari = setTimeout(() => cariDiSitus(t), 600);
}
export function fokusLink() { q('vrUrl')?.focus({ preventScroll: true }); q('vrForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
function tambah() { tampilJml += HALAMAN; gambar(true); }
const cocokCari = t => !cari || t.title.toLowerCase().includes(cari) || t.id === cari || t.q === cari;
// daftar beranda cuma sebagian: kalau yang dicari tidak ada, tanya pencarian situs template
async function cariDiSitus(t) {
  if (cari !== t || !host?.dataset.siap) return;
  if (semua.filter(x => cocokCari(x)).length >= 6) return;
  try {
    const d = await getJson('/api/tpl?a=cari&q=' + encodeURIComponent(t), 22000);
    if (cari !== t) return;
    const ada = new Set(semua.map(x => x.id)), baru = (d.items || []).filter(x => !ada.has(x.id)).map(x => ({ ...x, q: t }));
    if (!baru.length) return;
    semua = cache[sumber] = semua.concat(baru);
    if (sumber !== 'semua' && cache.semua) cache.semua = cache.semua.concat(baru.filter(x => !cache.semua.some(y => y.id === x.id)));
    gambar();
  } catch (_) { /* pencarian tambahan saja */ }
}

/* ---------- daftar ---------- */
async function muatDaftar(src) {
  if (src === 'saya') { semua = bacaSaya(); pakaiCadangan = false; return true; }
  if (cache[src]) { semua = cache[src]; pakaiCadangan = false; return true; }
  q('vrGrid').innerHTML = '<div class="vr-skel">' + '<i></i>'.repeat(6) + '</div>';
  q('vrMore').hidden = true;
  try {
    const d = await getJson('/api/tpl?a=list&src=' + encodeURIComponent(src), 28000);
    cache[src] = semua = d.items; pakaiCadangan = false;
  } catch (e) {
    if (src === 'semua') { semua = CADANGAN; pakaiCadangan = true; toast('Server lagi sibuk, pakai daftar cadangan'); }
    else { semua = []; pakaiCadangan = false; q('vrGrid').innerHTML = `<div class="vr-empty">${esc(e.message)}<br><button type="button" id="vrRetry">Coba lagi</button></div>`; q('vrCount').textContent = ''; q('vrMore').hidden = true; q('vrRetry').onclick = () => pilihSumber(src); return false; }
  }
  return true;
}
async function pilihSumber(src) {
  sumber = src; tampilJml = HALAMAN;
  q('vrChips').querySelectorAll('[data-s]').forEach(b => { const on = b.dataset.s === src; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); });
  if (await muatDaftar(src) !== false) gambar();
}
function kartu(t) {
  return `<article class="vr-card" data-id="${esc(t.id)}" data-t="${esc(t.title)}" tabindex="0" role="button" aria-label="Buka ${esc(t.title)}"><div class="vr-cv"><img data-cv="1" src="${cv(t.id)}"${thAttr(t.id)} alt="" loading="lazy" decoding="async"><video data-id="${esc(t.id)}" muted loop playsinline preload="none" disablepictureinpicture></video><button type="button" class="vr-sd" data-snd="1" aria-label="Nyalakan suara">${SVG_MUTE}</button></div><b>${esc(t.title)}</b><small>#${esc(t.id)}</small></article>`;
}
function gambar(lanjut) {
  const f = semua.filter(cocokCari);
  const tampil = f.slice(0, tampilJml), grid = q('vrGrid');
  q('vrCount').textContent = f.length + ' template' + (pakaiCadangan ? ' (cadangan)' : '');
  if (lanjut && grid.querySelector('.vr-card')) {
    const sudah = grid.querySelectorAll('.vr-card').length;
    grid.insertAdjacentHTML('beforeend', tampil.slice(sudah).map(kartu).join(''));
  } else {
    grid.querySelectorAll('video').forEach(v => { ioVid?.unobserve(v); matikan(v); });
    grid.innerHTML = tampil.map(kartu).join('') || `<div class="vr-empty">${sumber === 'saya' && !cari ? 'Belum ada template. Template yang kamu buka akan muncul di sini.' : 'Template tidak ditemukan. Coba kata kunci lain.'}</div>`;
  }
  pantau(grid);
  const sisa = f.length - tampil.length, more = q('vrMore');
  more.hidden = sisa <= 0;
  more.innerHTML = sisa > 0 ? `<button type="button">Tampilkan ${Math.min(HALAMAN, sisa)} lagi <small>(${sisa} tersisa)</small></button>` : '';
  ioMore?.disconnect();
  if (sisa > 0 && 'IntersectionObserver' in window) { ioMore = new IntersectionObserver(e => e[0].isIntersecting && tambah(), { rootMargin: '700px' }); ioMore.observe(more); }
}

/* ---------- link -> template yang sudah ada ---------- */
// progres seperti di situs sumber: teks tahap + detik berjalan + bilah yang pelan-pelan terisi
function mulaiProgres(box) {
  const t0 = Date.now();
  box.innerHTML = `<div class="vr-pg" role="status"><div class="vr-pgh"><span>Mencari template…</span><b>0s</b></div><div class="vr-pgb"><i></i></div></div>`;
  const tx = box.querySelector('.vr-pgh span'), dt = box.querySelector('.vr-pgh b'), bar = box.querySelector('.vr-pgb i');
  const id = setInterval(() => {
    if (!box.isConnected || !tx.isConnected) { clearInterval(id); return; }
    const d = (Date.now() - t0) / 1000;
    tx.textContent = d < 3 ? 'Mencari template…' : d < 15 ? 'Masih mencari template, tunggu sebentar…' : 'Server sumber lagi lambat, sabar ya…';
    dt.textContent = Math.round(d) + 's';
    bar.style.transform = 'scaleX(' + Math.min(.95, 1 - Math.exp(-d / 20)).toFixed(3) + ')';
  }, 400);
  return () => clearInterval(id);
}
async function cariLink(url) {
  const box = q('vrFound'), btn = q('vrGo');
  url = ambilLink(url);
  if (!url) { toast('Tempel link video, mis. https://vt.tiktok.com/…'); return; }
  ctrlLink?.abort(); ctrlLink = new AbortController();
  const my = ctrlLink;
  // link templateviral langsung (/t/123): tidak perlu dicari, langsung ke editor
  const lt = url.match(/templateviral\.web\.id\/t\/(\d{1,7})/i);
  if (lt) { box.hidden = true; bukaTemplate(lt[1], '', null); return; }
  btn.disabled = true; btn.textContent = 'Mencari…';
  box.hidden = false;
  const henti = mulaiProgres(box);
  try {
    if (/capcut\.com|alightcreative|alightmotion/i.test(url) && !/tiktok|youtube|youtu\.be|instagram/i.test(url)) {
      henti();
      box.innerHTML = `<div class="vr-note"><b>Link template terdeteksi</b><p>Ini link template CapCut / Alight Motion. Buka langsung di aplikasinya, atau pilih template serupa di daftar bawah untuk diedit di sini.</p><button type="button" class="go sm" id="vrOpen">Buka link</button></div>`;
      q('vrOpen').onclick = () => window.open(url, '_blank', 'noopener');
      return;
    }
    // dua jalur sekaligus: (1) resolver link milik server template (cepat, langsung template), (2) cari preset di komentar video lalu cocokkan
    const pAm = getJson('/api/tools?path=search%2Famfinder&url=' + encodeURIComponent(url), 100000, my.signal);
    pAm.catch(() => {});
    let langsung = [];
    try { langsung = (await getJson('/api/tpl?a=link&url=' + encodeURIComponent(url), 25000, my.signal)).items || []; } catch (_) { /* jalur 2 yang jalan */ }
    if (my !== ctrlLink) return;
    if (langsung.length) {
      henti();
      const ms = langsung.slice(0, 4).map((t, i) => ({ ...t, title: ent(t.title), s: 1 - i * .01 }));
      tampilLangsung(ms, url);
      pAm.then(d => { if (my === ctrlLink) pasangThumbPreset(ms, (d.data || d).presetLinks); }).catch(() => {});
      return;
    }
    const d = await pAm;
    if (my !== ctrlLink) return;
    henti();
    tampilPreset(d.data || d, url);
  } catch (e) {
    henti();
    if (my !== ctrlLink) return;
    box.innerHTML = `<div class="vr-err"><p>${esc(e.message || 'Gagal mencari template.')}</p><div class="vr-act"><button type="button" class="go sm" id="vrAgain">Coba lagi</button></div></div>`;
    q('vrAgain').onclick = () => cariLink(url);
  } finally { henti(); if (my === ctrlLink) { btn.disabled = false; btn.textContent = 'Buat template'; } }
}

/* ---------- preset -> template yang cocok ---------- */
const STOP = new Set(['di', 'ko', 'ke', 'yg', 'dan', 'by', 'cr', 'the', 'and', 'dari', 'preset', 'xml', 'link', 'final', 'v1', 'v2']);
const RASIO = /(\d{1,2})\s*[:x×]\s*(\d{1,2})/i;
const rasioDari = t => { const m = String(t || '').match(RASIO); return m ? m[1] + ':' + m[2] : ''; };
const kataKunci = t => String(t || '').toLowerCase().replace(/\.(xml|zip|json|txt)\b/g, ' ').replace(new RegExp(RASIO.source, 'gi'), ' ')
  .replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ').split(' ').filter(w => (w.length > 1 || /\d/.test(w)) && !STOP.has(w));
const EXACT = .95;   // skor minimal untuk dibilang "sudah ada" (bukan sekadar mirip)
function skor(judulPreset, judulTpl) {
  const A = kataKunci(judulPreset), B = kataKunci(judulTpl);
  if (!A.length || !B.length) return 0;
  const na = A.join(' '), nb = B.join(' ');
  let s;
  if (na === nb) s = 1;
  else {
    const sb = new Set(B); let hit = 0;
    for (const w of A) if (sb.has(w) || (w.length >= 4 && B.some(x => x.length >= 4 && (x.startsWith(w) || w.startsWith(x))))) hit++;
    s = hit / Math.max(A.length, B.length) * .5 + hit / Math.min(A.length, B.length) * .5;
    // satu judul memuat judul lain: hanya dipercaya kalau judul pendeknya cukup khas (>= 2 kata atau >= 8 huruf)
    const [pendek, panjang] = na.length <= nb.length ? [na, nb] : [nb, na];
    if ((pendek.includes(' ') || pendek.length >= 8) && panjang.includes(pendek)) s = Math.max(s, .8);
  }
  const ra = rasioDari(judulPreset), rb = rasioDari(judulTpl);
  if (ra && rb) s += ra === rb ? .1 : -.2;
  return Math.min(1, s);
}
function cariCocok(judulPreset, daftar) {
  return daftar.map(t => ({ ...t, s: skor(judulPreset, t.title) })).filter(t => t.s >= .5).sort((x, y) => y.s - x.s).slice(0, 5);
}
async function daftarSemua() {
  if (cache.semua) return cache.semua;
  try { const d = await getJson('/api/tpl?a=list&src=semua', 28000); return (cache.semua = d.items); }
  catch (_) { return CADANGAN; }
}
// buka editor langsung (dari kartu hasil link, grid, atau link /t/<id>)
async function bukaTemplate(id, judul, el) {
  if (editorBuka) return;
  el?.classList.add('busy');
  jedaSemua();
  const meta = { id, title: judul || '', slots: 0, detik: 0, rasio: '', thumb: thumbs[id] || '', coverOk: !buruk.has(String(id)), onClose: () => { editorBuka = false; lanjutSemua(); if (sumber === 'saya' && host?.dataset.siap) pilihSumber('saya'); } };
  try {
    const i = await Promise.race([getJson('/api/tpl?a=info&id=' + encodeURIComponent(id), 15000), new Promise((_, no) => setTimeout(no, 5000))]);
    meta.title = meta.title || i.title || ''; meta.slots = i.slots || 0; meta.detik = i.detik || 0; meta.rasio = i.rasio || '';
  } catch (_) { /* info cuma tambahan: slot default 3 foto */ }
  el?.classList.remove('busy');
  meta.title = meta.title || 'Template #' + id;
  editorBuka = true;
  if (bukaEditor(meta)) simpanSaya(id, meta.title);
  else { editorBuka = false; lanjutSemua(); }
}
function kartuHasil(t) {
  return `<button type="button" class="vr-hit" data-open="${esc(t.id)}" data-t="${esc(t.title)}"><span class="vr-hc"><img data-cv="1" src="${cv(t.id)}"${thAttr(t.id)} alt=""><em class="vr-bd" data-sl hidden></em><em class="vr-bd r" data-du hidden></em></span><span class="vr-ht"><b>${esc(t.title)}</b><small>#${esc(t.id)}${t.s < EXACT ? ' · mirip' : ''}</small><span class="go vr-hgo">Edit di sini</span></span></button>`;
}
function htmlCocok(ms, ps) {
  if (!ms.length) {
    return `<div class="vr-note"><b>Belum ada di Template Viral</b><p>Preset dari video ini belum ada di daftar template web. Buka presetnya di Alight Motion, atau cari manual di daftar template.</p><div class="vr-act">${ps.slice(0, 2).map((p, i) => `<button type="button" class="ghost2" data-cari="${i}">Cari “${esc(kataKunci(p.title).slice(0, 2).join(' ') || p.title)}”</button>`).join('')}</div></div>`;
  }
  const [b, ...lain] = ms;
  return `<p class="vr-hl">${b.s >= EXACT ? 'Sudah ada di Template Viral' : 'Ada template yang mirip di Template Viral'}</p>` + kartuHasil(b) +
    (lain.length ? `<div class="vr-ml">Atau pilih versi lain (${lain.length})</div><div class="vr-mrow">${lain.map(t => `<button type="button" class="vr-tile" data-open="${esc(t.id)}" data-t="${esc(t.title)}"><span class="vr-mc"><img data-cv="1" src="${cv(t.id)}"${thAttr(t.id)} alt="" loading="lazy"></span><b>${esc(t.title)}</b><small>#${esc(t.id)}</small></button>`).join('')}</div>` : '');
}

// lencana jumlah foto + durasi di kartu hasil
function lencana(slot, id, stale) {
  getJson('/api/tpl?a=info&id=' + encodeURIComponent(id), 15000).then(i => {
    const c = slot.querySelector('.vr-hit'); if (!c || stale()) return;
    const sl = c.querySelector('[data-sl]'), du = c.querySelector('[data-du]');
    if (i.slots) { sl.innerHTML = IC_FOTO + i.slots; sl.hidden = false; }
    if (i.detik) { du.textContent = fmtDur(i.detik); du.hidden = false; }
  }).catch(() => {});
}
// resolver server template menemukan template dari link: langsung tampil seperti situs sumber
function tampilLangsung(ms, url) {
  const box = q('vrFound'), x = { platform: /tiktok/i.test(url) ? 'tiktok' : 'video' };
  box._ps = []; box._x = x;
  box.innerHTML = `<div class="vr-fhead"><span class="chip y">${esc(x.platform)}</span><b>Template ketemu</b></div><div id="vrHit" class="vr-hits">${htmlCocok(ms, [])}</div>`;
  pasangKlik(box, []);
  const slot = box.querySelector('#vrHit');
  lencana(slot, ms[0].id, () => !box.isConnected || !slot.isConnected);
}
const acak = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// preset tidak ketemu / tidak cocok: cari lewat keterangan video, lalu tawarkan template populer supaya tidak buntu
async function cadangan(box, x, ps) {
  const slot = box.querySelector('#vrHit'); if (!slot) return;
  const stale = () => !box.isConnected || !slot.isConnected;
  const v = (x && x.video) || {};
  const cap = ent([v.title, v.desc, v.description, v.caption, v.text, x && x.title, x && x.desc, x && x.caption].filter(Boolean).join(' ')).replace(/#\S+/g, ' ').replace(/https?:\/\/\S+/g, ' ');
  const kata = kataKunci(cap).filter(w => w.length > 2).slice(0, 3).join(' ');
  if (kata.length >= 3) {
    try {
      const d = await getJson('/api/tpl?a=cari&q=' + encodeURIComponent(kata), 22000);
      const ms = (d.items || []).slice(0, 4).map(t => ({ ...t, title: ent(t.title), s: .6 }));
      if (stale()) return;
      if (ms.length) { slot.innerHTML = htmlCocok(ms, ps); lencana(slot, ms[0].id, stale); return; }
    } catch (_) { /* lanjut ke template populer */ }
  }
  const daftar = await daftarSemua(); if (stale()) return;
  const pilih = acak(daftar.slice(0, 48)).slice(0, 6);
  slot.innerHTML = `<div class="vr-note"><b>Belum ada di Template Viral</b><p>Template dari video ini belum ketemu di server template. Coba template populer di bawah, atau cari manual di daftar.</p></div>` +
    `<div class="vr-ml">Template yang bisa dicoba</div><div class="vr-mrow">${pilih.map(t => `<button type="button" class="vr-tile" data-open="${esc(t.id)}" data-t="${esc(t.title)}"><span class="vr-mc"><img data-cv="1" src="${cv(t.id)}"${thAttr(t.id)} alt="" loading="lazy"></span><b>${esc(t.title)}</b><small>#${esc(t.id)}</small></button>`).join('')}</div>`;
}
async function cocokkan(ps, box) {
  const slot = box.querySelector('#vrHit');
  const stale = () => !box.isConnected || box._ps !== ps || !slot?.isConnected;
  let daftar = await daftarSemua();
  if (stale()) return;
  const hits = new Map();
  const kumpul = (p, lst) => cariCocok(p.title, lst).forEach(m => { const o = hits.get(m.id); if (!o || m.s > o.s) hits.set(m.id, m); });
  ps.forEach(p => kumpul(p, daftar));
  // belum ada yang persis: daftar beranda mungkin tidak memuatnya, tanya pencarian situs template
  const lengkapi = ps.slice(0, 3).filter(p => { const k = kataKunci(p.title); return k.length && ![...hits.values()].some(h => skor(p.title, h.title) >= EXACT); });
  if (lengkapi.length) {
    await Promise.all(lengkapi.map(async p => {
      try {
        const d = await getJson('/api/tpl?a=cari&q=' + encodeURIComponent(kataKunci(p.title).slice(0, 3).join(' ')), 22000);
        if (stale()) return;
        const baru = (d.items || []).filter(x => !(cache.semua || []).some(y => y.id === x.id));
        if (baru.length) cache.semua = (cache.semua || daftar).concat(baru);
        kumpul(p, d.items || []);
      } catch (_) { /* tanpa pencarian tambahan, pakai daftar yang ada */ }
    }));
    if (stale()) return;
  }
  const ms = [...hits.values()].sort((x, y) => y.s - x.s).slice(0, 4);
  if (!ms.length) { cadangan(box, box._x, ps); return; }
  slot.innerHTML = htmlCocok(ms, ps);
  pasangThumbPreset(ms, ps);
  if (ms.length) {   // lengkapi lencana jumlah foto + durasi di kartu hasil
    getJson('/api/tpl?a=info&id=' + encodeURIComponent(ms[0].id), 15000).then(i => {
      const c = slot.querySelector('.vr-hit'); if (!c || stale()) return;
      const sl = c.querySelector('[data-sl]'), du = c.querySelector('[data-du]');
      if (i.slots) { sl.innerHTML = IC_FOTO + i.slots; sl.hidden = false; }
      if (i.detik) { du.textContent = fmtDur(i.detik); du.hidden = false; }
    }).catch(() => {});
  }
}
function pasangKlik(box, ps) {
  box.onclick = async e => {
    const o = e.target.closest('[data-open]');
    if (o) { bukaTemplate(o.dataset.open, o.dataset.t, o.matches('.vr-hit') ? o : null); return; }
    const cp = e.target.closest('[data-cp]');
    if (cp) { try { await navigator.clipboard.writeText(ps[+cp.dataset.cp].url); toast('Tersalin'); } catch (_) { toast('Tidak bisa menyalin'); } return; }
    const cr = e.target.closest('[data-cari]');
    if (cr) {
      const kata = String(ps[+cr.dataset.cari].title || '').replace(/\.(xml|zip)$/i, '').replace(/[_]+/g, ' ').trim();
      const si = document.getElementById('toolSearch');
      if (si) { si.value = kata; si.dispatchEvent(new Event('input')); } else { cari = kata.toLowerCase(); tampilJml = HALAMAN; gambar(); }
      q('vrSec').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
}
function tampilPreset(d, urlAsal) {
  const box = q('vrFound'), x = d?.data || d || {};
  const ps = (Array.isArray(x.presetLinks) ? x.presetLinks.filter(p => p?.url) : []).map(p => ({ ...p, title: ent(p.title) }));
  const v = x.video || {};
  const head = `<div class="vr-fhead"><span class="chip y">${esc(x.platform || 'video')}</span><b>${x.author ? '@' + esc(ent(x.author)) : 'Hasil pencarian'}</b>${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">Lihat video</a>` : ''}</div>`;
  box._ps = ps; box._x = x;
  if (!ps.length) {
    pasangKlik(box, ps);
    box.innerHTML = head + `<div id="vrHit" class="vr-hits"><div class="vr-mw"><i></i><span>Mencari template yang cocok…</span></div></div>`;
    cadangan(box, x, [], urlAsal);
    return;
  }
  box.innerHTML = head + `<div id="vrHit" class="vr-hits"><div class="vr-mw"><i></i><span>Mencocokkan dengan Template Viral…</span></div></div>` +
    `<details class="vr-dt"><summary>Preset yang ketemu (${ps.length})</summary>` +
    ps.map((p, i) => `<article class="vr-pre" data-p="${i}"><div class="vr-ph"><div class="vr-pth">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" onerror="this.remove()">` : '<i></i>'}</div><div class="vr-ptx"><b>${esc(p.title || 'Preset ' + (i + 1))}</b><div class="vr-pm">${p.type ? `<span class="chip y">${esc(String(p.type).toUpperCase())}</span>` : ''}${p.size ? `<span class="chip">${esc(p.size)}</span>` : ''}</div></div></div>
      <div class="vr-act"><a class="ghost2" href="${esc(p.url)}" target="_blank" rel="noopener">Buka di Alight Motion</a><button type="button" class="ghost2" data-cp="${i}">Salin link</button></div></article>`).join('') + `</details>`;
  pasangKlik(box, ps);
  cocokkan(ps, box).catch(() => { const s = box.querySelector('#vrHit'); if (s && box._ps === ps) cadangan(box, box._x, ps); });
}
