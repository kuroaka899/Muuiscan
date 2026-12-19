// Pap Cecan: ambil gambar dari server sumber lalu sajikan lewat domain sendiri.
// - API key theresav disimpan di server (bisa diganti lewat env THERESAV_APIKEY di Vercel), tidak pernah sampai ke browser.
// - Sumber boleh membalas gambar langsung, redirect ke gambar, atau JSON berisi link gambar. Semuanya ditangani di sini.
const SUMBER = 'https://api.theresav.eu/api/cecan/';
const APIKEY = process.env.THERESAV_APIKEY || 'sM8CK';
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';

const DAFTAR = {
  'pap-cewek':   { url: 'https://apiii-xrina.my.id/fun/pap?type=cewek' },
  'pap-cowok':   { url: 'https://apiii-xrina.my.id/fun/pap?type=cowok' },
  'pap-femboy':  { url: 'https://apiii-xrina.my.id/fun/pap?type=femboy' },
  'cecan-brazil':   { url: SUMBER + 'brazil',   key: true },
  'cecan-jepang':   { url: SUMBER + 'jepang',   key: true },
  'cecan-rusia':    { url: SUMBER + 'rusia',    key: true },
  'cecan-india':    { url: SUMBER + 'india',    key: true },
  'cecan-amerika':  { url: SUMBER + 'amerika',  key: true },
  'cecan-italia':   { url: SUMBER + 'italia',   key: true },
  'cecan-kolombia': { url: SUMBER + 'kolombia', key: true }
};
const MAKS = 14 * 1024 * 1024;

function bacaGambar(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 12 && b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  if (b.length > 6 && /^GIF8[79]a/.test(b.slice(0, 6).toString('latin1'))) return 'image/gif';
  return '';
}
// Link yang berasal dari isi JSON sumber harus https dan bukan alamat internal.
function linkAman(s) {
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
    if (/^[\d.]+$/.test(h) || h.includes(':')) return false;
    return true;
  } catch (_) { return false; }
}
// Cari link gambar di dalam balasan JSON/teks. Link berekstensi gambar diutamakan.
function cariLink(teks) {
  const semua = [];
  const jalan = (v, d = 0) => {
    if (d > 6 || v == null) return;
    if (typeof v === 'string') { if (/^https?:\/\//i.test(v.trim())) semua.push(v.trim()); return; }
    if (Array.isArray(v)) { v.forEach(x => jalan(x, d + 1)); return; }
    if (typeof v === 'object') Object.values(v).forEach(x => jalan(x, d + 1));
  };
  try { jalan(JSON.parse(teks)); } catch (_) { const t = String(teks).trim(); if (/^https?:\/\/\S+$/i.test(t)) semua.push(t); }
  return semua.find(x => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(x)) || semua[0] || '';
}
const ambil = (url, header) => fetch(url, {
  headers: { 'User-Agent': UA, Accept: 'image/*,application/json;q=0.9,*/*;q=0.5', ...header },
  redirect: 'follow', signal: AbortSignal.timeout(25000)
});

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ ok: false, error: 'Metode tidak didukung.' });
  const cfg = DAFTAR[String(req.query.k || '')];
  if (!cfg) return res.status(400).json({ ok: false, error: 'Pilihan tidak dikenali.' });
  try {
    let r = await ambil(cfg.url, cfg.key ? { 'x-apikey': APIKEY } : {});
    if (!r.ok) {
      const hint = r.status === 401 || r.status === 403 ? ' (akses ditolak, cek API key)' : r.status === 429 ? ' (terlalu banyak permintaan, tunggu sebentar)' : '';
      return res.status(r.status === 429 ? 429 : 502).json({ ok: false, error: `Server sumber menolak permintaan, HTTP ${r.status}${hint}.` });
    }
    let buf = Buffer.from(await r.arrayBuffer());
    let mime = bacaGambar(buf);
    if (!mime) {
      const link = cariLink(buf.toString('utf8', 0, Math.min(buf.length, 200000)));
      if (link && linkAman(link)) {
        r = await ambil(link, {});
        if (r.ok) { buf = Buffer.from(await r.arrayBuffer()); mime = bacaGambar(buf); }
      }
    }
    if (!mime) return res.status(502).json({ ok: false, error: 'Server sumber tidak mengirim gambar kali ini. Coba lagi.' });
    if (buf.length > MAKS) return res.status(502).json({ ok: false, error: 'Gambar dari server sumber terlalu besar. Coba lagi.' });
    res.setHeader('Content-Type', mime);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200);
    // ditulis bertahap supaya dikirim sebagai stream (tidak kena batas 4,5 MB respons Vercel)
    for (let i = 0; i < buf.length; i += 65536) res.write(buf.subarray(i, i + 65536));
    return res.end();
  } catch (e) {
    if (res.headersSent) return res.end();
    const lama = e.name === 'TimeoutError' || e.name === 'AbortError';
    return res.status(lama ? 504 : 502).json({ ok: false, error: lama ? 'Server sumber terlalu lama membalas. Coba lagi.' : 'Tidak bisa terhubung ke server sumber. Coba lagi.' });
  }
};
