// Life RPG — device sync orchestrator. Linking uses only the sync code or QR.
import * as E from './engine.js';
import { mergeStates, noteLocalChanges, noteReset, stampExisting, cloneMeta, emptyMeta } from './sync-merge.js';
import { encryptDoc, decryptDoc, generateCode, pairingPayload, parsePairing, formatCode, normalizeCode, envelopeLooksEncrypted } from './sync-crypto.js';
import { createUnavailableStore, createAppsScriptStore } from './sync-store.js';
import { configuredSyncUrl } from './sync-config.js';

const CFG_KEY = 'liferpg.sync.cfg';
const META_KEY = 'liferpg.sync.meta';

let cfg = loadCfg();
let meta = emptyMeta();
let status = { state: 'idle', error: '', at: cfg.lastSync || 0 };
let timer = 0;
let running = false;
let queued = false;
let onStatus = () => {};
let applying = false;
let storeFactory = cfg => {
  const url = configuredSyncUrl();
  if (!url || !cfg || !cfg.code) return createUnavailableStore();
  return createAppsScriptStore(url, cfg.code);
};

function loadCfg() {
  try { return Object.assign({ enabled: false, code: '', lastSync: 0, deviceId: '' }, JSON.parse(localStorage.getItem(CFG_KEY) || '{}')); }
  catch (e) { return { enabled: false, code: '', lastSync: 0, deviceId: '' }; }
}
function saveCfg() {
  const { enabled, code, lastSync, deviceId } = cfg;
  localStorage.setItem(CFG_KEY, JSON.stringify({ enabled, code, lastSync, deviceId }));
}
function loadMeta() {
  try { return stampExisting(E.S, JSON.parse(localStorage.getItem(META_KEY) || 'null'), E.S.created || 1); }
  catch (e) { return stampExisting(E.S, emptyMeta(), E.S.created || 1); }
}
function saveMeta() { localStorage.setItem(META_KEY, JSON.stringify(meta)); }

function setStatus(state, error = '') {
  status = { state, error, at: cfg.lastSync || 0 };
  onStatus(getStatus());
}

export function setStoreFactory(fn) {
  storeFactory = fn || (cfg => {
    const url = configuredSyncUrl();
    if (!url || !cfg || !cfg.code) return createUnavailableStore();
    return createAppsScriptStore(url, cfg.code);
  });
}
export function getConfig() {
  return { enabled: !!cfg.enabled, code: cfg.code, lastSync: cfg.lastSync || 0, pairing: cfg.code ? pairingPayload(cfg.code) : '' };
}
export function getStatus() { return { ...status, online: navigator.onLine !== false, enabled: !!cfg.enabled }; }
export function setStatusListener(fn) { onStatus = fn || (() => {}); }

function store() { return storeFactory(cfg); }

function localDoc() {
  return { v: 1, rev: (meta.rev || 0) + 1, deviceId: cfg.deviceId, updated: Date.now(), state: E.S, meta };
}

async function pullDoc() {
  const got = await store().read();
  if (!got || !got.envelope) return null;
  if (!envelopeLooksEncrypted(got.envelope)) throw new Error('remote-not-encrypted');
  return decryptDoc(cfg.code, got.envelope);
}

async function pushDoc(doc) {
  const envelope = await encryptDoc(cfg.code, doc);
  if (!envelopeLooksEncrypted(envelope) || envelope.state || envelope.events) throw new Error('encrypt-failed');
  await store().write(envelope);
}

function applyMerged(state, nextMeta) {
  applying = true;
  try {
    E.applyMergedState(state);
    meta = cloneMeta(nextMeta);
    saveMeta();
  } finally { applying = false; }
}

export async function syncNow() {
  if (!cfg.enabled || !cfg.code) return getStatus();
  if (navigator.onLine === false) { setStatus('offline'); return getStatus(); }
  if (running) { queued = true; return getStatus(); }
  running = true;
  setStatus('syncing');
  try {
    const remoteStore = store();
    if (remoteStore.kind === 'unavailable') {
      setStatus('needs-store');
      return getStatus();
    }
    for (let i = 0; i < 3; i++) {
      const remote = await pullDoc();
      let mergedState = E.S, mergedMeta = meta;
      if (remote && remote.state) {
        const merged = mergeStates(E.S, remote.state, meta, remote.meta);
        mergedState = merged.state;
        mergedMeta = merged.meta;
        applyMerged(mergedState, mergedMeta);
      }
      await pushDoc(localDoc());
      const check = await pullDoc();
      if (!check || !check.state) break;
      const again = mergeStates(E.S, check.state, meta, check.meta);
      const sameEvents = JSON.stringify(again.state.events.map(e => e.id).sort()) === JSON.stringify(E.S.events.map(e => e.id).sort());
      applyMerged(again.state, again.meta);
      if (sameEvents && JSON.stringify(check.state.events.map(e => e.id).sort()) === JSON.stringify(E.S.events.map(e => e.id).sort())) break;
    }
    cfg.lastSync = Date.now();
    saveCfg();
    setStatus('ok');
  } catch (e) {
    console.error(e);
    setStatus(navigator.onLine === false ? 'offline' : 'error', e.message || String(e));
  } finally {
    running = false;
    if (queued) { queued = false; schedule(200); }
  }
  return getStatus();
}

export function schedule(ms = 1200) {
  if (!cfg.enabled) return;
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow(); }, ms);
}

export async function createSync() {
  const code = generateCode();
  cfg = { ...cfg, enabled: true, code, deviceId: cfg.deviceId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)) };
  meta = stampExisting(E.S, meta, Date.now());
  saveMeta();
  saveCfg();
  await syncNow();
  return getConfig();
}

export async function joinSync({ pairing }) {
  const parsed = parsePairing(pairing);
  if (!parsed || !parsed.code) throw new Error('bad-code');
  cfg = { ...cfg, enabled: true, code: parsed.code, deviceId: cfg.deviceId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)) };
  saveCfg();
  meta = stampExisting(E.S, meta, 0);
  saveMeta();
  await syncNow();
  return getConfig();
}

export function unlinkSync() {
  cfg = { enabled: false, code: '', lastSync: 0, deviceId: cfg.deviceId };
  saveCfg();
  setStatus('idle');
}

export function bootSync() {
  meta = loadMeta();
  meta = stampExisting(E.S, meta, E.S.created || 1);
  saveMeta();
  E.setAfterSave((prev, next) => {
    if (applying) return;
    meta = noteLocalChanges(prev, next, meta);
    saveMeta();
    schedule();
  });
  E.setOnReset(prev => {
    meta = noteReset(prev, meta);
    saveMeta();
    schedule(200);
  });
  E.setOnReplace(() => {
    meta = stampExisting(E.S, emptyMeta(), Date.now());
    saveMeta();
    schedule(200);
  });
  window.addEventListener('online', () => syncNow());
  window.addEventListener('offline', () => setStatus('offline'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  setInterval(() => { if (cfg.enabled) syncNow(); }, 60000);
  if (cfg.enabled) syncNow();
  else setStatus('idle');
}

export { formatCode, normalizeCode, pairingPayload, parsePairing };
