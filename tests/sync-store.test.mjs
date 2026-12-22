import http from 'node:http';
import { readFileSync } from 'node:fs';
import { encryptDoc, generateCode, envelopeLooksEncrypted } from '../js/sync-crypto.js';
import { createAppsScriptStore, deriveAccess } from '../js/sync-store.js';
import { configuredSyncUrl } from '../js/sync-config.js';

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log('  ok  ' + msg); }
  else { failed++; console.error('  FAIL  ' + msg); }
}

function looksEncrypted(env) {
  return !!(env && env.app === 'life-rpg-sync' && env.alg === 'A256GCM' && env.ct && env.salt && env.iv && !env.state && !env.events && !env.name && !env.goals);
}

function startFakeAppsScript() {
  const files = new Map();
  const seen = [];
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    seen.push({
      method: req.method,
      url: req.url,
      contentType: req.headers['content-type'] || '',
      body: raw,
    });

    // Mimic Apps Script: POST /exec -> 302 to script.googleusercontent.com-like path, then GET returns the payload.
    if (req.url === '/exec' && req.method === 'POST') {
      const id = 'r' + Math.random().toString(36).slice(2);
      server._pending = server._pending || new Map();
      server._pending.set(id, raw);
      res.writeHead(302, { Location: '/macros/echo?key=' + id });
      res.end();
      return;
    }
    if (req.url.startsWith('/macros/echo')) {
      const id = new URL(req.url, 'http://127.0.0.1').searchParams.get('key');
      const body = (server._pending && server._pending.get(id)) || '{}';
      let data = {};
      try { data = JSON.parse(body); } catch (e) { data = {}; }
      const slot = String(data.slot || '');
      const cap = String(data.cap || '');
      const send = (code, obj) => {
        res.writeHead(code, {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(JSON.stringify(obj));
      };
      if (!/^[a-f0-9]{64}$/.test(slot) || !/^[a-f0-9]{64}$/.test(cap)) return send(200, { ok: false, error: 'unauthorized' });
      if (data.op === 'get') {
        const rec = files.get(slot);
        if (!rec) return send(200, { ok: true, envelope: null, rev: 0 });
        if (rec.cap !== cap) return send(200, { ok: false, error: 'unauthorized' });
        return send(200, { ok: true, envelope: rec.envelope, rev: rec.rev });
      }
      if (data.op === 'put') {
        if (!looksEncrypted(data.envelope)) return send(200, { ok: false, error: 'not-encrypted' });
        const rec = files.get(slot);
        if (rec && rec.cap !== cap) return send(200, { ok: false, error: 'unauthorized' });
        const rev = rec ? rec.rev + 1 : 1;
        files.set(slot, { cap, envelope: data.envelope, rev });
        return send(200, { ok: true, rev });
      }
      return send(200, { ok: false, error: 'bad-op' });
    }
    res.writeHead(404); res.end('no');
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, files, seen, url: `http://127.0.0.1:${port}/exec` });
    });
  });
}

const fake = await startFakeAppsScript();
const code = generateCode();
const other = generateCode();
const store = createAppsScriptStore(fake.url, code);
const envelope = await encryptDoc(code, { state: { name: 'Ali', events: [{ id: 'e1' }] }, meta: {} });

console.log('apps script store: encrypted write and read');
{
  assert(envelopeLooksEncrypted(envelope), 'test envelope is encrypted');
  const wrote = await store.write(envelope);
  assert(wrote.rev === 1, 'first write stores revision 1');
  const got = await store.read();
  assert(got && got.envelope && got.envelope.ct === envelope.ct, 'read returns the same ciphertext');
  const dumped = JSON.stringify([...fake.files.values()]);
  assert(!dumped.includes('Ali'), 'stored blob does not contain plaintext name');
  assert(!dumped.includes(code.replace(/-/g, '')), 'stored blob does not contain the sync code');
}

console.log('apps script store: capability and encryption checks');
{
  const post = fake.seen.find(s => s.method === 'POST' && s.url === '/exec');
  assert(post && /text\/plain;charset=utf-8/i.test(post.contentType), 'client uses CORS-safe text/plain content type');
  assert(post && !post.body.includes(code) && !post.body.includes(code.replace(/-/g, '')), 'request body never includes the sync code');
  assert(fake.seen.some(s => s.method === 'GET' && s.url.startsWith('/macros/echo')), 'client follows the Apps Script redirect');

  const access = await deriveAccess(code);
  const bad = createAppsScriptStore(fake.url, other);
  const otherRead = await bad.read();
  assert(!otherRead, 'wrong sync code cannot read the blob');

  const stolenSlot = await fetch(fake.url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ op: 'get', slot: access.slot, cap: (await deriveAccess(other)).cap }),
  });
  const stolenJson = JSON.parse(await stolenSlot.text());
  assert(stolenJson.ok === false && stolenJson.error === 'unauthorized', 'correct slot with the wrong capability is rejected');

  let rejectedPlain = false;
  try { await store.write({ app: 'life-rpg', state: { name: 'Ali', events: [] } }); } catch (e) { rejectedPlain = /encrypt-failed/.test(e.message); }
  assert(rejectedPlain, 'client refuses to upload plaintext');

  const rawPut = await fetch(fake.url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ op: 'put', slot: access.slot, cap: access.cap, envelope: { name: 'Ali', events: [] } }),
  });
  const rawJson = JSON.parse(await rawPut.text());
  assert(rawJson.ok === false && rawJson.error === 'not-encrypted', 'server rejects envelopes that are not encrypted');

  const noCap = await fetch(fake.url, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ op: 'get', slot: access.slot, cap: '0'.repeat(64) }),
  });
  const noCapJson = JSON.parse(await noCap.text());
  assert(noCapJson.ok === false && noCapJson.error === 'unauthorized', 'knowing only the endpoint is not enough to read');
}

console.log('apps script source and config');
{
  const gs = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');
  const manifest = JSON.parse(readFileSync(new URL('../apps-script/appsscript.json', import.meta.url), 'utf8'));
  assert(gs.includes('DriveApp'), 'script stores the blob with DriveApp');
  assert(gs.includes('looksEncrypted_'), 'script rejects envelopes that are not encrypted');
  assert(!/SpreadsheetApp|openById/.test(gs), 'script does not store the blob in a public sheet');
  assert(manifest.webapp.executeAs === 'USER_DEPLOYING', 'web app executes as the deployer');
  assert(manifest.webapp.access === 'ANYONE_ANONYMOUS', 'web app access is Anyone');
  assert(/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(configuredSyncUrl()), 'configured URL is a valid Apps Script /exec URL');
}

fake.server.close();

if (failed) {
  console.error(`\n${failed} failed, ${passed} passed`);
  process.exit(1);
}
console.log(`\n${passed} passed`);
