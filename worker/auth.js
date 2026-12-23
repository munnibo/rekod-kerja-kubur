// Login satu kata laluan. APP_PASSWORD disimpan sebagai Secret di Cloudflare, tidak pernah dalam repo.
// Kuki sesi ditandatangani dengan kunci daripada kata laluan: tukar kata laluan = semua peranti log keluar.
export const COOKIE = '__Host-siskubur';
export const MIN_PASSWORD = 12;
const SESSION_DAYS = 30;
const WINDOW = 15 * 60; // saat
const MAX_PER_IP = 5;
const MAX_TOTAL = 100;

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => (/^[0-9a-f]{64}$/.test(s) ? Uint8Array.from(s.match(/../g), (x) => parseInt(x, 16)) : null);
const key = (password) => crypto.subtle.importKey('raw', enc.encode('siskubur-sesi:' + password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

export const isConfigured = (env) => typeof env.APP_PASSWORD === 'string' && env.APP_PASSWORD.length >= MIN_PASSWORD;

export async function createSession(password, now = Date.now()) {
  const body = `${Math.floor(now / 1000) + SESSION_DAYS * 86400}.${crypto.randomUUID()}`;
  return `${body}.${hex(await crypto.subtle.sign('HMAC', await key(password), enc.encode(body)))}`;
}

export async function checkSession(token, password, now = Date.now()) {
  const [exp, id, sig, extra] = String(token || '').split('.');
  const bytes = unhex(sig || '');
  if (!bytes || extra !== undefined || !/^\d+$/.test(exp) || Number(exp) * 1000 <= now) return false;
  return crypto.subtle.verify('HMAC', await key(password), bytes, enc.encode(`${exp}.${id}`));
}

// Banding melalui HMAC supaya masa jawapan tidak membocorkan kata laluan.
export async function samePassword(given, password) {
  const k = await key(password);
  return crypto.subtle.verify('HMAC', k, await crypto.subtle.sign('HMAC', k, enc.encode(password)), enc.encode(given));
}

export const readCookie = (request) => {
  for (const p of (request.headers.get('cookie') || '').split(/;\s*/)) if (p.startsWith(COOKIE + '=')) return p.slice(COOKIE.length + 1);
  return '';
};
export const setCookie = (value, days = SESSION_DAYS) => `${COOKIE}=${value}; Path=/; Max-Age=${days * 86400}; HttpOnly; Secure; SameSite=Strict`;

// IPv6: satu rangkaian (/64) dikira sebagai satu alamat.
export function clientKey(ip) {
  if (!ip.includes(':')) return ip || 'tiada';
  const [a, b = ''] = ip.split('::'), left = a.split(':').filter(Boolean), right = b.split(':').filter(Boolean);
  const all = ip.includes('::') ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
  return all.slice(0, 4).map((x) => x.toLowerCase().replace(/^0+(?=.)/, '')).join(':');
}

// Cubaan dikira sebelum kata laluan disemak, jadi permintaan serentak tidak boleh melepasi had.
export async function takeAttempt(db, ip, now = Date.now()) {
  const slot = Math.floor(now / 1000 / WINDOW);
  const hit = async (who) => (await db.prepare(
    'INSERT INTO attempts (who, slot, n) VALUES (?,?,1) ON CONFLICT (who, slot) DO UPDATE SET n=n+1 RETURNING n',
  ).bind(who, slot).first()).n;
  const who = 'ip:' + clientKey(ip);
  const allowed = (await hit(who)) <= MAX_PER_IP && (await hit('semua')) <= MAX_TOTAL;
  return {
    allowed,
    clear: () => db.batch([
      db.prepare('DELETE FROM attempts WHERE slot<? OR (who=? AND slot=?)').bind(slot, who, slot),
      db.prepare("UPDATE attempts SET n=n-1 WHERE who='semua' AND slot=?").bind(slot),
    ]),
  };
}
