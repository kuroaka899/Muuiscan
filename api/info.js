// Lokasi perkiraan pengunjung dari header Vercel (berdasarkan IP, tanpa izin GPS)
module.exports = (req, res) => {
  const h = req.headers;
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json({
    negara: h['x-vercel-ip-country'] || null,
    lat: h['x-vercel-ip-latitude'] || null,
    lon: h['x-vercel-ip-longitude'] || null
  });
};
