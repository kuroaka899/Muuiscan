// Menyajikan gambar hasil upload lewat domain sendiri: /i/<base64 url>/foto.jpg
// Server tool kadang menolak link langsung dari penyedia upload (hotlink, header, IP). Lewat sini, link selalu
// di domain MuuiScan, berekstensi benar, content-type image/* yang benar, tanpa redirect.
const { deteksi, HOST_OK, dariB64 } = require('./_util.js');
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).end();
  let u;
  try { u = new URL(dariB64(req.query.p)); } catch (_) { return res.status(400).end('Link tidak valid'); }
  if (u.protocol !== 'https:' || !HOST_OK.test(u.hostname)) return res.status(400).end('Host tidak diizinkan');
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*;q=0.8' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    if (!r.ok) return res.status(404).end('Gambar tidak ditemukan');
    if (!HOST_OK.test(new URL(r.url).hostname)) return res.status(400).end('Host tidak diizinkan');
    const buf = Buffer.from(await r.arrayBuffer());
    const jenis = deteksi(buf);
    if (!jenis) return res.status(415).end('Bukan gambar');
    res.setHeader('Content-Type', jenis.mime);
    res.setHeader('Content-Length', String(buf.length));
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.status(200);
    return req.method === 'HEAD' ? res.end() : res.end(buf);
  } catch (_) { return res.status(502).end('Gagal mengambil gambar'); }
};
