// Editor template (V45): preview dan hasil memakai mesin template aslinya di server templateviral.
// Pengguna cuma menambahkan foto. Sebelum ada foto, yang diputar adalah video contoh template asli.
// Foto -> diunggah lewat /api/tpl -> dirender di server template -> hasil (MP4) diputar di sini / disimpan.
import { toast } from './utils.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MAXP = 1600;   // sisi terpanjang foto yang dikirim (hemat kuota, batas body 4,5 MB)
const ASLI = id => '/api/tpl?a=preview&id=' + encodeURIComponent(id);
const COVER = id => '/api/tpl?a=cover&id=' + encodeURIComponent(id);

const IC = {
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5a2 2 0 012.8 0l.2.2a2 2 0 010 2.8L8 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  vol: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 010 6M17.7 6.8a7 7 0 010 10.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

class Batal extends Error {}
// foto langsung diunggah di latar belakang begitu dipilih, jadi saat render tinggal menunggu
function unggahFoto(p) {
  if (p.up) return p.up;
  p.up = api('blobput', { method: 'PUT', body: p.blob, query: '&sha=' + p.sha, ms: 90000 }).then(() => true).catch(e => { p.up = null; throw e; });
  p.up.catch(() => {});
  return p.up;
}
let cur = false;   // hanya satu editor terbuka

async function api(aksi, { method = 'GET', json, body, query = '', ms = 60000 } = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch('/api/tpl?a=' + aksi + query, {
      method, signal: c.signal,
      headers: json ? { 'content-type': 'application/json' } : body ? { 'content-type': 'application/octet-stream' } : undefined,
      body: json ? JSON.stringify(json) : body
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.ok === false) throw new Error((d && d.error) || 'Server membalas HTTP ' + r.status + '.');
    return d;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Kelamaan menunggu server. Coba lagi.');
    if (e instanceof TypeError) throw new Error('Koneksi putus. Cek internet lalu coba lagi.');
    throw e;
  } finally { clearTimeout(t); }
}

async function siapkanFoto(f) {
  if (f.size > 40 * 1024 * 1024) throw new Error('Foto terlalu besar (maks 40 MB).');
  const url = URL.createObjectURL(f);
  try {
    const im = new Image(); im.decoding = 'async'; im.src = url;
    await im.decode();
    const w0 = im.naturalWidth, h0 = im.naturalHeight;
    if (!w0 || !h0) throw new Error('x');
    const m = Math.min(1, MAXP / Math.max(w0, h0)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * m)); c.height = Math.max(1, Math.round(h0 * m));
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
    let blob = null;
    for (const mutu of [.92, .85, .75]) {
      blob = await new Promise(r => c.toBlob(r, 'image/jpeg', mutu));
      if (blob && blob.size < 3.8 * 1024 * 1024) break;
    }
    if (!blob) throw new Error('x');
    const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    const sha = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
    return { blob, sha, url: URL.createObjectURL(blob) };
  } catch (_) {
    throw new Error('Foto tidak bisa dibaca. Pakai JPG, PNG, atau WebP.');
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1500); }
}

export function bukaEditor(meta) {
  if (cur) return false;
  cur = true;

  const N = clamp(Math.round(+meta.slots || 3), 1, 12);
  let rw = 9, rh = 16;
  const rm = String(meta.rasio || '').match(/(\d+)\s*:\s*(\d+)/);
  if (rm && +rm[1] && +rm[2] && +rm[1] / +rm[2] >= .4 && +rm[1] / +rm[2] <= 2.5) { rw = +rm[1]; rh = +rm[2]; }

  // gambar diam sebelum video jalan: gambar preset > cover asli (kalau bukan logo generik) > kosong
  const POSTER = meta.thumb || (meta.coverOk === false ? '' : COVER(meta.id));
  const S = {
    id: meta.id, title: meta.title || ('Template #' + meta.id),
    photos: Array.from({ length: N }, () => null), frames: [],
    ver: 0, hasilVer: -1, hasilUrl: '', mode: 'asli', pick: 0, token: 0, busy: false, closed: false, simpanUrl: ''
  };

  /* ---------- DOM ---------- */
  const ov = document.createElement('div');
  ov.className = 've'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Editor template');
  ov.innerHTML = `
    <header class="ve-top">
      <button type="button" class="ve-x" aria-label="Tutup editor">${IC.x}</button>
      <b class="ve-ti">${esc(S.title)}</b>
      <button type="button" class="ve-ex" disabled>Export</button>
    </header>
    <div class="ve-sw"><div class="ve-stage">
      <video class="ve-v" playsinline loop muted autoplay preload="auto"${POSTER ? ` poster="${esc(POSTER)}"` : ''}></video>
      <span class="ve-badge">Template asli</span>
      <span class="ve-pp" hidden>${IC.play}</span>
      <button type="button" class="ve-snd" aria-label="Nyalakan suara">${IC.mute}</button>
      <div class="ve-gl" hidden><p>Video contoh template belum bisa dimuat.</p><button type="button">Coba lagi</button></div>
      <div class="ve-busy" hidden><div class="ve-bc"><div class="ve-br"><i></i><span class="ve-bt1">Memproses…</span><b class="ve-bp"></b></div><div class="ve-bb"><i></i></div><button type="button" class="ve-bx">Batal</button></div></div>
    </div></div>
    <div class="ve-ctl">
      <div class="ve-prog" role="slider" aria-label="Posisi video" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span><i></i></span></div>
      <div class="ve-row">
        <button type="button" class="ve-play" aria-label="Jeda">${IC.pause}</button>
        <span class="ve-time">00:00 / 00:00</span>
        <div class="ve-sty" role="group" aria-label="Tampilan">
          <button type="button" data-m="asli" class="on">Template asli</button><button type="button" data-m="hasil" disabled>Hasil fotomu</button>
        </div>
      </div>
    </div>
    <p class="ve-hd">Preview bisa terlihat kurang tajam dibanding hasil export HD</p>
    <section class="ve-slots">
      <div class="ve-sh"><b>Foto kamu</b><span class="ve-cnt"></span></div>
      <div class="ve-stw"><div class="ve-strip" role="list"></div><button type="button" class="ve-nx" aria-label="Geser ke kanan" hidden><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
    </section>
    <div class="ve-act"><button type="button" class="ve-go" disabled>Tambah foto dulu</button><p class="ve-note"></p></div>
    <div class="ve-sheet" hidden><div class="ve-sb"></div></div>
    <input type="file" class="ve-file" accept="image/*" multiple hidden>`;
  document.body.append(ov);
  const q = s => ov.querySelector(s);
  const vid = q('.ve-v'), stage = q('.ve-stage'), sw = q('.ve-sw'), file = q('.ve-file'), strip = q('.ve-strip');
  const btnEx = q('.ve-ex'), btnGo = q('.ve-go'), btnPlay = q('.ve-play'), btnSnd = q('.ve-snd'), badge = q('.ve-badge');
  const ppEl = q('.ve-pp'), cntEl = q('.ve-cnt'), galat = q('.ve-gl');
  const prog = q('.ve-prog'), progI = q('.ve-prog i'), timeEl = q('.ve-time'), busyEl = q('.ve-busy'), sheet = q('.ve-sheet'), sb = q('.ve-sb');
  const tabAsli = q('[data-m="asli"]'), tabHasil = q('[data-m="hasil"]');

  /* ---------- panggung & pemutar ---------- */
  function fit() {
    const aw = sw.clientWidth - 24, ah = sw.clientHeight - 10;
    if (aw <= 0 || ah <= 0) return;
    const r = rw / rh; let w, h;
    if (aw / ah > r) { h = ah; w = h * r; } else { w = aw; h = w / r; }
    stage.style.width = Math.floor(w) + 'px'; stage.style.height = Math.floor(h) + 'px';
  }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(fit) : null;
  ro?.observe(sw); addEventListener('resize', fit);

  function setSrc(url, mode) {
    S.mode = mode;
    tabAsli.classList.toggle('on', mode === 'asli'); tabHasil.classList.toggle('on', mode === 'hasil');
    badge.textContent = mode === 'asli' ? 'Template asli' : 'Hasil fotomu';
    if (mode === 'hasil') vid.removeAttribute('poster');
    vid.src = url; vid.load();
    vid.play().catch(() => {});
  }
  vid.addEventListener('timeupdate', () => {
    const d = vid.duration || 0;
    progI.style.transform = `scaleX(${d ? clamp(vid.currentTime / d, 0, 1) : 0})`;
    timeEl.textContent = fmt(vid.currentTime) + ' / ' + fmt(d);
  });
  vid.addEventListener('play', () => { ppEl.hidden = true; btnPlay.innerHTML = IC.pause; btnPlay.setAttribute('aria-label', 'Jeda'); });
  vid.addEventListener('pause', () => { ppEl.hidden = vid.ended || S.busy; btnPlay.innerHTML = IC.play; btnPlay.setAttribute('aria-label', 'Putar'); });
  let ulang = 0;   // satu kali coba otomatis (server sumber kadang lambat bangun) sebelum menampilkan "Coba lagi"
  vid.addEventListener('error', () => {
    if (S.mode !== 'asli' || !vid.getAttribute('src')) return;
    if (ulang++ < 1) { setTimeout(() => { if (!S.closed && S.mode === 'asli') { vid.src = ASLI(S.id) + '&r=' + Date.now(); vid.load(); vid.play().catch(() => {}); } }, 1200); return; }
    galat.hidden = false; ppEl.hidden = true;
  });
  vid.addEventListener('playing', () => { galat.hidden = true; ulang = 0; });
  galat.querySelector('button').onclick = () => { galat.hidden = true; vid.src = ASLI(S.id) + '&r=' + Date.now(); vid.load(); vid.play().catch(() => {}); };
  btnPlay.onclick = () => { vid.paused ? vid.play().catch(() => {}) : vid.pause(); };
  stage.addEventListener('click', e => { if (!e.target.closest('.ve-busy, .ve-snd')) btnPlay.onclick(); });
  btnSnd.onclick = () => { vid.muted = !vid.muted; btnSnd.innerHTML = vid.muted ? IC.mute : IC.vol; if (!vid.muted) vid.play().catch(() => {}); };
  let seeking = false;
  const seek = e => { const r = prog.getBoundingClientRect(); if (vid.duration) vid.currentTime = clamp((e.clientX - r.left) / r.width, 0, .999) * vid.duration; };
  prog.addEventListener('pointerdown', e => { seeking = true; prog.setPointerCapture?.(e.pointerId); seek(e); });
  prog.addEventListener('pointermove', e => { if (seeking) seek(e); });
  prog.addEventListener('pointerup', () => { seeking = false; });
  prog.addEventListener('pointercancel', () => { seeking = false; });
  q('.ve-sty').addEventListener('click', e => {
    const b = e.target.closest('[data-m]'); if (!b || b.disabled || S.busy) return;
    if (b.dataset.m === 'asli') setSrc(ASLI(S.id), 'asli'); else if (S.hasilUrl) setSrc(S.hasilUrl, 'hasil');
  });
  // loader awal: kartu "Memuat template" + persen sampai video contoh siap diputar
  { let selesai = false;
    const tutupMuat = () => { if (selesai || S.closed) return; selesai = true; clearTimeout(tm); vid.removeEventListener('progress', prog2); if (!S.busy) showBusy(''); };
    const prog2 = () => { if (selesai) return; const d = vid.duration, b = vid.buffered; const f = d && b.length ? b.end(b.length - 1) / d : null; showBusy('Downloading', f, false); };
    const tm = setTimeout(tutupMuat, 15000);
    vid.addEventListener('progress', prog2); vid.addEventListener('canplay', tutupMuat, { once: true }); vid.addEventListener('error', tutupMuat, { once: true });
    queueMicrotask(() => { if (!selesai) showBusy('Downloading', null, false); });
  }
  setSrc(ASLI(S.id), 'asli');

  // potongan frame template untuk slot kosong (tiap slot = bagian video yang berbeda). Gagal = tetap pakai cover.
  const sekali = (el, ev, ms) => new Promise((ok, no) => { const t = setTimeout(() => { el.removeEventListener(ev, h); no(new Error('t')); }, ms); const h = () => { clearTimeout(t); ok(); }; el.addEventListener(ev, h, { once: true }); });
  async function ambilFrame() {
    const v = document.createElement('video');
    try {
      v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = ASLI(S.id);
      await sekali(v, 'loadeddata', 12000);
      const d = v.duration; if (!d || !isFinite(d)) return;
      const th = 176, c = document.createElement('canvas'), g = c.getContext('2d');
      c.height = th; c.width = Math.round(th * rw / rh);
      for (let i = 0; i < N && !S.closed; i++) {
        v.currentTime = Math.min(d - .05, d * (i + .5) / N);
        await sekali(v, 'seeked', 6000);
        const vw = v.videoWidth, vh = v.videoHeight; if (!vw || !vh) return;
        const k = Math.max(c.width / vw, c.height / vh), w = vw * k, h = vh * k;
        g.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h);
        S.frames[i] = c.toDataURL('image/jpeg', .72);
        if (!S.photos[i] && !S.closed) buildStrip();
      }
    } catch (_) { /* tanpa frame: slot memakai cover */ }
    finally { v.removeAttribute('src'); v.load(); }
  }
  vid.addEventListener('canplay', () => ambilFrame(), { once: true });

  /* ---------- slot foto ---------- */
  const terisi = () => S.photos.filter(Boolean).length;
  function buildStrip() {
    const th = 88, tw = Math.round(th * rw / rh);
    strip.innerHTML = S.photos.map((p, i) => `<div class="ve-sl${p ? ' fill' : ''}" role="listitem"><button type="button" class="ve-sm" data-i="${i}" aria-label="Slot foto ${i + 1}" style="width:${tw}px;height:${th}px">${p ? `<img src="${p.url}" alt=""><span class="ve-pe">${IC.pen}</span>` : `${S.frames[i] || POSTER ? `<img class="ve-fr" src="${esc(S.frames[i] || POSTER)}" alt="" referrerpolicy="no-referrer">` : '<span class="ve-fr ve-fr0"></span>'}<span class="ve-pl">${IC.pen}</span>`}<b>${i + 1}</b></button>${p ? `<button type="button" class="ve-rm" data-r="${i}" aria-label="Hapus foto ${i + 1}">${IC.x}</button>` : ''}</div>`).join('');
  }
  const nx = q('.ve-nx');
  const cekNx = () => { nx.hidden = strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 8; };
  nx.onclick = () => strip.scrollBy({ left: strip.clientWidth * .7, behavior: 'smooth' });
  strip.addEventListener('scroll', cekNx, { passive: true });
  function segar() {
    buildStrip();
    requestAnimationFrame(cekNx);
    const n = terisi(), kotor = S.ver !== S.hasilVer;
    btnEx.disabled = !n || S.busy;
    btnGo.disabled = !n || S.busy || !kotor;
    btnGo.textContent = !n ? 'Tambah foto dulu' : kotor ? (S.hasilVer < 0 ? 'Lihat hasil dengan fotomu' : 'Perbarui hasil') : 'Hasil sudah terbaru';
    tabHasil.disabled = !S.hasilUrl;
    cntEl.textContent = n + '/' + N + ' slot terisi';
    if (n && n < N) q('.ve-note').textContent = 'Slot yang kosong diisi ulang otomatis dari fotomu.';
    else q('.ve-note').textContent = 'Hasil dirender dengan mesin template aslinya, jadi gerak dan efeknya sama persis.';
  }
  async function isiFoto(files) {
    files = files.filter(Boolean);
    if (!files.length || S.busy) return;
    const targets = [S.pick];
    for (let i = 0; i < N && targets.length < files.length; i++) if (i !== S.pick && !S.photos[i]) targets.push(i);
    if (files.length > targets.length) toast('Hanya ' + targets.length + ' foto yang muat di slot kosong');
    const use = files.slice(0, targets.length);
    showBusy('Memuat ' + use.length + ' foto…', null, false);
    let gagal = '';
    for (let n = 0; n < use.length; n++) {
      try {
        const p = await siapkanFoto(use[n]);
        if (S.closed) { URL.revokeObjectURL(p.url); return; }
        const lama = S.photos[targets[n]]; if (lama) URL.revokeObjectURL(lama.url);
        S.photos[targets[n]] = p;
        unggahFoto(p);
      } catch (e) { gagal = e.message; }
    }
    showBusy('');
    if (gagal) toast(gagal);
    S.ver++; segar();
    if (terisi() === N) buatHasil(360);   // semua slot terisi: langsung buat preview
  }
  file.addEventListener('change', () => { const fs = [...file.files]; file.value = ''; isiFoto(fs); });
  strip.addEventListener('click', e => {
    const r = e.target.closest('[data-r]');
    if (r) { if (S.busy) return; const i = +r.dataset.r, p = S.photos[i]; if (p) { URL.revokeObjectURL(p.url); S.photos[i] = null; S.ver++; segar(); } return; }
    const b = e.target.closest('[data-i]');
    if (b && !S.busy) { S.pick = +b.dataset.i; file.click(); }
  });

  /* ---------- proses render di server ---------- */
  function showBusy(txt, frac, bisaBatal = true) {
    busyEl.hidden = !txt; S.busy = !!txt && bisaBatal;
    if (!txt) { stage.classList.remove('ld'); segar(); return; }
    stage.classList.toggle('ld', txt === 'Downloading');
    q('.ve-bt1').textContent = txt;
    q('.ve-bp').textContent = frac == null ? '' : Math.round(frac * 100) + '%';
    q('.ve-bb i').style.transform = `scaleX(${frac == null ? 0 : clamp(frac, 0, 1)})`;
    q('.ve-bx').hidden = !bisaBatal;
    btnEx.disabled = true; btnGo.disabled = true;
  }
  q('.ve-bx').onclick = () => { S.token++; showBusy(''); toast('Dibatalkan'); };

  async function render(resPx, fps) {
    const my = ++S.token, cek = () => { if (S.closed || my !== S.token) throw new Batal(); };
    const foto = S.photos.filter(Boolean);
    showBusy('Mengunggah foto…', .03);
    const uniq = [...new Map(foto.map(p => [p.sha, p])).values()];
    let sudah = 0;
    await Promise.all(uniq.map(p => unggahFoto(p).catch(() => unggahFoto(p)).then(() => { sudah++; if (!S.closed && my === S.token) showBusy('Mengunggah foto ' + sudah + '/' + uniq.length + '…', .03 + .1 * sudah / uniq.length); })));
    cek();
    showBusy('Mengirim ke server template…', .15);
    const job = await api('render', { method: 'POST', json: { id: S.id, shas: foto.map(p => p.sha), res: resPx, fps } }); cek();
    const t0 = Date.now(); let st;
    for (;;) {
      await sleep(1000); cek();
      if (Date.now() - t0 > 330000) throw new Error('Render kelamaan. Coba lagi atau pilih resolusi lebih kecil.');
      st = await api('state', { query: '&job=' + encodeURIComponent(job.job), ms: 30000 }).catch(e => { if (Date.now() - t0 > 20000 && /Koneksi putus/.test(e.message)) throw e; return null; }); cek();
      if (!st) continue;
      if (st.state === 'failed') throw new Error(st.error || 'Render gagal di server template.');
      if (st.state === 'done') break;
      const pr = st.progress != null ? (st.progress > 1 ? st.progress / 100 : st.progress) : null;
      const dtk = Math.round((Date.now() - t0) / 1000), kira = 1 - Math.exp(-(Date.now() - t0) / 22000);   // tanpa angka dari server: perkiraan halus
      showBusy('Merender dengan mesin template… ' + dtk + ' dtk', .15 + .8 * (pr != null ? pr : kira));
    }
    showBusy('Mengambil hasil…', .97);
    const r = await fetch('/api/tpl?a=result&job=' + encodeURIComponent(job.job)); cek();
    if (!r.ok) { const d = await r.json().catch(() => null); throw new Error((d && d.error) || 'Hasil render belum bisa diambil.'); }
    const blob = await r.blob(); cek();
    if (!blob.size) throw new Error('Hasil render kosong.');
    return blob;
  }
  const pesanGagal = e => e instanceof Batal ? null : (e.message || 'Gagal merender. Coba lagi.');

  async function buatHasil(resPx) {
    if (S.busy || !terisi()) return;
    const ver = S.ver;
    try {
      const blob = await render(resPx, 24);
      if (S.hasilUrl) URL.revokeObjectURL(S.hasilUrl);
      S.hasilUrl = URL.createObjectURL(blob); S.hasilVer = ver;
      showBusy(''); setSrc(S.hasilUrl, 'hasil'); vid.currentTime = 0;
    } catch (e) { showBusy(''); const m = pesanGagal(e); if (m) toast(m); }
  }
  btnGo.onclick = () => buatHasil(360);

  /* ---------- export ---------- */
  const bukaSheet = html => { sb.innerHTML = html; sheet.hidden = false; };
  const tutupSheet = () => { sheet.hidden = true; sb.innerHTML = ''; };
  let kualitas = 720;
  btnEx.onclick = () => {
    if (S.busy || !terisi()) return;
    bukaSheet(`<h4>Export video</h4>
      <div class="ve-opt"><button type="button" data-q="720" class="on">720p<small>Cepat dan ringan</small></button><button type="button" data-q="1080">1080p<small>HD, lebih lama</small></button></div>
      <p>Dirender di server template dengan mesin aslinya, jadi hasilnya sama seperti template. Butuh beberapa saat, tetap di halaman ini.</p>
      <div class="ve-bt"><button type="button" data-x="tutup">Batal</button><button type="button" class="pri" data-x="mulai">Mulai export</button></div>`);
    kualitas = 720;
  };
  sheet.addEventListener('click', async e => {
    const o = e.target.closest('[data-q]');
    if (o) { kualitas = +o.dataset.q; sb.querySelectorAll('[data-q]').forEach(x => x.classList.toggle('on', x === o)); return; }
    const x = e.target.closest('[data-x]');
    if (!x) { if (e.target === sheet && !S.busy) tutupSheet(); return; }
    if (x.dataset.x === 'tutup') tutupSheet();
    else if (x.dataset.x === 'simpan') {
      const a = document.createElement('a'); a.href = S.simpanUrl; a.download = 'template-' + S.id + '-' + kualitas + 'p.mp4';
      document.body.append(a); a.click(); a.remove();
    } else if (x.dataset.x === 'mulai') {
      tutupSheet();
      try {
        const blob = await render(kualitas, 'source');
        if (S.simpanUrl) URL.revokeObjectURL(S.simpanUrl);
        S.simpanUrl = URL.createObjectURL(blob);
        showBusy('');
        vid.pause();
        bukaSheet(`<h4>Export selesai</h4><video class="ve-rv" src="${S.simpanUrl}" controls playsinline></video>
          <p class="ve-sm2">${(blob.size / 1048576).toFixed(1)} MB · ${kualitas}p. Kalau tombol Simpan tidak menyimpan, tekan lama videonya.</p>
          <div class="ve-bt"><button type="button" data-x="tutup">Tutup</button><button type="button" class="pri" data-x="simpan">Simpan video</button></div>`);
      } catch (err) { showBusy(''); const m = pesanGagal(err); if (m) toast(m); }
    }
  });

  /* ---------- tutup ---------- */
  function tutup() {
    S.closed = true; S.token++;
    ro?.disconnect(); removeEventListener('resize', fit); removeEventListener('keydown', onKey);
    vid.pause(); vid.removeAttribute('src'); vid.load();
    S.photos.forEach(p => p && URL.revokeObjectURL(p.url));
    if (S.hasilUrl) URL.revokeObjectURL(S.hasilUrl);
    if (S.simpanUrl) URL.revokeObjectURL(S.simpanUrl);
    ov.remove(); cur = false;
    try { meta.onClose?.(); } catch (_) { /* penutup opsional */ }
  }
  const onKey = e => { if (e.key === 'Escape') { if (!sheet.hidden && !S.busy) tutupSheet(); else tutup(); } };
  addEventListener('keydown', onKey);
  q('.ve-x').onclick = tutup;

  buildStrip(); segar();
  requestAnimationFrame(fit);
  return true;
}
