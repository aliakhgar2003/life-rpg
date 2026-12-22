// Life RPG — encrypted blob storage.
// A static GitHub Pages site cannot persist ciphertext by itself.
// Tests use the in-memory store. Production has no remote backend until Ali
// provides a writable host; this module never holds a GitHub token.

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

export function createUnavailableStore() {
  const fail = async () => { throw new Error('storage-unavailable'); };
  return { kind: 'unavailable', create: fail, read: fail, write: fail };
}
