import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(root, 'css/app.css'), 'utf8');
const main = fs.readFileSync(path.join(root, 'js/main.js'), 'utf8');
const engine = fs.readFileSync(path.join(root, 'js/engine.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  ok  ' + msg); }
  else { failed++; console.error('  FAIL  ' + msg); }
}

const compact = css.replace(/\s+/g, '');

console.log('layout: desktop Home stacks challenge cards instead of pinning them to one cell');
{
  assert(compact.includes('#view[data-tab="home"]>.pinned:not(.ch-home),#view[data-tab="home"]>.aimless,#view[data-tab="home"]>.aimless-soft{grid-row:auto}'),
    'mission and aimless cards auto-place on desktop Home instead of sharing a stretched row');
  assert(!compact.includes('#view[data-tab="home"]>.hero{grid-row:1/span40}'),
    'the hero no longer spans dozens of rows and leave a gap above Skills');
  assert(compact.includes('#view[data-tab="home"]>.ch-home{grid-row:auto}'),
    'each Home challenge card auto-places onto its own row');
  assert(compact.includes('grid-auto-flow:dense'),
    'desktop Home backfills the left column so Skills sits under the hero');
  assert(main.includes('class="card pinned ch-home"'),
    'Home still renders one challenge card per active challenge');
}

console.log('layout: long challenge calendars stay compact and complete');
{
  assert(main.includes("c.days > 35 ? ' long' : ''"), 'calendars longer than 35 days get the compact grid class');
  assert(compact.includes('.ch-grid.long{'), 'compact long-calendar styles exist');
  assert(compact.includes('max-height:228px') && compact.includes('overflow:auto'), 'long calendars scroll inside a bounded box');
  assert(compact.includes('.ch-grid.long.editing{max-height:280px}'), 'edit-days mode keeps the long calendar reachable');
  assert(main.includes('for (let i = 0; i < c.days; i++)'), 'every challenge day is still rendered');
  assert(main.includes('revealChallengeDays'), 'the compact calendar scrolls the selected or current day into view');
}

console.log('layout: mixed Persian/English titles keep stored order without rewriting data');
{
  assert(main.includes('function chTitleHtml'), 'challenge titles go through a bidi helper');
  assert(main.includes('chTitleHtml(c.title, \'h3\')') && main.includes('chTitleHtml(c.title, \'b\')'),
    'Goals and Home titles use the helper');
  assert(compact.includes('.ch-mixed{unicode-bidi:isolate;text-align:start}'),
    'mixed titles are isolated so surrounding layout does not reorder them');
}

console.log('layout: version and service worker cache bump together');
{
  assert(engine.includes("export const APP_VERSION = '2.0.0'"), 'app version is 2.0.0');
  assert(sw.includes("const VERSION = 'life-rpg-launch-200'"), 'service worker cache name is life-rpg-launch-200');
}

if (failed) {
  console.error(`\n${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\n${passed} passed`);
