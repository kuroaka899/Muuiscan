// Menggambar hasil: kartu profil, sorotan, tab, tile statistik, kartu match/hero
import { BASE, $, el, obj, nama, bersih, isImg, ikon, nilai, toast, reduced } from './utils.js';
import { simpanGambar, tautan } from './share.js';
import { winRateMode, mvpData, persen, fmtPersen } from './stat.js';

let HERO = {};

/* ---------- pemetaan hero (nama + gambar) ---------- */
const hid = o => Object.entries(o).find(([k]) => /^(main_?)?(hero_?id|hid)$/i.test(k))?.[1];
const cocok = o => HERO[hid(o)] ||
  Object.values(HERO).find(h => h.n && [o.name, o.hero, o.heroName, o.hero_name].some(x => String(x).toLowerCase() === h.n.toLowerCase())) || {};
const foto = o => { const p = Object.entries(o).find(([k, v]) => isImg(k, v)); return { p, u: cocok(o).g || p?.[1], c: p?.[1] }; };

function dalam(o, re, d = 0) {
  if (!obj(o) || d > 4) return;
  for (const [k, v] of Object.entries(o)) if (re.test(k) && typeof v === 'string' && v) return v;
  for (const v of Object.values(o)) { const h = dalam(v, re, d + 1); if (h) return h; }
}
function peta(v, d = 0) {
  if (!obj(v) || d > 6) return;
  const id = hid(v) ?? v.id;
  if (id != null) {
    const n = dalam(v, /^(hero_?)?name$/i), g = dalam(v, /^(head|image|icon|avatar|img|hero_?image)$/i), h = HERO[id] || {};
    if (n || g) HERO[id] = { n: h.n || n, g: h.g || g };
  }
  for (const x of Object.values(v)) peta(x, d + 1);
}
function gambar(src) {
  const u = new URL(src, BASE), i = el('img');
  if (u.protocol !== 'https:') return i;
  i.referrerPolicy = 'no-referrer'; i.loading = 'lazy'; i.alt = '';
  i.onerror = () => i.remove(); i.src = u.href;
  return i;
}

/* ---------- angka naik pelan saat terlihat ---------- */
const IO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  IO.unobserve(e.target);
  const b = e.target, [k, v] = b._c, dec = (String(v).split('.')[1] || '').length, t0 = performance.now();
  const f = t => {
    const p = Math.min(1, (t - t0) / 1000), q = 1 - Math.pow(1 - p, 4);
    b.textContent = p < 1 ? nilai(k, +(v * q).toFixed(dec)) : nilai(k, v);
    if (p < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}), { threshold: .2 });
function hitung(b, k, v) {
  if (typeof v !== 'number' || !Number.isFinite(v) || /id$|zone|type|time|login|date|last/i.test(k) || reduced()) return;
  b.textContent = nilai(k, 0); b._c = [k, v]; IO.observe(b);
}

/* ---------- tile & isi generik ---------- */
function tile(k, v) {
  const s = nilai(k, v), t = el('div', 'tile' + (s.length > 26 ? ' wide' : '')), sm = el('small'), b = el('b', '', s);
  sm.append(el('i', '', ikon(k)), document.createTextNode(nama(k)));
  t.append(sm, b); hitung(b, k, v);
  return t;
}
function isi(box, data, d = 0) {
  if (d > 6) return;
  if (Array.isArray(data)) return daftar(box, data, d);
  const g = el('div', 'grid'), sub = [];
  for (const [k, v] of Object.entries(data)) {
    if (v === null || v === '' || /^(success|ok|status|message)$/i.test(k)) continue;
    if (obj(v)) sub.push([k, v]);
    else if (isImg(k, v)) box.append(gambar(v));
    else g.append(tile(k, v));
  }
  if (g.children.length) box.append(g);
  for (const [k, v] of sub) { box.append(el('h3', '', nama(k))); isi(box, v, d + 1); }
}

/* ---------- kartu match / hero ---------- */
function kartu(o, n, d, arr) {
  const c = el('div', 'item');
  if (!obj(o)) { c.textContent = o; return c; }
  const h = cocok(o), f = foto(o), judul = bersih(o.name || o.heroName || o.hero_name || h.n || o.mode || o.modeName || o.title || '#' + n);
  const w = +(o.win ?? o.wins), m = +(o.match ?? o.matches ?? o.total);
  const rate = m > 0 && w >= 0 && w <= m ? w / m * 100 : null, pct = rate == null ? '' : rate.toFixed(1) + '%';
  const top = el('div', 'top');
  if (f.u) {
    const t = el('div', 'thumb'); t.dataset.i = judul.trim().charAt(0);
    const i = gambar(f.u); i.className = 'foto';
    if (f.c && f.c !== f.u) i.onerror = () => { i.onerror = () => i.remove(); i.src = new URL(f.c, BASE).href; };
    t.append(i); top.append(t);
  }
  top.append(el('h3', '', judul));
  if (pct) top.append(el('span', 'big', pct));
  c.append(top);
  if (rate != null) { const bar = el('div', 'bar'), i = el('i'); bar.append(i); c.append(bar); setTimeout(() => i.style.transform = 'scaleX(' + Math.min(100, rate) / 100 + ')', 120); }
  const r = String(o.result ?? o.hasil ?? o.isWin ?? o.is_win ?? (typeof o.win === 'boolean' ? o.win : '')), menang = /win|true|menang|^1$/i.test(r);
  if (r) c.append(el('span', 'pill ' + (menang ? 'win' : 'lose'), (menang ? '✔ ' : '✖ ') + (menang ? 'Win' : 'Lose')));
  if (arr) c.append(el('span', 'chip', '#' + n + (o.mode ? ' · ' + bersih(o.mode) : '')));
  const rest = { ...o };
  if (f.p) delete rest[f.p[0]];
  for (const k of Object.keys(rest))
    if (/^(no|hasil|result|is_?win|name|hero_?name|title)$/i.test(k) || (/^win$/i.test(k) && typeof rest[k] === 'boolean') || (/^mode$/i.test(k) && o.mode)) delete rest[k];
  isi(c, rest, d + 1);
  return c;
}
function daftar(box, a, d) {
  if (!a.length) { box.append(el('p', '', 'Belum ada data.')); return; }
  const list = el('div', 'list'), more = el('button', '', 'Tampilkan lebih banyak');
  let max = 8, q = '';
  const draw = () => {
    const f = a.map((o, i) => [o, i]).filter(([o]) => !q || (JSON.stringify(o) + (obj(o) && cocok(o).n || '')).toLowerCase().includes(q));
    list.replaceChildren(...f.slice(0, max).map(([o, i]) => kartu(o, i + 1, d, a)));
    more.hidden = f.length <= max;
  };
  if (a.length > 8) {
    const s = el('input'); s.placeholder = 'Cari di ' + a.length + ' data…';
    s.oninput = () => { q = s.value.toLowerCase(); draw(); };
    box.append(s);
  }
  more.type = 'button'; more.onclick = () => { max += 12; draw(); };
  box.append(list, more); draw();
}

/* ---------- sorotan (rank, level, win rate, dst) ---------- */
const PICK = [
  [/^(current_?)?(rank|tier)/i, 'Rank'], [/^(level|lv)$/i, 'Level'], [/win_?rate/i, 'Win Rate'],
  [/total_?match|^matches?$/i, 'Total Match'], [/skin/i, 'Skin'], [/hero/i, 'Hero']
];
function datar(o, d = 0, out = []) {
  if (!obj(o) || Array.isArray(o) || d > 2) return out;
  for (const [k, v] of Object.entries(o)) obj(v) ? datar(v, d + 1, out) : v !== null && v !== '' && out.push([k, v]);
  return out;
}
export function sorotan(L, max = 4) {
  const all = datar(L), pakai = new Set(), hasil = [];
  for (const [re, label] of PICK) {
    const e = all.find(([k, v]) => re.test(k) && !pakai.has(k) && typeof v !== 'boolean');
    if (e) { pakai.add(e[0]); hasil.push({ k: e[0], v: e[1], label }); }
    if (hasil.length >= max) break;
  }
  return hasil;
}
function ringPie(rate) {
  const NS = 'http://www.w3.org/2000/svg', box = el('div', 'pie'), svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 60 60');
  const mk = (cls, r) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('class', cls); c.setAttribute('cx', 30); c.setAttribute('cy', 30); c.setAttribute('r', r); return c; };
  const bg = mk('bg', 25), fg = mk('ringfg', 25), len = 2 * Math.PI * 25;
  fg.style.strokeDasharray = len; fg.style.strokeDashoffset = len;
  svg.append(bg, fg); box.append(svg, el('span', '', Math.round(rate) + '%'));
  setTimeout(() => fg.style.strokeDashoffset = len * (1 - Math.min(100, rate) / 100), 200);
  return box;
}
function kartuSorot(list) {
  const wrap = el('div', 'hls');
  for (const s of list) {
    const c = el('div', 'hl'), box = el('div'), b = el('b', '', nilai(s.k, s.v));
    box.append(el('small', '', s.label), b); hitung(b, s.k, s.v);
    if (/win_?rate/i.test(s.k) && typeof s.v === 'number' && s.v <= 100) c.append(ringPie(s.v));
    c.append(box); wrap.append(c);
  }
  return wrap;
}


/* ---------- Extra: hero + nama skin ---------- */
const EXTRA = {};
const dataHero = o => Number.isFinite(+(o.match ?? o.matches ?? o.total ?? o.total_match ?? o.totalMatch ?? o.match_count)) || !!skinNama(o);
const heroLike = o => obj(o) && !Array.isArray(o) && hid(o) != null;
function kumpul(v, jalur, out, d = 0) {
  if (!obj(v) || d > 6) return;
  if (Array.isArray(v)) {
    const h = v.filter(heroLike);
    if (h.length) return h.forEach(o => out.push({ o, jalur }));
    return v.forEach(x => kumpul(x, jalur, out, d + 1));
  }
  const vs = Object.values(v);
  if (vs.length && vs.every(heroLike)) return vs.forEach(o => out.push({ o, jalur }));
  for (const [k, x] of Object.entries(v)) kumpul(x, k, out, d + 1);
}
const NAMA_SKIN = /^(skin_?)?(name|title)$/i;
function skinNama(o) {
  for (const [k, v] of Object.entries(o)) {
    if (!/skin/i.test(k) || /(id|image|img|icon|url|count|total)$/i.test(k)) continue;
    if (typeof v === 'string') { if (v && !/^\d+$/.test(v) && !/^https?:/.test(v)) return bersih(v); continue; }
    if (Array.isArray(v) && v.length) { const a = v[0], t = typeof a === 'string' ? a : dalam(a, NAMA_SKIN); if (t) return bersih(t); }
    else if (obj(v)) { const t = dalam(v, NAMA_SKIN); if (t) return bersih(t); }
  }
}
function peran(o) {
  const v = Object.entries(o).find(([k]) => /^(hero_?)?(role|class|job|position)(_?name)?$/i.test(k))?.[1];
  const t = Array.isArray(v) ? v.map(x => obj(x) ? x.name : x).filter(Boolean).join(' / ') : obj(v) ? (v.name || '') : v ? String(v) : '';
  return /^\d*$/.test(t) ? '' : bersih(t);
}
const RE_TAG = /(rarity|tier|grade|quality|label|tag|badge|category|collector|skin_?type|type_?name)/i;
function tagSkin(o, skin, role) {
  const set = new Set();
  const add = v => {
    if (typeof v === 'string') { if (v && !/^\d+$/.test(v) && !/^https?:/.test(v) && v !== skin && v !== role) set.add(bersih(v)); }
    else if (Array.isArray(v)) v.forEach(x => add(obj(x) ? x.name : x));
  };
  const scan = ob => { for (const [k, v] of Object.entries(ob)) if (RE_TAG.test(k) && !/hero|role/i.test(k)) add(v); };
  scan(o);
  for (const [k, v] of Object.entries(o)) if (/skin/i.test(k)) { const x = Array.isArray(v) ? v[0] : v; if (obj(x)) scan(x); }
  return [...set].slice(0, 4);
}
const favOn = v => v === true || v === 1 || /^(1|true|ya)$/i.test(String(v));
function ekstra(L, key) {
  const out = [];
  kumpul(key ? L[key] : L, key || '', out);
  let items = key ? out : out.filter(x => dataHero(x.o));
  if (!key) { const ds = items.filter(x => skinNama(x.o)); if (ds.length) items = ds; }
  const seen = new Set();
  items = items.filter(x => { const k = hid(x.o) + '|' + (skinNama(x.o) || ''); return seen.has(k) ? false : seen.add(k); });
  return { items, sisa: key ? L[key] : null };
}
function tileX(label, ic, k, v) {
  const t = el('div', 'tile'), sm = el('small'), b = el('b', nilai(k, v));
  sm.append(el('i', '', ic), document.createTextNode(label)); t.append(sm, b); hitung(b, k, v);
  return t;
}
function kartuHero(x, n, adaFav) {
  const o = x.o, h = cocok(o), f = foto(o);
  const nm = bersih(o.name || o.heroName || o.hero_name || h.n || 'Hero #' + (hid(o) ?? n));
  const role = peran(o), skin = skinNama(o), tags = tagSkin(o, skin, role);
  const w = +(o.win ?? o.wins ?? o.win_count), m = +(o.match ?? o.matches ?? o.total ?? o.total_match ?? o.totalMatch ?? o.match_count);
  let rate = m > 0 && w >= 0 && w <= m ? w / m * 100 : null;
  if (rate == null) { const r = +Object.entries(o).find(([k]) => /win_?rate/i.test(k))?.[1]; if (Number.isFinite(r)) rate = r <= 1 ? r * 100 : r; }
  const fl = Object.entries(o).filter(([k]) => /fav/i.test(k));
  const fav = fl.length ? fl.some(([, v]) => favOn(v)) : (/fav/i.test(x.jalur) || !adaFav);

  const c = el('div', 'hcard'), row = el('div', 'hrow'), pic = el('div', 'hpic'), info = el('div', 'hinfo');
  pic.dataset.i = nm.trim().charAt(0);
  if (f.u) { const i = gambar(f.u); if (f.c && f.c !== f.u) i.onerror = () => { i.onerror = () => i.remove(); i.src = new URL(f.c, BASE).href; }; pic.append(i); }
  info.append(el('div', 'hname', nm)); if (role) info.append(el('div', 'hrole', role));
  row.append(pic, info); c.append(row);
  if (fav) c.append(el('button', 'fav', '☆ Favorit'));
  if (skin) { const sk = el('div', 'skin'); sk.append(el('b', '', '✦ ' + skin)); tags.forEach(t => sk.append(el('span', 'chip', t))); c.append(sk); }
  if (rate != null) c.append(el('div', 'hrate', rate.toFixed(1) + '%'));
  const g = el('div', 'grid'), id = hid(o) ?? o.id;
  g.append(tileX('No', 'NO', 'no', +(o.no ?? o.number ?? o.index ?? n)));
  if (id != null) g.append(tileX('Hero Id', 'ID', 'hero_id', id));
  if (Number.isFinite(m)) g.append(tileX('Match', 'MT', 'match', m));
  if (Number.isFinite(w)) g.append(tileX('Win', 'WN', 'win', w));
  c.append(g);
  return c;
}
function isiExtra(sec, ek) {
  const a = ek.items;
  if (!a.length) { if (obj(ek.sisa)) isi(sec, ek.sisa); else sec.append(el('p', '', 'Belum ada data.')); return; }
  const adaFav = a.some(x => Object.keys(x.o).some(k => /fav/i.test(k)));
  const list = el('div', 'list'), more = el('button', '', 'Tampilkan lebih banyak');
  let max = 8, q = '';
  const draw = () => {
    const f = a.map((x, i) => [x, i]).filter(([x]) => !q || (JSON.stringify(x.o) + (cocok(x.o).n || '')).toLowerCase().includes(q));
    list.replaceChildren(...f.slice(0, max).map(([x, i]) => kartuHero(x, i + 1, adaFav)));
    more.hidden = f.length <= max;
  };
  if (a.length > 8) { const s = el('input'); s.placeholder = 'Cari hero atau skin di ' + a.length + ' data…'; s.oninput = () => { q = s.value.toLowerCase(); draw(); }; sec.append(s); }
  more.type = 'button'; more.onclick = () => { max += 12; draw(); };
  sec.append(list, more); draw();
  if (obj(ek.sisa) && !Array.isArray(ek.sisa)) {
    const sk = Object.fromEntries(Object.entries(ek.sisa).filter(([, v]) => !obj(v)));
    if (Object.keys(sk).length) isi(sec, sk);
  }
}



function statHero(o) {
  const w = +(o.win ?? o.wins ?? o.win_count), m = +(o.match ?? o.matches ?? o.total ?? o.total_match ?? o.totalMatch ?? o.match_count);
  let rate = m > 0 && w >= 0 && w <= m ? w / m * 100 : null;
  if (rate == null) { const r = +Object.entries(o).find(([k]) => /win_?rate/i.test(k))?.[1]; if (Number.isFinite(r)) rate = r <= 1 ? r * 100 : r; }
  return { w: Number.isFinite(w) ? w : null, m: Number.isFinite(m) ? m : null, rate };
}
function heroFav(L, maks = 6) {
  const key = Object.keys(L).find(k => /^extra$/i.test(k) && obj(L[k]));
  const a = ekstra(L, key).items;
  if (!a.length) return { judul: '', list: [] };
  const adaFav = a.some(x => Object.keys(x.o).some(k => /fav/i.test(k)));
  let pilih = adaFav ? a.filter(x => Object.entries(x.o).some(([k, v]) => /fav/i.test(k) && favOn(v))) : a.filter(x => /fav/i.test(x.jalur));
  let judul = 'Hero Favorit';
  if (!pilih.length && key) pilih = a;                    // daftar Extra = hero favorit (seperti di tab Extra)
  if (!pilih.length) {
    judul = 'Hero Andalan';
    pilih = a.slice().sort((p, q) => (statHero(q.o).m || 0) - (statHero(p.o).m || 0));
  }
  const list = pilih.slice(0, maks).map(x => {
    const o = x.o, h = cocok(o), f = foto(o), st = statHero(o), u = f.u || f.c;
    return {
      nama: bersih(o.name || o.heroName || o.hero_name || h.n || 'Hero #' + (hid(o) ?? '?')),
      role: peran(o), skin: skinNama(o) || '', rate: st.rate, match: st.m, win: st.w,
      img: u ? new URL(u, BASE).href : ''
    };
  });
  return { judul, list };
}

/* ---------- ringkasan lengkap untuk "Simpan gambar" ---------- */
const judul = t => String(t).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/\b\w/g, c => c.toUpperCase());
function rata(o, pre = '', d = 0, out = []) {
  if (!obj(o) || d > 4) return out;
  if (Array.isArray(o)) {
    if (/skin|tier|rarity/i.test(pre) && o.length && o.length <= 24 && o.every(x => obj(x) && !Array.isArray(x) && Object.keys(x).length <= 5))
      for (const x of o) {
        const n = Object.entries(x).find(([k, v]) => /^(name|tier|rarity|type|label|title|grade)$/i.test(k) && typeof v === 'string')?.[1];
        const c = Object.entries(x).find(([k, v]) => /^(count|total|num|number|amount|value|jumlah|qty)$/i.test(k) && typeof v === 'number')?.[1];
        if (n && c != null) out.push({ p: pre + '.' + n, k: n, v: c });
      }
    return out;
  }
  for (const [k, v] of Object.entries(o)) {
    const p = pre ? pre + '.' + k : k;
    if (Array.isArray(v)) rata(v, p, d + 1, out);
    else if (obj(v)) rata(v, p, d + 1, out);
    else if (v !== null && v !== '' && typeof v !== 'boolean' && !isImg(k, v)) out.push({ p, k, v: typeof v === 'string' && /^(0|[1-9]\d{0,14})(\.\d+)?$/.test(v) ? +v : v });
  }
  return out;
}
const TGL = /create|regist|join|login|last|time|date|online/i;
const fmt = e => typeof e.v === 'number' && e.v > 1e9 && e.v < 4e12 && TGL.test(e.p) ? nilai('time', e.v) : nilai(e.k, e.v);
const label = (p, semua) => {
  const seg = p.split('.'), t = judul(seg.slice(-2).join(' ')).replace(/\s(Name|Title|Text)$/i, '').replace(/\b(\w+) \1\b/gi, '$1');
  return semua.filter(x => x === t).length > 1 ? judul(p) : t;
};

function roleAndalan(L) {
  const all = rata(L);
  const ex = all.find(e => typeof e.v === 'string' && /(main|fav|favorite|favourite|best|top|most|andalan)[a-z_.]*(role|lane|position)|(role|lane|position)[a-z_.]*(main|fav|favorite|favourite|best|top|most|andalan)/i.test(e.p));
  if (ex) return bersih(ex.v);
  const out = []; kumpul(L, '', out);
  const rows = out.map(({ o }) => ({
    r: Object.entries(o).find(([k, v]) => /^(lane|position|jalur)(_?name)?$/i.test(k) && typeof v === 'string' && v)?.[1] || peran(o),
    m: statHero(o).m
  })).filter(x => x.r);
  const adaStat = rows.some(x => x.m > 0), sum = {};
  for (const x of rows) { if (adaStat && !(x.m > 0)) continue; sum[x.r] = (sum[x.r] || 0) + (x.m > 0 ? x.m : 1); }
  const top = Object.entries(sum).sort((a, b) => b[1] - a[1])[0];
  return top ? bersih(top[0]) : '';
}

export function ringkasan(L, dm) {
  const all = rata(L), dd = dm ? rata(buka(dm), 'diamond') : [], pakai = new Set();
  const dalamnya = e => e.p.split('.').length;
  const cari = (arr, re, ex, tipe) => arr.filter(e => !pakai.has(e.p) && re.test(e.p) && !(ex && ex.test(e.p)) && (!tipe || typeof e.v === tipe))
    .sort((a, b) => dalamnya(a) - dalamnya(b));
  const satu = (arr, re, ex, tipe) => { const e = cari(arr, re, ex, tipe)[0]; if (e) pakai.add(e.p); return e; };
  const G = { profil: [], rank: [], stat: [], koleksi: [], tier: [], nilai: [], mvp: [], wrRank: [], wrMode: [] };
  const taruh = (g, lb, e, f) => { if (e) g.push({ label: lb, v: (f || fmt)(e) }); };
  const mvp = mvpData(all, pakai), wm = winRateMode(L, all, pakai);   // dulu, sebelum pencarian umum mengambil jalurnya

  taruh(G.profil, 'Level', satu(all, /(^|\.)(level|lv)$/i, null, 'number'));
  taruh(G.profil, 'Negara', satu(all, /(^|\.)(country|nation|negara|region)(_?(name|code))?$/i, null, 'string'), e => {
    const v = String(e.v).trim();
    try { if (/^[A-Za-z]{2}$/.test(v)) { const n = new Intl.DisplayNames(['id'], { type: 'region' }).of(v.toUpperCase()); if (n && n !== v.toUpperCase()) return n + ' (' + v.toUpperCase() + ')'; } } catch (_) {}
    return bersih(v);
  });
  taruh(G.profil, 'Lokasi', satu(all, /(^|\.)(location|lokasi|city|kota|province|provinsi|area|server)(_?name)?$/i, null, 'string'));
  taruh(G.profil, 'Login Terakhir', satu(all, /last_?(login|online|active|seen)|login_?(time|at|date)|login/i, /count|total|days?$/i));
  taruh(G.profil, 'Akun Dibuat', satu(all, /(create|regist|join|signup)/i, /id$|count|total/i));

  const TINGGI = /high|max|best|peak|top|tertinggi|history|hist|record|career|all_?time/i;
  const urut = e => TINGGI.test(e.p) ? 1 : /current|now|present/i.test(e.p) ? 0 : 2;
  const rkAll = cari(all, /rank|tier/i, /skin|hero|match|win|id$|_id|season_?id|count|total/i);
  const ekorP = e => e.p.split('.').pop().replace(/([a-z])([A-Z])/g, '$1_$2'), indukP = e => e.p.slice(0, e.p.length - e.p.split('.').pop().length);
  const bin = e => typeof e.v === 'number' && /^(rank_?)?(stars?|bintang)$/i.test(ekorP(e));
  const bintangs = rkAll.filter(bin), gabung = new Set();
  const rkG = rkAll.map(e => {                              // nama rank + bintangnya (kalau satu induk dan tidak ambigu)
    if (typeof e.v !== 'string' || !indukP(e)) return e;
    const sb = bintangs.filter(b => indukP(b) === indukP(e));
    if (sb.length !== 1) return e;
    gabung.add(sb[0].p); return { ...e, v: e.v + ' ★' + sb[0].v };
  }).filter(e => !gabung.has(e.p));
  const rk = rkG.sort((a, b) => urut(a) - urut(b)).slice(0, 6);   // urut dulu baru dipotong, supaya rank tertinggi tidak terbuang
  rk.forEach(e => pakai.add(e.p));
  const adaTinggi = rk.some(e => urut(e) === 1), adaNow = rk.some(e => urut(e) === 0), dipakai = new Set();
  rk.forEach(e => {
    let lb = urut(e) === 1 ? 'Rank Tertinggi' : urut(e) === 0 ? 'Rank Saat Ini' : label(e.p, []);
    if (urut(e) === 2 && adaTinggi && !adaNow && /^(rank|tier|rank_?name|tier_?name|rank_?level)$/i.test(ekorP(e))) lb = 'Rank Saat Ini';
    if (dipakai.has(lb)) lb = label(e.p, []);
    dipakai.add(lb); G.rank.push({ label: lb, v: fmt(e) });
  });

  const wrE = satu(all, /win_?rate/i), meta = { wr: wrE ? persen(wrE.v) : null, skin: null, diamond: null, rupiah: null };
  taruh(G.stat, 'Win Rate', wrE, e => persen(e.v) != null ? fmtPersen(persen(e.v)) : fmt(e));
  taruh(G.stat, 'Total Match', satu(all, /total_?match|(^|\.)matches?$|match_?(count|total)/i, /win|rank/i));
  taruh(G.stat, 'KDA', satu(all, /(^|\.)kda$/i));
  taruh(G.stat, 'MVP', satu(all, /(^|\.)(total_?)?mvp/i));
  G.mvp = mvp;
  G.wrRank = wm.rankNow ? [{ label: 'WR Rank Saat Ini', v: wm.rankNow }] : [];
  G.wrMode = wm.modes.slice();
  const semua = G.stat.find(x => x.label === 'Win Rate');
  if (meta.wr == null && semua) { const n = parseFloat(String(semua.v).replace('%', '').replace(/\./g, '').replace(',', '.')); if (Number.isFinite(n)) meta.wr = n; }
  G.meta = meta;
  if (G.wrMode.length && semua && !G.wrMode.some(x => x.label === 'Semua Mode')) G.wrMode.unshift({ label: 'Semua Mode', v: semua.v });

  const TW = /legend|epic|elite|exquisite|supreme|grand|rare|collector|limited|special|starlight|basic|normal|mythic|honor|lightborn|zodiac|licensed|kof|m-?world/i;
  const skE = satu(all, /(^|\.)(total_?)?skins?(_?(count|total|num|owned))?$|skin_?(count|total|num|owned)$/i, null, 'number')
    || satu(all, /skin/i, TW, 'number');
  if (skE) meta.skin = skE.v;
  taruh(G.koleksi, 'Skin', skE);
  taruh(G.koleksi, 'Hero', satu(all, /(^|\.)(total_?)?heroes?(_?(count|total|num|owned))?$|hero_?(count|total|num|owned)$/i, null, 'number')
    || satu(all, /hero/i, /skin|win|match|id$/i, 'number'));

  let tr = cari(all, /skin/i, null, 'number').filter(e => e.p.includes('.') || TW.test(e.p)).slice(0, 12);
  if (!tr.length) tr = cari(all, /skin.*(tier|rarity|grade)|(tier|rarity|grade).*skin/i, null, 'string').slice(0, 6);
  tr.forEach(e => pakai.add(e.p));
  const lt = tr.map(e => label(e.p, []).replace(/^(Skins? )?(Tier )?/i, '') || label(e.p, []));
  tr.forEach((e, i) => G.tier.push({ label: lt[i], v: fmt(e) }));

  const pool = all.concat(dd).filter(e => !/double|ganda|bonus|first|status|promo|eligible|recharge|topup/i.test(e.p));
  const rp = e => typeof e.v === 'number' ? 'Rp ' + e.v.toLocaleString('id-ID') : /rp/i.test(e.v) ? String(e.v) : 'Rp ' + e.v;
  const RP = /rupiah|idr|(^|[._])rp([._]|$)|harga|price/i;
  const dmE = satu(pool, /diamond/i, RP, 'number'), rpE = satu(pool, RP);
  if (dmE) meta.diamond = dmE.v;
  if (rpE) meta.rupiah = typeof rpE.v === 'number' ? rpE.v : (+String(rpE.v).replace(/\D/g, '') || null);
  taruh(G.nilai, 'Estimasi Diamond', dmE);
  taruh(G.nilai, 'Estimasi Rupiah', rpE, rp);
  taruh(G.nilai, 'Estimasi Nilai', satu(pool, /estim|worth|value|nilai/i, /diamond|id$/i));
  const hf = heroFav(L, 3);
  if (hf.list.length) { G.hero = hf.list; G.heroJudul = hf.judul; }
  const ra = roleAndalan(L);
  if (ra) G.role = [{ label: 'Role Andalan', v: ra }];
  if (ra) meta.role = ra;
  return G;
}

/* ---------- halaman hasil ---------- */
const buka = x => { while (obj(x) && obj(x.data) && Object.keys(x).every(k => /^(data|success|ok|status|message|code)$/i.test(k))) x = x.data; return x; };
function cari(o) {
  if (!obj(o)) return;
  for (const [k, v] of Object.entries(o)) if (/^(nick_?name|user_?name|name|player_?name|role_?name)$/i.test(k) && typeof v === 'string' && v) return v;
  for (const v of Object.values(o)) { const h = cari(v); if (h) return h; }
}

export function tampil(d) {
  HERO = {}; peta(d.heroes);
  const L = buka(d.lookup), out = $('out'), nav = el('nav');
  const who = bersih(cari(L) || 'Akun ditemukan'), stats = sorotan(L, 6);
  const head = el('div', 'box who in'), ava = el('div', 'ava', who.trim().charAt(0) || 'M');
  const pf = Object.entries(L).find(([k, v]) => /^(avatar|head|icon|photo|profile_?(image|img|pic)|image|img)$/i.test(k) && typeof v === 'string')?.[1];
  if (pf && /^https:/.test(pf)) ava.append(gambar(pf));
  const idp = el('p'); idp.append(el('span', 'chip', 'ID ' + d.userId + ' (' + d.zoneId + ')'));
  head.append(ava, el('h2', '', who), idp);

  const acts = el('div', 'acts');
  const act = (t, f) => {
    const b = el('button', '', t); b.type = 'button';
    b.onclick = async () => { try { await f(); toast('Berhasil: ' + t.toLowerCase()); } catch (e) { toast('Gagal, coba lagi'); } };
    acts.append(b);
  };
  act('Salin ID', () => navigator.clipboard.writeText(d.userId + ' (' + d.zoneId + ')'));
  act('Salin data', () => navigator.clipboard.writeText(JSON.stringify(d.lookup, null, 2)));
  act('Salin tautan', () => navigator.clipboard.writeText(tautan(d.userId, d.zoneId)));
  act('Simpan gambar', () => simpanGambar({ nama: who, u: d.userId, z: d.zoneId, stats: stats.map(s => ({ label: s.label, v: nilai(s.k, s.v) })), data: ringkasan(L, d.diamond) }));
  head.append(acts);
  out.append(head);
  if (stats.length) { const h4 = kartuSorot(stats.slice(0, 4)); h4.classList.add('in'); out.append(h4); }
  out.append(nav);

  const profil = {}, bagian = [];
  const ekKey = Object.keys(L).find(k => /^extra$/i.test(k) && obj(L[k]));
  for (const [k, v] of Object.entries(L)) obj(v) ? (k !== ekKey && bagian.push([k, v])) : profil[k] = v;
  const adaProfil = Object.keys(profil).length > 0;
  if (adaProfil) bagian.unshift(['Profile', profil]);
  if (d.diamond) bagian.splice(adaProfil ? 1 : 0, 0, ['Diamond ganda', buka(d.diamond)]);
  const ek = ekstra(L, ekKey);
  if (ek.items.length || ekKey) bagian.push(['Extra', EXTRA, ek]);

  const panel = [];
  bagian.forEach(([k, v, ek2], i) => {
    const sec = el('section', 'box in'); sec.hidden = i > 0;
    sec.append(el('h2', '', nama(k))); v === EXTRA ? isiExtra(sec, ek2) : isi(sec, v); out.append(sec); panel.push(sec);
    const b = el('button', i ? '' : 'on', nama(k)); b.type = 'button';
    b.onclick = () => {
      panel.forEach(p => p.hidden = p !== sec);
      sec.classList.remove('in'); void sec.offsetWidth; sec.classList.add('in');
      for (const x of nav.children) x.classList.toggle('on', x === b);
      nav.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    nav.append(b);
  });
  return { nama: who };
}
