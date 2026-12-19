// Data tambahan untuk gambar ringkasan: WR per mode, WR rank, MVP menang/kalah (tanpa DOM)
import { obj } from './utils.js';

const snake = s => String(s).replace(/([a-z])([A-Z])/g, '$1_$2');
const MODE = /classic|rank|brawl|custom|casual|normal|draft|arcade|chess|mythic|epic|legend|honou?r|glory|total|overall|semua|squad|solo|duo|tournament|turnamen|season|musim|matchmaking|1v1|5v5|vs.?ai/i;
const UMUM = /^(data|stats?|statistics?|result|results|items?|list|records?|modes?|game_?modes?|mode_?stats?|match_?stats?|profile|info|details?|lookup|summary|extra|current|history|\d*)$/i;
const SKIP = /hero|skin|streak|high|max|best|top|avg|average|kda|mvp/i;

const num = v => typeof v === 'number' && Number.isFinite(v) ? v : (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v) ? +v : null);
export const persen = v => {
  const pakaiTanda = typeof v === 'string' && /%/.test(v);
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v.replace(',', '.')) : NaN;
  if (!Number.isFinite(n) || n < 0) return null;
  const r = !pakaiTanda && n > 0 && n < 1 ? n * 100 : n;   // 0.55 dianggap 55%
  return r <= 100 ? r : null;
};
export const fmtPersen = n => (Math.round(n * 100) / 100).toLocaleString('id-ID') + '%';
const rapi = t => String(t).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
const kunci = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^ranked$/, 'rank');
const punyaHero = o => Object.keys(o).some(k => /^(main_?)?(hero_?id|hid)$/i.test(k));

/* satu objek berisi win rate (atau win + match) dengan nama mode */
function entri(o, key) {
  const ks = Object.keys(o);
  const rk = ks.find(k => /^(win_?rate|winrate|wr|win_?(percent|percentage|ratio))$/i.test(snake(k)) && persen(o[k]) != null);
  const wk = ks.find(k => /^(win|wins|win_?count|total_?wins?)$/i.test(snake(k)) && num(o[k]) != null);
  const mk = ks.find(k => /^(match|matches|total|total_?match(es)?|match_?count|games?|total_?games?)$/i.test(snake(k)) && num(o[k]) != null);
  let rate = rk ? persen(o[rk]) : null;
  if (rate == null && wk && mk && num(o[mk]) > 0 && num(o[wk]) <= num(o[mk])) rate = num(o[wk]) / num(o[mk]) * 100;
  if (rate == null) return null;
  const mkey = ks.find(k => /^(mode|mode_?name|game_?mode|match_?type|type_?name)$/i.test(snake(k)) && typeof o[k] === 'string' && o[k].trim() && !/^\d+$/.test(o[k].trim()));
  let label = mkey ? o[mkey] : (key && !UMUM.test(snake(key)) && MODE.test(key) ? key : '');
  if (!label) { const nk = ks.find(k => /^(name|title|type)$/i.test(k) && typeof o[k] === 'string' && MODE.test(o[k])); if (nk) label = o[nk]; }
  if (!label || SKIP.test(label)) return null;
  return { label: rapi(label), rate, used: [rk, wk, mk].filter(Boolean) };
}
function jelajah(o, key, p, d, out) {
  if (!obj(o) || d > 7) return;
  if (Array.isArray(o)) { o.forEach((x, i) => jelajah(x, '', p + '.' + i, d + 1, out)); return; }
  if (!punyaHero(o)) { const e = entri(o, key); if (e) out.push({ ...e, p }); }
  for (const [k, v] of Object.entries(o)) jelajah(v, k, p ? p + '.' + k : k, d + 1, out);
}

/* L = data akun, all = hasil rata(L), pakai = Set path yang sudah dipakai */
export function winRateMode(L, all, pakai) {
  const out = [];
  jelajah(L, '', '', 0, out);
  out.forEach(e => e.used.forEach(k => pakai.add(e.p ? e.p + '.' + k : k)));
  for (const e of all) {                                   // bentuk datar: classic_win_rate, win_rate_ranked, dst
    if (pakai.has(e.p)) continue;
    const last = snake(e.p.split('.').pop());
    const m = last.match(/^(.+?)_?(?:win_?rate|winrate|wr)$/i) || last.match(/^(?:win_?rate|winrate|wr)_?(.+)$/i);
    if (!m) continue;
    const lb = m[1].replace(/[_-]+/g, ' ').trim(), r = persen(e.v);
    if (r == null || !lb || !MODE.test(lb) || SKIP.test(lb)) continue;
    out.push({ label: rapi(lb), rate: r, p: e.p }); pakai.add(e.p);
  }
  const seen = new Map();
  for (const e of out) { const k = kunci(e.label); if (!seen.has(k)) seen.set(k, e); }
  const hasil = [...seen.values()].map(e => ({ ...e, label: /^(total|overall|semua|all)\b/i.test(e.label) ? 'Semua Mode' : /^rank(ed)?$/i.test(e.label) ? 'Ranked' : e.label }));
  const rn = hasil.find(e => e.label === 'Ranked') || hasil.find(e => /rank|season|musim|mythic|glory|epic|legend|honou?r/i.test(e.label));
  hasil.sort((a, b) => (b.label === 'Semua Mode') - (a.label === 'Semua Mode'));
  return { modes: hasil.slice(0, 8).map(e => ({ label: e.label, v: fmtPersen(e.rate) })), rankNow: rn ? fmtPersen(rn.rate) : null };
}

/* total MVP, MVP saat menang, MVP saat kalah */
export function mvpData(all, pakai) {
  const MENANG = /win|won|menang|victory|gold/i, KALAH = /lose|lost|loss|kalah|defeat|silver/i;
  const c = all.filter(e => !pakai.has(e.p) && /mvp/i.test(e.p) && num(e.v) != null && !/rate|percent|persen|ratio/i.test(e.p));
  const ekor = e => snake(e.p.split('.').slice(-2).join('.'));
  const pilih = f => c.filter(f).sort((a, b) => a.p.split('.').length - b.p.split('.').length)[0];
  const w = pilih(e => MENANG.test(ekor(e)) && !KALAH.test(ekor(e)));
  const l = pilih(e => KALAH.test(ekor(e)) && !MENANG.test(ekor(e)));
  const t = pilih(e => e !== w && e !== l && !MENANG.test(ekor(e)) && !KALAH.test(ekor(e)));
  [w, l, t].forEach(e => e && pakai.add(e.p));
  const f = n => n.toLocaleString('id-ID'), out = [];
  const total = t ? num(t.v) : (w && l ? num(w.v) + num(l.v) : null);
  if (total != null) out.push({ label: 'Total MVP', v: f(total) });
  if (w) out.push({ label: 'MVP Menang', v: f(num(w.v)) });
  if (l) out.push({ label: 'MVP Kalah', v: f(num(l.v)) });
  return out;
}
