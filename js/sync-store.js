// Life RPG — encrypted blob storage.
// Production talks to Ali's Apps Script web app once SYNC_WEBAPP_URL is set.
// Tests use the in-memory store or a fake Apps Script endpoint.
// The sync code never leaves the device; only a derived capability is sent.

import { envelopeLooksEncrypted, normalizeCode } from './sync-crypto.js';

export function createMemoryStore(initial = null) {
  let blob = initial;
  let rev = 0;
  return {
    kind: 'memory',
    async create(envelope) { blob = envelope; rev++; return { id: 'memory', rev }; },
    async read() { return blob ? { envelope: blob, rev } : null; },
    async write(envelope) { blob = envelope; rev++; return { rev }; },
    snapshot() { return blob; },
  };
}

export function createUnavailableStore() {
  const fail = async () => { throw new Error('storage-unavailable'); };
  return { kind: 'unavailable', create: fail, read: fail, write: fail };
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function deriveAccess(code) {
  const n = normalizeCode(code);
  if (n.length < 16) throw new Error('bad-code');
  return {
    slot: await sha256hex('life-rpg-slot-v1:' + n),
    cap: await sha256hex('life-rpg-cap-v1:' + n),
  };
}

async function gasRequest(url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { throw new Error('bad-store-response'); }
  if (!json || json.ok === false) {
    const err = new Error((json && json.error) || 'store-error');
    err.status = json && json.error;
    throw err;
  }
  return json;
}

export function createAppsScriptStore(url, code) {
  const endpoint = String(url || '').trim();
  return {
    kind: 'apps-script',
    async read() {
      const access = await deriveAccess(code);
      const got = await gasRequest(endpoint, { op: 'get', slot: access.slot, cap: access.cap });
      if (!got.envelope) return null;
      if (!envelopeLooksEncrypted(got.envelope)) throw new Error('remote-not-encrypted');
      return { envelope: got.envelope, rev: got.rev || 0 };
    },
    async write(envelope) {
      if (!envelopeLooksEncrypted(envelope) || envelope.state || envelope.events) throw new Error('encrypt-failed');
      const access = await deriveAccess(code);
      const got = await gasRequest(endpoint, { op: 'put', slot: access.slot, cap: access.cap, envelope });
      return { rev: got.rev || 0 };
    },
    async create(envelope) { return this.write(envelope); },
  };
}
