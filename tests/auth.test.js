import test from 'node:test'
import assert from 'node:assert/strict'
import { SignJWT, generateKeyPair } from 'jose'
import { identity } from '../apps/api/worker.js'

import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { users } from '../apps/api/users.js'
const sqliteRoles = new DatabaseSync(':memory:')
sqliteRoles.exec(readFileSync('migrations/0002-users.sql', 'utf8'))
sqliteRoles.exec(readFileSync("migrations/0003-pending.sql", "utf8"))
for (const f of ["0007-email.sql","0008-passwords.sql","0011-long-sessions.sql","0012-presence.sql"]) sqliteRoles.exec(readFileSync("migrations/" + f, "utf8"))
const DB = { prepare: sql => ({ bind: (...args) => ({
  first: () => sqliteRoles.prepare(sql).get(...args),
  run: () => ({ meta: sqliteRoles.prepare(sql).run(...args) }),
  all: () => ({ results: sqliteRoles.prepare(sql).all(...args) })
}) }) }
const env = { DB, GOOGLE_CLIENT_ID: 'test', ADMIN_EMAIL: 'owner@example.com' }
const { publicKey, privateKey } = await generateKeyPair('RS256')
async function check(overrides) {
  const token = await new SignJWT({
    email: env.ADMIN_EMAIL, email_verified: true, aud: 'test',
    iss: 'https://accounts.google.com', sub: '123', ...overrides
  }).setProtectedHeader({ alg: 'RS256' }).setIssuedAt().setExpirationTime('5m').sign(privateKey)
  return identity(token, env, publicKey)
}
test('exact verified owner only', async () => {
  assert.equal((await check({})).role, 'owner')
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
    assert.equal(response.headers.get('location'), '/')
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
  assert.equal(html.match(/view=/g).length, 5)
  const admin = menuResponse(await check({}))
  assert.equal(admin.status, 200)
  assert.match(await admin.text(), /Phân quyền/)
})

test('feedback persists with verified email, visible only in admin inbox', async () => {
  const { DatabaseSync } = await import('node:sqlite')
  const { readFileSync } = await import('node:fs')
  const { feedback } = await import('../apps/api/feedback.js')
  const sqlite = new DatabaseSync(':memory:')
  sqlite.exec(readFileSync('migrations/0001-feedback.sql', 'utf8'))
  sqlite.exec(readFileSync('migrations/0009-inbox-seen.sql', 'utf8'))
  sqlite.exec(readFileSync('migrations/0010-feedback-files.sql', 'utf8'))
  const db = { prepare: sql => ({ bind: (...args) => ({
    first: () => sqlite.prepare(sql).get(...args),
    run: () => ({ meta: sqlite.prepare(sql).run(...args) }),
    all: () => ({ results: sqlite.prepare(sql).all(...args) })
  }) }) }
  const user = await check({ email: 'user@example.com' })
  const admin = await check({})
  const call = (who, message) => feedback(new Request('https://example.com/feedback',
    message === undefined ? {} : { method: 'POST', body: new URLSearchParams({ subject: 'Tiêu đề', message, email: 'fake' }) }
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

test('owner alone can grant and revoke admin, without granting inbox or role access', async () => {
  const { menuResponse } = await import('../apps/api/worker.js')
  const { feedback } = await import('../apps/api/feedback.js')
  const owner = await check({})
  const claims = { sub: '456', email: 'new@example.com' }
  const user = await check(claims)
  const id = sqliteRoles.prepare("SELECT id FROM users WHERE google_sub='456'").get().id
  const call = (actor,role) => users(new Request('https://example.com/users',
    role ? {method:'POST',body:new URLSearchParams({id,email:claims.email,role})} : {}),actor,DB)
  assert.match(await (await call(owner)).text(), /new@example.com/)
  assert.equal((await call(user,'admin')).status,403)
  assert.equal((await call(owner,'owner')).status,400)
  assert.equal((await call(owner,'admin')).status,303)
  const admin = await check(claims)
  assert.equal(admin.role,'admin')
  assert.equal((await call(admin)).status,403)
  assert.equal((await call(admin,'admin')).status,403)
  assert.equal(menuResponse(admin,'access').status,403)
  const html = await menuResponse(admin).text()
  assert.doesNotMatch(html,/Quản lý tài liệu/)
  assert.doesNotMatch(html,/Phân quyền|Hộp thư|\/users/)
  const form = await feedback(new Request('https://example.com/feedback'),admin,DB)
  assert.match(await form.text(),/Gửi góp ý/)
  assert.equal((await call(owner,'user')).status,303)
  assert.equal((await check(claims)).role,'user')
  assert.equal((await check({})).role,'owner')
})

test('owner can preassign by verified email only once and edit before first login', async () => {
  const owner = await check({})
  const email = 'invite@example.com'
  const post = (actor,fields) => users(new Request('https://example.com/users',{
    method:'POST',body:new URLSearchParams({action:'add',role:'admin',email,...fields})
  }),actor,DB)
  assert.equal((await post({role:'admin'})).status,403)
  for (const fields of [{role:'owner'},{email:owner.email},{email:'bad'}])
    assert.equal((await post(owner,fields)).status,400)
  assert.match((await post(owner,{email:' Invite@EXAMPLE.com '})).headers.get('location'), /added/)
  assert.match((await post(owner,{role:'user'})).headers.get('location'), /duplicate/)
  const claims = {sub:'888',email}
  await assert.rejects(check({...claims,email_verified:false}))
  assert.equal((await check({...claims,email:'invite+other@example.com',sub:'889'})).role,'user')
  assert.equal((await check(claims)).role,'admin')
  assert.equal((await check({...claims,sub:'890'})).role,'user')
  assert.match((await post(owner)).headers.get('location'), /duplicate/)
  const second = 'edit@example.com'
  await post(owner,{email:second})
  const {id} = sqliteRoles.prepare('SELECT id FROM pending_users WHERE email=?').get(second)
  assert.equal((await post(owner,{action:'edit',kind:'pending',id,email:second,role:'user'})).status,303)
  assert.equal((await check({email:second,sub:'891'})).role,'user')
  assert.equal(sqliteRoles.prepare('SELECT count(*) AS n FROM pending_users').get().n,0)
})

test('owner inbox shows unread count until opened', async () => {
  const { feedback, unread } = await import('../apps/api/feedback.js')
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('migrations/0001-feedback.sql','utf8')); db.exec(readFileSync('migrations/0009-inbox-seen.sql','utf8')); db.exec(readFileSync('migrations/0010-feedback-files.sql','utf8'))
  const D = { prepare: sql => ({ bind: (...a) => ({ first: () => db.prepare(sql).get(...a), run: () => ({ meta: db.prepare(sql).run(...a) }), all: () => ({ results: db.prepare(sql).all(...a) }) }) }) }
  const owner = { role:'owner', email:'o@x', subject:'o' }
  db.prepare("INSERT INTO feedback(email,message) VALUES('a@x','hi'),('b@x','yo')").run()
  assert.deepEqual(await unread(owner, D), { count: 2, latest: 2, email: 'b@x', title: '' })
  await feedback(new Request('https://x/feedback'), owner, D)
  assert.equal((await unread(owner, D)).count, 0)
  db.prepare("INSERT INTO feedback(email,message) VALUES('c@x','new')").run()
  assert.equal((await unread(owner, D)).count, 1)
})

test('feedback with subject and attachments: allowed types stored, spoofed files rejected', async () => {
  const { feedback } = await import('../apps/api/feedback.js')
  const db = new DatabaseSync(':memory:')
  for (const f of ['0001-feedback.sql','0009-inbox-seen.sql','0010-feedback-files.sql']) db.exec(readFileSync('migrations/' + f,'utf8'))
  const D = { prepare: sql => ({ bind: (...a) => ({ first: () => db.prepare(sql).get(...a), run: () => ({ meta: db.prepare(sql).run(...a) }), all: () => ({ results: db.prepare(sql).all(...a) }) }) }) }
  const store = new Map()
  const bucket = { put: async (k, v) => store.set(k, await new Response(v).arrayBuffer()), get: async k => store.has(k) ? { body: store.get(k) } : null }
  const user = { role:'user', email:'u@x', subject:'u' }, owner = { role:'owner', email:'o@x', subject:'o' }
  const send = (subject, files) => { const fd = new FormData(); fd.set('subject', subject); fd.set('message', 'Nội dung'); for (const f of files) fd.append('files', f); return feedback(new Request('https://x/feedback', { method:'POST', body: fd }), user, D, bucket) }
  const png = new File([new Uint8Array([0x89,0x50,0x4E,0x47,1,2])], 'a.png')
  const fakePdf = new File(['<html>'], 'x.pdf')
  const exe = new File(['MZ'], 'x.exe')
  assert.equal((await send('', [])).status, 400)
  assert.equal((await send('Lỗi', [fakePdf])).status, 400)
  assert.equal((await send('Lỗi', [exe])).status, 400)
  assert.equal((await send('Lỗi màn hình', [png, new File(['ghi chú'], 'n.md')])).status, 303)
  assert.equal(db.prepare('SELECT count(*) n FROM feedback_files').get().n, 2)
  const inbox = await (await feedback(new Request('https://x/feedback'), owner, D, bucket)).text()
  assert.match(inbox, /Lỗi màn hình/); assert.match(inbox, /a\.png/)
  const id = db.prepare("SELECT id FROM feedback_files WHERE ext='png'").get().id
  assert.equal((await feedback(new Request('https://x/feedback/file?id=' + id), user, D, bucket)).status, 403)
  const dl = await feedback(new Request('https://x/feedback/file?id=' + id), owner, D, bucket)
  assert.equal(dl.headers.get('Content-Type'), 'image/png')
  assert.match(dl.headers.get('Content-Disposition'), /^attachment/)
})
