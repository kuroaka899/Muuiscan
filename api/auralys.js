const axios = require('axios');

const API_KEY = 'izzxd-6v4w9cz';
const ALLOWED = {
  v1: {
    path: 'maker/auralys',
    fields: ['spotify1', 'spotify2', 'spotify3', 'spotify4', 'version', 'ratio']
  },
  v2: {
    path: 'maker/auvalys-v2',
    fields: ['spotify1', 'spotify2', 'spotify3', 'spotify4', 'audio_song', 'model', 'ratio', 'duration']
  }
};

const handler = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Metode tidak didukung.' });

  const q = req.query || {};
  const tool = String(q.tool || '');
  const config = ALLOWED[tool];
  if (!config) return res.status(400).json({ ok: false, error: 'Jenis Auralys tidak dikenali.' });

  const length = Number(req.headers['content-length'] || 0);
  if (length > 25 * 1024 * 1024) return res.status(413).json({ ok: false, error: 'Ukuran upload maksimal 25 MB.' });

  const params = {};
  for (const key of config.fields) {
    const value = q[key];
    if (value == null || value === '') continue;
    if (typeof value !== 'string' || value.length > 200) return res.status(400).json({ ok: false, error: 'Parameter tidak valid: ' + key });
    params[key] = value;
  }
  if (tool === 'v1') {
    if (params.version && !['orbit', 'stack', 'row', 'column', 'collage', 'large'].includes(params.version))
      return res.status(400).json({ ok: false, error: 'Pilihan tata letak tidak valid.' });
  } else {
    if (params.model && !['orbit', 'stack', 'row', 'column', 'collage', 'large'].includes(params.model))
      return res.status(400).json({ ok: false, error: 'Pilihan model tidak valid.' });
    if (params.audio_song && !/^[1-5]$/.test(params.audio_song))
      return res.status(400).json({ ok: false, error: 'Audio preview harus dipilih dari 1 sampai 5.' });
    if (params.duration && (!/^\d{1,2}$/.test(params.duration) || Number(params.duration) < 1 || Number(params.duration) > 60))
      return res.status(400).json({ ok: false, error: 'Durasi harus antara 1–60 detik.' });
  }
  if (params.ratio && !['9:16', '16:9', '4:5', '1:1', '3:4', '4:3'].includes(params.ratio))
    return res.status(400).json({ ok: false, error: 'Rasio tidak valid.' });

  params.apikey = API_KEY;
  const target = 'https://api.izzxd.my.id/api/' + config.path;
  try {
    const upstream = await axios.post(target, req, {
      params,
      headers: {
        'Content-Type': req.headers['content-type'] || 'multipart/form-data',
        ...(req.headers['content-length'] ? { 'Content-Length': req.headers['content-length'] } : {}),
        Accept: '*/*',
        'User-Agent': 'Mozilla/5.0 (compatible; MuuiScan Auralys/1.0)'
      },
      timeout: 285000,
      responseType: 'stream',
      validateStatus: () => true,
      maxBodyLength: Infinity,
      maxContentLength: Infinity
    });
    if (upstream.status >= 400) {
      const chunks = [];
      for await (const chunk of upstream.data) {
        chunks.push(chunk);
        if (Buffer.concat(chunks).length > 256 * 1024) break;
      }
      let message = 'Auralys API menolak permintaan (HTTP ' + upstream.status + ').';
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        message = body.message || body.error || message;
      } catch (_) {}
      return res.status(upstream.status).json({ ok: false, error: message });
    }
    res.setHeader('Content-Type', upstream.headers['content-type'] || 'application/json');
    if (upstream.headers['content-disposition']) res.setHeader('Content-Disposition', upstream.headers['content-disposition']);
    res.status(upstream.status);
    upstream.data.on('error', () => res.end());
    upstream.data.pipe(res);
  } catch (error) {
    if (res.headersSent) return res.end();
    const timeout = error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';
    return res.status(timeout ? 504 : 502).json({
      ok: false,
      error: timeout ? 'Auralys membutuhkan waktu terlalu lama. Coba lagi.' : 'Tidak dapat terhubung ke Auralys API. Coba beberapa saat lagi.'
    });
  }
};

module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
