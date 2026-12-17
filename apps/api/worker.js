import {emailAuth,emailIdentity,revoke} from './email.js'
import {errorLog} from './error-log.js'
import { resolveRole, users } from './users.js'
import { feedback, unread } from './feedback.js'
import menu from './menu.js'
import { createGoogleSession, googleSession, COOKIE_AGE } from './sessions.js'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const cookie = '__Host-snpops'
const respond = (body, status = 200, headers = {}) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

export async function identity(token, env, verifier = keys) {
  if (!env.GOOGLE_CLIENT_ID || !env.ADMIN_EMAIL || !token) throw Error()
  const { payload } = await jwtVerify(token, verifier, {
    algorithms: ['RS256'],
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: env.GOOGLE_CLIENT_ID,
    requiredClaims: ['exp', 'sub', 'iat'],
    maxTokenAge: '1h'
  })
  if (payload.email_verified !== true || typeof payload.email !== 'string' || !payload.email) throw Error()
  if (typeof payload.sub !== 'string' || !payload.sub) throw Error()
  const email = payload.email
  if (payload.sub.startsWith('mail:')) throw Error()
  if (email !== env.ADMIN_EMAIL && (email.endsWith('@gmail.com') || payload.hd)) {
    await env.DB.prepare(`UPDATE users SET google_sub=?,email=? WHERE email=? COLLATE NOCASE
      AND google_sub LIKE 'mail:%' AND NOT EXISTS(SELECT 1 FROM users WHERE google_sub=?)`)
      .bind(payload.sub,email,email,payload.sub).run()
  }
  const role = email === env.ADMIN_EMAIL ? 'owner' : await resolveRole(env.DB, payload.sub, email)
  return { email, role, subject: payload.sub }
}

const readToken = request => request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-snpops=([^;]+)/)?.[1]

async function currentUser(token,env){
  const user = await (token?.startsWith('mail:') ? emailIdentity(token,env)
    : token?.startsWith('sess:') ? googleSession(token,env) : identity(token,env))
  // Presence for the user list ("Đang online" / "Rời đi …"); at most one write per minute.
  try {
    await env.DB.prepare(`INSERT INTO presence(email,last_seen) VALUES(?,unixepoch())
      ON CONFLICT(email) DO UPDATE SET last_seen=excluded.last_seen WHERE last_seen<unixepoch()-60`).bind(user.email).run()
  } catch {}
  return user
}

export default {
  async fetch(request, env) {
    const { pathname, origin } = new URL(request.url)
    const post = request.method === 'POST'
    if (post && request.headers.get('Origin') !== origin) return respond({}, 403)
    if (pathname === '/api/config') return respond({ clientId: env.GOOGLE_CLIENT_ID })
    const session = (value, age) => ({
      'Set-Cookie': cookie + '=' + value + '; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + age
    })
    if(post && ['/api/email/send','/api/email/verify','/api/email/login'].includes(pathname)){
      try { return await emailAuth(request,env,session,pathname.split('/').pop()) }
      catch { return respond({},503) }
    }
    if(post && ['/menu','/api/logout'].includes(pathname))await revoke(readToken(request),env.DB)
    if (['/menu', '/feedback', '/feedback/file', '/users', '/logs'].includes(pathname)) {
      const headers = { 'Cache-Control': 'private, no-store', Location: '/' }
      if (post && pathname === '/menu') return new Response(null, { status: 303, headers: { ...headers, ...session('', 0) } })
      const user = await currentUser(readToken(request), env).catch(() => null)
      if (user && pathname === '/users') {
        try {
          return await users(request, user, env.DB)
        } catch {
          return new Response('Không thể quản lý người dùng. Vui lòng thử lại.', { status: 503 })
        }
      }
      if (user && pathname.startsWith('/feedback')) {
        try {
          return await feedback(request, user, env.DB, env.FILES)
        } catch {
          return new Response('Không thể xử lý góp ý. Vui lòng thử lại.', { status: 503 })
        }
      }
      if (pathname === '/logs') return menuResponse(user, 'logs')
      return menuResponse(user, new URL(request.url).searchParams.get("view"))
    }
    if (post && pathname === '/api/logout') return respond({}, 200, session('', 0))
    const login = post && pathname === '/api/login'
    if (!login && !['/api/me', '/api/admin', '/api/remark-errors', '/api/feedback-unread'].includes(pathname)) return respond({}, 404)
    try {
      const token = login ? await request.text() :
        readToken(request)
      if (!token || token.length > 3900) return respond({}, 401)
      const user = await (login ? identity(token,env) : currentUser(token,env))
      if (pathname === '/api/admin' && user.role === 'user') return respond({}, 403)
      if (pathname === '/api/feedback-unread') {
        if (user.role !== 'owner') return respond({}, 403)
        try { return respond(await unread(user, env.DB)) }
        catch { return respond({}, 503) }
      }
      if (pathname === '/api/remark-errors') {
        try { return await errorLog(request, env.DB, user) }
        catch { return respond({},503) }
      }
      if (login) return respond({email:user.email,role:user.role}, 200, session(await createGoogleSession(env.DB, user, request), COOKIE_AGE))
      return respond({email:user.email,role:user.role})
    } catch {
      return respond({}, 401)
    }
  }
}

export function menuResponse(user, view) {
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!user) {
    return new Response(null, { status: 302, headers: { ...headers, Location: '/' } })
  }
  if (view === 'access') return user.role === 'owner'
    ? new Response(null, { status: 302, headers: { ...headers, Location: '/users' } })
    : new Response(null, { status: 403, headers })
  return new Response(menu(user.role, null, view), { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } })
}
