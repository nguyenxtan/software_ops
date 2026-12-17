import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import worker,{identity} from '../apps/api/worker.js'
import {SignJWT,generateKeyPair} from 'jose'

function setup(){
  const sql=new DatabaseSync(':memory:')
  for(const file of readdirSync('migrations').sort())sql.exec(readFileSync('migrations/'+file,'utf8'))
  const prepare=(query,args=[])=>({
    bind:(...values)=>prepare(query,values),
    run:()=>{const meta=sql.prepare(query).run(...args);return {meta:{...meta,last_row_id:meta.lastInsertRowid}}},
    first:()=>sql.prepare(query).get(...args),
    all:()=>({results:sql.prepare(query).all(...args)})
  })
  const env={DB:{prepare,batch:rows=>rows.map(r=>r.run())},ADMIN_EMAIL:'owner@gmail.com',GOOGLE_CLIENT_ID:'test',
    EMAIL:{send:async mail=>{env.code=mail.text.match(/\d{8}/)[0]}}}
  const password='Example-only-456!'
const email='person@gmail.com'
  const origin='https://test.invalid'
  const call=(path,data,cookie='')=>worker.fetch(new Request(origin+path,{
    method:data?'POST':'GET',headers:{origin,cookie},body:data?JSON.stringify(Array.isArray(data)?data:{email,...data}):null
  }),env)
  return {sql,env,email,call,password}
}

test('email registration consumes a pending grant, shares Google identity and revokes session',async()=>{
  const {sql,env,email,call,password}=setup()
  sql.prepare("INSERT INTO pending_users(email,role) VALUES(?,'admin')").run(email)
  const {challenge}=await (await call('/api/email/send',{purpose:'register'})).json()
  assert.equal((await call('/api/email/send',{purpose:'register'})).status,429)
  const data={challenge,code:env.code,purpose:'register',password}
  const verified=await call('/api/email/verify',data)
  assert.equal(verified.status,200)
  assert.equal((await call('/api/email/verify',data)).status,401)
  const cookie=verified.headers.get('set-cookie').split(';')[0]
  assert.equal((await (await call('/api/me',null,cookie)).json()).role,'admin')
  assert.equal((await call('/users',null,cookie)).status,403)
  assert.equal((await call('/api/remark-errors',[[2,'TO']],cookie)).status,201)
  const {publicKey,privateKey}=await generateKeyPair('RS256')
  const jwt=await new SignJWT({email,email_verified:true,sub:'google123',iss:'https://accounts.google.com',aud:'test'})
    .setProtectedHeader({alg:'RS256'}).setIssuedAt().setExpirationTime('1h').sign(privateKey)
  assert.equal((await identity(jwt,env,publicKey)).role,'admin')
  assert.equal(sql.prepare('SELECT subject FROM remark_errors').get().subject,'google123')
  assert.equal(sql.prepare('SELECT count(*) n FROM users').get().n,1)
  assert.equal((await call('/menu',{},cookie)).status,303)
  assert.equal((await call('/api/me',null,cookie)).status,401)
  sql.exec("UPDATE users SET role='user'")
  const logged=await call('/api/email/login',{password})
  assert.equal(logged.status,200)
  assert.equal((await call('/api/email/login',{password:'not the password'})).status,401)
  const previous=logged.headers.get('set-cookie').split(';')[0]
  const next=await (await call('/api/email/send',{purpose:'reset'})).json()
  const update={...next,code:env.code,password:'Different-password-456!',purpose:'reset'}
  assert.equal((await call('/api/email/verify',{...update,purpose:'register'})).status,401)
  assert.equal((await call('/api/email/verify',update)).status,200)
  assert.equal((await call('/api/me',null,previous)).status,401)
  assert.equal((await call('/api/email/login',{password})).status,401)
  assert.equal((await call('/api/email/login',{password:update.password})).status,200)
  assert.equal(sql.prepare('SELECT count(*) n FROM email_codes').get().n,0)
})
test('owner, expired codes and excessive guesses cannot get an email session',async()=>{
  const {env,sql,call,password}=setup()
  assert.equal((await call('/api/email/send',{email:env.ADMIN_EMAIL})).status,403)
  const data={...await (await call('/api/email/send',{purpose:'register'})).json(),purpose:'register',password}
  const wrong=env.code==='00000000'?'11111111':'00000000'
  for(let n=0;n<5;n++)assert.equal((await call('/api/email/verify',{...data,code:wrong})).status,401)
  assert.equal((await call('/api/email/verify',{...data,code:env.code})).status,401)
  sql.exec('UPDATE email_codes SET created=0,attempts=0')
  assert.equal((await call('/api/email/verify',{...data,code:env.code})).status,401)
  assert.equal(sql.prepare('SELECT count(*) n FROM users').get().n,0)
})

test('no login OTP, duplicate registration cannot replace a password',async()=>{
  const {call,env,password}=setup()
  assert.equal((await call('/api/email/send',{purpose:'login'})).status,400)
  assert.equal((await call('/api/email/send',{})).status,400)
  for(const expected of [200,409]){
    const {challenge}=await (await call('/api/email/send',{purpose:'register'})).json()
    const body={purpose:'register',challenge,code:env.code}
    assert.equal((await call('/api/email/verify',{...body,password:'short'})).status,400)
    assert.equal((await call('/api/email/verify',{...body,password:password+expected})).status,expected)
  }
  assert.equal((await call('/api/email/login',{password:password+'200'})).status,200)
  assert.equal((await call('/api/email/login',{password:password+'409'})).status,401)
  assert.equal((await call('/api/email/login',{email:env.ADMIN_EMAIL,password})).status,403)
})

test('google sign-in becomes a long server session that slides and can be revoked',async()=>{
  const {sql,env}=setup()
  const {createGoogleSession,googleSession,IDLE}=await import('../apps/api/sessions.js')
  sql.prepare("INSERT INTO users(google_sub,email,role) VALUES('g1','a@x.com','admin')").run()
  const req=new Request('https://x',{headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Mac OS X) Chrome/130 Safari/537'}})
  const token=await createGoogleSession(env.DB,{subject:'g1',email:'a@x.com'},req)
  assert.match(token,/^sess:/)
  const row=sql.prepare('SELECT * FROM sessions').get()
  assert.equal(row.device,'Chrome · macOS')
  assert.ok(row.expires-row.created>=IDLE-5)
  assert.equal(sql.prepare("SELECT logins,last_method FROM users").get().last_method,'google')
  assert.equal((await googleSession(token,env)).role,'admin')
  sql.exec("UPDATE sessions SET last_seen=last_seen-1000, expires=unixepoch()+10")
  await googleSession(token,env)
  assert.ok(sql.prepare('SELECT expires FROM sessions').get().expires>Date.now()/1000+IDLE-60)
  const cookie='__Host-snpops='+token
  assert.equal((await worker.fetch(new Request('https://t.invalid/api/me',{headers:{cookie}}),env)).status,200)
  sql.exec("UPDATE users SET email='b@x.com'")
  await assert.rejects(googleSession(token,env))
})
