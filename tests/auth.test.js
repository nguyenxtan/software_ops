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
    assert.equal((await check({ email, role: 'admin' })).role, 'user')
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

test('menu filters admin items', async () => {
  const { menuResponse } = await import('../apps/api/worker.js')
  const pending = menuResponse(await check({ email: 'other@example.com', role: 'admin' }))
  assert.equal(pending.status, 200)
  const html = await pending.text()
  assert.doesNotMatch(html, /Quản lý tài liệu|Phân quyền|Hộp thư/)
  assert.match(html, /Góp ý/)
  assert.equal(html.match(/<summary>/g).length, 3)
  const admin = menuResponse(await check({}))
  assert.equal(admin.status, 200)
  assert.equal((await admin.text()).match(/<summary>/g).length, 5)
})

test('feedback persists with verified email, visible only in admin inbox', async () => {
  const { DatabaseSync } = await import('node:sqlite')
  const { readFileSync } = await import('node:fs')
  const { feedback } = await import('../apps/api/feedback.js')
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(readFileSync('migrations/0001-feedback.sql', 'utf8'))
  const db = { prepare: sql => ({ bind: (...args) => ({
    run: () => ({ meta: sqlite.prepare(sql).run(...args) }),
    all: () => ({ results: sqlite.prepare(sql).all(...args) })
  }) }) }
  const user = await check({ email: 'user@example.com' })
  const admin = await check({})
  const call = (who, message) => feedback(new Request('https://example.com/feedback',
    message === undefined ? {} : { method: 'POST', body: new URLSearchParams({ message, email: 'fake' }) }
  ), who, db)
  assert.equal((await call(user, ' ')).status, 400)
  assert.equal((await call(user, '<script>private</script>')).status, 303)
  assert.equal((await call(user, 'repeat')).status, 429)
  assert.doesNotMatch(await (await call(user)).text(), /private|Hộp thư/)
  const inbox = await (await call(admin)).text()
  assert.match(inbox, /user@example.com/)
  assert.match(inbox, /&lt;script&gt;private/)
  sqlite.close()
})
