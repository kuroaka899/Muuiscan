// Efek suara: dibuat langsung dengan Web Audio, tanpa file mp3.
let ac, akhir = 0;

function ctx() {
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return null;
  ac ||= new C();
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}

// satu nada pendek: frekuensi, jeda mulai, lama, bentuk gelombang, volume, frekuensi akhir
function nada(f, mulai, lama, bentuk = 'sine', vol = .15, ke = f) {
  const a = ctx(); if (!a) return;
  const t = a.currentTime + mulai, o = a.createOscillator(), g = a.createGain();
  o.type = bentuk;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(ke, t + lama);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + .008);
  g.gain.exponentialRampToValueAtTime(.0001, t + lama);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + lama + .02);
}

export const klik = () => nada(880, 0, .07, 'triangle', .12, 520);

// jeda pendek supaya bunyi hasil tidak dobel
function bolehBunyi() {
  const n = Date.now();
  if (n - akhir < 500) return false;
  akhir = n; return true;
}
export function sukses() {
  if (!bolehBunyi()) return;
  [523, 659, 784, 1047].forEach((f, i) => nada(f, i * .085, .22, 'sine', .16));
}
export function gagal() {
  if (!bolehBunyi()) return;
  nada(300, 0, .16, 'square', .07, 240);
  nada(200, .17, .28, 'square', .07, 140);
}
// sukses / gagal ditentukan dari isi kotak hasil
export const hasil = root => root?.querySelector('.tool-error') ? gagal() : sukses();

const BISA_DIKLIK = 'button,a[href],summary,select,input[type=file],input[type=checkbox],input[type=radio],input[type=range],[role=button],[role=tab],[data-open]';
addEventListener('pointerdown', ctx, { capture: true, passive: true });
addEventListener('click', e => {
  const t = e.target.closest?.(BISA_DIKLIK);
  if (e.isTrusted && t && !t.disabled) klik();
}, true);
