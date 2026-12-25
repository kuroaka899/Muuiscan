// Pegas (damping + response). Lintasannya dihitung sekali lalu dijalankan Web Animations API di compositor,
// jadi tetap mulus walau JavaScript sedang sibuk. Bisa disela kapan pun: posisi dan kecepatan terakhir diteruskan.
export const diam = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

function pegas(dari, ke, v0, damping, response) {
  const w = 2 * Math.PI / response, x0 = dari - ke;
  if (damping >= 1) {
    const b = v0 + w * x0;
    return { x: t => ke + (x0 + b * t) * Math.exp(-w * t), v: t => (b - w * (x0 + b * t)) * Math.exp(-w * t) };
  }
  const a = damping * w, d = w * Math.sqrt(1 - damping * damping), b = (v0 + a * x0) / d;
  return {
    x: t => ke + Math.exp(-a * t) * (x0 * Math.cos(d * t) + b * Math.sin(d * t)),
    v: t => Math.exp(-a * t) * ((b * d - a * x0) * Math.cos(d * t) - (a * b + x0 * d) * Math.sin(d * t))
  };
}

/* titik berhenti alami kalau dilempar dengan kecepatan v (px/detik) */
export const proyeksi = (v, d = .998) => v / 1000 * d / (1 - d);
/* makin jauh lewat batas, makin berat ditarik */
export const karet = (lewat, ukuran, c = .55) => lewat * ukuran * c / (ukuran + c * lewat);

/* sasaran: [[elemen, nilai => ({ transform, opacity })], …], semuanya digerakkan satu nilai */
export class Gerak {
  constructor(sasaran) { this.s = sasaran; this.y = 0; this.a = []; this.f = null; }
  get t() { return (this.a[0]?.currentTime || 0) / 1000; }
  get posisi() { return this.f ? this.f.x(this.t) : this.y; }
  get laju() { return this.f ? this.f.v(this.t) : 0; }
  tulis(y) { this.y = y; for (const [el, css] of this.s) Object.assign(el.style, css(y)); }
  henti() {
    if (!this.f) return;
    const y = this.posisi, a = this.a; this.f = null; this.a = [];
    this.tulis(y); a.forEach(x => x.cancel());
    this.putus?.(false); this.putus = null;
  }
  set(y) { this.henti(); this.tulis(y); }
  /* true kalau sampai tujuan, false kalau disela */
  ke(tujuan, { v = this.laju, damping = 1, response = .35 } = {}) {
    const dari = this.posisi; this.henti();
    const f = pegas(dari, tujuan, v, damping, response);
    let T = 0; while (T < 1.6 && (Math.abs(f.x(T) - tujuan) > .4 || Math.abs(f.v(T)) > 8)) T += 1 / 60;
    if (!T) { this.tulis(tujuan); return Promise.resolve(true); }
    const n = Math.max(2, Math.round(T * 60)), titik = Array.from({ length: n + 1 }, (_, i) => i === n ? tujuan : f.x(T * i / n));
    this.tulis(tujuan);
    this.f = f;
    this.a = this.s.map(([el, css]) => el.animate(titik.map(css), { duration: T * 1000, easing: 'linear' }));
    return new Promise(ok => {
      this.putus = ok;
      const ini = this.a[0];
      ini.onfinish = () => { if (this.a[0] !== ini) return; this.f = null; this.a = []; this.putus = null; ok(true); };
    });
  }
}
