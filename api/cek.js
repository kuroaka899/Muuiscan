const axios = require('axios');
const { sesiValid } = require('./_turnstile');
const BASE = 'https://tools.raramarket.xyz/';
const UAS = [
  'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0 Safari/537.36'
];
const TIDAK_ADA = /not ?found|tidak ditemukan|tidak ada|invalid|tidak valid|does not exist|no (data|user|player)/i;
const jeda = ms => new Promise(r => setTimeout(r, ms));

function baca(body) {
  if (typeof body !== 'string') return body && typeof body === 'object' ? body : null;
  const a = body.indexOf('{'), z = body.lastIndexOf('}');
  try { return JSON.parse(body.slice(a, z + 1)); } catch (_) { return null; }
}
const gagal = d => !d || [d.success, d.ok, d.status].some(v => v === false || v === 'error') || Boolean(d.error && Object.keys(d).length <= 4);

async function ambil(url, params, batas, coba = 1) {
  const akhir = Date.now() + batas;
  let info = 'tidak ada respons', ada = true;
  for (let i = 0; i < coba && akhir - Date.now() > 2000; i++) {
    const path = i % 3 === 2 ? url.replace(BASE, BASE + 'js/') : url;
    const alt = params && params.userId && i >= 3 ? { ...params, user_id: params.userId, zone_id: params.zoneId, id: params.userId, zone: params.zoneId } : params;
    try {
      const r = await axios.get(path, { params: alt, timeout: Math.min(25000, akhir - Date.now()), validateStatus: () => true,
        headers: { 'User-Agent': UAS[i % UAS.length], Accept: 'application/json', Referer: BASE + 'index' } });
      const d = baca(r.data);
      if (r.status < 300 && !gagal(d)) return { d };
      const pesan = d && (d.message || d.error || d.msg) ? String(d.message || d.error || d.msg) : '';
      if (r.status < 500 && r.status !== 429 && TIDAK_ADA.test(pesan)) return { d: null, info: pesan.slice(0, 120), ada: false };
      if (r.status === 429) await jeda(2500);
      info = 'HTTP ' + r.status + (d && (d.message || d.error) ? ': ' + String(d.message || d.error).slice(0, 120) : '');
    } catch (e) { info = e.code === 'ECONNABORTED' ? 'server sumber kelamaan' : e.message; }
    if (i < coba - 1) await jeda(1200 * (i + 1));
  }
  return { d: null, info, ada };
}

async function gambarHero() {
  for (const host of ['https://arena.rone.dev', 'https://arena.fastapicloud.dev']) {
    const r = await ambil(host + '/api/academy/heroes', { size: 200, lang: 'en' }, 8000);
    if (r.d) return r;
  }
  return { d: null };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!sesiValid(req.headers['x-sesi']))
    return res.status(401).json({ ok: false, verif: true, error: 'Verifikasi keamanan kedaluwarsa. Selesaikan verifikasinya lagi.' });
  const q = req.query || {};
  const userId = String(q.userId || '').trim(), zoneId = String(q.zoneId || '').trim();
  // Gambar hero: Rone Arena API (arena.rone.dev), data game © Moonton
  if (!/^\d{3,15}$/.test(userId) || !/^\d{1,6}$/.test(zoneId))
    return res.status(400).json({ ok: false, error: 'User ID dan Zone ID harus berupa angka saja.' });
  const p = { userId, zoneId };
  const [a, b, c, e] = await Promise.all([
    ambil(BASE + 'lookup.php', p, 52000, 7),
    ambil(BASE + 'diamond.php', p, 15000),
    ambil(BASE + 'hero-image', {}, 10000),
    gambarHero()
  ]);
  if (!a.d && a.ada === false) return res.status(404).json({ ok: false, error: 'Akun tidak ditemukan. Cek lagi User ID dan Zone ID-nya (' + a.info + ').' });
  if (!a.d) return res.status(502).json({ ok: false, retry: true, error: 'Server sumber lagi sibuk atau belum ngasih data akun ini (' + a.info + '). Coba lagi sebentar.' });
  res.status(200).json({ ok: true, userId, zoneId, lookup: a.d, diamond: b.d, heroes: [c.d, e.d] });
};
