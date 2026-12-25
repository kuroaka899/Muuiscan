// Peri terbang. Dipakai di gerbang masuk, latar web, dan kartu developer.
// Semua digambar di canvas (tanpa file gambar). Dua tokohnya memakai warna kartu developer: Muui pink, Jelan biru.
const TAU = Math.PI * 2;
const klem = (v, a, b) => Math.max(a, Math.min(b, v));
const acak = (a, b) => a + Math.random() * (b - a);

export const PALET = {
  muui:  { c: '255,95,168',  tepi: '255,226,240', isi: '255,140,198', kulit: '#ffe3d8', bayang: '#f3b9ad', baju: ['#ffa9d0', '#f0438f', '#a8155c'], rambut: ['#6a3a68', '#2b1430'] },
  jelan: { c: '64,156,255',  tepi: '226,242,255', isi: '140,200,255', kulit: '#ffe0cf', bayang: '#dcae98', baju: ['#ffffff', '#dfe8fb', '#a3b5dd'], rambut: ['#3a4260', '#12151f'] },
  merah: { c: '255,82,98',   tepi: '255,220,222', isi: '255,132,142', kulit: '#ffe3d8', bayang: '#f0b1a6', baju: ['#ffb0b6', '#ff4a60', '#a10f26'], rambut: ['#7a2a30', '#3a0d14'] },
  emas:  { c: '255,178,92',  tepi: '255,242,220', isi: '255,206,142', kulit: '#ffe9d8', bayang: '#efbf9c', baju: ['#ffe2b0', '#ff9f43', '#a9480f'], rambut: ['#a9642c', '#4d2409'] }
};

/* ---------- gambar dasar: cahaya bulat dan kilau, dibuat sekali per warna ---------- */
const simpanan = new Map();
function cahaya(rgb) {
  let k = simpanan.get(rgb); if (k) return k;
  k = document.createElement('canvas'); k.width = k.height = 64;
  const c = k.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},.95)`); g.addColorStop(.18, `rgba(${rgb},.5)`); g.addColorStop(.5, `rgba(${rgb},.13)`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  simpanan.set(rgb, k); return k;
}
function kilau(rgb) {
  let k = simpanan.get('k' + rgb); if (k) return k;
  k = document.createElement('canvas'); k.width = k.height = 48;
  const c = k.getContext('2d'); c.drawImage(cahaya(rgb), 8, 8, 32, 32); c.translate(24, 24); c.fillStyle = '#fff';
  c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 1.6 : (i % 4 ? 12 : 21), a = i * TAU / 8; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill();
  simpanan.set('k' + rgb, k); return k;
}

/* ---------- tubuh ---------- */
const lapis = new WeakMap();
function warnaTubuh(c, P) {
  let g = lapis.get(P); if (g) return g;
  const lin = (x0, y0, x1, y1, ...s) => { const q = c.createLinearGradient(x0, y0, x1, y1); s.forEach((w, i) => q.addColorStop(i / (s.length - 1), w)); return q; };
  g = {
    sayap: lin(0, 0, -.12, -1, `rgba(${P.tepi},.92)`, `rgba(${P.isi},.62)`, `rgba(${P.c},.3)`),
    rok: lin(0, -4, 0, 20, P.baju[0], P.baju[1], P.baju[2]),
    badan: lin(-6, -18, 7, 10, P.baju[2], P.baju[1], P.baju[0]),
    rambut: lin(-8, -44, 10, -20, P.rambut[1], P.rambut[0], P.rambut[1]),
    kulit: lin(-6, -30, 14, -30, P.bayang, P.kulit, P.kulit)
  };
  lapis.set(P, g); return g;
}
function helaiSayap(c, g, P, sudut, lebar, panjang, alfa, rinci) {
  c.save(); c.rotate(sudut); c.scale(panjang * lebar, panjang); c.globalAlpha *= alfa;
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-.2, -.2, -.52, -.6, -.3, -.9); c.bezierCurveTo(-.2, -1.03, .02, -1.06, .12, -.86); c.bezierCurveTo(.24, -.6, .16, -.26, 0, 0);
  c.fillStyle = g.sayap; c.fill(); c.strokeStyle = `rgba(${P.tepi},.9)`; c.lineWidth = .024; c.stroke();
  if (rinci) {
    c.globalAlpha *= .55; c.lineWidth = .014; c.beginPath();
    c.moveTo(0, 0); c.quadraticCurveTo(-.2, -.4, -.24, -.86); c.moveTo(0, 0); c.quadraticCurveTo(-.06, -.5, -.06, -.95); c.moveTo(0, 0); c.quadraticCurveTo(.08, -.45, .09, -.82);
    c.moveTo(-.17, -.45); c.quadraticCurveTo(-.3, -.52, -.38, -.64); c.stroke();
  }
  c.restore();
}
/* anggota badan dua ruas; mengembalikan ujungnya. sudut 0 = lurus ke bawah, positif = ke belakang */
function ruas(c, x, y, a, l1, b, l2, w1, w2, warna) {
  const x1 = x - Math.sin(a) * l1, y1 = y + Math.cos(a) * l1, x2 = x1 - Math.sin(b) * l2, y2 = y1 + Math.cos(b) * l2;
  c.strokeStyle = warna; c.lineCap = c.lineJoin = 'round';
  c.lineWidth = w1; c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.stroke();
  c.lineWidth = w2; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  return [x2, y2];
}
function kuncir(c, x, y, a, l, w, ayun, isi) {           // rambut: pangkal tebal, ujung lancip, melengkung ikut angin
  const dx = -Math.sin(a), dy = Math.cos(a), nx = -dy, ny = dx, b = ayun * l * .3;
  c.beginPath(); c.moveTo(x + nx * w * .4, y + ny * w * .4);
  c.bezierCurveTo(x + dx * l * .3 + nx * (w + b), y + dy * l * .3 + ny * (w + b), x + dx * l * .7 + nx * (w * .7 + b), y + dy * l * .7 + ny * (w * .7 + b), x + dx * l - nx * b, y + dy * l - ny * b);
  c.bezierCurveTo(x + dx * l * .7 - nx * (w * .5 - b), y + dy * l * .7 - ny * (w * .5 - b), x + dx * l * .3 - nx * (w * .8 - b * .5), y + dy * l * .3 - ny * (w * .8 - b * .5), x - nx * w * .4, y - ny * w * .4);
  c.fillStyle = isi; c.fill();
}

/* q: { x, y, s (tinggi px), hadap -1..1, miring rad, kepak rad, laju 0..1, ulur 0..1, t, jenis, alfa, sinar } */
export function gambarPeri(c, q) {
  const P = PALET[q.jenis] || PALET.merah, g = warnaTubuh(c, P), k = q.s / 100, cowok = q.jenis === 'jelan', rinci = q.s > 34, mungil = q.s < 27;      // yang mungil digambar lebih sederhana, bedanya tidak kelihatan
  const { t, laju, kepak } = q, ayun = Math.sin(t * 3.1 + q.x * .01), A = q.alfa ?? 1;
  c.save(); c.translate(q.x, q.y);
  // pendar di sekeliling badan
  const r = q.s * (1.15 + Math.sin(t * 5) * .05) * (q.sinar ?? 1);
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = A * .8; c.drawImage(cahaya(P.c), -r, -r, r * 2, r * 2);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = A;
  c.scale(k * (Math.abs(q.hadap) < .12 ? .12 * Math.sign(q.hadap || 1) : q.hadap), k); c.rotate(q.miring);

  // empat sayap di belakang badan, ada bayangan gerak di tokoh yang besar
  c.save(); c.translate(-3, -12);
  const lapisSayap = (ph, al) => {
    const s = Math.sin(ph), l = .66 + .34 * Math.cos(ph), n = 54;
    helaiSayap(c, g, P, -1.86 + s * .3, l * .9, n * .56, al * .75, false);
    if (!mungil) { helaiSayap(c, g, P, -.22 + s * .42, l * .95, n * .92, al * .62, false); helaiSayap(c, g, P, -2.12 + s * .36, l, n * .62, al, false); }
    helaiSayap(c, g, P, -.86 + s * .5, l, n, al, rinci);
  };
  if (rinci) lapisSayap(kepak - .75, .3);
  lapisSayap(kepak, .95); c.restore();

  // kaki
  const kb = .12 + laju * .35 + ayun * .06;
  const kain = cowok ? '#39588f' : P.kulit, kain2 = cowok ? '#2a4270' : P.bayang;
  let u = ruas(c, -1.5, 9, kb + .1, 13, kb + .62, 14, 4.6, 3.4, kain2);
  if (cowok) { c.fillStyle = '#c9d8f5'; c.beginPath(); c.ellipse(u[0] + .8, u[1] + 1, 3.6, 2.4, .5 - kb, 0, TAU); c.fill(); }
  u = ruas(c, 1.2, 9, kb - .28, 14, kb + .12, 15, 4.9, 3.5, kain);
  if (cowok) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(u[0] + 1, u[1] + 1, 3.9, 2.5, .2 - kb, 0, TAU); c.fill(); }

  // lengan jauh
  const maju = Math.max(laju * .8, q.ulur || 0), lb = .7 - maju * 1.9 + ayun * .1;
  const lengan = cowok ? P.baju[1] : P.bayang;
  if (!mungil) { u = ruas(c, -.5, -14, lb, 9, lb - .55, 9, cowok ? 4.6 : 3, cowok ? 3.8 : 2.3, lengan); c.fillStyle = P.bayang; c.beginPath(); c.arc(u[0], u[1], 1.9, 0, TAU); c.fill(); }

  if (cowok) {                                            // hoodie
    c.beginPath(); c.moveTo(-5.5, -18); c.bezierCurveTo(-9, -8, -8.5, 4, -7.5, 11); c.quadraticCurveTo(0, 14.5, 7.5, 11); c.bezierCurveTo(8.5, 2, 7.6, -10, 5, -18); c.closePath();
    c.fillStyle = g.badan; c.fill();
    c.strokeStyle = 'rgba(90,110,160,.55)'; c.lineWidth = .9; c.beginPath(); c.moveTo(-6.4, 8.4); c.quadraticCurveTo(0, 11.6, 6.8, 8.2); c.moveTo(3.4, -14); c.lineTo(4, -7); c.stroke();
  } else {                                                // badan + rok kelopak
    c.beginPath(); c.moveTo(-4.6, -17); c.bezierCurveTo(-5.4, -10, -3.4, -6, -3.8, -2); c.lineTo(4, -2); c.bezierCurveTo(4.4, -7, 6.2, -10, 4.6, -17); c.closePath(); c.fillStyle = g.badan; c.fill();
    const ay = ayun * .09 + laju * .32;
    [[-.72, 21], [.62, 20], [-.36, 23.5], [.3, 23], [-.02, 24.5]].slice(mungil ? 2 : 0).forEach(([a, l]) => {
      c.save(); c.translate(0, -4); c.rotate(-a * (1 + .12 * ayun) + ay); c.beginPath(); c.moveTo(-3.2, 0); c.bezierCurveTo(-7, l * .5, -5, l * .8, 0, l); c.bezierCurveTo(5, l * .8, 7, l * .5, 3.2, 0); c.closePath(); c.fillStyle = g.rok; c.fill();
      if (rinci) { c.strokeStyle = 'rgba(255,235,245,.38)'; c.lineWidth = .6; c.stroke(); } c.restore();
    });
  }

  // rambut belakang, kepala, muka
  const hy = -29;
  c.save(); c.translate(0, -18); c.rotate(-q.miring * .5); c.translate(0, 18);
  if (!cowok && !mungil) { const ar = .3 + laju * .75; kuncir(c, -3, hy + 3, ar + .2 + ayun * .1, 27, 5, ayun, P.rambut[1]); }
  c.fillStyle = P.bayang; c.fillRect(-1.6, -21, 4, 5);
  if (cowok) { c.beginPath(); c.ellipse(.4, hy - .6, 13.6, 13.4, -.15, 0, TAU); c.moveTo(-9, -25); c.quadraticCurveTo(-14, -17, -7, -15.4); c.quadraticCurveTo(2, -13, 7.4, -17); c.lineTo(8, -24); c.closePath(); c.fillStyle = g.badan; c.fill(); }
  c.beginPath(); c.ellipse(cowok ? 4 : 2.2, hy + (cowok ? .8 : 0), cowok ? 9 : 10.6, cowok ? 9.6 : 10.8, 0, 0, TAU); c.fillStyle = g.kulit; c.fill();
  if (rinci) {
    if (!cowok) { c.fillStyle = 'rgba(255,110,130,.4)'; c.beginPath(); c.ellipse(5, hy + 4, 2.2, 1.3, 0, 0, TAU); c.fill(); }
    c.fillStyle = cowok ? '#1d2c55' : '#37407f'; c.beginPath(); c.ellipse(8.2, hy + 1.6, 1.3, 2.2, 0, 0, TAU); c.fill();
    c.strokeStyle = '#a34a52'; c.lineWidth = .7; c.beginPath(); c.arc(8.4, hy + 5, 1.8, .4, 2.2); c.stroke();
  }
  c.beginPath();
  if (cowok) { c.moveTo(-4, hy + 2); c.bezierCurveTo(-5, hy - 8, 3, hy - 12, 9, hy - 8); c.bezierCurveTo(13, hy - 5, 13.4, hy - 1, 12.4, hy + 1.4); c.lineTo(10.4, hy - 2.6); c.lineTo(9, hy + 1.8); c.lineTo(6.4, hy - 2.4); c.lineTo(4, hy + 2.4); c.lineTo(1.4, hy - 2); c.lineTo(-1.6, hy + 4.6); c.closePath(); }
  else { c.moveTo(-8.6, hy + 7); c.bezierCurveTo(-13, hy - 5, -6, hy - 14.6, 3, hy - 13.4); c.bezierCurveTo(11.6, hy - 12.6, 14.6, hy - 6, 13.4, hy + .6); c.quadraticCurveTo(10.6, hy - 3.4, 7.6, hy - 5.4); c.quadraticCurveTo(5, hy - 1.4, -.8, hy - .6); c.quadraticCurveTo(-3.4, hy + 3, -4.4, hy + 8.4); c.closePath(); }
  c.fillStyle = g.rambut; c.fill();
  if (rinci) { c.strokeStyle = `rgba(${P.isi},.75)`; c.lineWidth = 1; c.beginPath(); c.arc(1.6, hy - .6, cowok ? 13.4 : 11.4, -2.5, -1.1); c.stroke(); }
  if (!cowok) { const ar = .42 + laju * .8; kuncir(c, -7, hy + 5, ar + ayun * .12, 30, 5.6, ayun, g.rambut); c.fillStyle = P.baju[0]; c.beginPath(); c.arc(-7.4, hy + 6, 2.1, 0, TAU); c.fill(); }
  c.restore();

  // lengan dekat
  const la = .35 - maju * 1.95 + ayun * .12;
  u = ruas(c, .4, -14, la, 9.6, la - .7, 9.4, cowok ? 5 : 3.2, cowok ? 4.1 : 2.5, cowok ? P.baju[0] : P.kulit);
  c.fillStyle = P.kulit; c.beginPath(); c.arc(u[0], u[1], 2.1, 0, TAU); c.fill();
  c.restore();
}

/* ---------- taman: mengurus terbang, jejak cahaya, debu, dan kelopak ---------- */
/* sasaran halus -> pegas -> posisi, jadi berangkatnya pelan, ngebut di tengah, lalu melayang di tempat */
class Peri {
  constructor(o) {
    Object.assign(this, { jenis: 'merah', s: 60, lapis: 0, x: 0, y: 0, alfa: 1, kaku: 26, redam: 6.4, ulur: 0, debu: 1, sinar: 1, tampak: 1 }, o);
    this.vx = this.vy = 0; this.gx = this.tx = this.x; this.gy = this.ty = this.y;
    this.hadap = Math.random() < .5 ? -1 : 1; this.arah = this.hadap; this.miring = 0; this.kepak = acak(0, TAU); this.laju = 0;
    this.f = acak(0, 99); this.nanti = 0; this.sisa = 0; this.jejak = [];
  }
  langkah(t, dt, T) {
    if (this.otak) this.otak(this, t, dt, T);
    const h = 1 - Math.exp(-dt / (this.lambat ?? .28));
    this.gx += (this.tx - this.gx) * h; this.gy += (this.ty - this.gy) * h;
    const gel = this.s * .16, bx = Math.sin(t * 1.3 + this.f) * gel, by = Math.sin(t * 2.1 + this.f * 1.7) * gel;     // melayang
    this.vx += ((this.gx + bx - this.x) * this.kaku - this.vx * this.redam) * dt;
    this.vy += ((this.gy + by - this.y) * this.kaku - this.vy * this.redam) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const cepat = Math.hypot(this.vx, this.vy), n = klem(cepat / (this.s * 6.5), 0, 1);
    this.laju += (n - this.laju) * (1 - Math.exp(-dt / .09));
    if (this.lihat) this.arah = Math.sign(this.lihat - this.x) || this.arah; else if (Math.abs(this.vx) > this.s * .55) this.arah = Math.sign(this.vx);
    if (this.pusing > 0) { this.pusing = Math.max(0, this.pusing - dt * 15); this.hadap = Math.cos(this.pusing) * this.arah; }        // muter di tempat
    else this.hadap += klem(this.arah - this.hadap, -dt * 9, dt * 9);                                                      // berbalik badan
    const naik = klem(-this.vy / (cepat + 60), -1, 1), m = .06 + this.laju * (.85 - naik * .75);
    this.miring += (m - this.miring) * (1 - Math.exp(-dt / .12));
    this.kepak += dt * TAU * (6.4 + this.laju * 3.4);
    // jejak cahaya (dipakai waktu ngebut) dan debu peri
    this.jejak.push(this.x, this.y); if (this.jejak.length > 44) this.jejak.splice(0, 2);
    this.sisa += dt * (3 + this.laju * 46) * this.debu * (this.s > 34 ? 1 : .45);
    while (this.sisa > 1) { this.sisa--; T.butir(this.x - this.arah * this.s * .1, this.y + this.s * .14, PALET[this.jenis].c, this.s / 60, this.lapis, this.vx * .12, this.vy * .12 + 6); }
  }
  gambar(c, t) {
    const a = this.alfa * this.tampak; if (a < .01) return;
    const j = this.jejak, n = j.length / 2;
    if (this.laju > .12 && n > 3) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt'; c.strokeStyle = `rgb(${PALET[this.jenis].c})`;
      // tiga lapis: pinggir lebar yang tipis sampai inti yang terang, jadi tepinya lembut
      for (const [lebar, terang] of [[.2, .1], [.11, .2], [.035, .75]]) for (let i = 2; i < n; i += 2) { const k = i / n; c.globalAlpha = k * k * terang * this.laju * a; c.lineWidth = Math.max(.6, k * this.s * lebar); c.beginPath(); c.moveTo(j[(i - 2) * 2], j[(i - 2) * 2 + 1]); c.quadraticCurveTo(j[(i - 1) * 2], j[(i - 1) * 2 + 1], j[i * 2], j[i * 2 + 1]); c.stroke(); }
      c.restore();
    }
    gambarPeri(c, { x: this.x, y: this.y, s: this.s, hadap: this.hadap, miring: this.miring, kepak: this.kepak, laju: this.laju, ulur: this.ulur, t: t + this.f, jenis: this.jenis, alfa: a, sinar: this.sinar });
  }
}

export class Taman {
  /* kanvas: satu atau dua (belakang, depan). ukuran: elemen acuan ukurannya */
  constructor(kanvas, { ukuran, rapat = 2, sebelum, bara = 220, tahan = 11 } = {}) {
    this.tahan = tahan;                                                                                               // jarak antar gambar paling rapat (ms)
    this.k = kanvas.map(el => ({ el, c: el.getContext('2d') }));
    this.ukuran = ukuran || kanvas[0]; this.rapat = rapat; this.sebelum = sebelum; this.maks = bara;
    this.peri = []; this.p = []; this.kelopak = []; this.t = 0; this.id = 0; this.lambat = 0;
    this.ukur(); this.ro = new ResizeObserver(() => { this.ukur(); if (!this.id) this.lukis(); }); this.ro.observe(this.ukuran);
  }
  ukur() {
    const w = this.ukuran.clientWidth, h = this.ukuran.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h;
    this.k.forEach(({ el, c }, i) => { const r = Math.min(devicePixelRatio || 1, i < this.k.length - 1 ? Math.min(1.5, this.rapat) : this.rapat); const W = Math.round(w * r), H = Math.round(h * r); if (el.width !== W || el.height !== H) { el.width = W; el.height = H; } c.setTransform(r, 0, 0, r, 0, 0); });
  }
  tambah(o) { const p = new Peri(o); this.peri.push(p); return p; }
  butir(x, y, rgb, s, lapis, vx = 0, vy = 0, umur = acak(.7, 1.7), sebar = 14) {
    if (this.p.length >= this.maks) return;
    this.p.push({ x: x + acak(-4, 4) * s, y: y + acak(-4, 4) * s, vx: vx + acak(-sebar, sebar), vy: vy + acak(-sebar, sebar), a: 0, u: umur, s: acak(3, 8) * s, rgb, lapis, f: acak(0, TAU), k: Math.random() < .3 });
  }
  letus(x, y, rgb, n, kuat, s = 1, lapis = 0) {
    for (let i = 0; i < n; i++) { const a = acak(0, TAU), v = kuat * acak(.25, 1); this.butir(x, y, rgb, s * acak(.8, 1.7), lapis, Math.cos(a) * v, Math.sin(a) * v, acak(.6, 1.5), 4); }
  }
  hujanKelopak(n) { for (let i = 0; i < n; i++) this.kelopak.push({ x: Math.random(), y: Math.random(), s: acak(5, 11), v: acak(18, 38), f: acak(0, TAU), p: acak(.5, 1.3), w: Math.random() < .5 ? '#c4213c' : '#8d1228' }); }
  langkah(dt) {
    this.t += dt; const t = this.t;
    for (const p of this.peri) p.langkah(t, dt, this);
    for (let i = this.p.length; i--;) { const b = this.p[i]; b.a += dt; if (b.a > b.u) { this.p[i] = this.p[this.p.length - 1]; this.p.pop(); continue; } const g = Math.exp(-dt * 1.7); b.vx *= g; b.vy = b.vy * g + 16 * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    for (const k of this.kelopak) { k.y += k.v * dt / this.h; k.x += Math.sin(t * k.p + k.f) * 14 * dt / this.w; if (k.y > 1.04) { k.y = -.04; k.x = Math.random(); } }
  }
  lukis() {
    if (!this.w) return;
    const t = this.t, akhir = this.k.length - 1;
    this.k.forEach(({ c }, i) => {
      c.clearRect(0, 0, this.w, this.h); c.globalAlpha = 1;
      if (i === akhir) this.sebelum?.(c, t, this);
      if (i === akhir) for (const k of this.kelopak) {
        c.save(); c.translate(k.x * this.w, k.y * this.h); c.rotate(Math.sin(t * k.p + k.f) * 1.2); c.scale(k.s, k.s * (.25 + .75 * Math.abs(Math.cos(t * k.p * 1.4 + k.f)))); c.globalAlpha = .75; c.fillStyle = k.w;
        c.beginPath(); c.moveTo(-1, 0); c.bezierCurveTo(-.6, -.8, .5, -.9, 1, -.1); c.bezierCurveTo(.6, .7, -.4, .8, -1, 0); c.fill(); c.restore();
      }
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const b of this.p) { if (Math.min(b.lapis, akhir) !== i) continue; const k = b.a / b.u, r = b.s * (1 - k * .45); c.globalAlpha = Math.min(1, k * 8) * (1 - k) * (.6 + .4 * Math.sin(t * 13 + b.f)); c.drawImage(b.k ? kilau(b.rgb) : cahaya(b.rgb), b.x - r, b.y - r, r * 2, r * 2); }
      c.restore();
      for (const p of this.peri) if (Math.min(p.lapis, akhir) === i) p.gambar(c, t);
    });
  }
  mulai() {
    if (this.id) return; let lalu = 0;
    const ulang = n => {
      this.id = requestAnimationFrame(ulang); const ms = lalu ? n - lalu : this.tahan; if (ms < this.tahan) return; lalu = n;      // 11 = paling banyak 60-90 per detik, 24 = sekitar 30
      if (!this.w) return;
      // HP yang kewalahan: kurangi kerapatan gambar dan debu, geraknya tetap jalan
      if (ms > (this.tahan > 11 ? 48 : 26) && ms < 120) { if (++this.lambat > 45 && this.rapat > 1) { this.rapat = Math.max(1, this.rapat - .5); this.maks *= .6; this.lambat = 0; this.ukur(); } } else if (this.lambat) this.lambat -= .5;
      this.langkah(Math.min(.05, ms / 1000)); this.lukis();
    };
    this.id = requestAnimationFrame(ulang);
  }
  henti() { cancelAnimationFrame(this.id); this.id = 0; }
  /* gambar diam untuk pengunjung yang memilih "kurangi gerakan" */
  diam() { this.henti(); for (let i = 0; i < 90; i++) this.langkah(1 / 60); for (const p of this.peri) { p.laju = 0; p.miring = .06; p.hadap = p.arah; p.kepak = .4; } this.lukis(); }
  buang() { this.henti(); this.ro.disconnect(); this.peri = []; this.p = []; }
}

/* otak dasar: pindah-pindah di dalam kotak [x0, y0, x1, y1] (0-1), sesekali ngebut, sisanya melayang */
export const jelajah = (kotak, jeda = [1.4, 3.6]) => (p, t, dt, T) => {
  if (t < p.nanti) return;
  p.nanti = t + acak(...jeda); const [a, b, c, d] = typeof kotak === 'function' ? kotak(T) : kotak;
  p.tx = acak(a, c) * T.w; p.ty = acak(b, d) * T.h;
};
export { acak, klem };
