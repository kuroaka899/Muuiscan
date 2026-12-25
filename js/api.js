// Panggil /api/cek, otomatis coba ulang kalau server sumber sibuk atau sesi verifikasi habis
import { pastikan, token, kedaluwarsa } from './gate.js';

export async function ambilData(userId, zoneId, onRetry) {
  let d, ulangVerif = 0;
  for (let i = 0; i < 3; i++) {
    await pastikan();
    const r = await fetch('/api/cek?' + new URLSearchParams({ userId, zoneId }), { headers: { 'x-sesi': token() } });
    d = await r.json();
    if (d.verif && ulangVerif++ < 2) { kedaluwarsa(); i--; continue; }
    if (d.ok || !d.retry) return d;
    onRetry?.(i + 2);
  }
  return d;
}
