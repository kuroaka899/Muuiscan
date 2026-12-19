// Pindah halaman CEK MOLE <-> ALL TOOLS tanpa reload (hash #cek / #tools)
const tabs = [...document.querySelectorAll('.topbar [data-view]')];
const views = [...document.querySelectorAll('.view')];
const bar = document.querySelector('.topbar');
function tampil(nama, dorong) {
  if (nama !== 'cek' && nama !== 'tools') nama = 'cek';
  views.forEach(v => { v.hidden = v.dataset.view !== nama; });
  tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.view === nama)));
  bar.dataset.on = nama;
  document.body.dataset.view = nama;
  if (dorong && location.hash !== '#' + nama) history.pushState(null, '', '#' + nama);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}
tabs.forEach(t => t.addEventListener('click', () => tampil(t.dataset.view, true)));
addEventListener('popstate', () => tampil(location.hash.slice(1), false));
tampil(location.hash.slice(1), false);

// tinggi header yang menempel dipakai bilah pencarian & rank supaya tidak tertimpa
const pin = document.querySelector('.pin');
if (pin) {
  const ukur = () => document.documentElement.style.setProperty('--bar', Math.ceil(pin.getBoundingClientRect().height) + 'px');
  ukur(); addEventListener('resize', ukur); addEventListener('load', ukur);
  if ('ResizeObserver' in window) new ResizeObserver(ukur).observe(pin);
}
