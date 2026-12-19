import { TOOLS } from './tools-catalog.js';
import { INFO, CAT_INFO, SONG, SAMPLE_IMG } from './tools-info.js';
import { toast } from './utils.js';
import { openEditor } from './editor.js';
import { PAP, CECAN, bukaPap } from './pap.js';
import { pasangViral, cariViral } from './viral.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CATS = ['AI Image', 'Canvas', 'Maker', 'Pap Cecan', 'Search', 'Tools', 'AMPREM', 'VIRAL'];
const catLabel = c => c === 'AMPREM' ? 'AM PREM' : c === 'VIRAL' ? 'TEMPLATE VIRAL' : c;
const HUE = { 'AI Image': 336, 'Canvas': 350, 'Maker': 326, 'Pap Cecan': 340, 'Search': 314, 'Tools': 300, 'AMPREM': 356, 'VIRAL': 312 };
const PAGE = 18;
const SELECT = {
  'ai-image/hd:scale': ['2', '3', '4'], 'ai-image/remove-wm:format': ['jpg', 'png'], 'tools/rateweb:strategy': ['mobile', 'desktop'],
  'ai-image/ihancer:method': ['standard', 'sharpen', 'restore', 'Ultra'], 'canvas/derydnta:template': ['1', '2', '3'],
  'canvas/mlduo:tpl': ['1', '2', '3'], 'canvas/afinitasml:bg': ['1', '2', '3', '4', '5', '6']
};
const DEFAULTS = { 'search/ihsg': { format: 'image' } };

const list = TOOLS.map(t => ({ ...t, info: INFO[t.path] || { d: 'Jalankan tool ini langsung dari browser.', o: 'txt' } })).sort((a, b) => CATS.indexOf(a.category) - CATS.indexOf(b.category));
list.push({ category: 'Canvas', path: 'local/poster-lagu', title: 'Poster Lagu Studio', kind: 'Gambar', fields: [], info: { d: 'Bikin poster lagu sendiri: kartu pemutar musik melayang di atas fotomu. Judul, artis, cover, progress, tema, dan posisinya bisa diatur bebas.', o: 'img' } });
list.push(
  { category: 'Maker', path: 'maker/auralys-v1', title: 'Auralys v1', kind: 'Gambar', fields: [], info: { d: 'Generator poster musik aesthetic dengan frosted glass, auto-potong subjek orang, dan enam tata letak.', o: 'img' } },
  { category: 'Maker', path: 'maker/auralys-v2', title: 'Auralys', kind: 'Video', fields: [], info: { d: 'Generator live video poster musik. Mendukung foto atau video, auto remove background, dan pilihan audio preview lagu.', o: 'vid', v: 10 } }
);
list.push({ category: 'Pap Cecan', path: 'pap/acak', title: 'Pap Acak', kind: 'Gambar', fields: [], hue: 340, info: { d: 'Gambar acak dari semua pilihan pap dan cecan. Satu tap, langsung muncul.', o: 'img' } });
[...PAP, ...CECAN].forEach(it => list.push({ category: 'Pap Cecan', path: 'pap/' + it.k, title: it.k.startsWith('pap') ? 'Pap ' + it.name : 'Cecan ' + it.name, kind: 'Gambar', fields: [], hue: it.hue, info: { d: it.k.startsWith('pap') ? `Gambar ${it.name.toLowerCase()} langsung dari server, isinya beda tiap tap. Bisa pap lagi, simpan, dan bagikan.` : `Pap cecan ${it.name} langsung berupa gambar, beda tiap tap. Bisa pap lagi, simpan, dan bagikan.`, o: 'img' } }));
list.sort((a, b) => CATS.indexOf(a.category) - CATS.indexOf(b.category));
let active = 'Semua', query = '', shown = PAGE, busy = false, urls = [];

const isImgField = (f, t) => ['image', 'pp', 'avatar'].includes(f.name) || (f.name === 'url' && t.kind === 'Gambar') || (t.path === 'canvas/igqc' && f.name === 'url');
const cleanLabel = s => String(s).replace(/\s*\(.*?\)\s*/g, '').trim();
const copy = async txt => { try { await navigator.clipboard.writeText(txt); toast('Tersalin'); } catch (_) { toast('Tidak bisa menyalin'); } };
const pretty = k => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');

/* ---------- penjelasan kategori ---------- */
function guide() {
  const kartu = (c, dobel) => {
    const n = c === 'VIRAL' ? '' : list.filter(t => t.category === c).length, h = HUE[c];
    return `<button type="button" class="cat-card glass" style="--h:${h}" data-cat="${esc(c)}"${dobel ? ' tabindex="-1" aria-hidden="true"' : ''}><span class="cat-ic">${CAT_INFO[c].icon}</span><span class="cat-tx"><b>${esc(catLabel(c))}${n === '' ? '' : `<em>${n}</em>`}</b><small>${esc(CAT_INFO[c].d)}</small></span></button>`;
  };
  // dua rombongan kartu yang sama: geser -50% lalu ulang, jadi marquee tanpa putus
  $('catGuide').innerHTML = `<div class="cat-track"><div class="cat-set">${CATS.map(c => kartu(c, false)).join('')}</div><div class="cat-set" aria-hidden="true">${CATS.map(c => kartu(c, true)).join('')}</div></div>`;
  $('catGuide').querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { setCat(b.dataset.cat); $('toolTabs').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
}
{ const g = $('catGuide'); let t; const tahan = () => { clearTimeout(t); g.classList.add('tahan'); }, lepas = () => { clearTimeout(t); t = setTimeout(() => g.classList.remove('tahan'), 1200); };
  g.addEventListener('pointerdown', tahan); g.addEventListener('pointerup', lepas); g.addEventListener('pointercancel', lepas); }
function setCat(c) {
  active = c; shown = PAGE; tabs();
  $('toolSearch').placeholder = c === 'VIRAL' ? 'Cari template, misal: ryzen, yura, 9:16…' : 'Cari tool, misal: poster, hijab, lirik…';
  draw();
}
function tabs() {
  $('toolTabs').innerHTML = ['Semua', ...CATS].map(c => `<button type="button" class="${active === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(catLabel(c))}</button>`).join('');
  $('toolTabs').querySelectorAll('button').forEach(b => b.onclick = () => setCat(b.dataset.cat));
}

/* ---------- gambaran hasil (contoh) ---------- */
function mock(t) {
  const i = t.info, h = HUE[t.category] || 340;
  const dur = i.v ? `0:${String(i.v).padStart(2, '0')}` : '';
  let body = '';
  if (i.o === 'vid') body = `<div class="mk-play"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></div><div class="mk-bar"><i></i></div><span class="mk-badge">VIDEO · ${dur}</span>`;
  else if (i.o === 'img') return '';
  else if (i.o === 'apk') body = `<svg class="mk-apk" viewBox="0 0 24 24"><path d="M7 9h10v8a1 1 0 01-1 1H8a1 1 0 01-1-1zm1.2-3.6L7 3.6M15.8 5.4L17 3.6M6 9a6 6 0 0112 0z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="mk-badge">APK · 1-3 mnt</span>`;
  else body = `<div class="mk-lines"><i></i><i></i><i></i><i class="s"></i></div><span class="mk-badge">TEKS</span>`;
  const song = i.m ? `<div class="mk-song"><i class="mk-disc"></i><div><b>${esc(SONG.title)}</b><small>${esc(SONG.artist)}</small></div><em>${SONG.dur}</em></div>` : '';
  return `<div class="tprev" style="--h:${h}" aria-hidden="true">${body}${song}</div>`;
}
function chips(t) {
  const e = Object.entries(t.info.e || {}); if (!e.length) return '';
  const pick = [e[0]];
  const dur = e.find(([k]) => k === 'duration'); if (dur && dur[0] !== e[0][0]) pick.push(dur); else if (e[1]) pick.push(e[1]);
  return `<div class="tex">${pick.map(([k, v]) => {
    const f = t.fields.find(x => x.name === k); let lab = f ? cleanLabel(f.label) : pretty(k);
    if (k === 'duration') { lab = 'Durasi'; v += ' dtk'; }
    return `<span><small>${esc(lab)}</small>${esc(String(v).replace(/\\n/g, ' / '))}</span>`;
  }).join('')}</div>`;
}

/* ---------- daftar tool ---------- */
function visible() {
  const q = query;
  return list.filter(t => (active === 'Semua' || t.category === active) && (`${t.title} ${t.info.d} ${t.category}`).toLowerCase().includes(q));
}
let io;
function draw() {
  // Tab TEMPLATE VIRAL: langsung tampilkan semua template (video preview autoplay), bukan kartu tool
  const vi = $('viralInline'), vir = active === 'VIRAL';
  vi.hidden = !vir; $('toolGrid').hidden = vir; $('toolCount').hidden = vir;
  if (vir) {
    io?.disconnect(); $('toolMore').hidden = true;
    pasangViral(vi); cariViral(query);
    return;
  }
  const all = visible(), items = all.slice(0, shown);
  $('toolCount').textContent = `${all.length} tools`;
  $('toolGrid').innerHTML = items.map(t => `<article class="tcard glass" data-open="${esc(t.path)}" style="--h:${HUE[t.category] || 340}" tabindex="0" role="button" aria-label="Buka ${esc(t.title)}">
    <div class="tbody"><span class="tcat">${esc(catLabel(t.category))}</span><h3>${esc(t.title)}</h3><p class="tdesc">${esc(t.info.d)}</p>${chips(t)}
    <span class="topen">Buka tool <i>→</i></span></div></article>`).join('') || '<div class="tool-empty">Tool tidak ditemukan. Coba kata kunci lain.</div>';
  const more = $('toolMore'); const sisa = all.length - items.length;
  more.hidden = sisa <= 0;
  more.innerHTML = sisa > 0 ? `<button type="button" id="moreBtn">Tampilkan ${Math.min(PAGE, sisa)} lagi <small>(${sisa} tersisa)</small></button>` : '';
  io?.disconnect();
  if (sisa > 0) { $('moreBtn').onclick = loadMore; if ('IntersectionObserver' in window) { io = new IntersectionObserver(e => e[0].isIntersecting && loadMore(), { rootMargin: '600px' }); io.observe(more); } }
}
function loadMore() { shown += PAGE; draw(); }
$('toolGrid').addEventListener('click', e => { const c = e.target.closest('[data-open]'); if (c) openTool(list.find(t => t.path === c.dataset.open)); });
$('toolGrid').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open]')) { e.preventDefault(); openTool(list.find(t => t.path === e.target.dataset.open)); } });

/* ---------- form ---------- */
function fieldMarkup(f, t) {
  const ex = t.info.e?.[f.name] ?? '', key = `${t.path}:${f.name}`, def = DEFAULTS[t.path]?.[f.name] ?? '';
  const full = f.required ? ' <b>*</b>' : '';
  if (isImgField(f, t)) {
    const need = f.required ? ' data-need="1"' : '';
    return `<div class="tool-field img-field wide"${need} data-f="${esc(f.name)}"><span class="lbl">${f.name === 'pp' || f.name === 'avatar' ? 'Foto profil' : 'Gambar'}${f.required ? ' <i class="opt">foto atau URL, salah satu</i>' : ' <i class="opt">opsional</i>'}</span>
      <label class="drop"><input type="file" name="${esc(f.name)}File" accept="image/*" hidden><img class="drop-prev" alt="" hidden><span class="drop-in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5m0 0L8 9m4-4l4 4M5 15v3a1 1 0 001 1h12a1 1 0 001-1v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Pilih foto dari galeri</b><small>JPG, PNG, WEBP · maks 8 MB</small></span></label>
      <input name="${esc(f.name)}" type="url" inputmode="url" placeholder="URL gambar (opsional)" autocomplete="off"></div>`;
  }
  const type = /email/i.test(f.name) ? 'email' : /magicLink/i.test(f.name) ? 'url' : (f.name === 'url' ? 'url' : 'text');
  if (SELECT[key]) return `<label class="tool-field">${esc(cleanLabel(f.label))}${full}<select name="${esc(f.name)}"><option value="">Otomatis</option>${SELECT[key].map(o => `<option${o === ex ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`;
  const long = ['prompt', 'text', 'bio', 'deskripsi', 'keterangan', 'quote'].includes(f.name);
  return `<label class="tool-field${long ? ' wide' : ''}">${esc(cleanLabel(f.label))}${full}<input name="${esc(f.name)}" ${f.required ? 'required' : ''} type="${type}" value="${esc(def)}" placeholder="${esc(ex ? 'Contoh: ' + String(ex).replace(/\\n/g, ' ') : cleanLabel(f.label))}" autocomplete="off"${type === 'url' ? ' inputmode="url"' : ''}></label>`;
}
function fillExample(t, form) {
  const e = t.info.e || {};
  t.fields.forEach(f => {
    const el = form.elements[f.name]; if (!el) return;
    if (isImgField(f, t)) el.value = SAMPLE_IMG; else if (e[f.name] != null) el.value = String(e[f.name]).replace(/\\n/g, '\n').replace(/\n/g, '\\n');
  });
  form.querySelectorAll('input[type=file]').forEach(x => { x.value = ''; const p = x.parentElement.querySelector('.drop-prev'); p.hidden = true; x.parentElement.classList.remove('has'); });
  toast('Contoh terisi');
}

const AURALYS_LAYOUTS = ['orbit', 'stack', 'row', 'column', 'collage', 'large'];
const AURALYS_RATIOS = ['9:16', '16:9', '4:5', '1:1', '3:4', '4:3'];
const AU_NAMA = { orbit: 'Orbit', stack: 'Tumpuk', row: 'Deret', column: 'Kolom', collage: 'Kolase', large: 'Besar' };
// ikon kecil untuk tiap tata letak (28x28)
const AU_IKON = {
  '': '<path d="M14 4l2.3 6.4 6.4 2.3-6.4 2.3L14 21.4l-2.3-6.4-6.4-2.3 6.4-2.3z" fill="currentColor"/>',
  orbit: '<circle cx="14" cy="14" r="3.6" fill="currentColor"/><ellipse cx="14" cy="14" rx="10.5" ry="5.2" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".7"/><circle cx="24" cy="14" r="2" fill="currentColor"/><circle cx="6.5" cy="10.5" r="1.6" fill="currentColor" opacity=".8"/>',
  stack: '<rect x="5" y="4" width="16" height="10" rx="3" fill="currentColor" opacity=".3"/><rect x="7" y="9" width="16" height="10" rx="3" fill="currentColor" opacity=".6"/><rect x="9" y="14" width="16" height="10" rx="3" fill="currentColor"/>',
  row: '<rect x="3" y="8" width="7" height="12" rx="2.2" fill="currentColor"/><rect x="10.5" y="8" width="7" height="12" rx="2.2" fill="currentColor" opacity=".7"/><rect x="18" y="8" width="7" height="12" rx="2.2" fill="currentColor" opacity=".45"/>',
  column: '<rect x="6" y="3" width="16" height="6" rx="2.2" fill="currentColor"/><rect x="6" y="11" width="16" height="6" rx="2.2" fill="currentColor" opacity=".7"/><rect x="6" y="19" width="16" height="6" rx="2.2" fill="currentColor" opacity=".45"/>',
  collage: '<rect x="3" y="3" width="13" height="10" rx="2.4" fill="currentColor"/><rect x="18" y="3" width="7" height="10" rx="2.4" fill="currentColor" opacity=".6"/><rect x="3" y="15" width="7" height="10" rx="2.4" fill="currentColor" opacity=".6"/><rect x="12" y="15" width="13" height="10" rx="2.4" fill="currentColor" opacity=".85"/>',
  large: '<rect x="3" y="3" width="22" height="14" rx="3" fill="currentColor"/><rect x="3" y="19" width="10" height="6" rx="2" fill="currentColor" opacity=".55"/><rect x="15" y="19" width="10" height="6" rx="2" fill="currentColor" opacity=".55"/>'
};
const auChip = (name, val, label, inner, checked) => `<label class="au-chip"><input type="radio" name="${name}" value="${esc(val)}"${checked ? ' checked' : ''}><span>${inner}<b>${esc(label)}</b></span></label>`;
const auSec = (no, judul, tag, isi, cls = '') => `<section class="au-sec ${cls}"><header><i>${no}</i><h5>${esc(judul)}</h5>${tag ? `<em>${esc(tag)}</em>` : ''}</header>${isi}</section>`;
function auralysForm(t) {
  const v2 = t.path.endsWith('v2');
  const lay = v2 ? 'model' : 'version';
  let n = 0;
  const lagu = ['Judul lagu', 'Judul lagu', 'Nama artis', 'Album / keterangan'];
  const ratioBox = r => { const [a, b] = r.split(':').map(Number), k = 19 / Math.max(a, b); return `<i class="au-rt" style="width:${(a * k).toFixed(1)}px;height:${(b * k).toFixed(1)}px"></i>`; };
  return `<form id="toolForm" class="tool-form auralys-form au" data-v="${v2 ? 'v2' : 'v1'}">
    <div class="au-hero">
      <div class="au-wave" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="--d:${((i * 137) % 100) / 100 * 1.1}s;--m:${(.35 + ((i * 53) % 65) / 100).toFixed(2)}"></i>`).join('')}</div>
      <span class="au-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2 5.6 5.6 2-5.6 2L12 18.2l-2-5.6-5.6-2L10 8.6z" fill="currentColor"/></svg>${v2 ? 'AURALYS · LIVE' : 'AURALYS · V1'}</span>
      <h4>${v2 ? 'Poster musik yang bergerak' : 'Poster musik aesthetic'}</h4>
      <p>${v2 ? 'Ubah foto atau video jadi poster live: background otomatis dihapus, kartu lagu melayang, dan audio preview ikut diputar.' : 'Kartu lagu frosted glass di sekeliling fotomu. Subjek orang dipotong otomatis, tata letaknya bisa dipilih.'}</p>
      <div class="au-pills"><span>${v2 ? 'Foto / video → video' : 'Foto → gambar'}</span><span>${v2 ? 'Hasil ±1–3 menit' : 'Hasil ±30 detik'}</span><span class="au-q" title="Kuota API diperbarui otomatis setiap hari pukul 00.00, mengikuti zona waktu penyedia API.">⟳ Kuota reset 00.00</span></div>
    </div>
    ${auSec(++n, v2 ? 'Foto atau video' : 'Foto subjek', 'wajib', `<label class="drop au-drop"><input type="file" name="mediaFile" accept="${v2 ? 'image/*,video/*' : 'image/*'}" hidden><img class="drop-prev" alt="" hidden><video class="drop-vid" muted playsinline loop hidden></video><span class="drop-in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5m0 0L8 9m4-4l4 4M5 15v3a1 1 0 001 1h12a1 1 0 001-1v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><b>Pilih ${v2 ? 'foto atau video' : 'foto'} dari galeri</b><small>${v2 ? 'JPG, PNG, WEBP, MP4, MOV' : 'JPG, PNG, WEBP'} · maks 20 MB</small></span></label>`)}
    ${auSec(++n, 'Info lagu', 'opsional', `<div class="au-songs">${lagu.map((lab, i) => `<label class="au-in"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12M9 18a3 3 0 11-3-3 3 3 0 013 3zm10-2a3 3 0 11-3-3 3 3 0 013 3z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Spotify ${i + 1}</span><input name="spotify${i + 1}" type="text" maxlength="120" placeholder="${esc(lab)}" autocomplete="off"></label>`).join('')}</div>`)}
    ${auSec(++n, 'Tata letak', 'kartu lagu', `<div class="au-chips au-lay">${auChip(lay, '', 'Otomatis', `<svg viewBox="0 0 28 28" aria-hidden="true">${AU_IKON['']}</svg>`, true)}${AURALYS_LAYOUTS.map(x => auChip(lay, x, AU_NAMA[x], `<svg viewBox="0 0 28 28" aria-hidden="true">${AU_IKON[x]}</svg>`)).join('')}</div>`)}
    ${auSec(++n, 'Rasio', '', `<div class="au-chips au-rat">${AURALYS_RATIOS.map(x => auChip('ratio', x, x, ratioBox(x), x === '9:16')).join('')}</div>`)}
    ${v2 ? auSec(++n, 'Audio preview', 'audio internal', `<div class="au-chips au-aud">${auChip('audio_song', '', 'Otomatis', '<svg viewBox="0 0 28 28" aria-hidden="true">' + AU_IKON[''] + '</svg>', true)}${[1, 2, 3, 4, 5].map(x => auChip('audio_song', String(x), 'Audio ' + x, '<span class="au-eqs" aria-hidden="true"><u></u><u></u><u></u><u></u></span>')).join('')}</div>`) : ''}
    ${v2 ? auSec(++n, 'Durasi', '', `<div class="au-dur"><input name="duration" type="range" min="3" max="60" step="1" value="10" aria-label="Durasi video dalam detik"><output class="au-out" for="duration"><b>10</b> detik</output></div>`) : ''}
    <p class="au-note">Semua isian selain ${v2 ? 'foto atau video' : 'foto'} opsional. Kalau dikosongkan, API memakai pengaturan otomatis.</p>
    <div class="au-submit"><button class="go" id="toolRun" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>Buat ${v2 ? 'poster live' : 'poster musik'}</button></div>
  </form>`;
}
// layar tunggu Auralys: gelombang suara + teks tahapan
const AU_TAHAP = ['Menghubungkan ke Auralys…', 'Memotong subjek dari latar…', 'Menyusun kartu lagu…', 'Merender poster…', 'Hampir selesai…'];
function showAuWait(out, v2) {
  out.hidden = false;
  out.innerHTML = `<div class="au-wait" role="status"><div class="au-bars" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="--d:${(i * .11).toFixed(2)}s"></i>`).join('')}</div><p class="au-wmsg">${AU_TAHAP[0]}</p><small>${v2 ? 'Poster live bisa makan waktu 1–3 menit. Jangan tutup panel ini.' : 'Biasanya sekitar setengah menit.'}</small></div>`;
  const p = out.querySelector('.au-wmsg'); let i = 0;
  const tm = setInterval(() => { if (!p.isConnected) return clearInterval(tm); if (i < AU_TAHAP.length - 1) p.textContent = AU_TAHAP[++i]; }, v2 ? 7000 : 4500);
}
async function runAuralys(t, form) {
  if (busy) return;
  busy = true;
  const btn = $('toolRun'), out = $('toolOutput'), v2 = t.path.endsWith('v2');
  btn.disabled = true; btn.lastChild.textContent = 'Memproses…';
  try {
    const fd = new FormData();
    const params = new URLSearchParams();
    for (const name of ['spotify1','spotify2','spotify3','spotify4', v2 ? 'audio_song' : 'version', 'model','ratio','duration']) {
      const el = form.elements[name];
      if (el && String(el.value || '').trim()) params.set(name, String(el.value).trim());
    }
    if (!v2 && !params.has('version')) params.set('version', 'orbit');
    if (v2 && !params.has('model')) params.set('model', 'orbit');
    if (!params.has('ratio')) params.set('ratio', '9:16');
    if (v2 && !params.has('duration')) params.set('duration', '10');
    params.set('tool', v2 ? 'v2' : 'v1');
    const file = form.elements.mediaFile.files?.[0];
    if (!file) throw new Error(v2 ? 'Pilih foto atau video terlebih dahulu.' : 'Pilih foto terlebih dahulu.');
    if (file) {
      const max = 20 * 1024 * 1024;
      if (file.size > max) throw new Error('Ukuran media maksimal 20 MB.');
      if (v2 ? !(file.type.startsWith('image/') || file.type.startsWith('video/')) : !file.type.startsWith('image/')) throw new Error(v2 ? 'Pilih file foto atau video.' : 'Auralys v1 hanya menerima foto.');
      fd.append(v2 ? 'media' : 'image', file, file.name || (v2 ? 'media' : 'image.jpg'));
    }
    showAuWait(out, v2); out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    const r = await fetch('/api/auralys?' + params.toString(), { method: 'POST', body: fd, signal: AbortSignal.timeout(280000) });
    const type = r.headers.get('content-type') || '';
    if (!r.ok) {
      let msg = `Server Auralys mengembalikan HTTP ${r.status}.`;
      try { const d = await r.json(); msg = d.error || d.message || msg; } catch (_) {}
      throw new Error(msg);
    }
    if (type.startsWith('image/') || type.startsWith('video/')) {
      const blob = await r.blob(), u = URL.createObjectURL(blob); urls.push(u); renderMedia(out, type, u, t);
    } else {
      const data = await r.json().catch(async()=>({result:await r.text()}));
      if (data && (data.success === false || data.ok === false || data.status === false)) throw new Error(data.message || data.error || 'Auralys gagal memproses media.');
      renderData(out, data);
    }
  } catch (err) { renderError(out, err.message || 'Gagal menjalankan Auralys. Coba lagi.'); }
  finally { busy = false; if (btn.isConnected) { btn.disabled = false; btn.lastChild.textContent = 'Buat lagi'; } }
}

function openTool(t) {
  if (!t) return;
  if (t.path === 'local/poster-lagu') return openEditor(null, 'poster-lagu', { kartu: true });
  if (t.path.startsWith('pap/')) return bukaPap(t.path.slice(4));
  closeTool();
  const res = $('toolResult'), am = t.path === 'am-prem', au = t.path.startsWith('maker/auralys-');
  res.hidden = false; res.classList.add('tool-dialog-open'); document.body.style.overflow = 'hidden';
  const hasEx = !!Object.keys(t.info.e || {}).length || t.fields.some(f => isImgField(f, t));
  res.innerHTML = `<div class="tool-dialog-backdrop" data-dismiss="1"></div><section class="tool-dialog glass${au ? ' au-dialog' : ''}" role="dialog" aria-modal="true" aria-labelledby="toolDialogTitle" style="--h:${HUE[t.category] || 340}">
    <div class="result-head"><div><span class="eyebrow">${esc(catLabel(t.category))}</span><h3 id="toolDialogTitle">${esc(t.title)}</h3></div><button type="button" class="result-close" id="toolClose" aria-label="Tutup">×</button></div>
    ${au ? '' : `<p class="dlg-desc">${esc(t.info.d)}</p>${mock(t)}`}
    ${hasEx && !am ? '<button type="button" class="ex-btn" id="exBtn">Isi contoh</button>' : ''}
    ${am ? `<form id="toolForm" class="tool-form"><label class="tool-field wide">Email Alight Motion <b>*</b><input name="email" type="email" required placeholder="Contoh: nama@gmail.com"></label><button class="go" id="toolRun" type="submit">Kirim magic link</button></form><div id="amVerifyArea" hidden></div>`
    : au ? auralysForm(t)
    : `<form id="toolForm" class="tool-form">${t.fields.map(f => fieldMarkup(f, t)).join('')}<button class="go" id="toolRun" type="submit">${t.fields.length ? 'Jalankan' : 'Buat sekarang'}</button></form>`}
    <div id="toolOutput" class="tool-output" hidden aria-live="polite"></div></section>`;
  $('toolClose').onclick = closeTool;
  res.querySelector('[data-dismiss]').onclick = closeTool;
  res.querySelector('.tool-dialog').addEventListener('keydown', e => { if (e.key === 'Escape') closeTool(); });
  const form = $('toolForm');
  $('exBtn')?.addEventListener('click', () => fillExample(t, form));
  form.querySelectorAll('input[type=file]').forEach(inp => inp.addEventListener('change', () => {
    const lab = inp.parentElement, prev = lab.querySelector('.drop-prev'), f = inp.files?.[0];
    if (!f) { prev.hidden = true; lab.classList.remove('has'); return; }
    const customV2 = t.path === 'maker/auralys-v2';
    if (!(customV2 && f.type.startsWith('video/')) && !/^image\//i.test(f.type) && !/\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(f.name)) { toast(customV2 ? 'Pilih foto atau video.' : 'Pilih file gambar (JPG, PNG, WEBP)'); inp.value = ''; return; }
    const u = URL.createObjectURL(f); urls.push(u);
    const pv = lab.querySelector('.drop-vid');
    if (f.type.startsWith('image/')) { prev.src = u; prev.hidden = false; if (pv) { pv.hidden = true; pv.removeAttribute('src'); } }
    else if (pv && f.type.startsWith('video/')) { prev.hidden = true; pv.src = u; pv.hidden = false; pv.play?.().catch(() => {}); }
    else { prev.hidden = true; }
    lab.classList.add('has');
    lab.querySelector('b').textContent = f.name.length > 28 ? f.name.slice(0, 25) + '…' : f.name;
    const kc = lab.querySelector('small'); if (kc) kc.textContent = (f.size / 1048576 >= 1 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') + ' · tap untuk ganti';
    lab.classList.remove('pop'); void lab.offsetWidth; lab.classList.add('pop');
  }));
  form.querySelectorAll('input[type=range]').forEach(r => { const o = form.querySelector('.au-out b'); const up = () => { if (o) o.textContent = r.value; r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }; r.addEventListener('input', up); up(); });
  form.onsubmit = e => { e.preventDefault(); am ? sendAM(form) : au ? runAuralys(t, form) : runTool(t, form); };
}
function closeTool() {
  const r = $('toolResult'); if (!r) return;
  document.body.style.overflow = '';
  urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
  r.hidden = true; r.classList.remove('tool-dialog-open'); r.replaceChildren(); busy = false;
}
const pesanTunggu = t => ({ vid: 'Sedang memproses video. Bisa makan waktu lebih lama.', apk: 'Sedang membuat APK. Bisa 1-3 menit.', img: 'Sedang memproses gambar. Sebentar ya…' }[t?.info?.o] || 'Sedang memproses. Sebentar ya…');
const showWait = (out, msg = 'Sedang memproses. Sebentar ya…') => { out.hidden = false; out.innerHTML = `<div class="tool-wait"><span class="ring"></span><p>${esc(msg)}</p></div>`; };

// Animasi lucu saat foto diunggah: foto berwajah loncat-loncat menuju awan, ada kilau dan teks yang berganti.
const PESAN_UP = ['Mengangkut foto ke awan…', 'Hup, loncat dikit lagi…', 'Foto lagi dikasih sayap…', 'Hampir sampai awan…'];
function showUpload(out, msg = PESAN_UP[0], ganti = true) {
  out.hidden = false;
  out.innerHTML = `<div class="tool-wait up" role="status"><div class="up-scene" aria-hidden="true">
    <svg class="up-cloud" viewBox="0 0 120 64"><path d="M30 56a22 22 0 01-2-43.9A28 28 0 0182 16a20 20 0 0110 39.9z" fill="currentColor"/></svg>
    <i class="sp s1">✦</i><i class="sp s2">✦</i><i class="sp s3">✦</i>
    <div class="up-photo"><span class="up-sun"></span><span class="up-hill"></span><b class="eye l"></b><b class="eye r"></b><b class="mouth"></b></div>
    <div class="up-shadow"></div></div>
    <p class="up-msg">${esc(msg)}</p><div class="up-dots" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
  const p = out.querySelector('.up-msg'); let n = 0;
  if (ganti) { const t = setInterval(() => { if (!p.isConnected) return clearInterval(t); p.textContent = PESAN_UP[++n % PESAN_UP.length]; }, 2200); }
}

/* ---------- upload gambar (server dulu, lalu langsung dari browser) ---------- */
async function lewat(url, fd, ambil) {
  const r = await fetch(url, { method: 'POST', body: fd, signal: AbortSignal.timeout(15000) });
  const t = await r.text(); if (!r.ok) throw new Error('HTTP ' + r.status);
  let v; try { v = ambil(JSON.parse(t)); } catch (_) { v = ''; }
  if (!/^https?:\/\//i.test(v || '')) throw new Error('Balasan tidak valid');
  return v;
}
// Foto HP sering HEIC/AVIF/GIF atau namanya tanpa ekstensi, dan server tool cuma terima jpg/png/webp.
// Jadi semua foto dari galeri diubah dulu ke JPG (maks 2048 px) sebelum diunggah.
async function normalisasi(file) {
  const ok = /^image\/(jpeg|png|webp)$/i.test(file.type) && /\.(jpe?g|png|webp)$/i.test(file.name);
  let bmp;
  try { bmp = await createImageBitmap(file); }
  catch (_) {
    if (ok) return file;
    throw new Error('Format foto tidak didukung. Pakai JPG, PNG, atau WEBP.');
  }
  const MAX = 1600, k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  if (ok && k === 1 && file.size < 1.5 * 1024 * 1024) { bmp.close?.(); return file; }
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height); bmp.close?.();
  let blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .86));
  if (blob && blob.size > 2.5 * 1024 * 1024) blob = (await new Promise(r => cv.toBlob(r, 'image/jpeg', .72))) || blob;
  if (!blob) { if (ok) return file; throw new Error('Foto tidak bisa diproses. Coba foto lain.'); }
  const nama = (file.name || 'foto').replace(/\.[^.]*$/, '').replace(/[^\w-]+/g, '_').slice(0, 40) || 'foto';
  return new File([blob], nama + '.jpg', { type: 'image/jpeg' });
}
// URL yang ditempel: server cek isinya betul jpg/png/webp, lalu diunggah ulang sebagai file bernama .jpg/.png/.webp
// tried = penyedia yang sudah ditolak server tool (mode ulang): paksa unggah ulang lewat penyedia lain. Mengembalikan null kalau sudah habis.
const fatal = msg => Object.assign(new Error(msg), { fatal: true });
async function rapikanUrl(u, tried = []) {
  if (!/^https?:\/\//i.test(u)) throw fatal('URL gambar harus diawali https://');
  const ulang = tried.length > 0;
  try {
    const q = '/api/upload?url=' + encodeURIComponent(u) + (ulang ? '&force=1&skip=' + encodeURIComponent(tried.join(',')) : '');
    const r = await fetch(q, { signal: AbortSignal.timeout(45000) });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.url) return { url: d.url, alt: d.alt || [], via: d.via || 'asli' };
    if (!ulang && d.error && r.status >= 400 && r.status < 500) throw fatal(d.error);
  } catch (e) { if (e.fatal) throw e; }
  return ulang ? null : { url: u, alt: [], via: 'asli' };
}
// Penyedia upload langsung dari browser (dipakai kalau server tidak bisa mengunggah).
const LANGSUNG = [
  ['uguu', file => { const fd = new FormData(); fd.append('files[]', file, file.name); return lewat('https://uguu.se/upload', fd, j => j.files[0].url); }],
  ['tmpfiles', file => { const fd = new FormData(); fd.append('file', file, file.name); return lewat('https://tmpfiles.org/api/v1/upload', fd, j => j.data.url.replace('http://', 'https://').replace('tmpfiles.org/', 'tmpfiles.org/dl/')); }],
  ['quax', file => { const fd = new FormData(); fd.append('files[]', file, file.name); return lewat('https://qu.ax/upload.php', fd, j => j.files[0].url); }]
];
// tried = penyedia yang sudah ditolak server tool; mode ulang (tried tidak kosong) mengembalikan null kalau semua sudah dicoba.
async function uploadImage(file0, tried = [], siap = false) {
  if (file0.size > 25 * 1024 * 1024) throw new Error('Ukuran gambar terlalu besar.');
  const file = siap ? file0 : await normalisasi(file0);
  if (file.size > 8 * 1024 * 1024) throw new Error('Ukuran gambar maksimal 8 MB.');
  try {
    const fd = new FormData(); fd.append('file', file);
    const r = await fetch('/api/upload' + (tried.length ? '?skip=' + encodeURIComponent(tried.join(',')) : ''), { method: 'POST', body: fd, signal: AbortSignal.timeout(50000) });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.url) return { url: d.url, alt: d.alt || [], via: d.via || 'server', file };
    if (r.status === 413 || r.status === 415) throw fatal(d.error || 'File gambar tidak valid.');
  } catch (e) { if (e.fatal) throw e; }
  // fallback: upload langsung dari perangkat (IP pengguna tidak diblokir penyedia)
  for (const [nama, c] of LANGSUNG) {
    if (tried.includes(nama)) continue;
    try { return { url: await c(file), alt: [], via: nama, file }; } catch (_) { /* lanjut ke penyedia berikutnya */ }
  }
  if (tried.length) return null;
  throw new Error('Upload foto gagal di semua penyedia. Coba tempel URL gambar di kolom bawahnya.');
}
// Daftar gambar yang diunggah/dirapikan, supaya bisa dipindah ke penyedia lain kalau server tool menolaknya.
async function getParams(form, t, out) {
  const params = new URLSearchParams(), hosted = [], fd = new FormData(form);
  for (const [key, value] of fd.entries()) {
    if (value instanceof File) {
      if (!value.size) continue;
      const k = key.replace(/File$/, '');
      showUpload(out);
      const n = await uploadImage(value);
      params.set(k, n.url); hosted.push({ key: k, file: n.file, via: n.via, tried: [], queue: [...n.alt] });
    } else if (String(value).trim() && !params.has(key)) {
      const v = String(value).trim();
      const imgUrl = form.querySelector(`.img-field[data-f="${CSS.escape(key)}"]`) && v !== SAMPLE_IMG;
      if (imgUrl) {
        showUpload(out, 'Memeriksa gambar…', false);
        const n = await rapikanUrl(v);
        params.set(key, n.url); hosted.push({ key, orig: v, via: n.via, tried: [], queue: [...n.alt] });
      } else params.set(key, v);
    }
  }
  form.querySelectorAll('.img-field[data-need]').forEach(w => { if (!params.get(w.dataset.f)) throw new Error('Pilih foto dari galeri atau tempel URL gambar dulu.'); });
  return { params, hosted };
}
// Server tool kadang menolak link dari satu penyedia ("bukan file gambar"). Kalau begitu pindahkan gambar ke penyedia lain lalu coba lagi.
const TOLAK_GAMBAR = /bukan (file )?gambar|link langsung|(jpg|jpeg|png|webp).*(saja|only)|not (a |an )?(valid |direct )?image|invalid (image|url)|unsupported (image|format)|format (gambar|file) (tidak|belum)|gagal (membaca|mengambil|mengunduh|memuat) gambar|url gambar tidak/i;
async function pindahkanGambar(hosted, params, out) {
  let ganti = false;
  for (const h of hosted) {
    // cadangan dulu: link langsung penyedia yang sama (tanpa unggah ulang), baru pindah ke penyedia lain
    if (h.queue.length) { params.set(h.key, h.queue.shift()); ganti = true; continue; }
    h.tried.push(h.via);
    showUpload(out, 'Gambar ditolak server, mencoba jalur lain…', false);
    let n = null;
    try { n = h.file ? await uploadImage(h.file, h.tried, true) : await rapikanUrl(h.orig, h.tried); } catch (_) { n = null; }
    if (n) { h.via = n.via; h.queue = [...(n.alt || [])]; params.set(h.key, n.url); ganti = true; }
  }
  return ganti;
}

async function request(path, params) {
  const kueri = new URLSearchParams(Object.fromEntries(params)).toString();
  let r = await fetch('/api/tools?' + new URLSearchParams({ path, ...Object.fromEntries(params) }), { headers: { Accept: '*/*' } }).catch(() => ({ ok: false, status: 0, headers: new Headers(), json: async () => ({}) }));
  // proxy kena batas waktu / ukuran hosting: coba langsung dari browser (tanpa batas Vercel; jalan kalau server API mengizinkan CORS)
  if ([0, 413, 502, 504].includes(r.status)) {
    try { const r2 = await fetch('https://apiii-xrina.my.id/' + path + (kueri ? '?' + kueri : ''), { headers: { Accept: '*/*' }, signal: AbortSignal.timeout(280000) }); if (r2.ok) r = r2; } catch (_) { /* tetap pakai error dari proxy */ }
  }
  const type = r.headers.get('content-type') || '';
  if (!r.ok) { let msg = r.status === 504 ? 'Prosesnya kelamaan sampai kena batas waktu server. Coba lagi, atau pakai teks dan durasi yang lebih pendek.' : r.status === 0 ? 'Koneksi putus. Cek internet lalu coba lagi.' : `Server API mengembalikan HTTP ${r.status}.`; try { const d = await r.json(); msg = d.error || d.message || msg; } catch (_) { } const e = new Error(msg); e.status = r.status; throw e; }
  if (type.startsWith('image/') || type.startsWith('video/')) return { type, blob: await r.blob() };
  const raw = await r.text(); let data; try { data = JSON.parse(raw); } catch (_) { data = { result: raw }; }
  // server tool kadang membalas HTTP 200 tapi isinya status gagal: jadikan error supaya bisa dicoba ulang / ditampilkan jelas
  if (data && typeof data === 'object' && !Array.isArray(data) && (data.status === false || data.ok === false || data.success === false) && (data.message || data.error)) { const e = new Error(String(data.message || data.error)); e.status = r.status; throw e; }
  return { type, data };
}
async function runTool(t, form) {
  if (busy) return; busy = true;
  const btn = $('toolRun'), out = $('toolOutput'); btn.disabled = true; btn.textContent = 'Memproses…'; showWait(out, 'Menyiapkan…');
  try {
    const { params, hosted } = await getParams(form, t, out);
    let r;
    for (let i = 0; ; i++) {
      showWait(out, pesanTunggu(t));
      try { r = await request(t.path, params); break; }
      catch (e) { if (i >= 14 || !hosted.length || !TOLAK_GAMBAR.test(e.message || '') || !(await pindahkanGambar(hosted, params, out))) throw e; }
    }
    if (r.blob) { const u = URL.createObjectURL(r.blob); urls.push(u); renderMedia(out, r.type, u, t); }
    else if (t.path === 'search/sticker-tiktok') renderStickers(out, r.data);
    else if (t.path === 'search/amfinder') renderAM(out, r.data);
    else if (t.path === 'search/lyrics') renderLyrics(out, r.data);
    else renderData(out, r.data);
  } catch (err) { renderError(out, err.message, err.status); }
  finally { busy = false; if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Jalankan lagi'; } }
}

/* ---------- AM PREM ---------- */
async function sendAM(form) {
  if (busy) return; busy = true;
  const btn = $('toolRun'), out = $('toolOutput'); btn.disabled = true; btn.textContent = 'Mengirim…'; showWait(out, 'Mengirim magic link ke email.');
  try {
    const email = new FormData(form).get('email');
    const sent = await request('tools/am-send', new URLSearchParams({ email }));
    renderData(out, sent.data);
    const area = $('amVerifyArea'); area.hidden = false;
    area.innerHTML = `<div class="am-next"><h4>Verifikasi AM Prem</h4><p>Buka email, salin magic link dari Alight Motion, lalu tempel di bawah.</p><form id="amVerifyForm" class="tool-form"><label class="tool-field wide">Magic Link <b>*</b><input name="magicLink" type="url" required placeholder="https://…"></label><button class="go" type="submit">Verifikasi akun</button></form><div id="amVerifyOutput" class="tool-output" hidden></div></div>`;
    $('amVerifyForm').onsubmit = async ev => {
      ev.preventDefault(); const b = ev.currentTarget.querySelector('button'), o = $('amVerifyOutput');
      b.disabled = true; b.textContent = 'Memverifikasi…'; showWait(o, 'Memverifikasi magic link…');
      try { const d = await request('tools/am-verify', new URLSearchParams({ email, magicLink: new FormData(ev.currentTarget).get('magicLink') })); renderData(o, d.data); }
      catch (err) { renderError(o, err.message, err.status); } finally { b.disabled = false; b.textContent = 'Verifikasi lagi'; }
    };
  } catch (err) { renderError(out, err.message, err.status); }
  finally { busy = false; if (btn.isConnected) { btn.disabled = false; btn.textContent = 'Kirim ulang magic link'; } }
}

/* ---------- tampilan hasil ---------- */
function renderMedia(root, type, url, t) {
  root.hidden = false; root.replaceChildren();
  const w = document.createElement('div'); w.className = 'tool-media';
  const vid = type.startsWith('video/');
  w.innerHTML = vid ? `<video controls playsinline src="${url}"></video>` : `<img src="${url}" alt="Hasil ${esc(t.title)}">`;
  const a = document.createElement('a'); a.className = 'tool-download'; a.href = url; a.download = `muui-${t.path.replaceAll('/', '-')}.${vid ? (/webm/.test(type) ? 'webm' : 'mp4') : (/jpe?g/.test(type) ? 'jpg' : /webp/.test(type) ? 'webp' : 'png')}`; a.textContent = vid ? 'Simpan video' : 'Simpan gambar';
  w.append(a);
  if (!vid) { const e = document.createElement('button'); e.type = 'button'; e.className = 'tool-download ed-open'; e.textContent = 'Edit gambar'; e.onclick = () => openEditor(url, t.path); w.append(e); }
  root.append(w);
}
function renderError(root, message, status) {
  root.hidden = false;
  const blokir = status === 403 || /403/.test(message || '');
  root.innerHTML = `<div class="tool-error">${esc(message || 'Terjadi kesalahan saat memproses permintaan.')}</div>${blokir ? '<p class="tool-note">Server sumber menolak akses (403). Itu pembatasan dari penyedia API, bukan dari isianmu. Coba lagi beberapa saat.</p>' : ''}`;
}
const PERSEN = /^(ai_generated|not_ai_generated|deepfake|performance|accessibility|bestPractices|seo|agenticBrowsing)$/;
const VIDEO = /\.(mp4|webm|mov)(\?|$)/i, IMAGE = /\.(png|jpe?g|webp|gif)(\?|$)/i;
function renderData(root, data) {
  root.replaceChildren(); root.hidden = false;
  const add = n => root.append(n);
  const row = (k, node) => { const r = document.createElement('div'); r.className = 'data-row'; const l = document.createElement('span'); l.textContent = pretty(k); r.append(l, node); add(r); };
  const walk = (v, key = 'Hasil', depth = 0) => {
    if (depth > 6 || v == null || /^creator$/i.test(key)) return;
    if (depth === 0 && typeof v === 'object' && (v.status === false || v.ok === false || v.success === false)) { const e = document.createElement('div'); e.className = 'tool-error'; e.textContent = v.message || v.error || 'API mengembalikan status gagal.'; add(e); return; }
    if (typeof v === 'string' && /^https?:\/\//i.test(v)) {
      if (VIDEO.test(v) || /video/i.test(key)) { const w = document.createElement('div'); w.className = 'tool-media'; w.innerHTML = `<video controls playsinline preload="metadata" src="${esc(v)}"></video><a class="tool-download" href="${esc(v)}" target="_blank" rel="noopener">Buka / simpan video</a>`; add(w); return; }
      if (/\.apk(\?|$)/i.test(v) || /download/i.test(key)) { const a = document.createElement('a'); a.className = 'tool-download'; a.href = v; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Unduh hasil'; add(a); return; }
      const isIm = IMAGE.test(v) || /^(image|photo|thumbnail|result_?url|cover|avatar\w*)$/i.test(key);
      if (isIm) { const im = document.createElement('img'); im.className = 'json-preview'; im.loading = 'lazy'; im.alt = pretty(key); im.src = v; im.onerror = () => im.remove(); add(im); const a = document.createElement('a'); a.className = 'tool-download'; a.href = v; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Buka gambar'; add(a); return; }
      const a = document.createElement('a'); a.href = v; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = v; row(key, a); return;
    }
    if (typeof v === 'object') { Array.isArray(v) ? v.forEach((x, i) => walk(x, `${key} ${i + 1}`, depth + 1)) : Object.entries(v).forEach(([k, x]) => walk(x, k, depth + 1)); return; }
    if (typeof v === 'number' && PERSEN.test(key)) { const w = document.createElement('div'); w.className = 'meter'; w.innerHTML = `<i style="width:${Math.max(0, Math.min(100, v))}%"></i><b>${v}%</b>`; row(key, w); return; }
    if (typeof v === 'boolean') { const b = document.createElement('b'); b.className = 'chip ' + (v ? 'y' : 'n'); b.textContent = v ? 'Ya' : 'Tidak'; row(key, b); return; }
    const s = String(v);
    if (s.length > 90 || s.includes('\n')) { const w = document.createElement('div'); w.className = 'longtxt'; const p = document.createElement('pre'); p.textContent = s; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Salin'; b.onclick = () => copy(s); w.append(p, b); row(key, w); return; }
    const b = document.createElement('b'); b.textContent = s;
    if (/email|uid|prompt|username/i.test(key)) { b.className = 'tap'; b.title = 'Tap untuk menyalin'; b.onclick = () => copy(s); }
    row(key, b);
  };
  walk(data);
  if (!root.children.length) root.textContent = 'API selesai, tapi tidak ada data yang bisa ditampilkan.';
}
function fmtDur(s) { s = Number(s); if (!s) return ''; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function renderLyrics(root, data) {
  const d = data?.data; if (!d?.lyrics) return renderData(root, data);
  root.hidden = false;
  root.innerHTML = `<div class="song-card"><i class="mk-disc big"></i><div><b>${esc(d.title || '')}</b><small>${esc(d.artist || '')}${d.album ? ' · ' + esc(d.album) : ''}</small></div>${d.duration ? `<em>${fmtDur(d.duration)}</em>` : ''}</div><div class="longtxt"><pre>${esc(d.lyrics)}</pre><button type="button" id="lyCopy">Salin lirik</button></div>`;
  $('lyCopy').onclick = () => copy(d.lyrics);
}

/* ---------- AM Finder: tombol untuk buka aplikasi Alight Motion (tidak otomatis) ---------- */
const mobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent), android = /android/i.test(navigator.userAgent);
function amLink(u) {
  if (!android) return u;
  try { const x = new URL(u); return `intent://${x.host}${x.pathname}${x.search}#Intent;scheme=https;package=com.alightcreative.motion;S.browser_fallback_url=${encodeURIComponent(u)};end`; } catch (_) { return u; }
}
const bukaAM = u => { location.href = amLink(u); };
function renderAM(root, data) {
  const d = data?.data; root.hidden = false;
  if (!d) return renderData(root, data);
  const v = d.video || {}, ps = Array.isArray(d.presetLinks) ? d.presetLinks.filter(p => p?.url) : [];
  const head = `<div class="am-head"><span class="chip y">${esc(d.platform || 'video')}</span><b>@${esc(d.author || 'unknown')}</b>${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">Lihat video</a>` : ''}</div>`;
  if (!ps.length) { root.innerHTML = head + '<div class="tool-error">Belum ada link preset di komentar video ini. Coba video edit lain yang preset-nya dibagikan di komentar.</div>'; return; }
  root.innerHTML = head + `<p class="am-found">Ketemu <b>${ps.length}</b> preset. ${mobile ? 'Tap "Buka di Alight Motion" untuk preset yang kamu mau.' : 'Tap tombolnya di HP untuk membuka aplikasi Alight Motion.'}</p>` +
    ps.map((p, i) => `<article class="am-card glass"><div class="am-th">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" onerror="this.remove()">` : '<i></i>'}</div><div class="am-tx"><b>${esc(p.title || 'Preset ' + (i + 1))}</b><div class="am-meta">${p.type ? `<span class="chip y">${esc(String(p.type).toUpperCase())}</span>` : ''}${p.size ? `<span class="chip">${esc(p.size)}</span>` : ''}${p.detail ? `<span class="am-by">${esc(p.detail)}</span>` : ''}</div>
      <div class="am-act"><button type="button" class="go sm" data-am="${i}">Buka di Alight Motion</button><button type="button" class="ghost2" data-cp="${i}">Salin link</button></div></div></article>`).join('');
  root.querySelectorAll('[data-am]').forEach(b => b.onclick = () => bukaAM(ps[+b.dataset.am].url));
  root.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copy(ps[+b.dataset.cp].url));
}

/* ---------- stiker TikTok ---------- */
function findStickers(data) {
  const found = []; const visit = v => {
    if (!v || typeof v !== 'object') return; if (Array.isArray(v)) { v.forEach(visit); return; }
    const url = v.stickerUrl || v.sticker_url || v.sticker || v.imageUrl || v.image_url || v.url || v.downloadUrl || v.download_url;
    const sk = Object.keys(v).some(k => /sticker|image|download.?url/i.test(k));
    if (typeof url === 'string' && /^https?:\/\//i.test(url) && (sk || /(webp|png|gif|sticker|image)/i.test(url + ' ' + (v.type || '')))) found.push({ url, author: v.author || v.username || v.user || 'Stiker TikTok', text: v.text || v.comment || v.caption || '' });
    Object.values(v).forEach(visit);
  }; visit(data); return [...new Map(found.map(x => [x.url, x])).values()];
}
function renderStickers(root, data) {
  root.replaceChildren(); root.hidden = false; const items = findStickers(data);
  if (!items.length) return renderData(root, data);
  const grid = document.createElement('div'); grid.className = 'sticker-grid';
  items.forEach((s, i) => {
    const c = document.createElement('article'); c.className = 'sticker-card';
    c.innerHTML = `<img loading="lazy" src="${esc(s.url)}" alt="Stiker ${i + 1}"><p>${esc(s.text || s.author)}</p><div class="sticker-actions"><a href="${esc(s.url)}" target="_blank" rel="noopener" download="tiktok-sticker-${i + 1}.webp">Unduh</a><button type="button">Bagikan</button></div>`;
    c.querySelector('button').onclick = async () => {
      try { const r = await fetch(s.url); const blob = await r.blob(); const file = new File([blob], `tiktok-sticker-${i + 1}.${blob.type.includes('png') ? 'png' : 'webp'}`, { type: blob.type || 'image/webp' }); if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Stiker TikTok' }); else { const u = URL.createObjectURL(blob); urls.push(u); const a = document.createElement('a'); a.href = u; a.download = file.name; a.click(); toast('File diunduh'); } }
      catch (_) { toast('Tidak bisa dibagikan, coba unduh saja'); }
    };
    grid.append(c);
  });
  root.append(grid);
  const n = document.createElement('p'); n.className = 'tool-note'; n.textContent = 'Browser tidak bisa memasang stiker langsung ke paket WhatsApp. Pakai Bagikan kalau perangkat mendukung, atau unduh lalu impor lewat aplikasi stiker WhatsApp.'; root.append(n);
}

$('toolSearch').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); shown = PAGE; if (active === 'VIRAL') cariViral(query); else draw(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('toolResult').hidden) closeTool(); });
guide(); tabs(); draw();
