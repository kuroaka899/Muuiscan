// Upload sementara gambar agar endpoint image bisa menerima URL publik.
// Mencoba beberapa penyedia berurutan; kalau semua gagal, browser akan mencoba upload langsung.
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';
const URL_OK = /^https?:\/\/[^\s"'<>]+$/i;

function bentukForm(fields, fileField, blob, filename) {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  f.append(fileField, blob, filename);
  return f;
}
async function kirim(url, form, ambil) {
  const r = await fetch(url, { method: 'POST', body: form, headers: { 'User-Agent': UA, Accept: '*/*' }, signal: AbortSignal.timeout(15000) });
  const teks = (await r.text()).trim();
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const hasil = ambil(teks);
  if (!hasil || !URL_OK.test(hasil)) throw new Error('Balasan tidak valid');
  return hasil;
}
const json = t => { try { return JSON.parse(t); } catch (_) { return null; } };

const PENYEDIA = [
  ['catbox', (b, n) => kirim('https://catbox.moe/user/api.php', bentukForm({ reqtype: 'fileupload' }, 'fileToUpload', b, n), t => t)],
  ['litterbox', (b, n) => kirim('https://litterbox.catbox.moe/resources/internals/api.php', bentukForm({ reqtype: 'fileupload', time: '72h' }, 'fileToUpload', b, n), t => t)],
  ['uguu', (b, n) => kirim('https://uguu.se/upload', bentukForm({}, 'files[]', b, n), t => json(t)?.files?.[0]?.url)],
  ['tmpfiles', (b, n) => kirim('https://tmpfiles.org/api/v1/upload', bentukForm({}, 'file', b, n), t => { const u = json(t)?.data?.url; return u ? u.replace('http://', 'https://').replace('tmpfiles.org/', 'tmpfiles.org/dl/') : ''; })],
  ['telegraph', (b, n) => kirim('https://telegra.ph/upload', bentukForm({}, 'file', b, n), t => { const p = json(t)?.[0]?.src; return p ? 'https://telegra.ph' + p : ''; })],
  ['graph', (b, n) => kirim('https://graph.org/upload', bentukForm({}, 'file', b, n), t => { const p = json(t)?.[0]?.src; return p ? 'https://graph.org' + p : ''; })],
  ['pomf', (b, n) => kirim('https://pomf2.lain.la/upload.php', bentukForm({}, 'files[]', b, n), t => json(t)?.files?.[0]?.url)],
  ['lunara', (b, n) => kirim('https://lunara.softbotz.my.id/upload', bentukForm({}, 'file', b, n), t => { const j = json(t); const u = j?.url || j?.result?.url || j?.data?.url || j?.files?.[0]?.url || j?.result; return typeof u === 'string' ? u : ''; })],
  ['quax', (b, n) => kirim('https://qu.ax/upload.php', bentukForm({}, 'files[]', b, n), t => json(t)?.files?.[0]?.url)]
];


const { deteksi, HOST_OK, keB64, asalSitus } = require('./_util.js');
const PRIVAT = /^(localhost|0\.0\.0\.0|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|\[?f[cd])/i;
// Pastikan URL hasil upload benar-benar melayani gambar langsung (content-type image/* + isi jpg/png/webp),
// karena server tool menolak link yang mengembalikan halaman HTML / octet-stream.
async function urlLayaniGambar(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MuuiScan/1.0)', Accept: 'image/*,*/*;q=0.8' }, redirect: 'follow', signal: AbortSignal.timeout(8000) });
    if (!r.ok) return false;
    const ct = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!/^image\/(jpeg|png|webp)$/.test(ct)) return false;
    const buf = Buffer.from(await r.arrayBuffer());
    return !!deteksi(buf);
  } catch (_) { return false; }
}
// Semua penyedia dicoba bersamaan. Hasil valid pertama langsung dipakai, lalu ditunggu maksimal 4 detik lagi untuk
// yang lain. Balasan: url = pilihan utama, alt = semua cadangan (link lewat domain sendiri dan link langsung tiap penyedia).
// Browser mencoba satu per satu ke server tool tanpa unggah ulang, karena host yang diterima server tool tidak bisa ditebak.
async function unggahKePenyedia(req, blob, filename, res, skip = []) {
  const aktif = PENYEDIA.filter(([n]) => !skip.includes(n));
  const gagal = [], hasil = [];
  const ext = (filename.match(/\.(jpg|png|webp)$/i) || [, 'jpg'])[1].toLowerCase();
  const coba = aktif.map(async ([nama, jalan]) => {
    try {
      const url = await jalan(blob, filename);
      if (!(await urlLayaniGambar(url))) throw new Error('link tidak melayani gambar langsung');
      hasil.push({ nama, url });
    } catch (e) { gagal.push(nama + ': ' + (e.message || e.name)); }
  });
  const semua = Promise.all(coba);
  await Promise.race([new Promise(ok => { const t = setInterval(() => { if (hasil.length) { clearInterval(t); ok(); } }, 100); semua.then(() => { clearInterval(t); ok(); }); }), new Promise(ok => setTimeout(ok, 40000))]);
  if (hasil.length) await Promise.race([semua, new Promise(ok => setTimeout(ok, 4000))]);
  if (!hasil.length) return res.status(502).json({ ok: false, fallback: true, error: 'Server tidak bisa mengunggah gambar.', detail: gagal });
  const asal = asalSitus(req), urutan = [];
  for (const h of hasil) {
    let host = ''; try { host = new URL(h.url).hostname; } catch (_) { }
    if (asal && HOST_OK.test(host)) urutan.push({ nama: h.nama, url: `${asal}/i/${keB64(h.url)}/foto.${ext}` });
    urutan.push({ nama: h.nama, url: h.url });
  }
  return res.status(200).json({ ok: true, url: urutan[0].url, alt: urutan.slice(1).map(x => x.url), via: urutan[0].nama, semuaVia: hasil.map(h => h.nama) });
}
// GET /api/upload?url=... : cek link gambar yang ditempel pengguna
async function periksaUrl(req, res) {
  const u = String(req.query.url || '').trim();
  const skip = String(req.query.skip || '').split(',').map(x => x.trim()).filter(Boolean);
  const paksa = req.query.force === '1';
  let x; try { x = new URL(u); } catch (_) { return res.status(400).json({ ok: false, error: 'URL gambar tidak valid.' }); }
  if (!/^https?:$/.test(x.protocol) || PRIVAT.test(x.hostname)) return res.status(400).json({ ok: false, error: 'URL gambar tidak valid.' });
  let r;
  try { r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*;q=0.8' }, redirect: 'follow', signal: AbortSignal.timeout(15000) }); }
  catch (_) { return res.status(200).json({ ok: true, url: u, dicek: false }); }   // tidak bisa dicek dari server: biarkan apa adanya
  if (!r.ok) return res.status(422).json({ ok: false, error: 'Link gambar tidak bisa dibuka (HTTP ' + r.status + '). Pastikan link publik.' });
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 8 * 1024 * 1024) return res.status(413).json({ ok: false, error: 'Ukuran gambar maksimal 8 MB.' });
  const jenis = deteksi(buf);
  if (!jenis) return res.status(422).json({ ok: false, error: 'Link itu bukan file gambar JPG, PNG, atau WEBP langsung (mungkin halaman web atau format lain). Pakai link gambar langsung, atau pilih foto dari galeri.' });
  const ct = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const path = x.pathname.toLowerCase();
  const extOk = /\.(jpe?g|png|webp)$/.test(path) && !x.search;
  if (extOk && ct === jenis.mime && !paksa) return res.status(200).json({ ok: true, url: u, dicek: true });
  // ekstensi/tipe tidak cocok atau tidak ada: unggah ulang dengan nama dan tipe yang benar
  return unggahKePenyedia(req, new Blob([buf], { type: jenis.mime }), 'gambar.' + jenis.ext, res, skip);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return periksaUrl(req, res);
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Metode tidak didukung.' });
  try {
    const chunks = []; let size = 0;
    for await (const chunk of req) { size += chunk.length; if (size > 9 * 1024 * 1024) return res.status(413).json({ ok: false, error: 'Ukuran file maksimal 8 MB.' }); chunks.push(chunk); }
    const body = Buffer.concat(chunks);
    const contentType = req.headers['content-type'] || '';
    const bm = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!bm) return res.status(400).json({ ok: false, error: 'Format upload tidak valid.' });
    const boundary = bm[1] || bm[2];
    let filePart = null, filename = 'upload.jpg', mime = 'image/jpeg';
    for (const part of body.toString('latin1').split('--' + boundary)) {
      const idx = part.indexOf('\r\n\r\n'); if (idx < 0) continue;
      const header = part.slice(0, idx); if (!/name="file"/.test(header)) continue;
      const fm = header.match(/filename="([^"]+)"/i); if (fm) filename = fm[1].replace(/[\r\n"\\]/g, '_').slice(0, 100);
      const mm = header.match(/content-type:\s*([^\r\n]+)/i); if (mm) mime = mm[1].trim();
      filePart = Buffer.from(part.slice(idx + 4).replace(/\r\n--?$/, ''), 'latin1'); break;
    }
    if (!filePart || !filePart.length) return res.status(400).json({ ok: false, error: 'File gambar tidak ditemukan.' });
    if (!mime.startsWith('image/')) return res.status(415).json({ ok: false, error: 'File harus berupa gambar.' });
    if (filePart.length > 8 * 1024 * 1024) return res.status(413).json({ ok: false, error: 'Ukuran file maksimal 8 MB.' });
    const jenis = deteksi(filePart);
    if (!jenis) return res.status(415).json({ ok: false, error: 'Format gambar tidak didukung. Pakai JPG, PNG, atau WEBP.' });
    mime = jenis.mime;
    filename = filename.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[^\w-]+/g, '_').slice(0, 60) + '.' + jenis.ext;   // nama selalu sesuai isi file

    // fallback:true = minta browser mencoba upload langsung dari perangkat pengguna
    const skip = String(req.query.skip || '').split(',').map(x => x.trim()).filter(Boolean);
    return unggahKePenyedia(req, new Blob([filePart], { type: mime }), filename, res, skip);
  } catch (e) {
    return res.status(502).json({ ok: false, fallback: true, error: 'Upload gagal.', detail: e.name || 'UPLOAD_ERROR' });
  }
};
