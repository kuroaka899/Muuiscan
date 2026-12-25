// Riwayat ID yang pernah dicek (disimpan di browser, aman kalau storage diblokir)
const KEY = 'muuiscan.history', MAX = 8;
const baca = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a : []; } catch (_) { return []; } };
const tulis = a => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (_) {} };

export const semua = baca;
export function simpan(u, z, n) {
  tulis([{ u, z, n: n || '', t: Date.now() }, ...baca().filter(x => !(x.u === u && x.z === z))].slice(0, MAX));
}
export const hapus = (u, z) => tulis(baca().filter(x => !(x.u === u && x.z === z)));
export const kosongkan = () => tulis([]);
