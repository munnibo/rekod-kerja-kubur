import { checkSession, createSession, isConfigured, readCookie, samePassword, setCookie, takeAttempt } from './auth.js';

const COLLECTIONS = new Set(['clients', 'graves', 'jobs', 'config']);
const ID = /^[\w-]{1,64}$/;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RECORD = 100_000;
const MAX_IMAGE = 10_000_000;

const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (status, code) => json({ code }, status);

let schema = null;
const prepare = (db) => (schema ??= db.batch([
  db.prepare(`CREATE TABLE IF NOT EXISTS records (
    collection TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL,
    version INTEGER NOT NULL, updated_by TEXT NOT NULL, PRIMARY KEY (collection, id))`),
  db.prepare('CREATE TABLE IF NOT EXISTS attempts (who TEXT NOT NULL, slot INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (who, slot))'),
]).catch((e) => { schema = null; throw e; }));

async function login(request, env) {
  const text = await request.text();
  let password;
  try { ({ password } = JSON.parse(text)); } catch { /* disemak di bawah */ }
  if (typeof password !== 'string' || !password || text.length > 2000) return fail(400, 'invalid');
  const attempt = await takeAttempt(env.DB, request.headers.get('cf-connecting-ip') || '');
  if (!attempt.allowed) return fail(429, 'locked');
  if (!(await samePassword(password, env.APP_PASSWORD))) return fail(403, 'password');
  await attempt.clear();
  const r = json({ ok: true });
  r.headers.set('Set-Cookie', setCookie(await createSession(env.APP_PASSWORD)));
  return r;
}

async function listRecords(env) {
  const { results } = await env.DB.prepare('SELECT collection, id, data, version FROM records').all();
  const out = { clients: [], graves: [], jobs: [], config: [] };
  for (const r of results) out[r.collection]?.push({ id: r.id, version: r.version, data: JSON.parse(r.data) });
  return json(out);
}

// `base` ialah versi yang dilihat oleh peranti (0 = rekod baru). Jika rekod sudah berubah
// di peranti lain, simpanan ditolak supaya bayaran tidak tertindih secara senyap.
async function writeRecord(request, env, collection, id, base) {
  if (request.method === 'DELETE') {
    const r = await env.DB.prepare('DELETE FROM records WHERE collection=? AND id=? AND version=?').bind(collection, id, base).run();
    if (r.meta.changes) return json({ ok: true });
    const left = await env.DB.prepare('SELECT 1 FROM records WHERE collection=? AND id=?').bind(collection, id).first();
    return left ? fail(409, 'conflict') : json({ ok: true });
  }
  const text = await request.text();
  if (text.length > MAX_RECORD) return fail(413, 'too_large');
  let data;
  try { data = JSON.parse(text); } catch { return fail(400, 'invalid'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(400, 'invalid');
  const version = Math.max(Date.now(), base + 1);
  const q = base
    ? env.DB.prepare('UPDATE records SET data=?, version=?, updated_by=? WHERE collection=? AND id=? AND version=?')
      .bind(JSON.stringify(data), version, 'app', collection, id, base)
    : env.DB.prepare('INSERT INTO records (data, version, updated_by, collection, id) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING')
      .bind(JSON.stringify(data), version, 'app', collection, id);
  const r = await q.run();
  return r.meta.changes ? json({ version }) : fail(409, 'conflict');
}

async function uploadImage(request, env) {
  const type = (request.headers.get('content-type') || '').split(';')[0];
  if (!IMAGE_TYPES.has(type)) return fail(415, 'invalid');
  if (Number(request.headers.get('content-length')) > MAX_IMAGE) return fail(413, 'too_large');
  const body = await request.arrayBuffer();
  if (!body.byteLength) return fail(400, 'invalid');
  if (body.byteLength > MAX_IMAGE) return fail(413, 'too_large');
  const id = crypto.randomUUID();
  try {
    await env.GAMBAR.put(id, body, { metadata: { type } });
  } catch (e) {
    console.error(e);
    return fail(507, 'images'); // had percuma KV: ruang atau bilangan simpanan sehari
  }
  return json({ id });
}

async function readImage(env, id) {
  const { value, metadata } = await env.GAMBAR.getWithMetadata(id, 'arrayBuffer');
  if (!value) return fail(404, 'not_found');
  return new Response(value, {
    headers: {
      'Content-Type': metadata?.type || 'application/octet-stream',
      'Cache-Control': 'private, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function route(request, env) {
  const url = new URL(request.url), { method } = request;
  const parts = url.pathname.split('/').slice(1);
  if (method !== 'GET' && request.headers.get('origin') !== url.origin) return fail(403, 'origin');
  if (!isConfigured(env)) return fail(503, 'setup');
  await prepare(env.DB);
  if (url.pathname === '/api/login' && method === 'POST') return login(request, env);
  if (!(await checkSession(readCookie(request), env.APP_PASSWORD))) return fail(401, 'auth');
  if (url.pathname === '/api/logout' && method === 'POST') {
    const r = json({ ok: true });
    r.headers.set('Set-Cookie', setCookie('', 0));
    return r;
  }

  if (parts[0] === '_blob' && parts.length === 2 && method === 'GET') return ID.test(parts[1]) ? readImage(env, parts[1]) : fail(404, 'not_found');
  if (parts[0] !== 'api') return fail(404, 'not_found');

  if (parts[1] === 'images') {
    if (parts.length === 2 && method === 'POST') return uploadImage(request, env);
    if (parts.length === 3 && method === 'DELETE' && ID.test(parts[2])) { await env.GAMBAR.delete(parts[2]); return json({ ok: true }); }
  }
  if (parts[1] === 'records') {
    if (parts.length === 2 && method === 'GET') return listRecords(env);
    if (parts.length === 4 && (method === 'PUT' || method === 'DELETE')) {
      const base = Number(url.searchParams.get('version') || 0);
      if (!COLLECTIONS.has(parts[2]) || !ID.test(parts[3]) || !Number.isSafeInteger(base) || base < 0) return fail(400, 'invalid');
      return writeRecord(request, env, parts[2], parts[3], base);
    }
  }
  return fail(404, 'not_found');
}

export default {
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (e) {
      console.error(e);
      return fail(500, 'server');
    }
  },
};
