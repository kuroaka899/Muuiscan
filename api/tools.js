const axios = require('axios');
const ALLOWED = new Set(["ai-image/editimg", "ai-image/hd", "ai-image/hd3", "ai-image/ihancer", "ai-image/imagetoprompt", "ai-image/mirror-Macbook", "ai-image/nanobanana", "ai-image/remove-wm", "ai-image/tobotak", "ai-image/tochibi", "ai-image/tofigure", "ai-image/tofunk", "ai-image/tohijab", "ai-image/tohitam", "ai-image/tonikah", "ai-image/topacar", "ai-image/toroblox", "ai-image/tosma", "ai-image/wink", "ai-image/wink-text", "canvas/afinitasml", "canvas/auralys", "canvas/call-andro", "canvas/call-ios", "canvas/derydnta", "canvas/display", "canvas/fakech", "canvas/fakech-andro", "canvas/fakedana", "canvas/fakedev", "canvas/fakedev2", "canvas/fakeff", "canvas/fakeff2", "canvas/fakeffduo", "canvas/fakegc", "canvas/fakeml", "canvas/fakengl", "canvas/faketiktok-profil", "canvas/ffgirl", "canvas/ffsquad", "canvas/igprofil", "canvas/igqc", "canvas/iqc", "canvas/iqcpink", "canvas/iqcreply", "canvas/ketagihan", "canvas/meledak", "canvas/meme-polisi", "canvas/meme-squidward", "canvas/memespongebob", "canvas/mlduo", "canvas/noteig", "canvas/postermusik", "canvas/postermusik-vid", "canvas/postervid", "canvas/qoutes-anime", "canvas/quotes", "canvas/quotes-char", "canvas/topixel", "canvas/wanted", "canvas/windah", "maker/brat-vermeil", "maker/bratanime2", "search/amfinder", "search/ihsg", "search/lyrics", "search/sticker-tiktok", "tools/am-send", "tools/am-verify", "tools/cekmail", "tools/ceknomor-operator", "tools/cekphising", "tools/createvid", "tools/rateweb", "tools/reminivid", "tools/scan-ai-slopweb", "tools/tempmail", "tools/tiktok-checker", "tools/txt2video", "tools/web2apk-v1", "tools/web2prompt"]);
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ ok:false, error:'Metode tidak didukung.' });
  const path = String(req.query.path || '');
  if (!ALLOWED.has(path)) return res.status(400).json({ ok:false, error:'Endpoint tidak terdaftar.' });
  const params = { ...req.query };
  delete params.path;
  for (const [k,v] of Object.entries(params)) {
    if (typeof v !== 'string' || v.length > 4000) return res.status(400).json({ok:false,error:'Parameter tidak valid: '+k});
  }
  // Tool lambat (video / APK) diberi waktu lebih panjang; jawabannya di-stream supaya tidak kena batas 4,5 MB Vercel.
  const LAMBAT = /^(canvas\/postermusik-vid|canvas\/postervid|tools\/createvid|tools\/reminivid|tools\/txt2video|tools\/web2apk-v1)$/.test(path);
  try {
    const upstream = await axios.get('https://apiii-xrina.my.id/' + path, {
      params, timeout: LAMBAT ? 285000 : 110000, responseType: 'stream',
      headers: { Accept: '*/*', 'User-Agent': 'Mozilla/5.0 (compatible; MuuiScan/1.0)' },
      validateStatus: () => true, maxContentLength: Infinity, maxBodyLength: Infinity
    });
    if (upstream.status >= 400) {
      const chunks = []; for await (const c of upstream.data) { chunks.push(c); if (chunks.length > 64) break; }
      let message = 'Server API menolak permintaan (HTTP ' + upstream.status + ').';
      try { const body = JSON.parse(Buffer.concat(chunks).toString('utf8')); message = body.message || body.error || message; } catch (_) {}
      return res.status(upstream.status).json({ ok: false, error: message, upstreamStatus: upstream.status });
    }
    res.setHeader('Content-Type', String(upstream.headers['content-type'] || 'application/json'));
    if (upstream.headers['content-disposition']) res.setHeader('Content-Disposition', upstream.headers['content-disposition']);
    res.status(200);
    upstream.data.on('error', () => res.end());
    upstream.data.pipe(res);
  } catch (e) {
    if (res.headersSent) return res.end();
    const timeout = e.code === 'ECONNABORTED' || e.code === 'ETIMEDOUT';
    return res.status(timeout ? 504 : 502).json({ ok: false, error: timeout ? 'Proses API terlalu lama. Coba lagi.' : 'Tidak bisa terhubung ke server API. Coba lagi.', detail: e.code || 'UPSTREAM_ERROR' });
  }
};
