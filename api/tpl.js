// Template: ambil daftar template, info (slot foto, durasi, rasio), cover, dan video preview dari server sumber. Hanya dipanggil dari server, tidak terlihat di browser.
// Host dikunci ke satu domain dan id harus angka, jadi endpoint ini bukan open proxy.
const HOST = 'https://templateviral.web.id';
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const SUMBER = {
  semua: '/',
  'alight-motion': '/alight-motion',
  capcut: '/capcut',
  'am-9-16': '/alight-motion/9-16',
  'am-3-foto': '/alight-motion/3-photos'
};
const ambil = (path, accept) => fetch(HOST + path, {
  headers: { 'User-Agent': UA, Accept: accept || 'text/html,*/*;q=0.8', 'Accept-Language': 'id,en;q=0.8' },
  redirect: 'follow', signal: AbortSignal.timeout(20000)
});
const { Readable } = require('stream');
const crypto = require('crypto');
const JOB_OK = /^[A-Za-z0-9_-]{4,80}$/, SHA_OK = /^[0-9a-f]{64}$/, ID_OK = /^\d{1,7}$/;
// request ke server sumber: batas waktu hanya untuk menunggu header, badan (video) boleh mengalir
const HOST_OK = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)templateviral\.web\.id$/i.test(x.hostname); } catch { return false; } };
async function minta(path, opts = {}, ms = 25000) {
  const alamat = /^https:\/\//i.test(path) ? (HOST_OK(path) ? path : null) : HOST + path;
  if (!alamat) throw new Error('Alamat tidak diizinkan.');
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await fetch(alamat, { redirect: 'follow', ...opts, headers: { 'User-Agent': UA, 'Accept-Language': 'id,en;q=0.8', ...(opts.headers || {}) }, signal: c.signal }); }
  finally { clearTimeout(t); }
}
class Pesan extends Error {}
async function mintaJson(path, opts, ms) {
  const r = await minta(path, opts, ms), tx = await r.text();
  let d; try { d = JSON.parse(tx); } catch { d = {}; }
  if (!r.ok) throw new Pesan((d && (d.error || d.message)) || 'Server template membalas HTTP ' + r.status + '.');
  return d;
}
async function bacaBody(req, maks) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body);
  if (req.body && typeof req.body === 'object') return Buffer.from(JSON.stringify(req.body));
  const bagian = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > maks) throw new Pesan('Data terlalu besar.'); bagian.push(c); }
  return Buffer.concat(bagian);
}
async function bacaJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  try { return JSON.parse((await bacaBody(req, 200 * 1024)).toString('utf8') || '{}'); } catch { throw new Pesan('Permintaan tidak valid.'); }
}
function salurVideo(r, req, res) {
  res.statusCode = r.status;
  const tp = String(r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  res.setHeader('Content-Type', /^video\/(mp4|webm|quicktime)$/.test(tp) ? tp : 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');
  for (const k of ['content-length', 'content-range']) { const v = r.headers.get(k); if (v) res.setHeader(k, v); }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
}
const rangeOf = req => (req.headers.range && /^bytes=\d*-\d*$/.test(req.headers.range)) ? { Range: req.headers.range } : {};
// sama dengan resolveOutputConfig di plugin bot: ukuran/fps/bitrate keluaran
function aturKeluaran(job, { res = 1080, fps } = {}) {
  const sc = job.scene || job.meta || {};
  const sw = Number(sc.width) || 720, sh = Number(sc.height) || 1280, sf = Number(sc.fps) || 60;
  const tr = Math.min(1080, Math.max(240, Number(res) || 1080)), pendek = Math.min(sw, sh);
  const skala = tr < pendek || job.engine === 'am' ? tr / pendek : 1;
  const w = Math.max(2, Math.round(sw * skala) & ~1), h = Math.max(2, Math.round(sh * skala) & ~1);
  const fn = Number(fps), f = Number.isFinite(fn) && fn > 0 ? Math.min(60, Math.max(15, fn)) : sf;
  return { width: w, height: h, fps: f, bitrate: Math.max(1500000, Math.min(20000000, Math.round(w * h * f * 0.14))), audioBitrate: 192000 };
}

const ent = s => String(s)
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d));
const polos = s => ent(String(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

function ambilDaftar(html) {
  const out = [], ada = new Set();
  const re = /<a\b[^>]*?href=["'](?:https?:\/\/templateviral\.web\.id)?\/t\/(\d{1,7})["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const id = m[1];
    if (ada.has(id)) continue;
    let judul = polos(m[2]);
    if (!judul) { const a = m[2].match(/alt=["']([^"']+)["']/i); judul = a ? polos(a[1]) : ''; }
    ada.add(id);
    out.push({ id, title: (judul || 'Template #' + id).slice(0, 120) });
  }
  return out;
}
/* ----- daftar lengkap + pencarian -----
   Beranda situs sumber cuma menampilkan sebagian template (sisanya dimuat per halaman / lewat pencarian).
   Cara paging dan pencarian situs sumber dideteksi otomatis: beberapa pola URL dicoba, yang menghasilkan
   template baru dipakai. Semua path tetap di host terkunci dan nilai yang masuk URL sudah divalidasi. */
function dariJson(d, out = [], ada = new Set(), n = { c: 0 }) {
  if (!d || typeof d !== 'object' || n.c++ > 8000) return out;
  if (Array.isArray(d)) { for (const x of d) dariJson(x, out, ada, n); return out; }
  const id = String(d.id ?? d.templateId ?? d.tid ?? ''), judul = d.title ?? d.name ?? d.judul;
  if (ID_OK.test(id) && typeof judul === 'string' && judul.trim() && !ada.has(id)) { ada.add(id); out.push({ id, title: (polos(judul) || 'Template #' + id).slice(0, 120) }); }
  for (const k of Object.keys(d)) if (d[k] && typeof d[k] === 'object') dariJson(d[k], out, ada, n);
  return out;
}
async function ambilItems(path) {
  const r = await minta(path, { headers: { Accept: 'text/html,application/json;q=0.9,*/*;q=0.5' } }, 9000);
  if (!r.ok) return null;
  const tx = (await r.text()).slice(0, 3e6);
  if (/json/i.test(String(r.headers.get('content-type') || '')) || /^\s*[\[{]/.test(tx)) { try { return dariJson(JSON.parse(tx)); } catch { return []; } }
  return ambilDaftar(tx);
}
const sambung = (b, kv) => b + (b.includes('?') ? '&' : '?') + kv;
const HALAMAN = [   // [hanya untuk beranda?, pembuat URL]
  [false, (b, p) => sambung(b, 'page=' + p)],
  [false, (b, p) => sambung(b, 'p=' + p)],
  [false, (b, p) => b.replace(/\/$/, '') + '/page/' + p],
  [true, (b, p) => '/api/templates?page=' + p],
  [true, (b, p) => '/api/templates?offset=' + (p - 1) * 60 + '&limit=60'],
  [true, (b, p) => '/api/t?page=' + p]
];
let caraHalaman = null;   // indeks pola paging yang terbukti jalan (disimpan selama instance hidup)
async function daftarLengkap(path) {
  const dasar = await ambilItems(path);
  if (!dasar || !dasar.length) return dasar;
  const peta = new Map(dasar.map(t => [t.id, t]));
  const tambah = arr => { let baru = 0; for (const t of arr || []) if (!peta.has(t.id)) { peta.set(t.id, t); baru++; } return baru; };
  const mulai = Date.now(), beranda = path === '/';
  let idx = caraHalaman, p = 2;
  if (idx != null && HALAMAN[idx][0] && !beranda) idx = null, p = 99;   // pola API berlaku untuk seluruh daftar saja
  if (idx == null && p === 2) {
    const calon = HALAMAN.map((h, i) => ({ h, i })).filter(({ h }) => beranda || !h[0]);
    const hasil = await Promise.all(calon.map(async ({ h, i }) => { try { return { i, arr: await ambilItems(h[1](path, 2)) }; } catch { return { i, arr: null }; } }));
    const ok = hasil.find(x => x.arr && x.arr.some(t => !peta.has(t.id)));
    if (!ok) return [...peta.values()];
    idx = caraHalaman = ok.i; tambah(ok.arr); p = 3;
  }
  for (; idx != null && p <= 16 && Date.now() - mulai < 30000; p++) {
    let arr; try { arr = await ambilItems(HALAMAN[idx][1](path, p)); } catch { break; }
    if (!tambah(arr)) break;
  }
  return [...peta.values()];
}
const POLA_CARI = [q => '/?q=' + q, q => '/?search=' + q, q => '/?query=' + q, q => '/search?q=' + q, q => '/api/search?q=' + q, q => '/api/templates?q=' + q, q => '/api/templates?search=' + q];
async function cariServer(kata) {
  const q = encodeURIComponent(kata), token = kata.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  const cocok = t => token.some(w => t.title.toLowerCase().includes(w));
  const probe = await Promise.all(POLA_CARI.map(async f => { const p = f(q); try { const arr = await ambilItems(p); return { p, arr: arr || [] }; } catch { return { p, arr: [] }; } }));
  const out = new Map();
  // pencarian asli: ada hasil yang judulnya memuat kata kunci. Kalau cuma balasan beranda biasa, dibuang.
  for (const x of probe) if (x.arr.some(cocok)) for (const t of x.arr) if (!out.has(t.id)) out.set(t.id, t);
  return { items: [...out.values()], probe: probe.map(x => ({ p: x.p, n: x.arr.length, cocok: x.arr.filter(cocok).length })) };
}

/* ----- link video -> template (resolver milik server sumber) -----
   Situs sumber punya kolom "Bikin template dari link". Endpoint-nya dicari otomatis dari file JS beranda
   (path /api/... yang namanya berbau link/url/resolve/import/tiktok), lalu dicoba dengan GET ?url= dan POST {url}.
   Hanya path /api/ di host terkunci; link yang dikirim cuma jadi parameter, server ini tidak mengambil link itu sendiri. */
const LINK_OK = /^https?:\/\/[^\s<>"']{4,500}$/i;
const PATH_BAGUS = /(link|url|resolve|import|tiktok|from|find|lookup|match|detect|extract|scrape|create|search)/i;
const PATH_BURUK = /^\/api\/(render|t\/|blobs|templates?$|auth|login|me$|health)/i;
let resolverCache = null;   // { path, t } endpoint yang pernah menghasilkan template
async function kandidatResolver() {
  const r = await minta('/', { headers: { Accept: 'text/html,*/*;q=0.8' } }, 9000);
  if (!r.ok) return [];
  const html = (await r.text()).slice(0, 2e6);
  const src = [...html.matchAll(/<script\b[^>]*?\bsrc=["']([^"']+)["']/gi)].map(m => m[1]).filter(u => /\.m?js(\?|$)/i.test(u))
    .map(u => u.startsWith('http') ? (u.startsWith(HOST) ? u.slice(HOST.length) : null) : (u.startsWith('/') ? u : '/' + u)).filter(Boolean).slice(0, 8);
  const teks = [html];
  await Promise.all(src.map(async u => { try { const x = await minta(u, { headers: { Accept: '*/*' } }, 9000); if (x.ok) teks.push((await x.text()).slice(0, 3e6)); } catch { /* file JS lain saja */ } }));
  const ada = new Map();
  for (const t of teks) for (const m of t.matchAll(/["'`](\/api\/[A-Za-z0-9_\-\/]{2,60})["'`?]/g)) {
    const p = m[1].replace(/\/$/, '');
    if (PATH_BURUK.test(p) || ada.has(p)) continue;
    ada.set(p, (PATH_BAGUS.test(p) ? 2 : 0) + (/tiktok|link|url|resolve|import/i.test(p) ? 1 : 0));
  }
  return [...ada.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([p]) => p).slice(0, 8);
}
async function cobaResolver(path, link) {
  const u = encodeURIComponent(link), hasil = [];
  const sambut = async r => {
    const tx = (await r.text()).slice(0, 2e6); let d; try { d = JSON.parse(tx); } catch { return null; }
    return { status: r.status, items: r.ok ? dariJson(d) : [], d };
  };
  for (const cara of [
    () => minta(path + '?url=' + u + '&link=' + u, { headers: { Accept: 'application/json' } }, 15000),
    () => minta(path, { method: 'POST', headers: { 'content-type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ url: link, link }) }, 20000)
  ]) {
    try { const x = await sambut(await cara()); if (x) { hasil.push(x.status); if (x.items.length) return { items: x.items, status: hasil }; } } catch { hasil.push(0); }
  }
  return { items: [], status: hasil };
}
async function dariLink(link) {
  const catat = [];
  const urut = resolverCache && Date.now() - resolverCache.t < 6 * 3600e3 ? [resolverCache.path] : await kandidatResolver();
  for (let i = 0; i < urut.length; i += 3) {   // tiga endpoint sekaligus
    const grup = await Promise.all(urut.slice(i, i + 3).map(async p => ({ p, ...(await cobaResolver(p, link)) })));
    for (const g of grup) catat.push({ p: g.p, status: g.status, n: g.items.length });
    const ok = grup.find(g => g.items.length);
    if (ok) { resolverCache = { path: ok.p, t: Date.now() }; return { items: ok.items.slice(0, 8), via: ok.p, catat }; }
  }
  if (resolverCache) resolverCache = null;
  return { items: [], via: '', catat };
}

/* ----- cover & video contoh: path standar dulu, lalu path yang ditemukan di halaman template (/t/<id>) -----
   Path media situs sumber pernah/bisa berubah, jadi halaman template dibaca untuk mencari og:image / og:video / <video src> / /api/t/<id>/... */
const VIDEO_EXT = /\.(mp4|webm|mov)(\?|$)/i, IMG_EXT = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i;
const STD = {
  preview: id => ['preview.mp4', 'preview', 'preview.webm', 'video.mp4', 'video', 'sample.mp4', 'demo.mp4'].map(n => '/api/t/' + id + '/' + n),
  cover: id => ['cover', 'cover.jpg', 'cover.webp', 'cover.png', 'thumbnail', 'thumb', 'poster', 'image'].map(n => '/api/t/' + id + '/' + n)
};
function lokal(u) {   // path di host sumber, atau https di subdomain templateviral.web.id (CDN milik sumber)
  u = String(u || '').replace(/&amp;/g, '&').replace(/\\\//g, '/').trim();
  if (u.startsWith('//')) u = 'https:' + u;
  if (/^https?:\/\//i.test(u)) {
    if (u === HOST || u.startsWith(HOST + '/')) u = u.slice(HOST.length) || '/';
    else { u = u.replace(/^http:/i, 'https:'); return u.length < 500 && HOST_OK(u) ? u : null; }
  }
  if (!u.startsWith('/')) u = '/' + u;
  return /^\/[A-Za-z0-9_\-.\/%~:@+=?&]{1,300}$/.test(u) && !u.includes('..') ? u : null;
}
const TOLAK_MEDIA = /\/(job|render|state|result|blobs?)(\/|$|\?)/i;
const KUNCI_MEDIA = { preview: /prev|video|vid|sample|demo|mp4|webm|clip/i, cover: /cover|thumb|poster|image|img|photo|pic/i };
function mediaDariJson(d, jenis, out, n = { c: 0 }, kunci = '') {
  if (d == null || n.c++ > 4000) return;
  if (typeof d === 'string') {
    const ext = jenis === 'preview' ? VIDEO_EXT : IMG_EXT;
    if (d.length < 500 && (ext.test(d) || (KUNCI_MEDIA[jenis].test(kunci) && /^(https?:)?\/\/|^\/api\//i.test(d)))) {
      const l = lokal(d); if (l && !TOLAK_MEDIA.test(l) && !out.includes(l)) out.push(l);
    }
    return;
  }
  if (typeof d !== 'object') return;
  for (const [k, v] of Object.entries(d)) mediaDariJson(v, jenis, out, n, k);
}
const teksDari = async (path, ms) => { try { const r = await minta(path, { headers: { Accept: 'application/json,text/html;q=0.9,*/*;q=0.5' } }, ms); return r.ok ? (await r.text()).slice(0, 2e6) : ''; } catch { return ''; } };
async function temukanMedia(id, jenis) {
  const out = [], tambah = l => { if (l && !TOLAK_MEDIA.test(l) && !out.includes(l)) out.push(l); };
  const [html, j1, j2] = await Promise.all([teksDari('/t/' + id, 9000), teksDari('/api/t/' + id, 8000), teksDari('/api/t/' + id + '/job', 8000)]);
  // data JSON milik template (paling akurat): cari URL / path media di semua field
  for (const tx of [j1, j2]) { try { const tmp = []; mediaDariJson(JSON.parse(tx), jenis, tmp); tmp.forEach(tambah); } catch { /* bukan JSON */ } }
  if (html) {
    const re = jenis === 'preview' ? /["'(=\s]((?:https?:)?\/\/?[^"'()\s<>]+?\.(?:mp4|webm|mov)(?:\?[^"'()\s<>]*)?)/gi : /["'(=\s]((?:https?:)?\/\/?[^"'()\s<>]+?\.(?:jpe?g|png|webp|gif|avif)(?:\?[^"'()\s<>]*)?)/gi;
    for (const m of html.matchAll(re)) tambah(lokal(m[1]));
    for (const m of html.matchAll(new RegExp('["\'`(](/api/t/' + id + '/[A-Za-z0-9_.\\-]+)', 'g'))) {
      const l = lokal(m[1]); if (!l) continue;
      if (jenis === 'preview' ? /prev|vid|sample|demo|mp4|webm/i.test(l) : /cover|thumb|poster|image|img|jpg|png|webp/i.test(l)) tambah(l);
    }
  }
  return out.slice(0, 10);
}
const MAGIC_IMG = b => b.length > 11 && ((b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50) || (b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') || b.slice(0, 3).toString() === 'GIF');
/* cover generik: logo / gambar bawaan yang sama persis dipakai banyak template (mis. logo TikTok hijau).
   Dikenali dari (1) cover id yang tidak ada, dan (2) gambar yang sama persis muncul di 2 template berbeda. Ditolak -> 404, tampilan memakai gambar preset / frame video. */
const GENERIK = new Set(), PEMAKAI = new Map();
const shaBuf = b => crypto.createHash('sha256').update(b).digest('hex');
let refGenerik = null;
function muatGenerik() {
  return refGenerik ||= (async () => {
    const coba = ['0', '9999999'].flatMap(i => STD.cover(i).slice(0, 8));
    await Promise.all(coba.map(async p => {
      try {
        const r = await minta(p, { headers: { Accept: 'image/*,*/*;q=0.5' } }, 6000), tp = String(r.headers.get('content-type') || '').toLowerCase();
        if (r.status === 200 && !/text|html|json|svg/.test(tp)) { const b = Buffer.from(await r.arrayBuffer()); if (b.length <= 6 * 1024 * 1024 && MAGIC_IMG(b)) GENERIK.add(shaBuf(b)); }
        else await r.body?.cancel();
      } catch { /* tanpa referensi */ }
    }));
  })();
}
function cekGenerik(buf, id) {
  const sha = shaBuf(buf);
  if (GENERIK.has(sha)) return true;
  const set = PEMAKAI.get(sha) || new Set(); set.add(id); PEMAKAI.set(sha, set);
  if (PEMAKAI.size > 3000) PEMAKAI.delete(PEMAKAI.keys().next().value);
  if (set.size >= 2) { GENERIK.add(sha); return true; }
  return false;
}
async function cobaMedia(path, jenis, id, req, catat) {
  try {
    const r = await minta(path, { headers: { Accept: jenis === 'preview' ? 'video/*,*/*;q=0.5' : 'image/*,*/*;q=0.5', ...(jenis === 'preview' ? rangeOf(req) : {}) } }, 9000);
    const tipe = String(r.headers.get('content-type') || '').toLowerCase();
    catat?.push({ path, status: r.status, tipe });
    if (jenis === 'preview') {
      const ok = (r.status === 200 || r.status === 206) && r.body && (/^video\//.test(tipe) || (/octet-stream|mp4|webm/.test(tipe) || VIDEO_EXT.test(path)) && !/text|html|json/.test(tipe));
      if (ok) return { r, path };
    } else if (r.status === 200 && !/text|html|json|svg/.test(tipe)) {
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length <= 6 * 1024 * 1024 && MAGIC_IMG(buf)) {
        if (cekGenerik(buf, id)) { catat?.push({ path, generik: true }); return null; }
        return { buf, tipe: /^image\//.test(tipe) ? tipe.split(';')[0] : (buf[0] === 0xff ? 'image/jpeg' : buf[0] === 0x89 ? 'image/png' : buf[0] === 0x47 ? 'image/gif' : 'image/webp'), path };
      }
    }
    try { await r.body?.cancel(); } catch { /* sudah selesai */ }
  } catch (e) { catat?.push({ path, error: e.name }); }
  return null;
}
async function ambilMedia(id, jenis, req, catat) {
  if (jenis === 'cover') await muatGenerik();
  const mulai = Date.now(), daftar = STD[jenis](id), sudah = new Set();
  for (const tahap of [0, 1]) {
    const calon = (tahap === 0 ? daftar : await temukanMedia(id, jenis)).filter(p => !sudah.has(p));
    for (let i = 0; i < calon.length; i += 4) {   // empat path sekaligus, urutan prioritas tetap dihormati
      if (Date.now() - mulai > 40000) return null;
      const grup = calon.slice(i, i + 4); grup.forEach(p => sudah.add(p));
      const hasil = await Promise.all(grup.map(p => cobaMedia(p, jenis, id, req, catat)));
      const idx = hasil.findIndex(Boolean);
      hasil.forEach((h, k) => { if (k !== idx && h?.r) h.r.body?.cancel().catch(() => {}); });
      if (idx >= 0) return hasil[idx];
    }
  }
  return null;
}
function ambilInfo(html) {
  const meta = k => { const m = html.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*content=["\']([^"\']*)["\']', 'i')) || html.match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:property|name)=["\']' + k + '["\']', 'i')); return m ? ent(m[1]) : ''; };
  const desc = meta('og:description') || meta('description');
  const judul = (meta('og:title') || '').split('|')[0].trim();
  const m = desc.match(/\((\d+)\s*photo slots?,\s*(\d+)s,\s*([\d:]+)\)/i);
  return {
    title: judul,
    app: /capcut/i.test(desc) ? 'capcut' : /alight/i.test(desc) ? 'alight-motion' : '',
    slots: m ? +m[1] : null, detik: m ? +m[2] : null, rasio: m ? m[3] : ''
  };
}

module.exports = async (req, res) => {
  const a = String(req.query.a || 'list');
  const post = ['render', 'blobcheck'].includes(a), put = a === 'blobput';
  if (!(post ? req.method === 'POST' : put ? req.method === 'PUT' : req.method === 'GET')) return res.status(405).json({ ok: false, error: 'Metode tidak didukung.' });
  try {
    if (a === 'cover' || a === 'preview' || a === 'media') {   // cover / video contoh template asli (a=media&id=..&debug=1 untuk diagnosa)
      const id = String(req.query.id || '');
      if (!ID_OK.test(id)) return res.status(400).json({ ok: false, error: 'ID tidak valid.' });
      if (a === 'media') {
        const c1 = [], c2 = [];
        await Promise.all([ambilMedia(id, 'preview', { headers: {} }, c1), ambilMedia(id, 'cover', { headers: {} }, c2)]);
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json({ ok: true, preview: c1, cover: c2 });
      }
      const h = await ambilMedia(id, a, req);
      if (!h) return res.status(404).json({ ok: false, error: a === 'cover' ? 'Cover tidak tersedia.' : 'Preview tidak tersedia.' });
      res.setHeader('Cache-Control', a === 'cover' ? 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=3600' : 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
      if (a === 'cover') {
        res.setHeader('Content-Type', h.tipe);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.status(200).end(h.buf);
      }
      return salurVideo(h.r, req, res);
    }
    res.setHeader('Cache-Control', 'no-store');
    /* ----- render di server template (hasil persis mesin template aslinya) ----- */
    if (a === 'blobcheck') {
      const { hashes } = await bacaJson(req);
      if (!Array.isArray(hashes) || !hashes.length || hashes.length > 24 || !hashes.every(h => SHA_OK.test(String(h)))) return res.status(400).json({ ok: false, error: 'Daftar foto tidak valid.' });
      const d = await mintaJson('/api/render/blobs/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hashes: [...new Set(hashes)] }) });
      return res.status(200).json({ ok: true, missing: Array.isArray(d.missing) ? d.missing : [] });
    }
    if (a === 'blobput') {
      const sha = String(req.query.sha || '');
      if (!SHA_OK.test(sha)) return res.status(400).json({ ok: false, error: 'Kode foto tidak valid.' });
      const buf = await bacaBody(req, 4.4 * 1024 * 1024);
      if (!buf.length) return res.status(400).json({ ok: false, error: 'Foto kosong.' });
      if (crypto.createHash('sha256').update(buf).digest('hex') !== sha) return res.status(400).json({ ok: false, error: 'Foto rusak saat dikirim. Coba lagi.' });
      const cek = await mintaJson('/api/render/blobs/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hashes: [sha] }) });
      if (Array.isArray(cek.missing) && !cek.missing.includes(sha)) return res.status(200).json({ ok: true, dipakai: true });   // sudah ada di server template
      const r = await minta('/api/render/blobs/' + sha, { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: buf }, 40000);
      if (!r.ok) throw new Pesan('Upload foto ke server template gagal (HTTP ' + r.status + ').');
      return res.status(200).json({ ok: true });
    }
    if (a === 'render') {
      const b = await bacaJson(req), id = String(b.id || '');
      if (!ID_OK.test(id)) return res.status(400).json({ ok: false, error: 'ID tidak valid.' });
      const shas = Array.isArray(b.shas) ? b.shas.map(String) : [];
      if (!shas.length || shas.length > 24 || !shas.every(h => SHA_OK.test(h))) return res.status(400).json({ ok: false, error: 'Foto belum lengkap.' });
      const info = await mintaJson('/api/t/' + id + '/job');
      const slots = info.slots || [];
      if (!slots.length) throw new Pesan('Template ini tidak punya slot foto.');
      const isi = {};
      slots.forEach((s, i) => { isi[s.key] = { sha: shas[i % shas.length], kind: 'image', info: { kind: 'image' }, crop: null, trimStartSec: 0, type: 'image/jpeg', name: 'foto-' + (i + 1) + '.jpg' }; });
      let texts = {};
      if (b.texts && typeof b.texts === 'object') for (const [k, v] of Object.entries(b.texts).slice(0, 30)) if (typeof v === 'string') texts[String(k).slice(0, 60)] = v.slice(0, 200);
      const out = aturKeluaran(info, { res: b.res, fps: b.fps });
      const job = await mintaJson('/api/render/jobs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ templateId: id, mode: 'export', output: out, slots: isi, texts }) });
      if (!job.id || !JOB_OK.test(String(job.id))) throw new Pesan('Server template tidak membalas nomor job.');
      return res.status(200).json({ ok: true, job: String(job.id), slots: slots.length, lebar: out.width, tinggi: out.height });
    }
    if (a === 'state' || a === 'result') {
      const job = String(req.query.job || '');
      if (!JOB_OK.test(job)) return res.status(400).json({ ok: false, error: 'Nomor job tidak valid.' });
      if (a === 'state') {
        const st = await mintaJson('/api/render/jobs/' + job);
        const pr = Number(st.progress ?? st.pct ?? st.percent);
        return res.status(200).json({ ok: true, state: String(st.state || ''), progress: Number.isFinite(pr) ? pr : null, error: st.state === 'failed' ? String(st.error || 'Render gagal di server template.') : null });
      }
      const r = await minta('/api/render/jobs/' + job + '/result', { headers: { Accept: 'video/*,*/*;q=0.5', ...rangeOf(req) } }, 40000);
      if (!(r.status === 200 || r.status === 206) || !r.body) throw new Pesan('Hasil render belum bisa diambil (HTTP ' + r.status + ').');
      res.setHeader('Content-Disposition', 'inline; filename="template-' + job + '.mp4"');
      return salurVideo(r, req, res);
    }
    /* ----- daftar & info ----- */
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    if (a === 'info') {
      const id = String(req.query.id || '');
      if (!ID_OK.test(id)) return res.status(400).json({ ok: false, error: 'ID tidak valid.' });
      const r = await ambil('/t/' + id);
      if (!r.ok) return res.status(r.status === 404 ? 404 : 502).json({ ok: false, error: r.status === 404 ? 'Template tidak ditemukan.' : 'Server template sedang tidak bisa dibuka.' });
      return res.status(200).json({ ok: true, id, ...ambilInfo(await r.text()) });
    }
    if (a === 'link') {   // link video (TikTok dll.) -> template yang sudah ada di situs sumber
      const link = String(req.query.url || '').trim();
      if (!LINK_OK.test(link)) return res.status(400).json({ ok: false, error: 'Link tidak valid.' });
      const h = await dariLink(link);
      return res.status(200).json({ ok: true, items: h.items, ...(req.query.debug ? { via: h.via, probe: h.catat } : {}) });
    }
    if (a === 'cari') {   // pencarian di situs template (untuk template yang tidak ada di daftar beranda)
      const kata = String(req.query.q || '').replace(/[^\p{L}\p{N}\s:._-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (kata.length < 2) return res.status(400).json({ ok: false, error: 'Kata kunci terlalu pendek.' });
      const h = await cariServer(kata);
      return res.status(200).json({ ok: true, items: h.items, ...(req.query.debug ? { probe: h.probe } : {}) });
    }
    const src = SUMBER[String(req.query.src || 'semua')];
    if (!src) return res.status(400).json({ ok: false, error: 'Sumber tidak dikenali.' });
    let items;
    if (src === '/') {   // "semua": beranda + halaman berikutnya + semua kategori, digabung
      const [utama, ...lain] = await Promise.all([daftarLengkap('/'), ...['/alight-motion', '/capcut', '/alight-motion/9-16', '/alight-motion/3-photos'].map(p => ambilItems(p).catch(() => null))]);
      if (utama) { const ada = new Set(utama.map(t => t.id)); items = utama.slice(); for (const l of lain) for (const t of l || []) if (!ada.has(t.id)) { ada.add(t.id); items.push(t); } }
    } else items = await daftarLengkap(src);
    if (!items || !items.length) return res.status(502).json({ ok: false, error: 'Daftar template belum bisa dibaca dari server.' });
    return res.status(200).json({ ok: true, items });
  } catch (e) {
    if (res.headersSent) return res.destroy();
    if (e instanceof Pesan) return res.status(502).json({ ok: false, error: e.message });
    const lama = e.name === 'TimeoutError' || e.name === 'AbortError';
    return res.status(lama ? 504 : 502).json({ ok: false, error: lama ? 'Server template terlalu lama membalas.' : 'Tidak bisa terhubung ke server template.' });
  }
};
