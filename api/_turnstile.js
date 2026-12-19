// Bantuan Cloudflare Turnstile + sesi bertanda tangan (file berawalan _ tidak jadi endpoint di Vercel)
const crypto = require('crypto');
const axios = require('axios');

// Sebaiknya isi lewat Environment Variable TURNSTILE_SECRET di Vercel; nilai di kanan hanya cadangan
const SECRET = process.env.TURNSTILE_SECRET || '0x4AAAAAAGomEZglQNsVNRgehDsA7uqA';
const MASA = 30 * 60 * 1000; // sesi berlaku 30 menit setelah lolos verifikasi

const ttd = exp => crypto.createHmac('sha256', SECRET).update('muuiscan|' + exp).digest('base64url');

exports.buatSesi = () => { const exp = Date.now() + MASA; return { sesi: exp + '.' + ttd(exp), exp }; };

exports.sesiValid = s => {
  const [exp, tt] = String(s || '').split('.');
  if (!/^\d{13}$/.test(exp) || !tt || +exp < Date.now()) return false;
  const a = Buffer.from(ttd(exp)), b = Buffer.from(tt);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

exports.cekToken = async (token, ip) => {
  const body = new URLSearchParams({ secret: SECRET, response: token });
  if (ip) body.set('remoteip', ip);
  const r = await axios.post('https://challenges.cloudflare.com/turnstile/v0/siteverify', body.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 10000, validateStatus: () => true
  });
  return r.data;
};
