// Sambungan ke server Cloudflare (worker/index.js).
const COLLECTIONS = ['clients', 'graves', 'jobs', 'config'];
const state = {}, versions = new Map(), subs = {};
let writes = 0, last = '', timer = 0, failed = false;

async function call(path, init = {}) {
  let r;
  try {
    r = await fetch(path, init);
  } catch { throw Object.assign(new Error('network'), { code: 'network' }); }
  if (r.ok) return r;
  const code = (await r.json().catch(() => ({}))).code || 'server';
  if (code === 'auth') dispatchEvent(new Event('perlu-login'));
  throw Object.assign(new Error(code), { code });
}

const emit = (c) => (subs[c] || []).forEach((s) => s.next({
  metadata: { fromCache: false },
  docs: Object.entries(state[c] || {}).map(([id, x]) => ({ id, data: () => structuredClone(x) })),
}));

export async function refresh() {
  const started = writes;
  const text = await (await call('/api/records')).text();
  if (started !== writes) return; // ada simpanan semasa memuat; jawapan ini sudah lapuk
  if (text === last) { if (failed) COLLECTIONS.forEach(emit); return; }
  last = text;
  const all = JSON.parse(text);
  versions.clear();
  for (const c of COLLECTIONS) {
    state[c] = {};
    for (const r of all[c]) { state[c][r.id] = r.data; versions.set(c + '/' + r.id, r.version); }
  }
  COLLECTIONS.forEach(emit);
}

async function write(path, method, data) {
  const [c, id] = path.split('/');
  writes++;
  try {
    const r = await (await call(`/api/records/${path}?version=${versions.get(path) || 0}`, {
      method, ...(data && { body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } }),
    })).json();
    last = '';
    if (data) { (state[c] ??= {})[id] = structuredClone(data); versions.set(path, r.version); }
    else { delete state[c]?.[id]; versions.delete(path); }
  } catch (e) {
    writes++;
    if (e.code === 'conflict') await refresh().catch(() => {});
    throw e;
  }
  writes++;
  emit(c);
}

const poll = async () => {
  clearTimeout(timer);
  if (!document.hidden) {
    try { await refresh(); failed = false; } catch (e) { failed = true; COLLECTIONS.forEach((c) => (subs[c] || []).forEach((s) => s.error(e))); }
  }
  timer = setTimeout(poll, 30000);
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
addEventListener('online', poll);

export async function login(password) {
  await call('/api/login', { method: 'POST', body: JSON.stringify({ password }), headers: { 'Content-Type': 'application/json' } });
  await poll();
}
export const logout = () => call('/api/logout', { method: 'POST' });

export const db = {
  doc: (path) => ({ set: (x) => write(path, 'PUT', x), delete: () => write(path, 'DELETE') }),
  collection: (c) => ({ onSnapshot(next, error) { (subs[c] ??= []).push({ next, error }); } }),
  start: poll,
};

export const assets = {
  upload: async (blob) => (await call('/api/images', { method: 'POST', body: blob, headers: { 'Content-Type': blob.type } })).json(),
  delete: (id) => call('/api/images/' + encodeURIComponent(id), { method: 'DELETE' }),
};

export const downloads = {
  async save({ filename, data }) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: 'text/plain;charset=utf-8' }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
};

const toDataUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const fromDataUrl = (u) => {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(u);
  if (!m) throw Object.assign(new Error('invalid'), { code: 'backup' });
  return new Blob([Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0))], { type: m[1] });
};

// Sandaran: satu fail JSON { app, records: { clients: { id: {...} } }, images: { id: dataURL } }
export async function backup() {
  await refresh();
  const images = {};
  for (const j of Object.values(state.jobs)) for (const g of j.gambar || []) images[g] = await toDataUrl(await (await call('/_blob/' + encodeURIComponent(g))).blob());
  return JSON.stringify({ app: 'sis-kubur', records: state, images });
}

// Hanya tambah rekod yang belum ada; rekod sedia ada tidak ditindih. Selamat diulang jika terputus.
export async function restore(text, progress) {
  let b;
  try { b = JSON.parse(text); } catch { /* disemak di bawah */ }
  if (b?.app !== 'sis-kubur' || !b.records) throw Object.assign(new Error('backup'), { code: 'backup' });
  await refresh();
  const todo = COLLECTIONS.flatMap((c) => Object.entries(b.records[c] || {}).filter(([id]) => !state[c][id]).map(([id, x]) => [c, id, x]));
  let n = 0;
  for (const [c, id, x] of todo) {
    progress(++n, todo.length);
    const data = { ...x };
    if (c === 'jobs' && x.gambar?.length) {
      data.gambar = [];
      for (const g of x.gambar) {
        if (!b.images?.[g]) throw Object.assign(new Error('backup'), { code: 'backup' });
        data.gambar.push((await assets.upload(fromDataUrl(b.images[g]))).id);
      }
    }
    await write(c + '/' + id, 'PUT', data);
  }
  return todo.length;
}
