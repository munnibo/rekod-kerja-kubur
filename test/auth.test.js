import test from 'node:test';
import assert from 'node:assert/strict';
import { checkSession, clientKey, createSession, isConfigured, readCookie, samePassword, setCookie } from '../worker/auth.js';

const pw = 'kata-laluan-ujian';
test('sesi sah diterima sehingga tamat', async () => {
  const t = await createSession(pw);
  assert.equal(await checkSession(t, pw), true);
  assert.equal(await checkSession(t, pw, Date.now() + 31 * 86400e3), false);
});
test('sesi palsu, diubah, atau kata laluan sudah ditukar ditolak', async () => {
  const t = await createSession(pw), [exp, id, sig] = t.split('.');
  for (const x of ['', 'a.b.c', `${+exp + 1}.${id}.${sig}`, `${exp}.x.${sig}`, `${exp}.${id}.${'0'.repeat(64)}`, t + '.x', `${exp}.${id}`]) assert.equal(await checkSession(x, pw), false, x);
  assert.equal(await checkSession(t, pw + '2'), false);
});
test('semakan kata laluan', async () => {
  assert.equal(await samePassword(pw, pw), true);
  for (const x of ['', 'kata', pw + ' ', pw.toUpperCase()]) assert.equal(await samePassword(x, pw), false);
});
test('tanpa kata laluan atau terlalu pendek dikira belum disediakan', () => {
  for (const p of [undefined, '', 'pendek12345']) assert.equal(isConfigured({ APP_PASSWORD: p }), false);
  assert.equal(isConfigured({ APP_PASSWORD: pw }), true);
});
test('kuki dan alamat', () => {
  const c = setCookie('abc');
  for (const x of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(c.includes(x));
  assert.equal(readCookie(new Request('https://a.b', { headers: { cookie: 'x=1; __Host-siskubur=abc; y=2' } })), 'abc');
  assert.equal(clientKey('1.2.3.4'), '1.2.3.4');
  assert.equal(clientKey('2001:db8::1'), clientKey('2001:0db8:0:0:ffff::9'));
  assert.notEqual(clientKey('2001:db8::1'), clientKey('2001:db8:0:1::1'));
});
