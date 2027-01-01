// Life RPG — game engine: state, XP math, streaks, quests, achievements
import { SKILLS, ACTIVITIES, HABITS, LEGACY_ITEMS, RANKS, ACHIEVEMENTS, PRESTIGE_START, PRESTIGE_STEP, SWEEP_BONUS, XP_RULES, suggestedXp, defaultQty } from './content.js';
import { roman } from './i18n.js';

const KEY = 'liferpg.v1';
export const DAY = 86400000;
export const APP_VERSION = '2.0.0';
export { XP_RULES, suggestedXp, defaultQty };

export function defaults() {
  return { v: 2, created: Date.now(), name: '', lang: 'en', sound: true, haptics: true, dayStart: 4, photo: null,
    events: [], custom: [], ach: {}, tracked: [], lastBackup: 0, lastWeekShown: '', flags: {}, welcomed: false };
}
export let S = defaults();
let C = null;
const dirty = () => { C = null; };
const cloneState = () => JSON.parse(JSON.stringify(S));
let lastSaved = null;
let afterSave = null, onReset = null, onReplace = null, suppressSaveHook = false;
export function setAfterSave(fn) { afterSave = fn; }
export function setOnReset(fn) { onReset = fn; }
export function setOnReplace(fn) { onReplace = fn; }
export function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(defaults(), JSON.parse(raw)); } catch (e) { console.error(e); }
  S.events.sort((a, b) => a.t - b.t);
  migrateGoals(); migrateChallenges(); migrateCatalog();
  dirty(); lastSaved = cloneState(); return S;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.error(e); alert('Storage error: ' + e.message); }
  dirty();
  const prev = lastSaved, next = cloneState();
  lastSaved = next;
  if (!suppressSaveHook && afterSave) afterSave(prev, next);
}
export function replaceState(obj) {
  S = Object.assign(defaults(), obj); S.events.sort((a, b) => a.t - b.t); migrateGoals(); migrateChallenges(); migrateCatalog();
  suppressSaveHook = true;
  try { save(); } finally { suppressSaveHook = false; }
  lastSaved = cloneState();
  if (onReplace) onReplace();
}
export function applyMergedState(obj) {
  suppressSaveHook = true;
  try {
    S = Object.assign(defaults(), obj); S.events.sort((a, b) => a.t - b.t); migrateGoals(); migrateChallenges(); migrateCatalog();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.error(e); }
    dirty(); lastSaved = cloneState();
  } finally { suppressSaveHook = false; }
}
export function resetAll() {
  const prev = cloneState();
  const lang = S.lang; S = defaults(); S.lang = lang; S.welcomed = true; migrateGoals(); migrateChallenges(); migrateCatalog();
  suppressSaveHook = true;
  try { save(); } finally { suppressSaveHook = false; }
  lastSaved = cloneState();
  if (onReset) onReset(prev);
}

// ---------- XP curves (infinite) ----------
export const xpForLevel = L => Math.round(100 * Math.pow(L, 1.5));
export const skillXpForLevel = L => Math.round(50 * Math.pow(L, 1.5));
export function levelInfo(xp, f = xpForLevel) {
  if (xp < 0) return { level: 0, into: xp, need: f(1), pct: 0, debt: true };
  let L = 1, cum = 0;
  for (;;) { const n = f(L); if (xp < cum + n) return { level: L, into: xp - cum, need: n, cum, pct: (xp - cum) / n }; cum += n; L++; }
}
export function cumXp(level, f = xpForLevel) { let c = 0; for (let i = 1; i < level; i++) c += f(i); return c; }

// ---------- Ranks ----------
export function rankFor(level) {
  const last = RANKS[RANKS.length - 1];
  if (level >= PRESTIGE_START) {
    const n = Math.floor((level - PRESTIGE_START) / PRESTIGE_STEP) + 1;
    return { idx: RANKS.length - 1 + n, tier: 11, prestige: n, min: PRESTIGE_START + (n - 1) * PRESTIGE_STEP,
      en: 'Immortal ' + roman(n), fa: 'جاودانه ' + n.toLocaleString('fa-IR'),
      ten: 'There is no ceiling. Only the next tier.', tfa: 'سقفی وجود نداره. فقط طبقهٔ بعدی.' };
  }
  let idx = 0; RANKS.forEach((x, i) => { if (level >= x.min) idx = i; });
  void last; return { ...RANKS[idx], idx };
}
export function nextRank(level) {
  const r = rankFor(level);
  if (level >= RANKS[RANKS.length - 1].min) { const n = (r.prestige || 0) + 1; return rankFor(PRESTIGE_START + (n - 1) * PRESTIGE_STEP); }
  return { ...RANKS[r.idx + 1], idx: r.idx + 1 };
}
export function rankLadder() {
  const out = RANKS.map((r, i) => ({ ...r, idx: i }));
  for (let n = 1; n <= 3; n++) out.push(rankFor(PRESTIGE_START + (n - 1) * PRESTIGE_STEP));
  return out;
}

// ---------- Items ----------
export function catalog() { return Array.isArray(S.custom) ? S.custom : []; }
export function allItems() { return [...ACTIVITIES, ...HABITS, ...catalog()]; }
export function item(id) { return allItems().find(a => a.id === id) || LEGACY_ITEMS.find(a => a.id === id); }
export const skill = id => SKILLS.find(s => s.id === id);
export function goodItems() { return catalog().filter(a => !a.bad); }
export function badItems() { return catalog().filter(a => a.bad); }

// Existing personal saves used built-in IDs. Copy only the items that player actually used.
export function migrateCatalog() {
  if (!Array.isArray(S.custom)) S.custom = [];
  if (!Array.isArray(S.tracked)) S.tracked = [];
  const have = new Set(S.custom.map(c => c.id));
  const used = new Set(S.tracked);
  for (const e of S.events || []) if (e && e.a) used.add(e.a);
  for (const it of LEGACY_ITEMS) {
    if (!used.has(it.id) || have.has(it.id)) continue;
    S.custom.push({
      id: it.id, custom: true, migrated: true, name: it.en, en: it.en, fa: it.fa,
      emoji: it.emoji, skill: it.skill, unit: it.unit, xp: it.xp, def: it.def || defaultQty(it.unit), bad: !!it.bad,
    });
    have.add(it.id);
  }
  const known = new Set([...catalog().map(c => c.id), ...LEGACY_ITEMS.map(c => c.id)]);
  S.tracked = S.tracked.filter(id => known.has(id) && (item(id)?.bad));
  S.v = 2;
  return S.custom;
}

// ---------- Days ----------
const pad = n => String(n).padStart(2, '0');
const dk = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export function dayKey(ts) { return dk(new Date(ts - (S.dayStart || 0) * 3600000)); }
export function keyToDate(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(k, n) { const d = keyToDate(k); d.setDate(d.getDate() + n); return dk(d); }
export const todayKey = () => dayKey(Date.now());
export function weekStartKey(k) { const d = keyToDate(k); d.setDate(d.getDate() - (d.getDay() + 1) % 7); return dk(d); } // weeks start Saturday
// hour of the "game day" (0..23 shifted by dayStart)
export function gameHour(ts = Date.now()) { return new Date(ts).getHours(); }

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function insert(e) {
  if (!e.mt) e.mt = Date.now();
  const ev = S.events; let i = ev.length;
  while (i > 0 && ev[i - 1].t > e.t) i--;
  ev.splice(i, 0, e); dirty();
}
export function removeEvent(id) { const i = S.events.findIndex(e => e.id === id); if (i >= 0) { const [e] = S.events.splice(i, 1); dirty(); return e; } }

// ---------- Stats (memoized) ----------
const emptyDay = () => ({ pos: 0, neg: 0, core: 0, skills: {}, skillPos: {}, skillMin: {}, bad: 0, acts: {}, quests: {}, list: [] });
const ACTIVE_MIN = XP_RULES.streakMin;
export function stats() {
  if (C) return C;
  let total = 0, gained = 0, lost = 0, goodCount = 0, questCount = 0, sweeps = 0;
  const skillXp = { body: 0, know: 0, work: 0, mind: 0 }, min = { body: 0, know: 0, work: 0, mind: 0 }, qty = {}, uses = {};
  const byDay = new Map();
  for (const e of S.events) {
    total += e.x;
    const k = dayKey(e.t); let d = byDay.get(k); if (!d) { d = emptyDay(); byDay.set(k, d); }
    d.list.push(e);
    if (e.x >= 0) { d.pos += e.x; gained += e.x; } else { d.neg += e.x; lost += e.x; }
    if (e.k === 'q') { d.quests[e.a] = e; if (e.a === 'sweep') sweeps++; else questCount++; continue; }
    if (e.k === 'pen') continue; // aimless penalty: total XP only, not a bad habit, not a skill
    if (e.k === 'lv' || e.k === 'boss' || e.k === 'ch' || e.k === 'chb') { if (e.x > 0) { goodCount++; d.core += e.x; } continue; }
    if (skillXp[e.s] !== undefined) skillXp[e.s] += e.x;
    d.skills[e.s] = (d.skills[e.s] || 0) + e.x;
    d.acts[e.a] = (d.acts[e.a] || 0) + e.q;
    qty[e.a] = (qty[e.a] || 0) + e.q; uses[e.a] = (uses[e.a] || 0) + 1;
    if (e.x < 0) d.bad++;
    else { goodCount++; d.core += e.x; d.skillPos[e.s] = 1; if (e.u === 'min') { d.skillMin[e.s] = (d.skillMin[e.s] || 0) + e.q; min[e.s] += e.q; } }
  }
  const today = todayKey();
  const active = k => (byDay.get(k)?.core || 0) >= ACTIVE_MIN;
  let streak = 0, k = active(today) ? today : addDays(today, -1);
  while (active(k)) { streak++; k = addDays(k, -1); }
  let best = 0, run = 0, prev = null;
  for (const kk of [...byDay.keys()].filter(active).sort()) { run = prev && addDays(prev, 1) === kk ? run + 1 : 1; best = Math.max(best, run); prev = kk; }
  const lvl = levelInfo(total);
  const skills = {}; let minSkill = 1e9;
  for (const s of SKILLS) { const li = levelInfo(Math.max(0, skillXp[s.id]), skillXpForLevel); skills[s.id] = { xp: skillXp[s.id], ...li }; minSkill = Math.min(minSkill, li.level); }
  // form: last 7 days vs previous 7
  let n7 = 0, p7 = 0;
  for (let i = 0; i < 14; i++) { const d = byDay.get(addDays(today, -i)); if (d) { if (i < 7) n7 += d.pos + d.neg; else p7 += d.pos + d.neg; } }
  let form = 'Steady';
  if (n7 < 0) form = 'Collapse'; else if (n7 >= 1500 && n7 >= p7) form = 'Fire'; else if (n7 > p7 * 1.15) form = 'Rising'; else if (n7 < p7 * 0.85) form = 'Slipping';
  C = { total, gained, lost, lvl, level: lvl.level, rank: rankFor(lvl.level), next: nextRank(lvl.level), skills, byDay, streak, bestStreak: best,
    mult: multFor(today, byDay), goodCount, questCount, sweeps, min, qty, uses,     minSkill, form, n7, p7, today: byDay.get(today) || emptyDay(), catalogCount: catalog().length };
  return C;
}
export function dayData(k) { return stats().byDay.get(k) || emptyDay(); }
function streakEnding(k, byDay) { let n = 0; while ((byDay.get(k)?.core || 0) >= ACTIVE_MIN) { n++; k = addDays(k, -1); } return n; }
export function multFor(k, byDay = stats().byDay) { return 1 + 0.05 * Math.min(10, streakEnding(addDays(k, -1), byDay)); }

export function cleanStreak(hid) {
  const occ = S.events.filter(e => e.a === hid).map(e => e.t);
  const start = Math.min(S.created, S.events[0]?.t ?? S.created), now = Date.now();
  const cur = Math.floor((now - (occ.length ? occ[occ.length - 1] : start)) / DAY);
  let best = cur, p = start; for (const o of occ) { best = Math.max(best, Math.floor((o - p) / DAY)); p = o; }
  return { cur, best, count: occ.length };
}

// ---------- Logging ----------
function minutesOf(unit, q) {
  if (unit === 'min') return q;
  if (unit === 'hours') return q * 60;
  return 0;
}
function loggedMinutes(id, k) {
  return S.events.filter(e => e.a === id && dayKey(e.t) === k && (e.u === 'min' || e.u === 'hours'))
    .reduce((n, e) => n + minutesOf(e.u, e.q), 0);
}
function alreadyLoggedOnce(id, k) {
  return S.events.some(e => e.a === id && dayKey(e.t) === k);
}
// Positive time XP: first 60 min full, next 60 at 50%, then 25%. Penalties stay linear.
export function timeXp(ratePerMin, fromMin, addMin) {
  let xp = 0, m = Math.max(0, fromMin), left = Math.max(0, addMin);
  const bands = [[0, XP_RULES.fullMinutes, 1], [XP_RULES.fullMinutes, XP_RULES.halfMinutes, 0.5], [XP_RULES.halfMinutes, Infinity, 0.25]];
  while (left > 0) {
    const band = bands.find(([, end]) => m < end) || bands[bands.length - 1];
    const take = Math.min(left, band[1] - m);
    xp += take * ratePerMin * band[2];
    m += take; left -= take;
  }
  return xp;
}
export function preview(it, q, back = 0) {
  const k = dayKey(Date.now() - back * DAY);
  const qty = it.unit === 'once' ? 1 : q;
  let base = it.xp * qty;
  let faded = false;
  if (it.xp > 0 && (it.unit === 'min' || it.unit === 'hours')) {
    const rate = it.unit === 'hours' ? it.xp / 60 : it.xp;
    const add = minutesOf(it.unit, qty);
    base = timeXp(rate, loggedMinutes(it.id, k), add);
    faded = loggedMinutes(it.id, k) >= XP_RULES.fullMinutes || add + loggedMinutes(it.id, k) > XP_RULES.fullMinutes;
  }
  const m = base > 0 ? multFor(k) : 1;
  return { base, m, x: Math.round(base * m), faded, blocked: it.unit === 'once' && alreadyLoggedOnce(it.id, k) };
}
export function saveCustom(data, id) {
  migrateCatalog();
  const bad = !!data.bad;
  const unit = ['min', 'reps', 'times', 'hours', 'once'].includes(data.unit) ? data.unit : 'once';
  const mag = Math.max(1, Math.min(5000, Math.abs(Math.round(+data.xp || suggestedXp(unit, bad)))));
  const row = {
    id: id || ('c_' + uid()), custom: true,
    name: String(data.name || '').trim().slice(0, 40),
    emoji: String(data.emoji || (bad ? '⚠️' : '⭐')).slice(0, 4),
    skill: SKILLS.some(s => s.id === data.skill) ? data.skill : 'mind',
    unit, xp: bad ? -mag : mag, def: defaultQty(unit), bad,
  };
  if (!row.name) return null;
  const i = S.custom.findIndex(c => c.id === row.id);
  if (i >= 0) S.custom[i] = { ...S.custom[i], ...row };
  else S.custom.push(row);
  return row;
}
export function deleteCustom(id) {
  S.custom = catalog().filter(c => c.id !== id);
  S.tracked = (S.tracked || []).filter(x => x !== id);
}
export function logActivity(id, q, back = 0) {
  const it = item(id); if (!it) return null;
  const t = Date.now() - back * DAY; const p = preview(it, q, back);
  if (p.blocked) return null;
  const e = { id: uid(), t, a: id, q: it.unit === 'once' ? 1 : q, x: p.x, s: it.skill, u: it.unit, m: p.m };
  if (it.custom) { e.n = it.name || it.en; e.em = it.emoji; }
  insert(e); return e;
}

// ---------- Quests ----------
export function questPool() {
  const goods = goodItems();
  const pool = [
    { id: 'q_xp', kind: 'xp', target: XP_RULES.questXp, reward: 40, en: 'Earn ' + XP_RULES.questXp + ' XP today', fa: 'امروز ' + XP_RULES.questXp + ' XP بگیر' },
    { id: 'q_logs', kind: 'logs', target: 3, reward: 30, en: 'Log 3 good actions', fa: '۳ کار خوب ثبت کن' },
    { id: 'q_skills2', kind: 'skills', target: Math.min(2, Math.max(1, new Set(goods.map(i => i.skill)).size)), reward: 40, en: 'Train 2 different skills', fa: '۲ مهارت مختلف را تمرین بده' },
  ];
  for (const sk of SKILLS) {
    if (goods.some(i => i.skill === sk.id && (i.unit === 'min' || i.unit === 'hours'))) {
      pool.push({ id: 'q_' + sk.id + '30', kind: 'skillMin', skill: sk.id, target: 30, reward: 35,
        en: 'Spend 30 min on ' + sk.en, fa: '۳۰ دقیقه برای ' + sk.fa });
    }
  }
  if (badItems().length) pool.push({ id: 'q_clean', kind: 'clean', target: 1, reward: 50, en: 'Clean day: zero slips (claim after 21:00)', fa: 'روز پاک: صفر لغزش (بعد از ۲۱:۰۰ بگیر)' });
  if ((S.goals?.levers || []).length) pool.push({ id: 'q_levers', kind: 'levers', target: 1, reward: 25, en: 'Complete a daily lever', fa: 'یک اهرم روزانه را انجام بده' });
  if (goods.length < 2) pool[2] = { id: 'q_one', kind: 'logs', target: 1, reward: 20, en: 'Log one good action', fa: 'یک کار خوب ثبت کن' };
  return pool;
}
export function questsFor(k) {
  const pool = questPool();
  if (!catalog().length) return [];
  let h = 2166136261; for (const ch of k) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const bag = [...pool], out = [], used = new Set();
  while (out.length < 3 && bag.length) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const q = bag.splice(h % bag.length, 1)[0];
    const tag = q.skill || q.act || q.kind; if (used.has(tag)) continue; used.add(tag); out.push(q);
  }
  return out;
}
export function questProgress(q, d, k = todayKey()) {
  switch (q.kind) {
    case 'skillMin': return d.skillMin[q.skill] || 0;
    case 'actQty': return d.acts[q.act] || 0;
    case 'xp': return d.core;
    case 'skills': return Object.keys(d.skillPos).length;
    case 'logs': return new Set(d.list.filter(e => !e.k && e.x > 0).map(e => e.a)).size;
    case 'levers': return S.events.filter(e => e.k === 'lv' && dayKey(e.t) === k).length;
    case 'clean': return d.bad === 0 && d.core > 0 ? 1 : 0;
  }
  return 0;
}
export function cleanClaimable(k) { const d = dayData(k); return k === todayKey() && gameHour() >= 21 && d.bad === 0 && d.core > 0; }
function dayTs(k) { return k === todayKey() ? Date.now() : keyToDate(k).getTime() + (S.dayStart || 0) * 3600000 + 6 * 3600000; }
// keeps quest rewards consistent with the day's logs; returns newly completed quests
export function reconcile(k) {
  const added = [];
  const recent = k === todayKey() || k === addDays(todayKey(), -1);
  const qs = questsFor(k);
  for (const q of qs) {
    const d = dayData(k);
    const ev = d.quests[q.id];
    const done = questProgress(q, d, k) >= q.target;
    if (q.kind === 'clean') { if (ev && d.bad > 0) removeEvent(ev.id); continue; }
    if (done && !ev && recent) { const e = { id: uid(), t: dayTs(k), a: q.id, q: 1, x: q.reward, s: 'bonus', u: 'once', k: 'q', m: 1 }; insert(e); added.push(q); }
    else if (!done && ev) removeEvent(ev.id);
  }
  const d = dayData(k);
  const all = qs.length === 3 && qs.every(q => d.quests[q.id]);
  if (all && !d.quests.sweep && recent) { insert({ id: uid(), t: dayTs(k) + 1, a: 'sweep', q: 1, x: SWEEP_BONUS, s: 'bonus', u: 'once', k: 'q', m: 1 }); added.push({ id: 'sweep', reward: SWEEP_BONUS }); }
  else if (!all && d.quests.sweep) removeEvent(d.quests.sweep.id);
  return added;
}
export function claimClean(k) {
  const q = questsFor(k).find(q => q.kind === 'clean'); if (!q || !cleanClaimable(k) || dayData(k).quests[q.id]) return [];
  insert({ id: uid(), t: Date.now(), a: q.id, q: 1, x: q.reward, s: 'bonus', u: 'once', k: 'q', m: 1 });
  return [q, ...reconcile(k)];
}

// ---------- Achievements ----------
export function checkAchievements() {
  const st = stats();
  const cleanBest = Math.max(0, ...(S.tracked || []).map(id => cleanStreak(id).best), 0);
  const s = { ...st, level: st.level, cleanBest, catalogCount: catalog().length, phoenix: S.flags.phoenix };
  const fresh = [];
  for (const a of ACHIEVEMENTS) if (!S.ach[a.id] && a.check(s)) { S.ach[a.id] = Date.now(); fresh.push(a); }
  return fresh;
}

// ---------- Snapshot / diff (for level-up / level-down effects) ----------
export function snapshot() {
  const st = stats();
  return { total: st.total, level: st.level, rankIdx: st.rank.idx, pct: st.lvl.pct, skills: Object.fromEntries(SKILLS.map(s => [s.id, st.skills[s.id].level])) };
}
export function trackLevelFlags(before, after) {
  if (after.level < before.level) S.flags.dropFrom = Math.max(S.flags.dropFrom || 0, before.level);
  if (after.level > before.level && S.flags.dropFrom && after.level >= S.flags.dropFrom) { S.flags.phoenix = true; S.flags.dropFrom = 0; }
}

// ---------- Backup ----------
export function exportJSON() { return JSON.stringify({ app: 'life-rpg', v: 1, exported: new Date().toISOString(), state: S }, null, 1); }
export function parseBackup(text) {
  const o = JSON.parse(text);
  if (!o || o.app !== 'life-rpg' || !o.state || !Array.isArray(o.state.events)) throw new Error('bad');
  return o.state;
}

// ---------- Goals / Forcefield ----------
export const LAYERS = ['vision', 'anti', 'mission', 'boss', 'levers', 'rules'];
export const LAYER_COLORS = {
  vision: ['#22d3ee', '#38bdf8'], anti: ['#f43f5e', '#fb7185'], mission: ['#a855f7', '#c084fc'],
  boss: ['#fb923c', '#f97316'], levers: ['#facc15', '#fde047'], rules: ['#f472b6', '#ec4899'],
};
export function goalDefaults() {
  return { vision: { text: '', notes: '' }, anti: { text: '', notes: '' }, mission: { text: '', notes: '' },
    boss: { name: '', date: '', reward: 250, notes: '' }, levers: [], rules: [], victories: [],
    aimlessPenaltyXp: 0, lastAimlessPenaltyDay: null };
}
// fills in the goals block for old saves / old backups; never invents goals
export function migrateGoals() {
  const d = goalDefaults();
  const g = S.goals && typeof S.goals === 'object' ? S.goals : {};
  for (const k of ['vision', 'anti', 'mission', 'boss']) g[k] = Object.assign({}, d[k], g[k] || {});
  for (const k of ['levers', 'rules', 'victories']) if (!Array.isArray(g[k])) g[k] = [];
  if (!Number.isFinite(+g.aimlessPenaltyXp) || g.aimlessPenaltyXp == null) g.aimlessPenaltyXp = 0;
  g.aimlessPenaltyXp = Math.max(0, Math.min(1000, Math.round(+g.aimlessPenaltyXp)));
  // first run of this feature: start the clock today, never charge for days before it existed
  if (!g.lastAimlessPenaltyDay) g.lastAimlessPenaltyDay = todayKey();
  S.goals = g;
  return g;
}
export function layerFilled(id) {
  const g = S.goals;
  switch (id) {
    case 'vision': case 'anti': case 'mission': return !!(g[id].text || '').trim();
    case 'boss': return !!(g.boss.name || '').trim();
    case 'levers': return g.levers.length > 0;
    case 'rules': return g.rules.length > 0;
  }
  return false;
}
export const forcefieldCount = () => LAYERS.filter(layerFilled).length;
export function daysBetween(a, b) { return Math.round((keyToDate(b) - keyToDate(a)) / DAY); }
const PENALTY_CAP = 30;
// returns { days, xp } if a penalty was applied, else null
export function applyAimlessPenalty() {
  const g = migrateGoals();
  const today = todayKey();
  if (hasAnyGoal()) { g.lastAimlessPenaltyDay = today; return null; }
  const n = daysBetween(g.lastAimlessPenaltyDay, today);
  if (n <= 0) { if (n < 0) g.lastAimlessPenaltyDay = today; return null; }
  const days = Math.min(n, PENALTY_CAP), amount = g.aimlessPenaltyXp;
  let total = 0;
  if (amount > 0) for (let i = days; i >= 1; i--) {
    const k = addDays(today, 1 - i);
    insert({ id: uid(), t: dayTs(k), a: 'aimless', q: 1, x: -amount, s: 'none', u: 'once', k: 'pen', m: 1 });
    total += amount;
  }
  g.lastAimlessPenaltyDay = today;
  save();
  return amount > 0 ? { days, xp: total } : null;
}
const gid = () => 'g_' + uid();
export function leverEvent(id, k = todayKey()) { return S.events.find(e => e.k === 'lv' && e.a === id && dayKey(e.t) === k); }
export function toggleLever(id) {
  const lv = S.goals.levers.find(l => l.id === id); if (!lv) return null;
  const done = leverEvent(id);
  if (done) { removeEvent(done.id); return { undone: true, e: done }; }
  const e = { id: uid(), t: Date.now(), a: id, q: 1, x: lv.xp, s: 'none', u: 'once', k: 'lv', n: lv.label, m: 1 };
  insert(e); return { undone: false, e };
}
export function addLever(label, xp) { const l = { id: gid(), label, xp }; S.goals.levers.push(l); return l; }
export function deleteLever(id) { S.goals.levers = S.goals.levers.filter(l => l.id !== id); }
export function addRule(text) { const r = { id: gid(), text }; S.goals.rules.push(r); return r; }
export function deleteRule(id) { S.goals.rules = S.goals.rules.filter(r => r.id !== id); }
export function defeatBoss() {
  const b = S.goals.boss; if (!(b.name || '').trim()) return null;
  const reward = Math.max(0, Math.round(+b.reward || 0));
  const e = { id: uid(), t: Date.now(), a: 'boss', q: 1, x: reward, s: 'none', u: 'once', k: 'boss', n: b.name, m: 1 };
  insert(e);
  S.goals.victories.push({ id: gid(), name: b.name, date: b.date || '', t: Date.now(), xp: reward });
  S.goals.boss = { name: '', date: '', reward: b.reward ?? 250, notes: '' };
  return e;
}
export function leversDoneToday() { const k = todayKey(); return S.goals.levers.filter(l => leverEvent(l.id, k)).length; }


// ---------- Challenges / Mini-Goals ----------
export function migrateChallenges() {
  if (!Array.isArray(S.challenges)) S.challenges = [];
  for (const c of S.challenges) {
    c.items = Array.isArray(c.items) ? c.items : [];
    c.days = Math.max(1, Math.min(365, Math.round(+c.days || 14)));
    c.bonus = Math.max(0, Math.round(+c.bonus || 0));
    if (!c.start) c.start = todayKey();
    if (c.status !== 'done') c.status = 'active';
    for (const k of ['desc', 'motto', 'protocol']) if (typeof c[k] !== 'string') c[k] = '';
  }
  return S.challenges;
}
export const activeChallenges = () => (S.challenges || []).filter(c => c.status === 'active');
export const completedChallenges = () => (S.challenges || []).filter(c => c.status === 'done');
export const getChallenge = id => (S.challenges || []).find(c => c.id === id);
export const hasAnyGoal = () => forcefieldCount() > 0 || activeChallenges().length > 0;
const cid = () => 'ch_' + uid();
export function saveChallenge(data, id) {
  migrateChallenges();
  let c = id ? getChallenge(id) : null;
  if (!c) { c = { id: cid(), created: Date.now(), status: 'active' }; S.challenges.push(c); }
  Object.assign(c, {
    title: data.title, desc: data.desc || '', motto: data.motto || '', protocol: data.protocol || '',
    days: Math.max(1, Math.min(365, Math.round(+data.days || 14))), start: data.start || c.start || todayKey(),
    bonus: Math.max(0, Math.min(10000, Math.round(+data.bonus || 0))),
    items: (data.items || []).map(it => ({ id: it.id || cid(), label: it.label, xp: Math.max(0, Math.min(1000, Math.round(+it.xp || 0))) })),
    updatedAt: Date.now(),
  });
  return c;
}
export function deleteChallenge(id) {
  S.challenges = (S.challenges || []).filter(c => c.id !== id);
  // remove its completion bonus event if any (daily ticks stay in history as earned XP)
  S.events = S.events.filter(e => !(e.k === 'chb' && e.c === id)); dirty();
}
export const chEnd = c => addDays(c.start, c.days - 1);
export function chDayIndex(c, k = todayKey()) { return daysBetween(c.start, k) + 1; }
const chEvents = () => S.events.filter(e => e.k === 'ch');
export function chItemEvent(itemId, k = todayKey(), challengeId) {
  return S.events.find(e => e.k === 'ch' && e.a === itemId && dayKey(e.t) === k && (!challengeId || e.c === challengeId));
}
export function chDayScore(c, k) {
  const ids = new Set(c.items.map(i => i.id));
  const done = new Set(S.events.filter(e => e.k === 'ch' && e.c === c.id && ids.has(e.a) && dayKey(e.t) === k).map(e => e.a));
  return { done: done.size, total: c.items.length };
}
// A challenge day can be edited when it has started, is not in the future, and still belongs to the run.
export function chDayOpen(c, k) {
  if (!c || !k) return false;
  const today = todayKey(), end = chEnd(c);
  if (k < c.start || k > today || k > end) return false;
  if (c.status === 'done' && c.completedDay && k > c.completedDay) return false;
  return true;
}
export function chLastEditableDay(c) {
  const today = todayKey(), end = chEnd(c);
  let last = today < end ? today : end;
  if (c.status === 'done' && c.completedDay && c.completedDay < last) last = c.completedDay;
  return last < c.start ? null : last;
}
export function chStats(c) {
  const today = todayKey(), end = chEnd(c);
  const idx = chDayIndex(c, today);
  const lastK = c.status === 'done' && c.completedDay ? (c.completedDay < end ? c.completedDay : end) : (today < end ? today : end);
  let sum = 0, full = 0, counted = 0;
  if (c.items.length && lastK >= c.start) {
    for (let k = c.start; k <= lastK; k = addDays(k, 1)) {
      const s = chDayScore(c, k); counted++; sum += s.done / s.total; if (s.done === s.total) full++;
    }
  }
  return { idx, dayNum: Math.max(0, Math.min(c.days, idx)), upcoming: idx < 1, finished: today > end, end,
    today: chDayScore(c, today), rate: counted ? sum / counted : 0, perfectDays: full, countedDays: counted };
}
export function toggleChItem(challengeId, itemId, k = todayKey()) {
  const c = getChallenge(challengeId); if (!c) return null;
  const it = c.items.find(i => i.id === itemId); if (!it) return null;
  const today = todayKey();
  // Normal view still ticks today on an active challenge, including the day after the listed duration.
  const liveToday = k === today && c.status === 'active' && today >= c.start;
  if (!liveToday && !chDayOpen(c, k)) return null;
  const matches = S.events.filter(e => e.k === 'ch' && e.a === itemId && e.c === c.id && dayKey(e.t) === k);
  if (matches.length) {
    for (const ev of matches) removeEvent(ev.id);
    return { undone: true, e: matches[0], k };
  }
  const e = { id: uid(), t: k === today ? Date.now() : dayTs(k), a: itemId, c: c.id, q: 1, x: it.xp, s: 'none', u: 'once', k: 'ch', n: it.label, cn: c.title, m: 1 };
  insert(e); return { undone: false, e, k };
}
export function completeChallenge(id) {
  const c = getChallenge(id); if (!c || c.status !== 'active') return null;
  c.status = 'done'; c.completedAt = Date.now(); c.completedDay = todayKey(); c.updatedAt = Date.now();
  const e = { id: uid(), t: Date.now(), a: c.id, c: c.id, q: 1, x: c.bonus, s: 'none', u: 'once', k: 'chb', n: c.title, m: 1 };
  insert(e); return e;
}
export function reopenChallenge(id) {
  const c = getChallenge(id); if (!c) return;
  c.status = 'active'; delete c.completedAt; delete c.completedDay; c.updatedAt = Date.now();
  S.events = S.events.filter(e => !(e.k === 'chb' && e.c === id)); dirty();
}
