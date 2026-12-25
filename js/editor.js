// Editor gambar sederhana di browser: tambah teks (geser, ukuran, warna, font), atur filter, lalu simpan PNG.
import { tahanKembali } from './sheet.js';
const FONTS = { Poppins: 'Poppins, sans-serif', Bricolage: '"Bricolage Grotesque", sans-serif', Figtree: 'Figtree, sans-serif', Serif: 'Georgia, serif', Mono: 'ui-monospace, Menlo, monospace', Tulis: '"Brush Script MT", "Segoe Script", cursive' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function openEditor(src, nama = 'poster', opt = {}) {
  document.querySelector('.ed')?.remove();
  const root = document.createElement('div'); root.className = 'ed';
  root.innerHTML = `<div class="ed-top"><button type="button" class="ed-x" data-a="tutup">Tutup</button><b>Edit gambar</b><button type="button" class="ed-ok" data-a="simpan">Simpan</button></div>
  <div class="ed-stage"><canvas class="ed-cv"></canvas></div>
  <div class="ed-panel">
    <div class="ed-tabs"><button type="button" class="on" data-tab="teks">Teks</button><button type="button" data-tab="lagu">Kartu lagu</button><button type="button" data-tab="filter">Filter</button></div>
    <div class="ed-pg" data-pg="teks">
      <div class="ed-row"><button type="button" data-a="tambah">+ Teks</button><button type="button" data-a="hapus">Hapus</button><button type="button" data-a="bagikan">Bagikan</button></div>
      <div class="ed-sel" hidden>
        <textarea rows="2" data-k="text" placeholder="Tulis teks…"></textarea>
        <label>Ukuran <input type="range" min="2" max="24" step=".5" data-k="size"></label>
        <div class="ed-row two"><label>Warna <input type="color" data-k="color"></label><label>Font <select data-k="font">${Object.keys(FONTS).map(f => `<option>${f}</option>`).join('')}</select></label></div>
        <div class="ed-row"><button type="button" data-t="bold">Tebal</button><button type="button" data-t="stroke">Garis</button><button type="button" data-t="shadow">Bayangan</button></div>
      </div>
      <p class="ed-hint">Tap teks lalu geser untuk memindah.</p>
    </div>
    <div class="ed-pg" data-pg="lagu" hidden>
      <div class="ed-row"><button type="button" data-a="kartu">Tampilkan / sembunyikan kartu</button><button type="button" data-a="foto">Ganti foto</button><button type="button" data-a="cover">Ganti cover</button></div>
      <input type="file" accept="image/*" hidden data-file="foto"><input type="file" accept="image/*" hidden data-file="cover">
      <label>Judul <input type="text" data-c="title" placeholder="Judul lagu"></label>
      <label>Artis <input type="text" data-c="artist" placeholder="Nama artis"></label>
      <div class="ed-row two"><label>Durasi <input type="text" data-c="dur" placeholder="3:51"></label><label>Tema <select data-c="theme"><option value="gelap">Kaca gelap</option><option value="terang">Kaca terang</option><option value="solid">Solid</option></select></label></div>
      <label>Progress lagu <input type="range" min="0" max="100" data-c="prog"></label>
      <label>Lebar kartu <input type="range" min="40" max="100" data-c="w"></label>
      <label>Transparansi <input type="range" min="15" max="100" data-c="op"></label>
      <label>Lengkung sudut <input type="range" min="0" max="50" data-c="rad"></label>
      <div class="ed-row two"><label>Warna aksen <input type="color" data-c="accent"></label><label>Warna solid <input type="color" data-c="solid"></label></div>
      <div class="ed-row"><button type="button" data-ct="cover">Cover</button><button type="button" data-ct="ctrl">Tombol kontrol</button><button type="button" data-ct="play">Mode play</button><button type="button" data-ct="shadow">Bayangan</button></div>
      <p class="ed-hint">Tap kartu di gambar lalu geser untuk memindah.</p>
    </div>
    <div class="ed-pg" data-pg="filter" hidden>
      <label>Terang <input type="range" min="50" max="150" data-f="bright"></label>
      <label>Kontras <input type="range" min="50" max="150" data-f="contrast"></label>
      <label>Warna <input type="range" min="0" max="200" data-f="sat"></label>
      <label>Blur <input type="range" min="0" max="10" step=".5" data-f="blur"></label>
      <div class="ed-row"><button type="button" data-a="resetf">Reset filter</button></div>
    </div>
  </div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const kembali = tahanKembali(() => tutup(), false);
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const cv = $('.ed-cv'), cx = cv.getContext('2d');
  const F0 = { bright: 100, contrast: 100, sat: 100, blur: 0 };
  let img, W, H, layers = [], sel = null, fil = { ...F0 }, nid = 1;
  const C = { on: false, x: .5, y: .8, w: 88, title: 'Blankspace', artist: 'Taylor Swift', dur: '3:51', prog: 35, theme: 'gelap', op: 62, rad: 24, accent: '#ff6b9d', solid: '#3b0817', cover: true, ctrl: true, play: true, shadow: true, coverImg: null };
  let bgc = null;   // salinan latar untuk efek kaca

  const tutup = () => { kembali.lepas(); root.remove(); document.body.style.overflow = document.querySelector('.tool-dialog-open') ? 'hidden' : ''; };
  const px = l => l.size / 100 * W;
  const fontStr = l => `${l.bold ? '800' : '500'} ${px(l)}px ${FONTS[l.font]}`;
  function box(l) {
    cx.font = fontStr(l); const lines = l.text.split('\n'), lh = px(l) * 1.2;
    const w = Math.max(...lines.map(t => cx.measureText(t).width), px(l) * .6), h = lines.length * lh;
    return { lines, lh, w, h, x: l.x * W - w / 2, y: l.y * H - h / 2 };
  }
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); };
  const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const durDetik = () => { const m = String(C.dur).match(/^(\d+):(\d{1,2})$/); return m ? +m[1] * 60 + +m[2] : (+C.dur || 231); };
  function kotakKartu() {
    const cw = C.w / 100 * W, ch = cw * (C.ctrl ? .4 : .32);
    return { w: cw, h: ch, x: C.x * W - cw / 2, y: C.y * H - ch / 2 };
  }
  function kartu() {
    const k = kotakKartu(), { x, y, w, h } = k, pad = h * .14, r = C.rad / 100 * h;
    const gelap = C.theme !== 'terang', teks = gelap ? '#ffffff' : '#1a0a12', redup = gelap ? 'rgba(255,255,255,.7)' : 'rgba(26,10,18,.62)';
    cx.save();
    if (C.shadow) { cx.shadowColor = 'rgba(0,0,0,.45)'; cx.shadowBlur = h * .35; cx.shadowOffsetY = h * .1; rr(x, y, w, h, r); cx.fillStyle = 'rgba(0,0,0,.01)'; cx.fill(); cx.shadowColor = 'transparent'; }
    rr(x, y, w, h, r); cx.save(); cx.clip();
    if (C.theme !== 'solid') { try { cx.filter = `blur(${h * .18}px) saturate(130%)`; cx.drawImage(bgc, 0, 0, W, H); cx.filter = 'none'; } catch (_) { } }
    const al = C.op / 100;
    cx.fillStyle = C.theme === 'solid' ? C.solid : (gelap ? `rgba(20,8,16,${al * .85})` : `rgba(255,255,255,${al * .85})`);
    cx.globalAlpha = C.theme === 'solid' ? Math.max(.15, al) : 1; cx.fillRect(x, y, w, h); cx.globalAlpha = 1; cx.restore();
    cx.lineWidth = Math.max(1, h * .012); cx.strokeStyle = gelap ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.7)'; rr(x, y, w, h, r); cx.stroke();
    let tx = x + pad;
    if (C.cover) {
      const cs = h - pad * 2, src = C.coverImg || bgc, sw = src.width, sh = src.height, m = Math.min(sw, sh);
      cx.save(); rr(x + pad, y + pad, cs, cs, cs * .2); cx.clip(); cx.drawImage(src, (sw - m) / 2, (sh - m) / 2, m, m, x + pad, y + pad, cs, cs); cx.restore();
      tx = x + pad * 2 + cs;
    }
    const tw = x + w - pad - tx, fs = h * .15, cxm = tx + tw / 2;
    cx.textBaseline = 'middle'; cx.textAlign = 'left';
    const potong = (t, maxw) => { while (t.length > 1 && cx.measureText(t).width > maxw) t = t.slice(0, -2) + '…'; return t; };
    cx.font = `800 ${fs}px ${FONTS.Poppins}`; cx.fillStyle = teks; cx.fillText(potong(C.title || '', tw), tx, y + pad + fs * .55);
    cx.font = `500 ${fs * .78}px ${FONTS.Poppins}`; cx.fillStyle = redup; cx.fillText(potong(C.artist || '', tw), tx, y + pad + fs * 1.55);
    const by = y + h * (C.ctrl ? .6 : .68), bh = Math.max(3, h * .03), total = durDetik(), p = C.prog / 100;
    cx.fillStyle = gelap ? 'rgba(255,255,255,.28)' : 'rgba(26,10,18,.2)'; rr(tx, by - bh / 2, tw, bh, bh / 2); cx.fill();
    cx.fillStyle = C.accent; rr(tx, by - bh / 2, Math.max(bh, tw * p), bh, bh / 2); cx.fill();
    cx.beginPath(); cx.arc(tx + tw * p, by, bh * 1.7, 0, 7); cx.fillStyle = C.theme === 'terang' ? C.accent : '#fff'; cx.fill();
    cx.font = `600 ${fs * .55}px ${FONTS.Poppins}`; cx.fillStyle = redup;
    cx.textAlign = 'left'; cx.fillText(fmt(total * p), tx, by + bh * 3.2); cx.textAlign = 'right'; cx.fillText(fmt(total), tx + tw, by + bh * 3.2);
    if (C.ctrl) {
      const cy = y + h * .86, u = h * .075; cx.fillStyle = teks;
      const seg = (dx, arah) => { cx.beginPath(); if (arah > 0) { cx.moveTo(cxm + dx - u * .9, cy - u); cx.lineTo(cxm + dx + u * .9, cy); cx.lineTo(cxm + dx - u * .9, cy + u); } else { cx.moveTo(cxm + dx + u * .9, cy - u); cx.lineTo(cxm + dx - u * .9, cy); cx.lineTo(cxm + dx + u * .9, cy + u); } cx.closePath(); cx.fill(); cx.fillRect(cxm + dx + (arah > 0 ? u * 1.05 : -u * 1.35), cy - u, u * .3, u * 2); };
      seg(-tw * .3, -1); seg(tw * .3, 1);
      cx.beginPath(); cx.arc(cxm, cy, u * 1.9, 0, 7); cx.fillStyle = C.accent; cx.fill(); cx.fillStyle = '#fff';
      if (C.play) { cx.beginPath(); cx.moveTo(cxm - u * .6, cy - u * .95); cx.lineTo(cxm + u * 1, cy); cx.lineTo(cxm - u * .6, cy + u * .95); cx.closePath(); cx.fill(); }
      else { cx.fillRect(cxm - u * .75, cy - u * .9, u * .55, u * 1.8); cx.fillRect(cxm + u * .2, cy - u * .9, u * .55, u * 1.8); }
    }
    cx.restore();
  }
  function gambar(ekspor) {
    cx.clearRect(0, 0, W, H);
    cx.filter = `brightness(${fil.bright}%) contrast(${fil.contrast}%) saturate(${fil.sat}%) blur(${fil.blur / 100 * W / 10}px)`;
    cx.drawImage(img, 0, 0, W, H); cx.filter = 'none';
    if (C.on) {
      if (!bgc || bgc.width !== W || bgc.height !== H) { bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H; }
      bgc.getContext('2d').drawImage(cv, 0, 0);   // latar yang sudah terfilter, untuk efek kaca dan cover
      kartu();
      if (!ekspor && sel === 'kartu') { const k = kotakKartu(); cx.save(); cx.setLineDash([W / 90, W / 120]); cx.lineWidth = Math.max(2, W / 400); cx.strokeStyle = '#ff6b9d'; cx.strokeRect(k.x - W / 100, k.y - W / 100, k.w + W / 50, k.h + W / 50); cx.restore(); }
    }
    for (const l of layers) {
      if (!l.text.trim()) continue;
      const b = box(l); cx.font = fontStr(l); cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
      b.lines.forEach((t, i) => {
        const X = l.x * W, Y = b.y + b.lh * (i + .5);
        if (l.shadow) { cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = px(l) * .22; cx.shadowOffsetY = px(l) * .06; }
        if (l.stroke) { cx.lineWidth = px(l) * .14; cx.strokeStyle = 'rgba(0,0,0,.85)'; cx.strokeText(t, X, Y); }
        cx.shadowColor = 'transparent'; cx.fillStyle = l.color; cx.fillText(t, X, Y);
      });
      if (!ekspor && l === sel) { cx.save(); cx.setLineDash([W / 90, W / 120]); cx.lineWidth = Math.max(2, W / 400); cx.strokeStyle = '#ff6b9d'; cx.strokeRect(b.x - W / 100, b.y - W / 100, b.w + W / 50, b.h + W / 50); cx.restore(); }
    }
  }
  function isiPanel() {
    const ada = !!sel && sel !== 'kartu'; $('.ed-sel').hidden = !ada; $('.ed-hint').hidden = ada;
    $$('[data-c]').forEach(e => { e.value = C[e.dataset.c]; });
    $$('[data-ct]').forEach(e => e.classList.toggle('on', !!C[e.dataset.ct]));
    if (!ada) return;
    $$('[data-k]').forEach(e => { e.value = sel[e.dataset.k]; });
    $$('[data-t]').forEach(e => e.classList.toggle('on', !!sel[e.dataset.t]));
  }
  function aktifTab(n) { $$('.ed-tabs button').forEach(x => x.classList.toggle('on', x.dataset.tab === n)); $$('.ed-pg').forEach(p => p.hidden = p.dataset.pg !== n); }
  function tambah() {
    aktifTab('teks');
    const l = { id: nid++, text: 'Teks baru', x: .5, y: .5, size: 7, color: '#ffffff', font: 'Poppins', bold: true, stroke: true, shadow: false };
    layers.push(l); sel = l; isiPanel(); gambar();
  }
  function pos(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
  let drag = null;
  cv.addEventListener('pointerdown', e => {
    const [X, Y] = pos(e); let hit = null;
    for (const l of [...layers].reverse()) { const b = box(l), m = W / 40; if (X >= b.x - m && X <= b.x + b.w + m && Y >= b.y - m && Y <= b.y + b.h + m) { hit = l; break; } }
    if (!hit && C.on) { const k = kotakKartu(), m = W / 60; if (X >= k.x - m && X <= k.x + k.w + m && Y >= k.y - m && Y <= k.y + k.h + m) hit = 'kartu'; }
    sel = hit; isiPanel(); if (hit === 'kartu') aktifTab('lagu'); gambar();
    if (hit) { const o = hit === 'kartu' ? C : hit; drag = { dx: o.x * W - X, dy: o.y * H - Y }; cv.setPointerCapture(e.pointerId); }
  });
  cv.addEventListener('pointermove', e => { if (!drag || !sel) return; const [X, Y] = pos(e), o = sel === 'kartu' ? C : sel; o.x = Math.min(1, Math.max(0, (X + drag.dx) / W)); o.y = Math.min(1, Math.max(0, (Y + drag.dy) / H)); gambar(); });
  const lepas = () => { drag = null; }; cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);

  root.addEventListener('input', e => {
    const k = e.target.dataset.k, f = e.target.dataset.f;
    const c = e.target.dataset.c; if (c) { C[c] = e.target.type === 'range' ? +e.target.value : e.target.value; gambar(); return; }
    if (k && sel && sel !== 'kartu') { sel[k] = k === 'size' ? +e.target.value : e.target.value; gambar(); }
    if (f) { fil[f] = +e.target.value; gambar(); }
  });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tab) { $$('.ed-tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.ed-pg').forEach(p => p.hidden = p.dataset.pg !== b.dataset.tab); return; }
    if (b.dataset.ct) { C[b.dataset.ct] = !C[b.dataset.ct]; isiPanel(); gambar(); return; }
    if (b.dataset.t && sel && sel !== 'kartu') { sel[b.dataset.t] = !sel[b.dataset.t]; isiPanel(); gambar(); return; }
    const a = b.dataset.a;
    if (a === 'tutup') tutup();
    else if (a === 'tambah') tambah();
    else if (a === 'hapus' && sel === 'kartu') { C.on = false; sel = null; isiPanel(); gambar(); }
    else if (a === 'hapus' && sel) { layers = layers.filter(l => l !== sel); sel = null; isiPanel(); gambar(); }
    else if (a === 'kartu') { C.on = !C.on; sel = C.on ? 'kartu' : null; isiPanel(); gambar(); }
    else if (a === 'foto' || a === 'cover') $(`[data-file="${a}"]`).click();
    else if (a === 'resetf') { fil = { ...F0 }; $$('[data-f]').forEach(i => i.value = fil[i.dataset.f]); gambar(); }
    else if (a === 'simpan' || a === 'bagikan') {
      const s = sel; sel = null; gambar(true); sel = s;
      const blob = await new Promise(r => cv.toBlob(r, 'image/png')); gambar();
      if (!blob) return;
      const file = new File([blob], `muui-${nama.replaceAll('/', '-')}-edit.png`, { type: 'image/png' });
      if (a === 'bagikan' && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (_) { } return; }
      const u = URL.createObjectURL(file), l = document.createElement('a'); l.href = u; l.download = file.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    }
  });
  $$('[data-f]').forEach(i => i.value = fil[i.dataset.f]);
  $$('[data-file]').forEach(inp => inp.addEventListener('change', () => {
    const f = inp.files?.[0]; if (!f) return; const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { if (inp.dataset.file === 'cover') C.coverImg = im; else pasang(im); gambar(); };
    im.onerror = () => { alert('Gambar tidak bisa dibuka.'); }; im.src = u; inp.value = '';
  }));

  function pasang(im) {
    img = im; const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight));
    W = cv.width = Math.round(im.naturalWidth * k); H = cv.height = Math.round(im.naturalHeight * k); bgc = null;
  }
  // tanpa gambar (Poster Lagu Studio): latar gradien maroon-pink 4:5
  function latarKosong() {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, '#ff7aa8'); g.addColorStop(.5, '#a8154b'); g.addColorStop(1, '#2c0510'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    [[260, 330, 260], [820, 640, 190], [380, 1020, 230]].forEach(([a, b, r]) => { const rg = x.createRadialGradient(a, b, 0, a, b, r); rg.addColorStop(0, 'rgba(255,255,255,.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, 1080, 1350); });
    return c.toDataURL('image/jpeg', .9);
  }
  if (opt.kartu) { C.on = true; sel = 'kartu'; aktifTab('lagu'); isiPanel(); }

  img = new Image();
  img.onload = async () => {
    pasang(img);
    try { await Promise.all(['500 20px Poppins', '800 20px Poppins', '800 20px "Bricolage Grotesque"', '500 20px Figtree'].map(f => document.fonts.load(f))); } catch (_) { }
    gambar();
  };
  img.onerror = () => { root.querySelector('.ed-stage').textContent = 'Gambar tidak bisa dibuka di editor.'; };
  img.src = src || latarKosong();
}
