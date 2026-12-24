import { mergeStates, noteLocalChanges, stampExisting, emptyMeta } from '../js/sync-merge.js';

const store = {};
globalThis.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
};

const E = await import('../js/engine.js');

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  ok  ' + msg); }
  else { failed++; console.error('  FAIL  ' + msg); }
}
function eq(a, b, msg) { assert(JSON.stringify(a) === JSON.stringify(b), msg + (JSON.stringify(a) === JSON.stringify(b) ? '' : `\n    got ${JSON.stringify(a)}\n    exp ${JSON.stringify(b)}`)); }

function reset() {
  for (const k of Object.keys(store)) delete store[k];
  E.resetAll();
  E.S.welcomed = true;
  E.S.dayStart = 4;
}

function startChallenge(extra = {}) {
  const today = E.todayKey();
  const start = extra.start || E.addDays(today, -2);
  return E.saveChallenge({
    title: extra.title || 'Reclaim Your Mind — 14-Day Mental Reset',
    desc: extra.desc || 'Standalone reset',
    motto: '', protocol: '',
    days: extra.days || 14,
    start,
    bonus: extra.bonus ?? 300,
    items: extra.items || [
      { id: 'it-a', label: 'No scroll', xp: 15 },
      { id: 'it-b', label: 'Walk', xp: 15 },
    ],
  });
}

console.log('challenges: past-day edit backfills ticks and progress');
{
  reset();
  const c = startChallenge();
  const today = E.todayKey();
  const missed = E.addDays(today, -1);
  const before = E.chStats(c);
  assert(before.today.done === 0, 'today starts unticked');
  assert(E.chDayScore(c, missed).done === 0, 'missed day starts empty');
  assert(E.toggleChItem(c.id, 'it-a')?.e, 'normal today tick still works');
  const todayXp = E.stats().total;

  const tick = E.toggleChItem(c.id, 'it-a', missed);
  assert(tick && !tick.undone, 'edit mode can complete a missed past item');
  assert(E.dayKey(tick.e.t) === missed, 'backfilled tick is stored on the missed day');
  assert(tick.e.x === 15, 'backfilled tick awards the same XP as a normal tick');
  E.toggleChItem(c.id, 'it-b', missed);
  const score = E.chDayScore(c, missed);
  eq(score, { done: 2, total: 2 }, 'missed day can be fully completed');
  const after = E.chStats(c);
  assert(after.perfectDays === before.perfectDays + 1, 'perfect-day count includes the backfilled day');
  assert(after.rate > before.rate, 'completion rate rises after the backfill');
  assert(E.stats().total === todayXp + 30, 'XP total includes the backfilled ticks');
  assert(E.stats().level >= 1, 'level is derived from the updated XP total');

  const undone = E.toggleChItem(c.id, 'it-a', missed);
  assert(undone && undone.undone, 'a mistaken past tick can be unmarked');
  eq(E.chDayScore(c, missed), { done: 1, total: 2 }, 'unmarking updates that day’s score');
  assert(E.stats().total === todayXp + 15, 'unmarking removes the backfilled XP');
}

console.log('challenges: future days stay locked');
{
  reset();
  const c = startChallenge({ start: E.todayKey() });
  const future = E.addDays(E.todayKey(), 1);
  assert(!E.chDayOpen(c, future), 'tomorrow is not editable');
  assert(E.toggleChItem(c.id, 'it-a', future) == null, 'future ticks are rejected');
  assert(E.chDayScore(c, future).done === 0, 'future day stays empty');
  const pastBeforeStart = E.addDays(c.start, -1);
  assert(E.toggleChItem(c.id, 'it-a', pastBeforeStart) == null, 'days before the start stay locked');
}

console.log('challenges: standalone 14-day reset and completed challenges');
{
  reset();
  const c = startChallenge({ days: 14, start: E.addDays(E.todayKey(), -5) });
  const day3 = E.addDays(c.start, 2);
  assert(E.chDayOpen(c, day3), 'an earlier day of a 14-day standalone challenge is editable');
  E.toggleChItem(c.id, 'it-a', day3);
  E.toggleChItem(c.id, 'it-b', day3);
  assert(E.chDayScore(c, day3).done === 2, 'standalone challenge past day can be completed');
  E.completeChallenge(c.id);
  const day4 = E.addDays(c.start, 3);
  assert(E.chDayOpen(c, day4), 'completed challenges can still correct days inside the run');
  E.toggleChItem(c.id, 'it-a', day4);
  assert(E.chDayScore(c, day4).done === 1, 'edit works after the challenge is marked complete');
}

console.log('challenges: existing saves without new fields still load');
{
  reset();
  const today = E.todayKey();
  E.replaceState({
    v: 1, created: Date.now(), name: 'Ali', lang: 'en', events: [],
    challenges: [{ id: 'old1', created: 1, status: 'active', title: 'Old', days: 7, start: E.addDays(today, -1), bonus: 100, items: [{ id: 'z', label: 'Read', xp: 10 }] }],
  });
  const c = E.getChallenge('old1');
  assert(c && c.items.length === 1, 'legacy challenge backup still migrates');
  const missed = E.addDays(today, -1);
  assert(E.toggleChItem('old1', 'z', missed)?.e, 'legacy challenge can backfill a missed day');
}

console.log('merge: backfilled challenge ticks sync, unmarks do not resurrect');
{
  const today = '2026-12-24';
  const missedTs = new Date(2026, 11, 23, 16).getTime();
  const tick = (id, mt) => ({ id, t: missedTs, mt, a: 'it1', c: 'ch1', q: 1, x: 10, s: 'none', u: 'once', k: 'ch', n: 'Wake at 7', m: 1 });
  const base = {
    v: 1, created: 1000, name: 'Ali', lang: 'en', sound: true, haptics: true, dayStart: 4, photo: null,
    events: [], custom: [], ach: {}, tracked: ['porn'], lastBackup: 0, lastWeekShown: '', flags: {}, welcomed: true,
    goals: { vision: { text: '', notes: '' }, anti: { text: '', notes: '' }, mission: { text: '', notes: '' }, boss: { name: '', date: '', reward: 250, notes: '' }, levers: [], rules: [], victories: [], aimlessPenaltyXp: 25, lastAimlessPenaltyDay: today },
    challenges: [{ id: 'ch1', created: 1500, updatedAt: 1500, status: 'active', title: 'Reclaim Your Mind', desc: '', motto: '', protocol: '', days: 14, start: '2026-12-10', bonus: 300, items: [{ id: 'it1', label: 'Wake at 7', xp: 10 }] }],
  };

  const phoneStart = structuredClone(base);
  const laptopStart = structuredClone(base);
  const phone = { state: structuredClone(phoneStart), meta: stampExisting(phoneStart, emptyMeta(), 1000) };
  const laptop = { state: structuredClone(laptopStart), meta: stampExisting(laptopStart, emptyMeta(), 1000) };

  const phonePrev = structuredClone(phone.state);
  phone.state.events.push(tick('bf1', 5000));
  phone.meta = noteLocalChanges(phonePrev, phone.state, phone.meta, 5000);
  let m = mergeStates(laptop.state, phone.state, laptop.meta, phone.meta);
  assert(m.state.events.some(e => e.id === 'bf1'), 'backfilled tick reaches the other device');

  laptop.state = m.state; laptop.meta = m.meta;
  const lapPrev = structuredClone(laptop.state);
  laptop.state.events = laptop.state.events.filter(e => e.id !== 'bf1');
  laptop.meta = noteLocalChanges(lapPrev, laptop.state, laptop.meta, 8000);
  m = mergeStates(phone.state, laptop.state, phone.meta, laptop.meta);
  assert(!m.state.events.some(e => e.k === 'ch' && e.a === 'it1'), 'unmarked backfill stays gone after merge');

  // Same day ticked independently on both devices, then unmarked on one: the other copy must not revive it.
  const aState = structuredClone(base); aState.events = [tick('indA', 6000)];
  const bState = structuredClone(base); bState.events = [tick('indB', 6100)];
  const aMeta = noteLocalChanges(base, aState, stampExisting(base, emptyMeta(), 1000), 6000);
  const bMeta = noteLocalChanges(base, bState, stampExisting(base, emptyMeta(), 1000), 6100);
  const both = mergeStates(aState, bState, aMeta, bMeta);
  assert(both.state.events.filter(e => e.k === 'ch').length === 1, 'independent same-day ticks collapse to one');
  const afterUnmark = structuredClone(both.state);
  afterUnmark.events = afterUnmark.events.filter(e => e.k !== 'ch');
  const unmarkMeta = noteLocalChanges(both.state, afterUnmark, both.meta, 9000);
  const stale = mergeStates(afterUnmark, bState, unmarkMeta, bMeta);
  assert(!stale.state.events.some(e => e.k === 'ch'), 'unmark beats a stale independent tick from the other device');

  // A later re-tick after an unmark must survive.
  const retickState = structuredClone(afterUnmark);
  retickState.events = [tick('again', 9500)];
  const retickMeta = noteLocalChanges(afterUnmark, retickState, unmarkMeta, 9500);
  const revived = mergeStates(retickState, afterUnmark, retickMeta, unmarkMeta);
  assert(revived.state.events.some(e => e.id === 'again'), 'a later re-tick after unmark is kept');
}

if (failed) {
  console.error(`\n${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\n${passed} passed`);
