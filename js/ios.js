// Rasa iPhone: sheet bisa ditarik ke bawah untuk menutup, animasi tutup halus,
// dan <select> diganti pemilih bottom-sheet (cari + daftar) di semua form tool.

import { buatSheet } from './sheet.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const result = document.getElementById('toolResult');

/* ---------- tombol tutup apa pun -> panel keluar dulu, baru isinya dibuang ---------- */
let kini = null;
const TUTUP = '.result-close,#toolClose,[data-dismiss],.st-close';
document.addEventListener('click', e => {
  const el = result?.contains(e.target) && e.target.closest(TUTUP); if (!el) return;
  if (el.__go) { el.__go = false; return; }
  if (!kini) return;
  e.preventDefault(); e.stopImmediatePropagation(); kini.tutup();
}, true);

/* ---------- pemilih bottom-sheet pengganti <select> ---------- */
let sel = null;
const tutupSel = () => sel?.tutup();
function bukaSel(select, judul) {
  if (sel?.terbuka) return;
  const opts = [...select.options].map(o => ({ v: o.value, t: o.textContent.trim(), d: o.disabled }));
  const root = document.createElement('div'); root.className = 'sel-root';
  const cari = opts.length > 8;
  root.innerHTML = `<div class="sel-back"></div><section class="sel-sheet" role="dialog" aria-modal="true" aria-label="${esc(judul)}">
    <div class="st-grab" aria-hidden="true"></div>
    <header class="sel-head"><b>${esc(judul)}</b><button type="button" class="sel-x" aria-label="Tutup"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></header>
    ${cari ? '<label class="sel-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><input type="search" placeholder="Cari…" aria-label="Cari"></label>' : ''}
    <div class="sel-list" role="listbox"></div></section>`;
  document.body.append(root);
  const list = root.querySelector('.sel-list');
  const gambar = q => {
    const f = opts.filter(o => !q || o.t.toLowerCase().includes(q));
    list.innerHTML = f.length ? f.slice(0, 400).map(o => `<button type="button" role="option" class="sel-opt" data-v="${esc(o.v)}" aria-selected="${o.v === select.value}"${o.d ? ' disabled' : ''}><span>${esc(o.t)}</span><svg viewBox="0 0 24 24"><path d="M5.5 12.6l4.3 4.3 8.7-9.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('') : '<p class="sel-none">Tidak ketemu.</p>';
  };
  gambar('');
  list.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'center' });
  sel = buatSheet(root.querySelector('.sel-sheet'), root.querySelector('.sel-back'), () => root.remove(), { bisaTengah: false });
  root.querySelector('.sel-back').onclick = tutupSel;
  root.querySelector('.sel-x').onclick = tutupSel;
  root.querySelector('.sel-search input')?.addEventListener('input', e => gambar(e.target.value.trim().toLowerCase()));
  list.onclick = e => {
    const b = e.target.closest('.sel-opt'); if (!b) return;
    select.value = b.dataset.v;
    select.dispatchEvent(new Event('input', { bubbles: true })); select.dispatchEvent(new Event('change', { bubbles: true }));
    list.querySelectorAll('.sel-opt').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    setTimeout(tutupSel, 140);
  };
  sel.buka();
}
function upgradeSelect(select) {
  if (select.dataset.enh || select.closest('.st-sheet') || select.multiple) return;
  select.dataset.enh = '1';
  const label = select.closest('label'), judul = (label?.firstChild?.textContent || select.name || 'Pilih').trim().replace(/\*$/, '').trim() || 'Pilih';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sel-btn';
  const isi = () => { btn.innerHTML = `<span>${esc(select.selectedOptions[0]?.textContent.trim() || 'Pilih')}</span><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
  isi();
  select.classList.add('sel-native'); select.tabIndex = -1; select.setAttribute('aria-hidden', 'true');
  select.after(btn);
  btn.onclick = () => bukaSel(select, judul);
  select.addEventListener('change', isi);
  new MutationObserver(isi).observe(select, { childList: true });
}

/* ---------- pantau dialog yang muncul ---------- */
function pantau(ms) {
  for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) (n.closest('.tool-dialog') ? n.parentNode : n).querySelectorAll?.('select').forEach(upgradeSelect);
  const dlg = result.querySelector('.tool-dialog'); let warisan = null;
  if (kini && kini.dlg !== dlg) { warisan = kini.hilang(!!dlg); kini = null; }
  if (!dlg || kini) return;
  const g = document.createElement('i'); g.className = 'mu-grab'; g.setAttribute('aria-hidden', 'true'); dlg.prepend(g);
  kini = buatSheet(dlg, result.querySelector('.tool-dialog-backdrop'), () => {
    const x = result.querySelector('.result-close,#toolClose,.st-close'); if (x) { x.__go = true; x.click(); }
  });
  kini.buka(warisan);
}
if (result) new MutationObserver(pantau).observe(result, { childList: true, subtree: true });
