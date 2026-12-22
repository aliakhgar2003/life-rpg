// Life RPG sync store. Persists ONLY ciphertext in a private Drive file
// owned by the script deployer. Knowing the web app URL is not enough:
// every read and write must present a capability derived from the sync code.
// The sync code itself and plaintext app state are never accepted.

var FOLDER_NAME = 'Life RPG Sync';
var FILE_PREFIX = 'liferpg-';

function doGet(e) {
  return handle_(e && e.parameter ? e.parameter : {});
}

function doPost(e) {
  var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
  var body = {};
  try { body = JSON.parse(raw); } catch (err) { return json_({ ok: false, error: 'bad-json' }); }
  return handle_(body);
}

function handle_(data) {
  data = data || {};
  var op = String(data.op || 'get');
  var slot = String(data.slot || '');
  var cap = String(data.cap || '');
  if (!isHex64_(slot) || !isHex64_(cap)) return json_({ ok: false, error: 'unauthorized' });
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (op === 'get') return json_(readSlot_(slot, cap));
    if (op === 'put') return json_(writeSlot_(slot, cap, data.envelope));
    return json_({ ok: false, error: 'bad-op' });
  } catch (err) {
    return json_({ ok: false, error: 'server-error' });
  } finally {
    lock.releaseLock();
  }
}

function readSlot_(slot, cap) {
  var file = findFile_(slot);
  if (!file) return { ok: true, envelope: null, rev: 0 };
  var rec = JSON.parse(file.getBlob().getDataAsString() || '{}');
  if (!rec || rec.cap !== cap) return { ok: false, error: 'unauthorized' };
  if (!looksEncrypted_(rec.envelope)) return { ok: false, error: 'not-encrypted' };
  return { ok: true, envelope: rec.envelope, rev: rec.rev || 0 };
}

function writeSlot_(slot, cap, envelope) {
  if (!looksEncrypted_(envelope)) return { ok: false, error: 'not-encrypted' };
  var file = findFile_(slot);
  var rev = 1;
  if (file) {
    var rec = JSON.parse(file.getBlob().getDataAsString() || '{}');
    if (!rec || rec.cap !== cap) return { ok: false, error: 'unauthorized' };
    rev = (rec.rev || 0) + 1;
    file.setContent(JSON.stringify({ cap: cap, envelope: envelope, rev: rev, updated: Date.now() }));
  } else {
    folder_().createFile(FILE_PREFIX + slot + '.json', JSON.stringify({ cap: cap, envelope: envelope, rev: rev, updated: Date.now() }), MimeType.PLAIN_TEXT);
  }
  return { ok: true, rev: rev };
}

function looksEncrypted_(env) {
  return !!(env && env.app === 'life-rpg-sync' && env.alg === 'A256GCM' && env.ct && env.salt && env.iv && !env.state && !env.events && !env.name && !env.goals);
}

function isHex64_(s) {
  return /^[a-f0-9]{64}$/.test(s);
}

function folder_() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(FOLDER_NAME);
}

function findFile_(slot) {
  var files = folder_().getFilesByName(FILE_PREFIX + slot + '.json');
  return files.hasNext() ? files.next() : null;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
