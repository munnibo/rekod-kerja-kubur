import test from 'node:test';
import assert from 'node:assert/strict';
import { SignJWT, generateKeyPair } from 'jose';
import { authenticate } from '../worker/auth.js';

const team = 'https://ujian.cloudflareaccess.com', env = { TEAM_DOMAIN: team, POLICY_AUD: 'aud-1' };
const { publicKey, privateKey } = await generateKeyPair('RS256');
const other = await generateKeyPair('RS256');
const token = (o = {}) => {
  const j = new SignJWT({ email: 'a@b.c' }).setProtectedHeader({ alg: 'RS256' }).setIssuer(o.iss || team).setAudience(o.aud || 'aud-1');
  if (o.exp !== null) j.setExpirationTime(o.exp || '1h');
  return j.sign(o.key || privateKey);
};
const ask = (t, e = env, url = 'https://app.example/api/records') => authenticate(new Request(url, { headers: t ? { 'cf-access-jwt-assertion': t } : {} }), e, publicKey);

test('token sah diterima', async () => assert.equal((await ask(await token())).email, 'a@b.c'));
test('tanpa token ditolak', async () => assert.equal((await ask()).status, 401));
test('app lain, pasukan lain, tamat, tanpa tamat, kunci palsu ditolak', async () => {
  for (const o of [{ aud: 'x' }, { iss: 'https://lain.cloudflareaccess.com' }, { exp: 1 }, { exp: null }, { key: other.privateKey }]) assert.equal((await ask(await token(o))).status, 401);
});
test('tanpa tetapan Access semuanya ditolak', async () => {
  const t = await token();
  for (const e of [{}, { TEAM_DOMAIN: team }, { POLICY_AUD: 'aud-1' }, { TEAM_DOMAIN: 'https://jahat.example', POLICY_AUD: 'aud-1' }]) assert.equal((await ask(t, e)).status, 503);
});
test('pintasan dev hanya di localhost', async () => {
  const e = { DEV_BYPASS_ACCESS: '1' };
  assert.equal((await ask(null, e, 'http://localhost:8787/api/records')).email, 'dev@localhost');
  assert.equal((await ask(null, e)).status, 503);
});
