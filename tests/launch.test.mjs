const store = {};
globalThis.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
};

const E = await import('../js/engine.js');
const { ACTIVITIES, HABITS, suggestedXp } = await import('../js/content.js');

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  ok  ' + msg); }
  else { failed++; console.error('  FAIL  ' + msg); }
}

function reset() {
  for (const k of Object.keys(store)) delete store[k];
  E.resetAll();
  E.S.welcomed = true;
}

console.log('launch: new players start with an empty catalog');
{
  reset();
  assert(ACTIVITIES.length === 0 && HABITS.length === 0, 'built-in good and bad catalogs are empty');
  assert(E.catalog().length === 0, 'a fresh save has no habits or activities');
  assert(E.S.tracked.length === 0, 'no clean-streak habits are preselected');
  assert(E.questsFor(E.todayKey()).length === 0, 'daily quests stay locked until the player adds an action');
  assert(E.S.goals.aimlessPenaltyXp === 0, 'aimless penalty starts off for a public launch');
}

console.log('launch: XP rates and diminishing returns stay consistent');
{
  reset();
  assert(suggestedXp('min') === 2, 'one focused minute is 2 XP');
  assert(suggestedXp('once') === 25, 'a once-a-day win is 25 XP');
  assert(suggestedXp('once', true) === -40, 'a once-a-day slip is -40 XP');
  assert(E.timeXp(2, 0, 30) === 60, '30 focused minutes earn 60 XP');
  assert(E.timeXp(2, 60, 30) === 30, 'minutes after the first hour earn half XP');
  assert(E.timeXp(2, 120, 40) === 20, 'minutes after two hours earn a quarter XP');

  const item = E.saveCustom({ name: 'Deep work', skill: 'work', unit: 'min', xp: 2, emoji: '💻' });
  const first = E.preview(item, 60);
  assert(first.base === 120 && first.x === Math.round(120 * E.multFor(E.todayKey())), 'the first hour pays the full minute rate');
  E.logActivity(item.id, 60);
  const second = E.preview(item, 60);
  assert(second.faded && second.base === 60, 'the second hour of the same item pays half');
}

console.log('launch: once-a-day items cannot be farmed');
{
  reset();
  const item = E.saveCustom({ name: 'Sleep on time', skill: 'mind', unit: 'once', xp: 25 });
  assert(E.logActivity(item.id, 1), 'the first once-a-day log is accepted');
  assert(E.logActivity(item.id, 1) == null, 'a second log of the same once-a-day item is blocked');
}

console.log('launch: old personal saves keep only the items that player used');
{
  reset();
  E.replaceState({
    v: 1, created: Date.now(), name: 'Ali', lang: 'fa', events: [
      { id: 'e1', t: Date.now(), a: 'gym', q: 45, x: 270, s: 'body', u: 'min', m: 1 },
    ],
    custom: [], tracked: ['porn'],
  });
  const ids = E.catalog().map(c => c.id).sort();
  assert(ids.includes('gym') && ids.includes('porn'), 'used legacy items migrate into the personal catalog');
  assert(!ids.includes('sale') && !ids.includes('scroll'), 'unused personal defaults are not added');
  assert(E.item('gym')?.fa === 'تمرین قدرتی', 'migrated items keep bilingual names');
}

if (failed) {
  console.error(`\n${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\n${passed} passed`);
