// Titik masuk: form, riwayat, auto-cek dari tautan
import { $, el, angka, toast } from './utils.js';
import { ambilData } from './api.js';
import { pastikan } from './gate.js';
import { tampil } from './render.js';
import * as riwayat from './history.js';
import * as sfx from './sfx.js';

/* "12345678 (1234)" yang di-paste di kolom User ID otomatis dipisah */
const POLA = /^\s*(\d+)\s*[\(\[\-:\/,\s]\s*(\d+)\s*[\)\]]?\s*$/;
$('u').addEventListener('input', () => {
  const m = $('u').value.match(POLA);
  if (m) { $('u').value = m[1]; $('z').value = m[2]; }
});

/* ---------- riwayat ---------- */
function gambarRiwayat() {
  const a = riwayat.semua(), box = $('history'), list = $('hlist');
  box.hidden = !a.length;
  list.replaceChildren(...a.map(x => {
    const chip = el('div', 'hchip'), pilih = el('button', '', x.n || x.u), hapus = el('button', 'x', '×');
    pilih.type = hapus.type = 'button';
    pilih.append(el('small', '', x.u + ' (' + x.z + ')'));
    pilih.onclick = () => cek(x.u, x.z);
    hapus.setAttribute('aria-label', 'Hapus dari riwayat');
    hapus.onclick = () => { riwayat.hapus(x.u, x.z); gambarRiwayat(); };
    chip.append(pilih, hapus);
    return chip;
  }));
}
$('hclear').onclick = () => { riwayat.kosongkan(); gambarRiwayat(); };

/* ---------- cek akun ---------- */
let sibuk = false;
async function cek(u, z) {
  if (sibuk) return;
  u = angka(u); z = angka(z);
  $('u').value = u; $('z').value = z;
  sibuk = true; $('b').disabled = true;
  $('out').replaceChildren(); $('msg').textContent = ''; $('msg').className = '';
  $('load').className = 'on'; $('load').querySelector('p').textContent = 'Lagi ngambil data akun…';
  try {
    if (!u || !z) throw new Error('Isi User ID dan Zone ID dengan angka.');
    const d = await ambilData(u, z, n => $('load').querySelector('p').textContent = 'Server sumber sibuk, nyoba lagi (' + n + '/3)…');
    if (!d.ok) throw new Error(d.error);
    const { nama } = tampil(d);
    riwayat.simpan(u, z, nama); gambarRiwayat();
    $('info').hidden = true;
    sfx.sukses();
    $('load').className = '';   // sembunyikan dulu supaya posisi scroll tidak bergeser
    $('out').scrollIntoView({ behavior: 'smooth' });
  } catch (x) {
    sfx.gagal();
    $('out').replaceChildren();
    $('msg').className = 'box';
    $('msg').textContent = x instanceof SyntaxError || x instanceof TypeError ? 'Gagal memproses data dari server. Coba lagi.' : x.message;
  }
  $('load').className = ''; $('b').disabled = false; sibuk = false;
}
$('f').onsubmit = e => { e.preventDefault(); cek($('u').value, $('z').value); };

/* ---------- start ---------- */
gambarRiwayat();
pastikan().then(() => {          // web baru kebuka setelah lolos verifikasi "bukan bot"
  const q = new URLSearchParams(location.search);
  if (q.get('u') && q.get('z')) cek(q.get('u'), q.get('z'));
});
