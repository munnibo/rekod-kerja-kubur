import { createRemoteJWKSet, jwtVerify } from 'jose';

let cached = null;
const remoteKeys = (team) => {
  if (cached?.team !== team) cached = { team, keys: createRemoteJWKSet(new URL(team + '/cdn-cgi/access/certs')) };
  return cached.keys;
};

const isLocal = (url) => ['localhost', '127.0.0.1'].includes(url.hostname);

// Pulangkan { email } jika dibenarkan, atau { status, code } jika ditolak.
// Tanpa tetapan Access, semua permintaan ditolak: rekod client tidak pernah terbuka secara tidak sengaja.
export async function authenticate(request, env, keys) {
  if (env.DEV_BYPASS_ACCESS === '1' && isLocal(new URL(request.url))) return { email: 'dev@localhost' };
  const team = (env.TEAM_DOMAIN || '').trim().replace(/\/+$/, '');
  const audience = (env.POLICY_AUD || '').trim();
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !audience) return { status: 503, code: 'setup' };
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return { status: 401, code: 'auth' };
  try {
    const { payload } = await jwtVerify(token, keys || remoteKeys(team), {
      issuer: team, audience, algorithms: ['RS256'], requiredClaims: ['exp'],
    });
    return { email: String(payload.email || payload.common_name || '') };
  } catch {
    return { status: 401, code: 'auth' };
  }
}
