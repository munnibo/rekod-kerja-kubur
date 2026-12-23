// Hanya untuk `npm run dev`: gantikan database Claude dengan localStorage pelayar.
// Fail ini tidak masuk dalam hasil `npm run build`.
const KEY = 'kubur-dev';
const data = JSON.parse(localStorage.getItem(KEY) || '{}');
const subs = {};
const emit = (c) => (subs[c] || []).forEach((f) => f({
  metadata: { fromCache: false },
  docs: Object.entries(data[c] || {}).map(([id, x]) => ({ id, data: () => structuredClone(x) })),
}));
const save = (c) => { localStorage.setItem(KEY, JSON.stringify(data)); emit(c); };
const db = {
  doc(path) {
    const [c, id] = path.split('/');
    return {
      async set(x) { (data[c] ??= {})[id] = structuredClone(x); save(c); },
      async delete() { delete data[c]?.[id]; save(c); },
    };
  },
  collection: (c) => ({ onSnapshot(f) { (subs[c] ??= []).push(f); queueMicrotask(() => emit(c)); } }),
};
window.claude ??= {
  async use(name) {
    if (name === 'db') return db;
    throw new Error(name + ' tiada dalam mod dev');
  },
};
