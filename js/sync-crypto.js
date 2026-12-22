// Life RPG — sync-code key derivation and AES-GCM. Ciphertext only leaves the device.

const ITER = 210000;
const te = new TextEncoder();
const td = new TextDecoder();

export function normalizeCode(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatCode(code) {
  const n = normalizeCode(code);
  return n.replace(/(.{4})/g, '$1-').replace(/-$/, '');
}

export function generateCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  let out = '';
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return formatCode(out);
}

export function pairingPayload(code, gistId) {
  return 'LRPG1.' + normalizeCode(code) + '.' + String(gistId || '').trim();
}

export function parsePairing(text) {
  const raw = String(text || '').trim();
  const m = raw.match(/LRPG1\.([A-Z0-9]+)\.([A-Za-z0-9]+)/i);
  if (m) return { code: formatCode(m[1]), gistId: m[2] };
  const codeOnly = normalizeCode(raw);
  if (codeOnly.length >= 16 && !raw.includes('.')) return { code: formatCode(codeOnly), gistId: '' };
  return null;
}

function b64(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function fromB64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveKey(code, salt) {
  const base = await crypto.subtle.importKey('raw', te.encode(normalizeCode(code)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptDoc(code, doc) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(code, salt);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(doc)));
  return {
    v: 1,
    app: 'life-rpg-sync',
    alg: 'A256GCM',
    kdf: 'PBKDF2-SHA256',
    iter: ITER,
    salt: b64(salt),
    iv: b64(iv),
    ct: b64(ct),
  };
}

export async function decryptDoc(code, envelope) {
  if (!envelope || envelope.app !== 'life-rpg-sync' || !envelope.ct) throw new Error('bad-envelope');
  const salt = fromB64(envelope.salt);
  const iv = fromB64(envelope.iv);
  const key = await deriveKey(code, salt);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, fromB64(envelope.ct));
  return JSON.parse(td.decode(pt));
}

export function envelopeLooksEncrypted(obj) {
  return !!(obj && obj.app === 'life-rpg-sync' && obj.ct && obj.salt && obj.iv && !obj.state && !obj.events);
}
