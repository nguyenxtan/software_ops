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

export async function emailAuth(request, env, session, verify) {
  const {DB:db}=env
  const data=await request.json().catch(()=>null)
  const email=typeof data?.email==='string'?data.email.trim().toLowerCase():''
  if(email.length>254 || !/^[a-z0-9_%+.-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) ||
    email.includes('..') || email.startsWith('.') || email.includes('.@'))return reply(400)
  if(email===env.ADMIN_EMAIL.toLowerCase())return reply(403)
  if(!verify){
    const ip=request.headers.get('CF-Connecting-IP') || 'local'
    if(!await allowed(db,'ip:'+ip,20) || !await allowed(db,'email:'+email,6) ||
       !await allowed(db,'global',200))return reply(429)
    await db.batch([
      db.prepare('DELETE FROM email_sessions WHERE expires<=unixepoch()'),
      db.prepare('DELETE FROM email_codes WHERE created<=unixepoch()-600'),
      db.prepare('DELETE FROM email_limits WHERE expires<=unixepoch()')
    ])
    const challenge=crypto.randomUUID()
    const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%100000000).padStart(8,'0')
    const digest=await hash(challenge+':'+code)
    const saved=await db.prepare(`INSERT INTO email_codes(email,digest) VALUES(?,?)
      ON CONFLICT(email) DO UPDATE SET created=unixepoch(),digest=excluded.digest,attempts=0
      WHERE created<=unixepoch()-60`).bind(email,digest).run()
    if(!saved.meta.changes)return reply(429)
    try{
      await env.EMAIL.send({
        from:'no-reply@auth.snpops.app',to:email,subject:'Mã xác minh Snpops.app',
        text:'Mã xác minh của bạn là '+code+'. Mã có hiệu lực trong 10 phút. Không chia sẻ mã này. Nếu bạn không yêu cầu, hãy bỏ qua email.'
      })
    }catch{
      await db.prepare('DELETE FROM email_codes WHERE email=? AND digest=?').bind(email,digest).run()
      return reply(503)
    }
    return reply(200,{challenge})
  }
  if(!/^\d{8}$/.test(data.code) || typeof data.challenge!=='string'||data.challenge.length!==36)return reply(400)
  const digest=await hash(data.challenge+':'+data.code)
  const used=await db.prepare(`DELETE FROM email_codes WHERE email=? AND digest=?
    AND attempts<5 AND created>unixepoch()-600`).bind(email,digest).run()
  if(!used.meta.changes){
    await db.prepare('UPDATE email_codes SET attempts=attempts+1 WHERE email=? AND attempts<5').bind(email).run()
    return reply(401)
  }
  if(data.register===true){
    await db.prepare(`INSERT INTO users(google_sub,email) SELECT ?,?
      WHERE NOT EXISTS(SELECT 1 FROM users WHERE email=? COLLATE NOCASE)`)
      .bind('mail:'+crypto.randomUUID(),email,email).run()
  }
  const {results}=await db.prepare('SELECT id FROM users WHERE email=? COLLATE NOCASE LIMIT 2').bind(email).all()
  if(!results.length)return reply(404)
  if(results.length!==1)return reply(409)
  const token='mail:'+crypto.randomUUID()+crypto.randomUUID()
  await db.prepare('INSERT INTO email_sessions VALUES(?,?,?,unixepoch()+3600)')
    .bind(await hash(token),results[0].id,email).run()
  return reply(200,{},session(token,3600))
}

export async function emailIdentity(token,env){
  const user=await env.DB.prepare(`SELECT u.google_sub AS subject,u.email,u.role
    FROM email_sessions s JOIN users u ON s.uid=u.id AND s.email=u.email COLLATE NOCASE
    WHERE s.digest=? AND s.expires>unixepoch()`).bind(await hash(token)).first()
  if(!user || user.email.toLowerCase()===env.ADMIN_EMAIL.toLowerCase())throw Error()
  return user
}
export async function revoke(token,db){
  if(token?.startsWith('mail:'))await db.prepare('DELETE FROM email_sessions WHERE digest=?').bind(await hash(token)).run()
}
