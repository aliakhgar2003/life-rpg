// Pairing QR codes. Uses the vendored MIT qrcode-generator by Kazuhiko Arase.
import qrcode from './vendor-qrcode.js';

export function qrMatrix(text) {
  const qr = qrcode(0, 'M');
  qr.addData(String(text || ''));
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => qr.isDark(y, x) ? 1 : 0));
}

export function qrSvg(text, size = 196) {
  const m = qrMatrix(text), n = m.length, q = 4, dim = n + q * 2;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) d += `M${x + q} ${y + q}h1v1h-1z`;
  return `<svg class="sync-qr" viewBox="0 0 ${dim} ${dim}" width="${size}" height="${size}" role="img" aria-label="QR"><rect width="${dim}" height="${dim}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`;
}
