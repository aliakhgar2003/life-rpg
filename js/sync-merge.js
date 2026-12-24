// Life RPG — deterministic two-device merge. Pure functions, no DOM.

const clone = o => JSON.parse(JSON.stringify(o));
const pad = n => String(n).padStart(2, '0');

export function dayKey(ts, dayStart = 4) {
  const d = new Date(ts - (dayStart || 0) * 3600000);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

export function emptyMeta() {
  return {
    fields: {},
    tombs: { events: {}, custom: {}, levers: {}, rules: {}, victories: {}, challenges: {} },
    items: { custom: {}, levers: {}, rules: {}, victories: {}, challenges: {} },
    chTicks: {},
    clearedAt: 0,
  };
}

export function cloneMeta(m) {
  const base = emptyMeta();
  if (!m || typeof m !== 'object') return base;
  base.fields = { ...(m.fields || {}) };
  base.clearedAt = +m.clearedAt || 0;
  base.chTicks = { ...(m.chTicks || {}) };
  for (const k of Object.keys(base.tombs)) {
    base.tombs[k] = { ...((m.tombs && m.tombs[k]) || {}) };
    base.items[k] = { ...((m.items && m.items[k]) || {}) };
  }
  return base;
}

const FIELD_KEYS = [
  'name', 'lang', 'sound', 'haptics', 'dayStart', 'photo', 'tracked', 'lastBackup',
  'lastWeekShown', 'flags', 'welcomed', 'created',
  'goals.vision', 'goals.anti', 'goals.mission', 'goals.boss',
  'goals.aimlessPenaltyXp', 'goals.lastAimlessPenaltyDay',
];

function filled(state, key) {
  if (key === 'name') return !!(state.name || '').trim();
  if (key === 'photo') return !!state.photo;
  if (key === 'tracked') return Array.isArray(state.tracked) && state.tracked.length > 0;
  if (key === 'welcomed') return !!state.welcomed;
  if (key === 'flags') return state.flags && Object.keys(state.flags).length > 0;
  if (key === 'goals.vision' || key === 'goals.anti' || key === 'goals.mission') {
    const g = state.goals && state.goals[key.slice(6)];
    return !!(g && ((g.text || '').trim() || (g.notes || '').trim()));
  }
  if (key === 'goals.boss') {
    const b = state.goals && state.goals.boss;
    return !!(b && ((b.name || '').trim() || (b.notes || '').trim() || b.date));
  }
  if (key === 'goals.aimlessPenaltyXp') return state.goals && state.goals.aimlessPenaltyXp !== 25;
  if (key === 'goals.lastAimlessPenaltyDay') return !!(state.goals && state.goals.lastAimlessPenaltyDay);
  if (key === 'created') return !!state.created;
  if (key === 'lastBackup' || key === 'lastWeekShown') return !!state[key];
  return state[key] !== undefined && state[key] !== null && state[key] !== '';
}

export function stampExisting(state, meta, ts) {
  const m = cloneMeta(meta);
  const t = ts || state.created || 1;
  for (const k of FIELD_KEYS) {
    if (m.fields[k] == null) m.fields[k] = filled(state, k) ? t : 0;
  }
  const stampList = (kind, list, timeOf) => {
    for (const it of list || []) {
      if (!it || !it.id) continue;
      if (m.items[kind][it.id] == null) m.items[kind][it.id] = timeOf(it) || t;
    }
  };
  stampList('custom', state.custom, () => t);
  const g = state.goals || {};
  stampList('levers', g.levers, () => t);
  stampList('rules', g.rules, () => t);
  stampList('victories', g.victories, v => v.t || t);
  stampList('challenges', state.challenges, c => c.updatedAt || c.created || t);
  return m;
}

function maxMap(a, b) {
  const out = { ...(a || {}) };
  for (const [k, v] of Object.entries(b || {})) out[k] = Math.max(+out[k] || 0, +v || 0);
  return out;
}

export function mergeMeta(a, b) {
  const A = cloneMeta(a), B = cloneMeta(b), out = emptyMeta();
  out.clearedAt = Math.max(A.clearedAt, B.clearedAt);
  out.fields = maxMap(A.fields, B.fields);
  out.chTicks = maxMap(A.chTicks, B.chTicks);
  for (const k of Object.keys(out.tombs)) {
    out.tombs[k] = maxMap(A.tombs[k], B.tombs[k]);
    out.items[k] = maxMap(A.items[k], B.items[k]);
  }
  return out;
}

function pickField(key, local, remote, ml, mr) {
  const tl = ml.fields[key] || 0, tr = mr.fields[key] || 0;
  if (tr > tl) return remote;
  if (tl > tr) return local;
  const sl = JSON.stringify(local), sr = JSON.stringify(remote);
  if (sl === sr) return local;
  // Prefer a filled value over an empty default when clocks are missing/equal.
  const empty = v => v == null || v === '' || v === false;
  if (empty(local) && !empty(remote)) return remote;
  if (empty(remote) && !empty(local)) return local;
  return sr > sl ? remote : local;
}

function getField(state, key) {
  if (key.startsWith('goals.')) {
    const g = state.goals || {};
    const sub = key.slice(6);
    return g[sub];
  }
  return state[key];
}

function setField(state, key, val) {
  if (key.startsWith('goals.')) {
    if (!state.goals) state.goals = {};
    state.goals[key.slice(6)] = clone(val);
    return;
  }
  state[key] = clone(val);
}

function mergeById(kind, localList, remoteList, meta, preferLocalFirst) {
  const map = new Map();
  const take = (list, side) => {
    for (const it of list || []) {
      if (!it || !it.id) continue;
      const prev = map.get(it.id);
      const ts = meta.items[kind][it.id] || it.updatedAt || it.t || it.created || 0;
      if (!prev) { map.set(it.id, { it: clone(it), ts, side }); continue; }
      if (ts > prev.ts) map.set(it.id, { it: clone(it), ts, side });
      else if (ts === prev.ts) {
        const a = JSON.stringify(prev.it), b = JSON.stringify(it);
        if (b > a) map.set(it.id, { it: clone(it), ts, side });
      }
    }
  };
  if (preferLocalFirst) { take(remoteList, 'r'); take(localList, 'l'); }
  else { take(localList, 'l'); take(remoteList, 'r'); }
  const tombs = meta.tombs[kind] || {};
  const out = [];
  for (const [id, row] of map) {
    const tomb = tombs[id] || 0;
    const born = row.it.created || row.it.t || 0;
    if (tomb && tomb >= (meta.items[kind][id] || born || 0)) continue;
    if (meta.clearedAt && (row.it.created || row.it.t || 0) && (row.it.created || row.it.t || 0) < meta.clearedAt && tomb >= (row.it.created || row.it.t || 0)) continue;
    out.push(row.it);
  }
  return out;
}

function chTickKey(e, dayStart) {
  if (!e || e.k !== 'ch' || !e.a) return null;
  return (e.c || '') + '\t' + e.a + '\t' + dayKey(e.t, dayStart);
}

function eventAlive(e, meta, dayStart) {
  const tomb = meta.tombs.events[e.id] || 0;
  if (tomb) return false;
  const mt = e.mt || e.t || 0;
  if (meta.clearedAt && mt < meta.clearedAt) return false;
  const tickKey = chTickKey(e, dayStart);
  if (tickKey) {
    const tickTomb = (meta.chTicks && meta.chTicks[tickKey]) || 0;
    // A later unmark wins over a stale copy of the same day's tick, even if the other device still has a different event id.
    if (tickTomb && tickTomb > mt) return false;
  }
  return true;
}

function dedupeKey(e, dayStart) {
  const day = dayKey(e.t, dayStart);
  if (e.k === 'q') return 'q:' + day + ':' + e.a;
  if (e.k === 'pen') return 'pen:' + day + ':' + (e.a || 'aimless');
  if (e.k === 'lv') return 'lv:' + day + ':' + e.a;
  if (e.k === 'ch') return 'ch:' + day + ':' + e.a;
  if (e.k === 'chb') return 'chb:' + (e.c || e.a);
  if (e.k === 'boss') return 'boss:' + day + ':' + (e.n || '');
  return null;
}

function dedupeEvents(events, dayStart) {
  const keep = [];
  const seen = new Map();
  for (const e of events) {
    const k = dedupeKey(e, dayStart);
    if (!k) { keep.push(e); continue; }
    const prev = seen.get(k);
    if (!prev) { seen.set(k, e); continue; }
    const better = (e.mt || e.t) < (prev.mt || prev.t) || ((e.mt || e.t) === (prev.mt || prev.t) && e.id < prev.id);
    if (better) seen.set(k, e);
  }
  return keep.concat([...seen.values()]).sort((a, b) => a.t - b.t || String(a.id).localeCompare(String(b.id)));
}

function mergeAch(a, b) {
  const out = { ...(a || {}) };
  for (const [k, v] of Object.entries(b || {})) {
    if (out[k] == null) out[k] = v;
    else out[k] = Math.min(+out[k] || v, +v || out[k]);
  }
  return out;
}

function mergeFlags(local, remote, ml, mr) {
  const tl = ml.fields.flags || 0, tr = mr.fields.flags || 0;
  const a = local || {}, b = remote || {};
  if (tr > tl) return { ...a, ...b, phoenix: !!(a.phoenix || b.phoenix) };
  if (tl > tr) return { ...b, ...a, phoenix: !!(a.phoenix || b.phoenix) };
  return { ...a, ...b, phoenix: !!(a.phoenix || b.phoenix) };
}

export function mergeStates(localState, remoteState, localMeta, remoteMeta) {
  const L = clone(localState || {});
  const R = clone(remoteState || {});
  const ml = stampExisting(L, localMeta, L.created || 1);
  const mr = stampExisting(R, remoteMeta, R.created || 1);
  const meta = mergeMeta(ml, mr);
  const out = clone(L);

  for (const key of FIELD_KEYS) {
    if (key === 'flags') { out.flags = mergeFlags(L.flags, R.flags, ml, mr); continue; }
    if (key === 'created') { out.created = Math.min(L.created || Infinity, R.created || Infinity) || L.created || R.created; continue; }
    if (key === 'welcomed') { out.welcomed = !!(L.welcomed || R.welcomed); continue; }
    if (key === 'lastBackup') { out.lastBackup = Math.max(L.lastBackup || 0, R.lastBackup || 0); continue; }
    const lv = getField(L, key), rv = getField(R, key);
    setField(out, key, pickField(key, lv, rv, ml, mr));
  }

  if (!out.goals) out.goals = {};
  out.custom = mergeById('custom', L.custom, R.custom, meta, true);
  out.goals.levers = mergeById('levers', L.goals && L.goals.levers, R.goals && R.goals.levers, meta, true);
  out.goals.rules = mergeById('rules', L.goals && L.goals.rules, R.goals && R.goals.rules, meta, true);
  out.goals.victories = mergeById('victories', L.goals && L.goals.victories, R.goals && R.goals.victories, meta, true);
  out.challenges = mergeById('challenges', L.challenges, R.challenges, meta, true).map(c => {
    const other = [...(L.challenges || []), ...(R.challenges || [])].filter(x => x.id === c.id);
    const items = new Map();
    for (const ch of other) for (const it of ch.items || []) {
      const prev = items.get(it.id);
      if (!prev) items.set(it.id, clone(it));
    }
    // Keep the winning challenge's item list, but restore any item that still exists on the other copy
    // unless the winning copy is strictly newer.
    const winnerTs = meta.items.challenges[c.id] || c.updatedAt || c.created || 0;
    for (const ch of other) {
      const ts = meta.items.challenges[ch.id] || ch.updatedAt || ch.created || 0;
      if (ts === winnerTs) for (const it of ch.items || []) if (!items.has(it.id)) items.set(it.id, clone(it));
    }
    const winnerItems = (c.items || []).map(it => it.id);
    const mergedItems = [];
    const seen = new Set();
    for (const id of winnerItems) { const it = items.get(id) || (c.items || []).find(x => x.id === id); if (it) { mergedItems.push(clone(it)); seen.add(id); } }
    for (const [id, it] of items) if (!seen.has(id)) {
      // Include items only if no copy deleted them via a newer challenge write.
      const deletedByWinner = !(c.items || []).some(x => x.id === id);
      if (!deletedByWinner) mergedItems.push(clone(it));
    }
    c.items = (c.items && c.items.length) ? c.items : mergedItems;
    if (other.some(x => x.status === 'done') && c.status !== 'done') {
      const done = other.find(x => x.status === 'done');
      const doneTs = done.completedAt || 0;
      const reopenTs = c.updatedAt || 0;
      if (doneTs >= reopenTs) { c.status = 'done'; c.completedAt = done.completedAt; c.completedDay = done.completedDay; }
    }
    return c;
  });

  const evMap = new Map();
  for (const e of [...(L.events || []), ...(R.events || [])]) {
    if (!e || !e.id) continue;
    if (!evMap.has(e.id)) evMap.set(e.id, clone(e));
  }
  let events = [...evMap.values()].filter(e => eventAlive(e, meta, out.dayStart || 4));
  events = dedupeEvents(events, out.dayStart || 4);
  out.events = events;
  out.ach = mergeAch(L.ach, R.ach);
  if (out.goals.lastAimlessPenaltyDay && R.goals && R.goals.lastAimlessPenaltyDay) {
    out.goals.lastAimlessPenaltyDay = [L.goals && L.goals.lastAimlessPenaltyDay, R.goals.lastAimlessPenaltyDay].filter(Boolean).sort().pop();
  }
  return { state: out, meta };
}

export function noteLocalChanges(prev, next, meta, now = Date.now()) {
  const m = cloneMeta(meta);
  if (!prev) return stampExisting(next, m, now);
  const bump = key => { m.fields[key] = now; };
  const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
  for (const key of FIELD_KEYS) {
    if (key === 'created' || key === 'welcomed' || key === 'lastBackup') {
      if (changed(getField(prev, key), getField(next, key))) bump(key);
      continue;
    }
    if (changed(getField(prev, key), getField(next, key))) bump(key);
  }
  const track = (kind, prevList, nextList) => {
    const p = new Map((prevList || []).map(x => [x.id, x]));
    const n = new Map((nextList || []).map(x => [x.id, x]));
    for (const [id, it] of n) {
      if (!p.has(id) || changed(p.get(id), it)) m.items[kind][id] = now;
    }
    for (const id of p.keys()) if (!n.has(id)) m.tombs[kind][id] = now;
  };
  const nextIds = new Set((next.events || []).map(e => e.id));
  const dayStart = (next && next.dayStart) || (prev && prev.dayStart) || 4;
  for (const e of (prev.events || [])) {
    if (nextIds.has(e.id)) continue;
    m.tombs.events[e.id] = now;
    const tickKey = chTickKey(e, dayStart);
    if (tickKey) m.chTicks[tickKey] = now;
  }
  track('custom', prev.custom, next.custom);
  track('levers', prev.goals && prev.goals.levers, next.goals && next.goals.levers);
  track('rules', prev.goals && prev.goals.rules, next.goals && next.goals.rules);
  track('victories', prev.goals && prev.goals.victories, next.goals && next.goals.victories);
  track('challenges', prev.challenges, next.challenges);
  return m;
}

export function noteReset(prev, meta, now = Date.now()) {
  const m = cloneMeta(meta);
  m.clearedAt = now;
  for (const e of (prev && prev.events) || []) {
    m.tombs.events[e.id] = now;
    const tickKey = chTickKey(e, (prev && prev.dayStart) || 4);
    if (tickKey) m.chTicks[tickKey] = now;
  }
  for (const c of (prev && prev.custom) || []) m.tombs.custom[c.id] = now;
  const g = (prev && prev.goals) || {};
  for (const x of g.levers || []) m.tombs.levers[x.id] = now;
  for (const x of g.rules || []) m.tombs.rules[x.id] = now;
  for (const x of g.victories || []) m.tombs.victories[x.id] = now;
  for (const x of (prev && prev.challenges) || []) m.tombs.challenges[x.id] = now;
  for (const k of FIELD_KEYS) m.fields[k] = now;
  return m;
}

export function docsEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
