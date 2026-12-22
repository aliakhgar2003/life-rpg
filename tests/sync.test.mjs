import { mergeStates, noteLocalChanges, noteReset, stampExisting, emptyMeta } from '../js/sync-merge.js';
import { encryptDoc, decryptDoc, generateCode, pairingPayload, parsePairing, envelopeLooksEncrypted } from '../js/sync-crypto.js';
import { createMemoryStore } from '../js/sync-store.js';
import { qrMatrix } from '../js/qr.js';

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  ok  ' + msg); }
  else { failed++; console.error('  FAIL  ' + msg); }
}
function eq(a, b, msg) { assert(JSON.stringify(a) === JSON.stringify(b), msg + (JSON.stringify(a) === JSON.stringify(b) ? '' : `\n    got ${JSON.stringify(a)}\n    exp ${JSON.stringify(b)}`)); }

function base(extra = {}) {
  return {
    v: 1, created: 1000, name: 'Ali', lang: 'en', sound: true, haptics: true, dayStart: 4, photo: null,
    events: [], custom: [], ach: {}, tracked: ['porn', 'scroll', 'junk'], lastBackup: 0, lastWeekShown: '', flags: {}, welcomed: true,
    goals: {
      vision: { text: 'Build a calm strong life', notes: '' },
      anti: { text: 'Stay stuck and numb', notes: '' },
      mission: { text: 'Ship the year', notes: '' },
      boss: { name: 'Launch', date: '2026-12-31', reward: 250, notes: '' },
      levers: [{ id: 'lv1', label: 'Walk', xp: 25 }],
      rules: [{ id: 'r1', text: 'No doomscroll' }],
      victories: [],
      aimlessPenaltyXp: 25, lastAimlessPenaltyDay: '2026-12-01',
    },
    challenges: [{
      id: 'ch1', created: 1500, updatedAt: 1500, status: 'active', title: 'Reclaim mornings', desc: '', motto: '', protocol: '',
      days: 14, start: '2026-12-10', bonus: 300, items: [{ id: 'it1', label: 'Wake at 7', xp: 10 }],
    }],
    ...extra,
  };
}
const ev = (id, t, x, extra = {}) => ({ id, t, mt: t, a: 'gym', q: 30, x, s: 'body', u: 'min', m: 1, ...extra });

async function push(store, code, device) {
  await store.write(await encryptDoc(code, { v: 1, state: device.state, meta: device.meta }));
}
async function pullMerge(store, code, device) {
  const got = await store.read();
  if (!got) return device;
  const remote = await decryptDoc(code, got.envelope);
  const merged = mergeStates(device.state, remote.state, device.meta, remote.meta);
  device.state = merged.state;
  device.meta = merged.meta;
  return device;
}
async function sync(store, code, device) {
  await pullMerge(store, code, device);
  await push(store, code, device);
}

console.log('merge: independent logs both directions');
{
  const a = { state: base({ events: [ev('a1', 2000, 180)] }), meta: stampExisting(base(), emptyMeta(), 1000) };
  const b = { state: base({ events: [ev('b1', 3000, 120, { a: 'study', s: 'know' })] }), meta: stampExisting(base(), emptyMeta(), 1000) };
  a.meta = noteLocalChanges(base(), a.state, a.meta, 2000);
  b.meta = noteLocalChanges(base(), b.state, b.meta, 3000);
  const ab = mergeStates(a.state, b.state, a.meta, b.meta);
  const ba = mergeStates(b.state, a.state, b.meta, a.meta);
  const ids = s => s.events.map(e => e.id).sort();
  eq(ids(ab.state), ['a1', 'b1'], 'A←B keeps both logs');
  eq(ids(ba.state), ['a1', 'b1'], 'B←A keeps both logs');
  assert(ab.state.events.reduce((n, e) => n + e.x, 0) === 300, 'merged XP is the sum of both devices');
  assert(ab.state.goals.vision.text.includes('calm'), 'Vision preserved');
  assert(ab.state.goals.anti.text.includes('numb'), 'Anti-Vision preserved');
  assert(ab.state.challenges.some(c => c.id === 'ch1'), 'Challenge preserved');
}

console.log('merge: offline edits then catch-up');
{
  const code = generateCode();
  const store = createMemoryStore();
  const start = base({ events: [ev('seed', 2000, 50)] });
  const phone = { state: structuredClone(start), meta: stampExisting(start, emptyMeta(), 1000) };
  const laptop = { state: structuredClone(start), meta: stampExisting(start, emptyMeta(), 1000) };
  await push(store, code, phone);
  await sync(store, code, laptop);

  const phonePrev = structuredClone(phone.state);
  phone.state.events.push(ev('p-off', 4000, 90));
  phone.meta = noteLocalChanges(phonePrev, phone.state, phone.meta, 4000);

  const lapPrev = structuredClone(laptop.state);
  laptop.state.events.push(ev('l-off', 5000, 40, { a: 'read', s: 'know' }));
  laptop.state.goals.vision = { text: 'Updated vision from laptop', notes: 'n' };
  laptop.meta = noteLocalChanges(lapPrev, laptop.state, laptop.meta, 5000);

  await sync(store, code, phone);
  await sync(store, code, laptop);
  await sync(store, code, phone);

  const idsP = phone.state.events.map(e => e.id).sort();
  const idsL = laptop.state.events.map(e => e.id).sort();
  eq(idsP, ['l-off', 'p-off', 'seed'], 'phone caught laptop offline log');
  eq(idsL, ['l-off', 'p-off', 'seed'], 'laptop caught phone offline log');
  assert(phone.state.goals.vision.text === 'Updated vision from laptop', 'later vision edit wins on phone');
  assert(laptop.state.goals.vision.text === 'Updated vision from laptop', 'later vision edit stays on laptop');
}

console.log('merge: deletions do not resurrect');
{
  const code = generateCode();
  const store = createMemoryStore();
  const start = base({ events: [ev('keep', 2000, 50), ev('gone', 2500, 70)] });
  const phone = { state: structuredClone(start), meta: stampExisting(start, emptyMeta(), 1000) };
  const laptop = { state: structuredClone(start), meta: stampExisting(start, emptyMeta(), 1000) };
  await push(store, code, phone);
  await sync(store, code, laptop);

  const prev = structuredClone(phone.state);
  phone.state.events = phone.state.events.filter(e => e.id !== 'gone');
  phone.meta = noteLocalChanges(prev, phone.state, phone.meta, 6000);
  await sync(store, code, phone);
  await sync(store, code, laptop);
  await sync(store, code, phone);

  assert(!phone.state.events.some(e => e.id === 'gone'), 'deleted log stays gone on phone');
  assert(!laptop.state.events.some(e => e.id === 'gone'), 'deleted log does not reappear on laptop');
  assert(laptop.state.events.some(e => e.id === 'keep'), 'undeleted log remains');
}

console.log('merge: challenge ticks and goal lists');
{
  const aState = base({
    events: [ev('tickA', 7000, 10, { k: 'ch', a: 'it1', c: 'ch1', u: 'once', q: 1, s: 'none' })],
  });
  const bState = base({
    events: [ev('levB', 7100, 25, { k: 'lv', a: 'lv1', u: 'once', q: 1, s: 'none' })],
    goals: { ...base().goals, levers: [{ id: 'lv1', label: 'Walk', xp: 25 }, { id: 'lv2', label: 'Read', xp: 20 }] },
  });
  const a = { state: aState, meta: noteLocalChanges(base(), aState, stampExisting(base(), emptyMeta(), 1000), 7000) };
  const b = { state: bState, meta: noteLocalChanges(base(), bState, stampExisting(base(), emptyMeta(), 1000), 7100) };
  const m = mergeStates(a.state, b.state, a.meta, b.meta);
  assert(m.state.events.some(e => e.id === 'tickA'), 'challenge tick kept');
  assert(m.state.events.some(e => e.id === 'levB'), 'lever tick kept');
  assert(m.state.goals.levers.some(l => l.id === 'lv2'), 'new lever from other device kept');
}

console.log('merge: empty device does not wipe profile');
{
  const full = base({ events: [ev('x', 2000, 80)] });
  const empty = {
    v: 1, created: 9000, name: '', lang: 'en', sound: true, haptics: true, dayStart: 4, photo: null,
    events: [], custom: [], ach: {}, tracked: ['porn', 'scroll', 'junk'], lastBackup: 0, lastWeekShown: '', flags: {}, welcomed: false,
    goals: { vision: { text: '', notes: '' }, anti: { text: '', notes: '' }, mission: { text: '', notes: '' }, boss: { name: '', date: '', reward: 250, notes: '' }, levers: [], rules: [], victories: [], aimlessPenaltyXp: 25, lastAimlessPenaltyDay: '2026-12-22' },
    challenges: [],
  };
  const m = mergeStates(empty, full, stampExisting(empty, emptyMeta(), 0), stampExisting(full, emptyMeta(), 1000));
  assert(m.state.name === 'Ali', 'name preserved against empty device');
  assert(m.state.goals.vision.text.includes('calm'), 'vision preserved against empty device');
  assert(m.state.events.some(e => e.id === 'x'), 'XP events preserved against empty device');
}

console.log('merge: duplicate quest rewards collapse');
{
  const a = base({ events: [{ id: 'qA', t: 8000, mt: 8000, a: 'q1', q: 1, x: 60, s: 'bonus', u: 'once', k: 'q', m: 1 }] });
  const b = base({ events: [{ id: 'qB', t: 8100, mt: 8100, a: 'q1', q: 1, x: 60, s: 'bonus', u: 'once', k: 'q', m: 1 }] });
  const m = mergeStates(a, b, stampExisting(a, emptyMeta(), 1000), stampExisting(b, emptyMeta(), 1000));
  assert(m.state.events.filter(e => e.k === 'q' && e.a === 'q1').length === 1, 'same-day quest reward is not doubled');
}

console.log('merge: reset does not revive old XP');
{
  const start = base({ events: [ev('old', 2000, 500)] });
  const phone = { state: structuredClone(start), meta: stampExisting(start, emptyMeta(), 1000) };
  phone.meta = noteReset(phone.state, phone.meta, 9000);
  phone.state = base({ created: 9000, name: '', welcomed: true, events: [], goals: { ...base().goals, vision: { text: '', notes: '' }, anti: { text: '', notes: '' } }, challenges: [] });
  const laptop = { state: structuredClone(start), meta: stampExisting(start, emptyMeta(), 1000) };
  const m = mergeStates(laptop.state, phone.state, laptop.meta, phone.meta);
  assert(!m.state.events.some(e => e.id === 'old'), 'reset tombstones old XP so it does not return');
}

console.log('crypto: ciphertext only, wrong code fails');
{
  const code = generateCode();
  const doc = { state: base({ events: [ev('secret', 1, 10)] }), meta: emptyMeta() };
  const env = await encryptDoc(code, doc);
  assert(envelopeLooksEncrypted(env), 'envelope is marked encrypted');
  const dumped = JSON.stringify(env);
  assert(!dumped.includes('Ali'), 'ciphertext does not contain profile name');
  assert(!dumped.includes('calm strong'), 'ciphertext does not contain Vision');
  assert(!dumped.includes('secret'), 'ciphertext does not contain event ids');
  const back = await decryptDoc(code, env);
  eq(back.state.events[0].id, 'secret', 'roundtrip decrypt restores payload');
  let failedWrong = false;
  try { await decryptDoc(generateCode(), env); } catch (e) { failedWrong = true; }
  assert(failedWrong, 'wrong sync code cannot decrypt');
  const parsed = parsePairing(pairingPayload(code));
  assert(parsed && parsed.code === code, 'pairing text is the sync code itself');
  assert(parsePairing(code.replace(/-/g, ''))?.code === code, 'unformatted sync code parses');
}

console.log('qr: matrix looks like a QR');
{
  const m = qrMatrix('ABCD-EFGH-JKLM-NPQR-STUV');
  assert(m.length >= 21 && m.length === m[0].length, 'QR matrix is square');
  assert(m[0][0] === 1 && m[0][6] === 1 && m[6][0] === 1, 'QR finder pattern present');
}

if (failed) {
  console.error(`\n${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\n${passed} passed`);
