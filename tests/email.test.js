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
    run:()=>({meta:sql.prepare(query).run(...args)}),
    first:()=>sql.prepare(query).get(...args),
    all:()=>({results:sql.prepare(query).all(...args)})
  })
  const env={DB:{prepare,batch:rows=>rows.map(r=>r.run())},ADMIN_EMAIL:'owner@gmail.com',GOOGLE_CLIENT_ID:'test',
    EMAIL:{send:async mail=>{env.code=mail.text.match(/\d{8}/)[0]}}}
  const email='person@gmail.com'
  const origin='https://test.invalid'
  const call=(path,data,cookie='')=>worker.fetch(new Request(origin+path,{
    method:data?'POST':'GET',headers:{origin,cookie},body:data?JSON.stringify(Array.isArray(data)?data:{email,...data}):null
  }),env)
  return {sql,env,email,call}
}

test('email registration consumes a pending grant, shares Google identity and revokes session',async()=>{
  const {sql,env,email,call}=setup()
  sql.prepare("INSERT INTO pending_users(email,role) VALUES(?,'admin')").run(email)
  const {challenge}=await (await call('/api/email/send',{})).json()
  assert.equal((await call('/api/email/send',{})).status,429)
  const data={challenge,code:env.code,register:true}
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
  const next=await (await call('/api/email/send',{})).json()
  assert.equal((await call('/api/email/verify',{...next,code:env.code})).status,200)
})
test('owner, expired codes and excessive guesses cannot get an email session',async()=>{
  const {env,sql,call}=setup()
  assert.equal((await call('/api/email/send',{email:env.ADMIN_EMAIL})).status,403)
  const data=await (await call('/api/email/send',{})).json()
  const wrong=env.code==='00000000'?'11111111':'00000000'
  for(let n=0;n<5;n++)assert.equal((await call('/api/email/verify',{...data,code:wrong})).status,401)
  assert.equal((await call('/api/email/verify',{...data,code:env.code})).status,401)
  sql.exec('UPDATE email_codes SET created=0,attempts=0')
  assert.equal((await call('/api/email/verify',{...data,code:env.code})).status,401)
  assert.equal(sql.prepare('SELECT count(*) n FROM users').get().n,0)
})
