import test from 'node:test'
import assert from 'node:assert/strict'
import { SignJWT, generateKeyPair } from 'jose'
import { identity } from '../apps/api/worker.js'

const env = { GOOGLE_CLIENT_ID: 'test', ADMIN_EMAIL: 'owner@example.com' }
const { publicKey, privateKey } = await generateKeyPair('RS256')
async function check(overrides) {
  const token = await new SignJWT({
    email: env.ADMIN_EMAIL, email_verified: true, aud: 'test',
    iss: 'https://accounts.google.com', sub: '123', ...overrides
  }).setProtectedHeader({ alg: 'RS256' }).setIssuedAt().setExpirationTime('5m').sign(privateKey)
  return identity(token, env, publicKey)
}
test('exact verified owner only', async () => {
  assert.equal((await check({})).role, 'admin')
  for (const email of ['other@example.com','owner+alias@example.com','owner@example.com.fake']) {
    assert.equal((await check({ email, role: 'admin' })).role, 'pending')
  }
  for (const claims of [{ email_verified: false }, { aud: 'other' }, { iss: 'fake' }]) {
    await assert.rejects(check(claims))
  }
})

test('admin route rejects guests and forged sessions, logout clears cookie', async () => {
  const { default: worker } = await import('../apps/api/worker.js')
  const origin = 'https://example.com'
  const call = (path, init) => worker.fetch(new Request(origin + path, init), env)
  assert.equal((await call('/api/admin')).status, 401)
  assert.equal((await call('/api/admin', { headers: { Cookie: '__Host-snpops=forged' } })).status, 401)
  assert.equal((await call('/api/login', { method: 'POST', body: 'fake' })).status, 403)
  const result = await call('/api/logout', { method: 'POST', headers: { Origin: origin } })
  assert.match(result.headers.get('set-cookie'), /Max-Age=0/)
})

test('menu redirects guests and forged sessions to login', async () => {
  const { default: worker } = await import('../apps/api/worker.js')
  for (const Cookie of ['', '__Host-snpops=forged']) {
    const response = await worker.fetch(new Request('https://example.com/menu', { headers: { Cookie } }), env)
    assert.equal(response.headers.get('location'), '/login')
    assert.equal(await response.text(), '')
  }
})

test('only the verified owner receives menu content', async () => {
  const { menuResponse } = await import('../apps/api/worker.js')
  const pending = menuResponse(await check({ email: 'other@example.com', role: 'admin' }))
  assert.equal(pending.status, 302)
  assert.equal(await pending.text(), '')
  const admin = menuResponse(await check({}))
  assert.equal(admin.status, 200)
  assert.equal((await admin.text()).match(/<summary>/g).length, 5)
})
