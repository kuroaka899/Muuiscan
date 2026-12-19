// Gerbang "bukan bot": Cloudflare Turnstile, muncul setiap web dibuka
import { $, reduced } from './utils.js';

const SITEKEY = '0x4AAAAAAGomETTxK9ZZZW9O';
let sesi = '', exp = 0, menunggu = null;

export const token = () => sesi;
export const kedaluwarsa = () => { sesi = ''; exp = 0; };

const muatSkrip = () => new Promise((ok, gagal) => {
  if (window.turnstile) return ok();
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.async = true; s.onload = ok;
  s.onerror = () => gagal(new Error('Layanan verifikasi tidak bisa dimuat. Cek koneksi lalu coba lagi.'));
  document.head.append(s);
});

const pesanKode = c => /^1102/.test(c) ? 'Domain ini belum didaftarkan di widget Turnstile (kode ' + c + ').'
  : /^1101/.test(c) ? 'Site key Turnstile tidak valid (kode ' + c + ').'
  : 'Verifikasi gagal' + (c ? ' (kode ' + c + ')' : '') + '.';

/* tampilan gerbang mengikuti tahap: muat -> tantang -> periksa -> ok / gagal */
const TEKS = {
  muat: ['Menyiapkan verifikasi', 'Tunggu sebentar, kami menyiapkan pengecekan keamanan.'],
  tantang: ['Pastikan kamu bukan bot', 'Selesaikan pengecekan di bawah untuk lanjut. Cuma sebentar.'],
  periksa: ['Memeriksa verifikasi', 'Sedang memastikan hasilnya dengan aman.'],
  ok: ['Verifikasi berhasil', 'Selamat datang di MuuiScan.'],
  gagal: ['Verifikasi belum berhasil', 'Coba lagi. Kalau masih gagal, muat ulang halaman.']
};
const tahap = k => {
  $('gate').dataset.state = k;
  $('gt').textContent = TEKS[k][0]; $('gd').textContent = TEKS[k][1];
  const nomor = k === 'muat' ? 1 : k === 'ok' ? 4 : 2;                 // langkah yang sedang aktif (4 = semua selesai)
  [...document.querySelectorAll('.g-steps li')].forEach((li, i) => { li.classList.toggle('done', i + 1 < nomor); li.classList.toggle('on', i + 1 === nomor); });
};
const jeda = ms => new Promise(ok => setTimeout(ok, ms));

function tantangan(kotak) {
  return new Promise((ok, gagal) => {
    kotak.replaceChildren();
    let id;
    const akhir = f => v => { try { window.turnstile.remove(id); } catch (_) {} f(v); };
    id = window.turnstile.render(kotak, {
      sitekey: SITEKEY, theme: 'dark', language: 'id', retry: 'never', size: matchMedia('(min-width:470px)').matches ? 'flexible' : 'normal',
      callback: akhir(ok),
      'error-callback': c => { akhir(gagal)(new Error(pesanKode(c))); return true; },
      'expired-callback': () => akhir(gagal)(new Error('Verifikasi kedaluwarsa.'))
    });
  });
}

async function jalan() {
  const gate = $('gate'), pesan = $('gmsg'), ulang = $('gulang');
  $('gdom').textContent = location.hostname;                    // domain yang sedang dibuka, otomatis
  document.body.classList.add('gated'); gate.classList.remove('keluar'); gate.hidden = false;
  for (;;) {
    pesan.textContent = ''; ulang.hidden = true; tahap('muat');
    try {
      await muatSkrip();
      tahap('tantang');
      const tk = await tantangan($('ts'));
      tahap('periksa');
      const r = await fetch('/api/verifikasi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tk }) });
      const d = await r.json().catch(() => ({}));
      if (!d.ok) throw new Error(d.error || 'Verifikasi gagal.');
      sesi = d.sesi; exp = d.exp;
      tahap('ok');
      break;
    } catch (e) {
      tahap('gagal');
      pesan.textContent = e.message || 'Verifikasi gagal.';
      ulang.hidden = false;
      await new Promise(ok => ulang.addEventListener('click', ok, { once: true }));
    }
  }
  await jeda(reduced() ? 250 : 900);                           // beri waktu centang hijau terlihat, lalu pudar
  gate.classList.add('keluar'); await jeda(reduced() ? 0 : 450);
  gate.hidden = true; document.body.classList.remove('gated');
}

/* selesai kalau sudah lolos verifikasi (atau setelah pengunjung menyelesaikannya) */
export function pastikan() {
  if (sesi && Date.now() < exp - 60000) return Promise.resolve();
  return menunggu || (menunggu = jalan().finally(() => { menunggu = null; }));
}
