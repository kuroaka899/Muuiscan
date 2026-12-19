// Fungsi bersama untuk api/upload.js dan api/img.js
function deteksi(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.length > 8 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (b.length > 12 && b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}
// Cuma host penyedia upload yang boleh dilewatkan lewat domain sendiri (anti open-proxy / SSRF).
const HOST_OK = /(^|\.)(catbox\.moe|uguu\.se|tmpfiles\.org|qu\.ax|telegra\.ph|graph\.org|lain\.la|softbotz\.my\.id)$/i;
const keB64 = s => Buffer.from(s, 'utf8').toString('base64url');
const dariB64 = s => Buffer.from(String(s), 'base64url').toString('utf8');
function asalSitus(req) {
  const h = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  return h && !/^(localhost|127\.|0\.0\.0\.0)/i.test(h) ? 'https://' + h : '';
}
module.exports = { deteksi, HOST_OK, keB64, dariB64, asalSitus };
