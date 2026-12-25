// Panel geser: masuk dan keluar lewat jalur yang sama, menempel di jari saat ditarik,
// bisa ditangkap di tengah gerakan, dan tombol back HP menutup panel (bukan meninggalkan halaman).
import { Gerak, proyeksi, karet, diam } from './pegas.js';

/* ---------- tombol back & Escape menutup yang paling atas ---------- */
const tumpuk = []; let abaikan = 0;
export function tahanKembali(tutup, esc = true) {
  const t = { tutup, esc }; tumpuk.push(t); history.pushState({ mu: 1 }, '');
  t.lepas = (mundur = true) => {
    const i = tumpuk.indexOf(t); if (i < 0) return; tumpuk.splice(i, 1);
    if (mundur && history.state?.mu) { abaikan++; history.back(); }
  };
  return t;
}
addEventListener('popstate', () => { if (abaikan) { abaikan--; return; } tumpuk.pop()?.tutup(); });
addEventListener('keydown', e => { const t = tumpuk.at(-1); if (e.key === 'Escape' && t?.esc) { e.preventDefault(); t.tutup(); } });

/* ---------- panel ---------- */
const KEPALA = '.mu-grab,.result-head,.st-grab,.st-head,.sel-head', TOMBOL = 'button,a,input,textarea,select';
let terbuka = 0;
function lebarBar() {          // scrollbar yang memakan tempat (laptop), bukan yang melayang (HP)
  const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;width:50px;height:50px;overflow:scroll';
  document.body.append(d); const n = d.offsetWidth - d.clientWidth; d.remove(); return n;
}
const jeda = n => { terbuka = Math.max(0, terbuka + n); 
  const h = document.documentElement;
  if (n > 0 && terbuka === 1) h.classList.toggle('ada-scroll', lebarBar() > 0 && h.scrollHeight > innerHeight);
  h.classList.toggle('modal-on', terbuka > 0); };  // animasi latar berhenti selama panel terbuka

export function buatSheet(dlg, belakang, buang, { sumbu = 'y', bisaTengah = true } = {}) {
  const X = sumbu === 'x', tengah = () => bisaTengah && !X && innerWidth >= 640;
  let T = 1, buka = false, menutup = false, asal = null, kunci = null;
  const g = new Gerak([
    [dlg, v => !v ? { transform: 'none', opacity: 1 }
      : tengah() ? { transform: `translate3d(0,${v * .4}px,0) scale(${1 - .05 * v / T})`, opacity: Math.min(1, 1 - v / T) }
      : { transform: X ? `translate3d(${v}px,0,0)` : `translate3d(0,${v}px,0)`, opacity: 1 }],
    [belakang, v => ({ opacity: Math.min(1, Math.max(0, 1 - v / T)) })]
  ]);
  const ukur = () => { T = tengah() ? 60 : (X ? dlg.offsetWidth : dlg.offsetHeight) + 24; };
  const pudar = (a, b) => Promise.all([dlg, belakang].map(el => el.animate([{ opacity: a }, { opacity: b }], { duration: 160, fill: b ? 'none' : 'forwards' }).finished)).then(() => true);

  const s = {
    dlg,
    get terbuka() { return buka; },
    buka(warisan) {
      if (buka) { if (menutup) { menutup = false; g.ke(0); } return; }
      buka = true; menutup = false; jeda(1);
      asal = document.activeElement; ukur();
      kunci = warisan || tahanKembali(() => s.tutup());
      if (warisan) warisan.tutup = () => s.tutup();
      if (diam()) { g.set(0); pudar(0, 1); } else { g.set(T); g.ke(0, { v: 0, response: .36 }); }
      if (!dlg.hasAttribute('tabindex')) dlg.tabIndex = -1;
      dlg.focus({ preventScroll: true });
    },
    tutup(v = g.laju) {
      if (!buka || menutup) return;
      menutup = true; ukur();
      (diam() ? pudar(1, 0) : g.ke(T, { v, response: .28 })).then(ok => { if (ok && menutup) selesai(); });
    },
    /* menutup karena pindah halaman: entri riwayat milik panel diganti alamat tujuan */
    pindah(href) { const k = kunci; kunci = null; k?.lepas(false); s.tutup(); location.replace(href); },
    /* isi panel dibuang langsung oleh kode lain */
    hilang(wariskan) {
      if (!buka) return null;
      buka = menutup = false; jeda(-1); const k = kunci; kunci = null;
      if (wariskan) return k; k?.lepas(); return null;
    }
  };
  function selesai() {
    buka = menutup = false; jeda(-1); const k = kunci; kunci = null; k?.lepas();
    buang(); dlg.style.willChange = '';
    [dlg, belakang].forEach(el => el.getAnimations?.().forEach(a => a.cancel()));
    if (asal?.isConnected) asal.focus?.({ preventScroll: true });
  }

  /* fokus keyboard tidak keluar dari panel */
  dlg.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...dlg.querySelectorAll('button,a[href],input,textarea,select,[tabindex="0"]')].filter(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length);
    if (!f.length) return;
    const a = f[0], z = f.at(-1), kini = document.activeElement;
    if (e.shiftKey && (kini === a || kini === dlg)) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && kini === z) { e.preventDefault(); a.focus(); }
  });

  /* ---- tarik ---- */
  let mulai = null, tarik = false, jejak = [], tahan = false;
  const p = e => X ? e.clientX : e.clientY;
  const pegang = e => {
    tarik = true; menutup = false; ukur(); g.henti(); dlg.style.willChange = 'transform';
    mulai.offset = p(e) - g.posisi; jejak = [];
    try { dlg.setPointerCapture(e.pointerId); } catch (_) {}
  };
  dlg.addEventListener('pointerdown', e => {
    if (e.button || !e.isPrimary || !buka) return;
    if (!X && (tengah() || !e.target.closest(KEPALA) || e.target.closest(TOMBOL))) return;
    mulai = { x: e.clientX, y: e.clientY, id: e.pointerId }; tahan = false;
    if (!X) pegang(e);
  });
  dlg.addEventListener('pointermove', e => {
    if (!mulai || e.pointerId !== mulai.id) return;
    if (!tarik) {                                    // panel samping: tunggu sampai jelas arahnya mendatar
      const dx = Math.abs(e.clientX - mulai.x), dy = Math.abs(e.clientY - mulai.y);
      if (dy > 10 && dy > dx) { mulai = null; return; }
      if (dx < 8) return; pegang(e); tahan = true;
    }
    const v = p(e) - mulai.offset;
    jejak.push([e.timeStamp, v]); if (jejak.length > 8) jejak.shift();
    g.set(v < 0 ? -karet(-v, T) : v);
  });
  const lepas = e => {
    if (!mulai || e.pointerId !== mulai.id) return;
    mulai = null; if (!tarik) return; tarik = false;
    const j = jejak.filter(a => e.timeStamp - a[0] < 90), a = j[0], b = j.at(-1);
    const v = j.length > 1 && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * 1000 : 0;
    if (e.type === 'pointerup' && v > -60 && g.posisi + proyeksi(v) > T / 2) s.tutup(v);
    else g.ke(0, { v, damping: Math.abs(v) > 200 ? .82 : 1, response: .32 }).then(ok => { if (ok) dlg.style.willChange = ''; });
  };
  dlg.addEventListener('pointerup', lepas); dlg.addEventListener('pointercancel', lepas);
  dlg.addEventListener('click', e => { if (tahan) { tahan = false; e.preventDefault(); e.stopPropagation(); } }, true);
  return s;
}
