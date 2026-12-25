import * as sfx from './sfx.js';
// Muui Creative Lab: AI Image Generator, AI Morph, AI Art Generator.
// UI bottom-sheet: dropzone foto, pemilih style (cari + grid), pilihan rasio, slider, hasil dengan aksi.
// Payload ke /api/creative sama persis dengan versi sebelumnya.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);

const IC = {
  gen: '<svg viewBox="0 0 24 24"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z" fill="currentColor"/><path d="M18.5 14.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="currentColor" opacity=".7"/></svg>',
  morph: '<svg viewBox="0 0 24 24"><circle cx="9" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="15" cy="12" r="6" fill="currentColor" opacity=".55"/></svg>',
  art: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 004-4c0-4.4-4-8-9-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7.5" cy="11" r="1.3" fill="currentColor"/><circle cx="10.5" cy="7.2" r="1.3" fill="currentColor"/><circle cx="15.5" cy="7.6" r="1.3" fill="currentColor"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="10" r="1.7" fill="currentColor"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5.5 12.6l4.3 4.3 8.7-9.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V4m0 0L8 8m4-4l4 4M6 12v6.5a1.5 1.5 0 001.5 1.5h9a1.5 1.5 0 001.5-1.5V12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="currentColor"/></svg>'
};

const IDEAS = [
  'Pendekar anime di kota futuristik saat hujan, cinematic lighting',
  'Kucing astronot melayang di galaksi warna pastel',
  'Rumah kayu di tepi danau saat golden hour, sangat detail',
  'Karakter fantasi rambut perak berbaju zirah emas, poster film'
];

const CFG = {
  generator: {
    title: 'AI Image Generator', icon: 'gen', hue: 'pink',
    desc: 'Tulis ide, pilih style, jadi gambar. Boleh tambah foto referensi.',
    styles: ['Realistic v4', 'Golden Hour v4', 'Anime v3', 'Cartoon v3', 'Dreamland v3', 'Surrealism v3', '3D v4', 'Dark Fantasy v3', 'Comic v3', 'Sticker v3', 'Papercut v3', 'Watercolor'],
    live: 'styles', ratios: [['ratio_1', '1:1', 'Kotak', 1, 1], ['ratio_9_16', '9:16', 'Potret', 9, 16]],
    run: 'Buat gambar', wait: ['AI sedang merancang gambar…', 'Mengatur warna dan cahaya…', 'Sedikit lagi, detailnya dirapikan…']
  },
  morph: {
    title: 'AI Morph', icon: 'morph', hue: 'violet',
    desc: 'Ubah fotomu jadi karakter, figurine, anime, dan ratusan gaya lain.',
    styles: ['3d', 'AnimeMask', 'Ghiblipro', 'Pixar', 'Kawaii', 'Chibi', 'Miyazaki', 'Roblox', 'Comic Strut', 'Caricature', 'BlindBox', 'ClayFP', 'Cyberpunk', 'Gothic', 'Van Gogh', 'Watercolor', 'Pencil Sketch', 'Retro Toon', 'PixelCraft', 'Lego World', 'Toy Figurine', 'Starry Night', 'KPop Hunter', 'Movie Poster'],
    live: 'morph-styles', ratios: [['1:1', '1:1', 'Asli', 1, 1], ['9:16', '9:16', 'Potret', 9, 16]],
    run: 'Ubah foto', wait: ['AI sedang mengubah foto…', 'Mengenali wajah dan pose…', 'Menerapkan style…']
  },
  art: {
    title: 'AI Art Generator', icon: 'art', hue: 'amber',
    desc: 'Jadikan fotomu anime, manga, Ghibli, cyberpunk, atau ilustrasi lain.',
    styles: ['anime', 'ghibli', 'chibi', 'manga', 'anime-shounen', 'cyberpunk', 'kawaii', 'retro-90s', 'school-life', 'idol', 'character-sheet', 'demon-blade-legends', 'rose-garden', 'crayon-painting'],
    live: null, ratios: null,
    run: 'Buat ilustrasi', wait: ['AI sedang menggambar…', 'Menarik garis dan warna…', 'Hampir selesai…']
  }
};

const nice = s => String(s).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());

export function bukaStudio(feature, { closeTool }) {
  const cfg = CFG[feature]; if (!cfg) return;
  const res = $('toolResult'); closeTool(); res.hidden = false; res.classList.add('tool-dialog-open'); document.body.style.overflow = 'hidden';

  const isGen = feature === 'generator', isMorph = feature === 'morph';
  let styles = cfg.styles.map(x => ({ id: x, name: nice(x) }));
  let chosen = styles[0];
  let previewUrl = '';
  let waitTimer = 0;

  const ratioHtml = cfg.ratios ? `
    <div class="st-field"><div class="st-label">Rasio gambar</div>
      <div class="st-seg" role="radiogroup" aria-label="Rasio gambar">
        ${cfg.ratios.map((r, i) => `<label class="st-opt"><input type="radio" name="ratio" value="${esc(r[0])}"${i === 0 ? ' checked' : ''}><span><i class="st-shape" style="--w:${r[3]};--h:${r[4]}"></i><b>${esc(r[1])}</b><small>${esc(r[2])}</small></span></label>`).join('')}
      </div></div>` : '';

  res.innerHTML = `<div class="tool-dialog-backdrop" data-dismiss="1"></div>
  <section class="tool-dialog st-sheet" data-hue="${cfg.hue}" role="dialog" aria-modal="true" aria-labelledby="aiStudioTitle">
    <div class="st-grab" aria-hidden="true"></div>
    <header class="st-head">
      <span class="st-badge">${IC[cfg.icon]}</span>
      <div class="st-title"><small>Muui Creative Lab</small><h3 id="aiStudioTitle">${esc(cfg.title)}</h3></div>
      <button type="button" class="st-close" id="toolClose" aria-label="Tutup">${IC.x}</button>
    </header>
    <p class="st-desc">${esc(cfg.desc)}</p>

    <form id="aiStudioForm" class="st-form" autocomplete="off">
      ${isGen ? `
      <div class="st-field">
        <label class="st-label" for="stPrompt">Ide gambar</label>
        <div class="st-area"><textarea id="stPrompt" name="prompt" required maxlength="1200" rows="4" placeholder="Contoh: seorang pendekar anime berdiri di tengah kota futuristik saat hujan, cinematic lighting"></textarea><span class="st-count" id="stCount">0/1200</span></div>
        <div class="st-ideas" aria-label="Ide cepat">${IDEAS.map((t, i) => `<button type="button" class="st-idea" data-i="${i}">${IC.spark}<span>${esc(t.split(',')[0])}</span></button>`).join('')}</div>
      </div>` : ''}

      <div class="st-field">
        <div class="st-label">${isGen ? 'Foto referensi <em>opsional</em>' : 'Foto sumber'}</div>
        <label class="drop" id="stDrop"><input type="file" name="photo" id="stFile" accept="image/jpeg,image/png,image/webp" hidden${isGen ? '' : ' required'}><img class="drop-prev" id="stThumb" alt="" hidden><span class="drop-in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5m0 0L8 9m4-4l4 4M5 15v3a1 1 0 001 1h12a1 1 0 001-1v-3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><b id="stName">${isGen ? 'Tambah foto referensi' : 'Pilih foto dari galeri'}</b><small id="stSize">JPG, PNG, WEBP · maks 8 MB</small></span></label>
        <button type="button" class="st-remove" id="stRemove" hidden>Hapus foto</button>
      </div>

      <div class="st-field">
        <div class="st-label">Style <em id="aiStyleHint">${styles.length} pilihan</em></div>
        <button type="button" class="st-pick" id="stPick" aria-expanded="false" aria-controls="stPanel"><span class="st-pick-dot"></span><b id="stPickName"></b>${IC.chev}</button>
        <div class="st-panel" id="stPanel" hidden>
          <label class="st-search">${IC.search}<input type="search" id="stSearch" placeholder="Cari style…" aria-label="Cari style"></label>
          <div class="st-grid" id="stGrid" role="listbox" aria-label="Daftar style"></div>
        </div>
      </div>

      ${ratioHtml}

      ${isGen ? `
      <div class="st-field" id="stWeightBox"><div class="st-label">Kekuatan foto <em id="stWVal">0,5</em></div>
        <input class="st-range" type="range" name="weight" min="0" max="1" step="0.1" value="0.5" disabled aria-label="Kekuatan foto">
        <small class="st-hint" id="stWHint">Aktif setelah kamu menambah foto referensi.</small></div>` : ''}
      ${isMorph ? `
      <div class="st-field"><div class="st-label">Kekuatan efek <em id="stSVal">50</em></div>
        <input class="st-range" type="range" name="strength" min="1" max="100" step="1" value="50" aria-label="Kekuatan efek"></div>
      <div class="st-field"><div class="st-label">Karakter</div>
        <div class="st-seg two" role="radiogroup" aria-label="Gender">
          <label class="st-opt"><input type="radio" name="gender" value="female" checked><span><b>Perempuan</b></span></label>
          <label class="st-opt"><input type="radio" name="gender" value="male"><span><b>Laki-laki</b></span></label>
        </div></div>` : ''}

      <div class="st-cta"><button class="st-go" id="aiStudioRun" type="submit">${IC.spark}<span>${esc(cfg.run)}</span></button></div>
    </form>
    <div id="aiStudioOutput" class="st-out" hidden aria-live="polite"></div>
  </section>`;

  const form = $('aiStudioForm'), out = $('aiStudioOutput'), run = $('aiStudioRun');
  $('toolClose').onclick = closeTool; res.querySelector('[data-dismiss]').onclick = closeTool;

  // ---- pemilih style ----
  const pick = $('stPick'), panel = $('stPanel'), grid = $('stGrid'), search = $('stSearch');
  const paintPick = () => { $('stPickName').textContent = chosen.name; };
  const paintGrid = () => {
    const q = search.value.trim().toLowerCase();
    const list = styles.filter(s => !q || s.name.toLowerCase().includes(q)).slice(0, 400);
    grid.innerHTML = list.length
      ? list.map(s => `<button type="button" role="option" class="st-chip" data-id="${esc(s.id)}" aria-selected="${s.id === chosen.id}">${s.id === chosen.id ? IC.check : ''}<span>${esc(s.name)}</span></button>`).join('')
      : '<p class="st-none">Style tidak ketemu. Coba kata lain.</p>';
  };
  const togglePanel = open => {
    panel.hidden = !open; pick.setAttribute('aria-expanded', String(open)); pick.classList.toggle('on', open);
    if (open) { paintGrid(); grid.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }
  };
  pick.onclick = () => togglePanel(panel.hidden);
  search.oninput = paintGrid;
  grid.onclick = e => {
    const b = e.target.closest('.st-chip'); if (!b) return;
    chosen = styles.find(s => String(s.id) === b.dataset.id) || chosen; paintPick(); togglePanel(false);
  };
  paintPick();

  if (cfg.live) fetch('/api/creative?action=' + cfg.live).then(r => r.ok ? r.json() : null).then(d => {
    if (!d?.styles?.length || !pick.isConnected) return;
    styles = d.styles.map(x => ({ id: String(x.id), name: x.name }));
    chosen = styles.find(s => s.id === chosen.id) || styles.find(s => s.name === chosen.name) || styles[0];
    paintPick(); if (!panel.hidden) paintGrid();
    $('aiStyleHint').textContent = styles.length + ' style live';
  }).catch(() => { if ($('aiStyleHint')) $('aiStyleHint').textContent = 'style cadangan'; });

  // ---- prompt ----
  if (isGen) {
    const ta = $('stPrompt'), cnt = $('stCount');
    ta.oninput = () => { cnt.textContent = ta.value.length + '/1200'; };
    form.querySelector('.st-ideas').onclick = e => {
      const b = e.target.closest('.st-idea'); if (!b) return;
      ta.value = IDEAS[+b.dataset.i]; ta.dispatchEvent(new Event('input')); ta.focus();
    };
  }

  // ---- foto ----
  const file = $('stFile'), drop = $('stDrop');
  const setFile = f => {
    const prev = $('stThumb'), name = $('stName'), size = $('stSize');
    if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = '';
    if (!f) {
      prev.hidden = true; drop.classList.remove('has'); $('stRemove').hidden = true;
      name.textContent = isGen ? 'Tambah foto referensi' : 'Pilih foto dari galeri'; size.textContent = 'JPG, PNG, WEBP · maks 8 MB';
    } else {
      previewUrl = URL.createObjectURL(f); prev.src = previewUrl; prev.hidden = false; drop.classList.add('has'); $('stRemove').hidden = false;
      name.textContent = f.name.length > 28 ? f.name.slice(0, 25) + '…' : f.name;
      size.textContent = (f.size >= 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') + ' · tap untuk ganti';
      drop.classList.remove('pop'); void drop.offsetWidth; drop.classList.add('pop');
    }
    if (isGen) { const w = form.elements.weight; w.disabled = !f; $('stWHint').hidden = !!f; }
  };
  file.onchange = () => setFile(file.files[0] || null);
  $('stRemove').onclick = e => { e.preventDefault(); file.value = ''; setFile(null); };
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer?.files?.[0]; if (f) { const dt = new DataTransfer(); dt.items.add(f); file.files = dt.files; setFile(f); } });

  // ---- slider ----
  if (isGen) form.elements.weight.oninput = e => { $('stWVal').textContent = Number(e.target.value).toFixed(1).replace('.', ','); };
  if (isMorph) form.elements.strength.oninput = e => { $('stSVal').textContent = e.target.value; };
  form.querySelectorAll('.st-range').forEach(r => { const f = () => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); r.addEventListener('input', f); f(); });

  // ---- kirim ----
  const waitView = () => {
    let i = 0; const msgs = cfg.wait;
    const ratio = form.elements.ratio?.value; const tall = ratio === 'ratio_9_16' || ratio === '9:16';
    out.hidden = false;
    out.innerHTML = `<div class="st-wait"><div class="st-skel${tall ? ' tall' : ''}"><span></span></div><p id="stWaitMsg">${esc(msgs[0])}</p></div>`;
    clearInterval(waitTimer);
    waitTimer = setInterval(() => { const p = $('stWaitMsg'); if (!p) return clearInterval(waitTimer); p.textContent = msgs[++i % msgs.length]; }, 3200);
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  const errView = msg => { sfx.gagal(); out.hidden = false; out.innerHTML = `<div class="st-err"><b>Belum berhasil</b><p>${esc(msg)}</p></div>`; };

  form.onsubmit = async e => {
    e.preventDefault();
    const label = run.querySelector('span'); run.disabled = true; label.textContent = 'Memproses…';
    waitView();
    try {
      let photoUrl = '';
      const f = form.elements.photo?.files?.[0];
      if (f) {
        if (f.size > 8 * 1024 * 1024) throw new Error('Ukuran foto maksimal 8 MB.');
        const fd = new FormData(); fd.append('file', f, f.name);
        const up = await fetch('/api/upload', { method: 'POST', body: fd, signal: AbortSignal.timeout(60000) });
        const ud = await up.json().catch(() => ({}));
        if (!up.ok || !ud.url) throw new Error(ud.error || 'Upload foto gagal.');
        photoUrl = ud.url;
      }
      if (!isGen && !photoUrl) throw new Error('Pilih foto dulu.');
      const payload = { feature, style: chosen.id, photoUrl };
      if (isGen) {
        payload.prompt = form.elements.prompt.value.trim();
        payload.ratio = form.elements.ratio.value;
        payload.weight = Number(form.elements.weight.value);
        if (!payload.prompt) throw new Error('Tulis idenya dulu.');
      }
      if (isMorph) {
        payload.strength = Number(form.elements.strength.value);
        payload.gender = form.elements.gender.value;
        payload.ratio = form.elements.ratio.value;
      }
      const r = await fetch('/api/creative', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(285000) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.imageUrl) throw new Error(d.error || `Generate gagal (HTTP ${r.status}).`);
      clearInterval(waitTimer);
      out.hidden = false;
      out.innerHTML = `<figure class="st-result"><img src="${esc(d.imageUrl)}" alt="Hasil ${esc(cfg.title)}"><figcaption><span><b>${esc(d.style || chosen.name)}</b><small>${esc(d.feature || cfg.title)}</small></span></figcaption>
        <div class="st-acts"><a class="st-act main" href="${esc(d.imageUrl)}" target="_blank" rel="noopener" download="muui-ai-image.jpg">${IC.dl}<span>Simpan</span></a>${navigator.share ? `<button type="button" class="st-act" id="stShare">${IC.share}<span>Bagikan</span></button>` : ''}</div></figure>`;
      sfx.sukses();
      const sh = $('stShare'); if (sh) sh.onclick = () => navigator.share({ title: 'Hasil dari MuuiScan', url: d.imageUrl }).catch(() => {});
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      clearInterval(waitTimer); errView(err.message || 'AI gagal memproses gambar.');
    } finally {
      run.disabled = false; label.textContent = 'Buat lagi';
    }
  };
}
