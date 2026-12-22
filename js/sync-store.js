// Life RPG — encrypted blob storage. Default backend is a secret GitHub gist.
// The GitHub token lives only in this device's localStorage, never in the public site.

const FILE = 'life-rpg-sync.json';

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

async function gh(token, path, opts = {}) {
  const res = await fetch('https://api.github.com' + path, {
    ...opts,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch (e) { json = { message: text }; }
  if (!res.ok) {
    const err = new Error((json && json.message) || ('GitHub ' + res.status));
    err.status = res.status;
    throw err;
  }
  return json;
}

async function fileContent(file) {
  if (!file) return null;
  if (file.content && !file.truncated) return file.content;
  if (file.raw_url) {
    const res = await fetch(file.raw_url);
    if (!res.ok) throw new Error('gist-raw');
    return await res.text();
  }
  return file.content || null;
}

export function createGistStore(token, gistId) {
  return {
    kind: 'gist',
    gistId,
    async create(envelope) {
      const body = {
        description: 'Life RPG encrypted sync',
        public: false,
        files: { [FILE]: { content: JSON.stringify(envelope) } },
      };
      const g = await gh(token, '/gists', { method: 'POST', body: JSON.stringify(body) });
      return { id: g.id, rev: g.history && g.history[0] && g.history[0].version };
    },
    async read(id = gistId) {
      const g = await gh(token, '/gists/' + id);
      const raw = await fileContent(g.files && g.files[FILE]);
      if (!raw) return null;
      return { envelope: JSON.parse(raw), rev: g.history && g.history[0] && g.history[0].version, id: g.id };
    },
    async write(envelope, id = gistId) {
      const g = await gh(token, '/gists/' + id, {
        method: 'PATCH',
        body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(envelope) } } }),
      });
      return { rev: g.history && g.history[0] && g.history[0].version };
    },
  };
}

export async function validateGistToken(token) {
  await gh(token, '/gists?per_page=1');
  return true;
}
