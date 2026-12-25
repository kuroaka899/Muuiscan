// Validasi token Turnstile di server, lalu beri sesi singkat untuk memakai /api/cek
const { cekToken, buatSesi } = require('./_turnstile');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Metode tidak didukung.' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (_) { b = null; } }
  const token = b && typeof b === 'object' ? String(b.token || '') : '';
  if (!token || token.length > 2048) return res.status(400).json({ ok: false, error: 'Token verifikasi kosong.' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  let d;
  try { d = await cekToken(token, ip); }
  catch (_) { return res.status(502).json({ ok: false, error: 'Layanan verifikasi tidak bisa dihubungi. Coba lagi.' }); }
  if (!d || !d.success) {
    const kode = Array.isArray(d && d['error-codes']) ? d['error-codes'].join(', ') : '';
    return res.status(403).json({ ok: false, error: 'Verifikasi ditolak' + (kode ? ' (' + kode + ')' : '') + '.' });
  }
  res.status(200).json({ ok: true, ...buatSesi() });
};
