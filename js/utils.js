// Helper kecil yang dipakai di semua modul
export const BASE = 'https://tools.raramarket.xyz/';
export const $ = id => document.getElementById(id);
export const el = (tag, cls, txt) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
};
export const obj = v => v && typeof v === 'object';
export const nama = k => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ');
export const bersih = s => String(s).replace(/[✦✧]\s*/g, '');
export const angka = v => String(v).replace(/\D/g, '');
export const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

export const isImg = (k, v) => typeof v === 'string' &&
  (/\.(png|jpe?g|webp|gif|svg)(\?\S*)?$/i.test(v) || /^https:.*/.test(v) && /image|img|icon|avatar|head|photo/i.test(k));

const IKON = [];
export const ikon = k => String(k).slice(0,2).toUpperCase();

export function nilai(k, v) {
  if (typeof v === 'boolean') return v ? 'Ya' : 'Tidak';
  if (typeof v === 'number') {
    if (/time|login|date|last/i.test(k) && v > 1e9)
      return new Date(v < 1e12 ? v * 1000 : v).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB';
    if (/win_?rate|winrate/i.test(k) && v <= 100) return v.toLocaleString('id-ID') + '%';
    return /id$|zone|type/i.test(k) ? String(v) : v.toLocaleString('id-ID');
  }
  return bersih(v);
}

let tt;
export function toast(pesan) {
  const t = $('toast');
  t.textContent = pesan;
  t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2300);
}
