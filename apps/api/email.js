import {scryptSync,timingSafeEqual} from 'node:crypto'
import {IDLE,COOKIE_AGE,touch,recordLogin,device} from './sessions.js'

function derive(password,salt){
  return scryptSync(password,salt,32,{N:16384,r:8,p:5}).toString('hex')
}
async function signIn(db,session,email,id,encoded,request){
  const token='mail:'+crypto.randomUUID()+crypto.randomUUID()
  const created=await db.prepare(`INSERT INTO email_sessions(digest,uid,email,expires,created,last_seen,device)
    SELECT ?,id,?,unixepoch()+?,unixepoch(),unixepoch(),? FROM users WHERE id=? AND email=? COLLATE NOCASE AND password_hash=?`)
    .bind(await hash(token),email,IDLE,request?device(request):'',id,email,encoded).run()
  if(!created.meta.changes)return reply(401)
  const account=await db.prepare('SELECT google_sub FROM users WHERE id=?').bind(id).first()
  if(account)await recordLogin(db,account.google_sub,email,'email')
  return reply(200,{},session(token,COOKIE_AGE))
}

const hash = async value => {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
const reply = (status, body={}, headers={}) =>
  Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}})

async function allowed(db,key,max) {
  const bucket = await hash(key)
  const result = await db.prepare(`INSERT INTO email_limits VALUES(?,1,unixepoch()+3600)
    ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN expires<=unixepoch() THEN 1 ELSE count+1 END,
    expires=CASE WHEN expires<=unixepoch() THEN unixepoch()+3600 ELSE expires END
    RETURNING count`).bind(bucket).first()
  return result.count<=max
}

export async function emailAuth(request, env, session, action) {
  const {DB:db}=env
  if(Number(request.headers.get("content-length"))>4096)return reply(413)
  const data=await request.json().catch(()=>null)
  const email=typeof data?.email==='string'?data.email.trim().toLowerCase():''
  if(email.length>254 || !/^[a-z0-9_%+.-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) ||
    email.includes('..') || email.startsWith('.') || email.includes('.@'))return reply(400)
  if(email===env.ADMIN_EMAIL.toLowerCase())return reply(403)
  const ip=request.headers.get('CF-Connecting-IP') || 'local'
  const {password,purpose}=data
  if(action==='login'){
    if(typeof password!=='string'||!password.length||password.length>128)return reply(400)
    if(!await allowed(db,'login-ip:'+ip,100)||!await allowed(db,'login:'+email,15))return reply(429)
    const {results}=await db.prepare('SELECT id,password_hash FROM users WHERE email=? COLLATE NOCASE LIMIT 2').bind(email).all()
    const account=results.length===1 ? results[0] : null
    const [,salt,expected]=(account?.password_hash || 's1:'+crypto.randomUUID()+':'+'0'.repeat(64)).split(':')
    const encoder=new TextEncoder()
    if(!timingSafeEqual(encoder.encode(derive(password,salt)),encoder.encode(expected))||!account?.password_hash)return reply(401)
    await db.prepare('DELETE FROM email_limits WHERE bucket=? OR expires<=unixepoch()').bind(await hash('login:'+email)).run()
    await db.prepare('DELETE FROM email_sessions WHERE expires<=unixepoch()').run()
    return signIn(db,session,email,account.id,account.password_hash,request)
  }
  if(!['register','reset'].includes(purpose))return reply(400)
  if(action==='send'){
    if(!await allowed(db,'ip:'+ip,20) || !await allowed(db,'email:'+email,6) ||
       !await allowed(db,'global',200))return reply(429)
    await db.batch([
      db.prepare('DELETE FROM email_sessions WHERE expires<=unixepoch()'),
      db.prepare('DELETE FROM email_codes WHERE created<=unixepoch()-600'),
      db.prepare('DELETE FROM email_limits WHERE expires<=unixepoch()')
    ])
    const challenge=crypto.randomUUID()
    const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%100000000).padStart(8,'0')
    const digest=await hash(purpose+':'+challenge+':'+code)
    const saved=await db.prepare(`INSERT INTO email_codes(email,digest) VALUES(?,?)
      ON CONFLICT(email) DO UPDATE SET created=unixepoch(),digest=excluded.digest,attempts=0
      WHERE created<=unixepoch()-60`).bind(email,digest).run()
    if(!saved.meta.changes)return reply(429)
    try{
      await env.EMAIL.send({
        from:'no-reply@auth.snpops.app',to:email,subject:purpose==='reset'?'Đặt lại mật khẩu SNP Operations App':'Xác minh đăng ký SNP Operations App',
        text:'Mã xác minh của bạn là '+code+'. Mã có hiệu lực trong 10 phút. Không chia sẻ mã này. Nếu bạn không yêu cầu, hãy bỏ qua email.'
      })
    }catch{
      await db.prepare('DELETE FROM email_codes WHERE email=? AND digest=?').bind(email,digest).run()
      return reply(503)
    }
    return reply(200,{challenge})
  }
  if(typeof password!=='string'||password.length<12||password.length>128||!password.trim())return reply(400)
  if(!/^\d{8}$/.test(data.code) || typeof data.challenge!=='string'||data.challenge.length!==36)return reply(400)
  const digest=await hash(purpose+':'+data.challenge+':'+data.code)
  const used=await db.prepare(`DELETE FROM email_codes WHERE email=? AND digest=?
    AND attempts<5 AND created>unixepoch()-600`).bind(email,digest).run()
  if(!used.meta.changes){
    await db.prepare('UPDATE email_codes SET attempts=attempts+1 WHERE email=? AND attempts<5').bind(email).run()
    return reply(401)
  }
  const salt=crypto.randomUUID()
  const encoded='s1:'+salt+':'+derive(password,salt)
  if(purpose==='register'){
    const created=await db.prepare(`INSERT INTO users(google_sub,email,password_hash) SELECT ?,?,?
      WHERE NOT EXISTS(SELECT 1 FROM users WHERE email=? COLLATE NOCASE)`)
      .bind('mail:'+crypto.randomUUID(),email,encoded,email).run()
    if(!created.meta.changes)return reply(409)
    return signIn(db,session,email,created.meta.last_row_id,encoded,request)
  }
  const updated=await db.prepare(`UPDATE users SET password_hash=? WHERE email=? COLLATE NOCASE
    AND (SELECT COUNT(*) FROM users WHERE email=? COLLATE NOCASE)=1`).bind(encoded,email,email).run()
  if(!updated.meta.changes)return reply(404)
  await db.prepare('DELETE FROM email_limits WHERE bucket=?').bind(await hash('login:'+email)).run()
  return reply(200)
}

export async function emailIdentity(token,env){
  const digest=await hash(token)
  const user=await env.DB.prepare(`SELECT u.google_sub AS subject,u.email,u.role
    FROM email_sessions s JOIN users u ON s.uid=u.id AND s.email=u.email COLLATE NOCASE
    WHERE s.digest=? AND s.expires>unixepoch()`).bind(digest).first()
  if(!user || user.email.toLowerCase()===env.ADMIN_EMAIL.toLowerCase())throw Error()
  await touch(env.DB,'email_sessions',digest)
  return user
}
export async function revoke(token,db){
  if(token?.startsWith('mail:'))await db.prepare('DELETE FROM email_sessions WHERE digest=?').bind(await hash(token)).run()
  if(token?.startsWith('sess:'))await db.prepare('DELETE FROM sessions WHERE digest=?').bind(await hash(token)).run()
}
