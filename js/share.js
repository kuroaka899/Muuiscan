import { fmtPersen } from './stat.js';
import { tentukanTier, tentukanGender, kataKata, panelHero, tingkat, pilihWajah, bacaSpek, buatChips, TINGGI_PANEL } from './anime.js';
// Bagikan hasil: tautan langsung + gambar ringkasan (digambar di canvas, tanpa library)
export const tautan = (u, z) => location.origin + location.pathname + '?u=' + u + '&z=' + z;

const rr = (g, x, y, w, h, r) => {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const muat = (src, cors) => new Promise(r => {
  const i = new Image(), t = setTimeout(() => r(null), 6000);
  if (cors) i.crossOrigin = 'anonymous';             // supaya canvas tidak "tainted" dan gambar tetap bisa disimpan
  i.onload = () => { clearTimeout(t); r(i); }; i.onerror = () => { clearTimeout(t); r(null); }; i.src = src;
});

let H = 1350;                                   // tinggi gambar menyesuaikan isi
const W = 1080, PAD = 60, CW = W - PAD * 2, GAP = 14;
const HEAD = 'Poppins, sans-serif', BODY = 'Poppins, sans-serif';
const INK = '#fff6f9', MUT = '#f6cddb', PINK = '#ff6b9d';

function potong(g, t, font, maxW) {                       // potong dengan … kalau tetap kepanjangan
  g.font = font;
  if (g.measureText(t).width <= maxW) return t;
  while (t.length > 1 && g.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}
function fit(g, t, bobot, mulai, min, maxW) {
  let s = mulai; g.font = bobot + ' ' + s + 'px ' + HEAD;
  while (g.measureText(t).width > maxW && s > min) { s -= 2; g.font = bobot + ' ' + s + 'px ' + HEAD; }
  return s;
}

/* nilai dipendekkan khusus untuk gambar supaya muat */
function ringkas(x) {
  let v = String(x.v);
  if (/negara/i.test(x.label)) v = v.replace(/\s*\([A-Za-z]{2}\)$/, '');
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s*(\d{1,2})[.:](\d{2})(?:[.:]\d{2})?\s*WIB$/);
  if (m) v = m[1] + '/' + m[2] + '/' + m[3] + ' ' + m[4].padStart(2, '0') + '.' + m[5];
  return v;
}

function tile(g, x, y, w, h, lb, v, aksen) {
  rr(g, x, y, w, h, 26);
  const cg = g.createLinearGradient(x, y, x + w, y + h);
  cg.addColorStop(0, aksen ? '#8c2048' : '#771938'); cg.addColorStop(1, '#4c0a1e');
  g.fillStyle = cg; g.fill();
  g.strokeStyle = aksen ? PINK : '#c4426e'; g.lineWidth = aksen ? 3 : 2; g.stroke();
  g.textAlign = 'left'; g.fillStyle = MUT; g.font = '800 17px ' + BODY;
  g.fillText(potong(g, lb.toUpperCase(), g.font, w - 40), x + 20, y + 33);
  const mx = w - 40, s = fit(g, v, 800, Math.min(40, Math.round(h * 0.38)), 18, mx);
  g.fillStyle = aksen ? '#ffb3cd' : '#ffffff';
  g.fillText(potong(g, v, '800 ' + s + 'px ' + HEAD, mx), x + 20, y + h - 24);
}

function judulSeksi(g, y, t) {
  g.textAlign = 'left'; g.fillStyle = PINK; g.font = '800 22px ' + HEAD;
  g.fillText(t.toUpperCase(), PAD, y + 22);
  const tw = g.measureText(t.toUpperCase()).width;
  g.fillStyle = 'rgba(255,107,157,.35)'; g.fillRect(PAD + tw + 18, y + 14, CW - tw - 18, 2);
  return y + 38;
}

/* satu atau beberapa baris tile; lebar tiap tile mengikuti panjang isinya, baris selalu penuh */
function baris(g, y, items, maksBaris, h, st) {
  g.font = '800 30px ' + HEAD;
  const nat = items.map(it => { g.font = '800 30px ' + HEAD; const a = g.measureText(it.v).width; g.font = '800 17px ' + BODY; return Math.max(150, a + 44, g.measureText(it.label.toUpperCase()).width + 44); });
  const rows = []; let row = [], sum = 0;
  items.forEach((it, i) => {
    if (row.length && (row.length >= maksBaris || sum + nat[i] + GAP > CW * 1.12)) { rows.push(row); row = []; sum = 0; }
    row.push({ it, n: nat[i] }); sum += nat[i];
  });
  if (row.length) rows.push(row);
  for (const r of rows) {
    const tot = r.reduce((a, c) => a + c.n, 0), ruang = CW - GAP * (r.length - 1);
    let x = PAD;
    for (const c of r) { const w = c.n / tot * ruang; tile(g, x, y, w, h + st.t, c.it.label, c.it.v, c.it.aksen); x += w + GAP; }
    y += h + st.t + GAP; st.rows++;
  }
  return y;
}

function barisRata(g, y, items, per, h, st) {              // tile berukuran sama (tier skin)
  const baris_ = Math.ceil(items.length / per), isi = Math.ceil(items.length / baris_);
  for (let i = 0; i < items.length; i += isi) {
    const r = items.slice(i, i + isi), w = (CW - GAP * (r.length - 1)) / r.length;
    r.forEach((it, j) => tile(g, PAD + j * (w + GAP), y, w, h + st.t, it.label, it.v));
    y += h + st.t + GAP; st.rows++;
  }
  return y;
}

function kartuHero(g, x, y, w, h, it) {
  rr(g, x, y, w, h, 26);
  const cg = g.createLinearGradient(x, y, x + w, y + h);
  cg.addColorStop(0, '#771938'); cg.addColorStop(1, '#4c0a1e');
  g.fillStyle = cg; g.fill(); g.strokeStyle = '#c4426e'; g.lineWidth = 2; g.stroke();
  const S = 88, px = x + 18, py = y + 18;
  g.save(); rr(g, px, py, S, S, 22); g.clip();
  if (it.im) {
    const sw = Math.min(it.im.width, it.im.height);
    g.drawImage(it.im, (it.im.width - sw) / 2, 0, sw, sw, px, py, S, S);
  } else {
    g.fillStyle = '#6a1731'; g.fillRect(px, py, S, S); g.fillStyle = 'rgba(255,255,255,.45)';
    g.font = '800 40px ' + HEAD; g.textAlign = 'center'; g.fillText((it.nama || '?').charAt(0).toUpperCase(), px + S / 2, py + S / 2 + 14);
  }
  g.restore();
  rr(g, px, py, S, S, 22); g.strokeStyle = PINK; g.lineWidth = 3; g.stroke();
  const tx = px + S + 16, mw = x + w - 16 - tx;
  g.textAlign = 'left'; g.fillStyle = INK;
  const sz = fit(g, it.nama, 800, 28, 18, mw);
  g.fillText(potong(g, it.nama, '800 ' + sz + 'px ' + HEAD, mw), tx, y + 46);
  if (it.role) { g.fillStyle = MUT; g.font = '600 20px ' + BODY; g.fillText(potong(g, it.role, g.font, mw), tx, y + 72); }
  if (it.rate != null) { g.fillStyle = '#ffb3cd'; g.font = '800 34px ' + HEAD; g.fillText(it.rate.toFixed(1).replace('.', ',') + '%', tx, y + 106); }
  g.fillStyle = MUT; g.font = '700 20px ' + BODY;
  const ms = [it.match != null ? it.match.toLocaleString('id-ID') + ' Match' : '', it.win != null ? it.win.toLocaleString('id-ID') + ' Win' : ''].filter(Boolean).join(' · ');
  if (ms) g.fillText(potong(g, ms, g.font, w - 36), x + 18, y + h - 38);
  if (it.skin) { g.fillStyle = INK; g.font = '600 20px ' + BODY; g.fillText(potong(g, '✦ ' + it.skin, g.font, w - 36), x + 18, y + h - 14); }
}

function lukis(g, o, t) {
  const st = { t, rows: 0 };
  g.fillStyle = '#5a0d24'; g.fillRect(0, 0, W, H);
  let gr = g.createRadialGradient(W, 0, 0, W, 0, 1150);
  [[0, '#b4305d'], [.23, '#99254c'], [.47, '#7e1b3b'], [.7, '#631029'], [.93, '#5a0d24'], [1, '#5a0d24']].forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(0, H, 0, 0, H, 820);
  gr.addColorStop(0, 'rgba(58,7,23,1)'); gr.addColorStop(1, 'rgba(58,7,23,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);

  /* header: logo + nama app, chip ID di kanan, nama akun besar */
  if (o.logo) g.drawImage(o.logo, PAD, 46, 64, 64);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = INK; g.font = '800 36px ' + HEAD;
  g.fillText('MuuiScan', PAD + 80, 92);
  g.font = '700 26px ' + BODY;
  const idt = 'ID ' + o.u + ' (' + o.z + ')', iw = g.measureText(idt).width + 44;
  rr(g, W - PAD - iw, 52, iw, 52, 26); g.fillStyle = '#6e1631'; g.fill(); g.strokeStyle = '#a8325c'; g.lineWidth = 2; g.stroke();
  g.fillStyle = INK; g.fillText(idt, W - PAD - iw + 22, 88);
  const s = fit(g, o.nama, 800, 92, 40, CW);
  g.fillStyle = INK; g.textAlign = 'left'; g.fillText(o.nama, PAD, 204);

  const d = o.data;
  let y = 240;
  const prof = (d.profil || []).filter(x => !/dibuat/i.test(x.label)).map(x => ({ label: x.label, v: ringkas(x) }));
  if (prof.length) y = baris(g, y, prof, 4, 100, st);
  const rk = [...(d.rank || []).slice(0, (d.wrRank || []).length ? 2 : 3), ...(d.wrRank || [])];   // rank saat ini, rank tertinggi, WR rank
  if (rk.length) y = baris(g, y, rk, 3, 100, st);
  const inti = [...(d.stat || []).filter(x => /win|match/i.test(x.label)), ...(d.koleksi || [])];
  if (!inti.length && d.stat) inti.push(...d.stat);
  if (inti.length) y = baris(g, y, inti, 4, 100, st);
  if (d.mvp && d.mvp.length) y = baris(g, y, d.mvp, 3, 100, st);
  if (d.wrMode && d.wrMode.length) { y = judulSeksi(g, y + 2, 'Win Rate Per Mode'); y = barisRata(g, y, d.wrMode, 4, 84, st); }
  if (d.tier && d.tier.length) { y = judulSeksi(g, y + 2, 'Tier Skin'); y = barisRata(g, y, d.tier.slice(0, 12), 6, 84, st); }
  if (d.hero && d.hero.length) {
    y = judulSeksi(g, y + 2, 'Hero Andalan');
    const hs = d.hero.slice(0, 3), w = (CW - GAP * (hs.length - 1)) / hs.length, h = 172 + t;
    hs.forEach((it, i) => kartuHero(g, PAD + i * (w + GAP), y, w, h, it));
    y += h + GAP; st.rows++;
  }
  const akhir = [...(d.role || []), ...(d.nilai || []).map(x => ({ ...x, aksen: true }))];
  if (akhir.length) y = baris(g, y, akhir, 3, 100, st);

  /* karakter anime utama: tampang + kata-kata sesuai spek akun */
  const A = o.anime;
  y = judulSeksi(g, y + 2, 'Karakter Akun');
  panelHero(g, PAD, y, CW, TINGGI_PANEL, A);
  y += TINGGI_PANEL + GAP;

  g.fillStyle = MUT; g.font = '700 22px ' + BODY; g.textAlign = 'center';
  g.fillText('Dicek lewat MuuiScan · Made by Mujotz', W / 2, H - 38);
  return { y, rows: st.rows };
}

const acak = () => {
  const a = new Uint32Array(2);
  (globalThis.crypto?.getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 4294967296));
  return a[0].toString(36).slice(0, 5) + a[1].toString(36).slice(0, 3);
};

export async function simpanGambar({ nama, u, z, stats, data }) {
  try { await document.fonts?.ready; } catch (_) {}
  const logo = await muat('assets/logo.svg');
  const ada = data && Object.values(data).some(a => a && a.length);
  const D = ada ? data : { stat: stats };
  await Promise.all((D.hero || []).slice(0, 3).map(async it => { it.im = it.img ? await muat(it.img, true) : null; }));
  const seed = u + '-' + z, m = D.meta || {}, tier = tentukanTier(m), gender = tentukanGender(nama, seed);
  const s = bacaSpek(D, m, nama), chips = buatChips(s);
  const meter = [{ l: tier.id === 'badas' ? 'AURA' : tier.id === 'badut' ? 'KELUCUAN' : 'SKILL', p: tier.id === 'badut' ? 1 - (m.wr || 40) / 100 + .35 : ((m.wr || 45) - 35) / 40 },
    { l: 'SULTAN', p: m.skin != null ? m.skin / 250 : m.diamond != null ? m.diamond / 100000 : .08 }];
  const lv = tingkat(m), wajah = pilihWajah(tier, gender, s, seed, nama);
  wajah.im = await muat(wajah.src);
  const anime = { tier, gender, seed, s, chips, meter, lv, wajah, nama, ...kataKata(tier, gender, m, seed, nama, s) };
  const o = { nama, u, z, logo, data: D, anime };
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  H = 1350;
  const r0 = lukis(mk().getContext('2d'), o, 0);                 // ukur dulu, lalu tinggi tile / gambar disesuaikan
  let t = 0;
  if (r0.y + 76 <= 1350) t = Math.min(34, Math.floor(((1350 - 76) - r0.y) / Math.max(1, r0.rows)));
  else H = Math.ceil((r0.y + 76) / 10) * 10;                     // isi lebih banyak: gambar dipanjangkan, bukan dijepit
  const c = mk(); lukis(c.getContext('2d'), o, t);

  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('gagal');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'muuiscan-' + acak() + '.png';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
