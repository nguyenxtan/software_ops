// Server-side sessions. The cookie only holds a random token; the database keeps its SHA-256 digest.
export const IDLE = 60 * 86400        // signed out after 60 days without use
export const ABSOLUTE = 365 * 86400   // signed out after 1 year no matter what
export const COOKIE_AGE = ABSOLUTE

export const hash = async value => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('')
}

// Short human label from the User-Agent, e.g. "Chrome · macOS".
export function device(request) {
  const ua = request.headers.get('User-Agent') || ''
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome'
    : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Trình duyệt khác'
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'macOS'
    : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : ''
  return os ? browser + ' · ' + os : browser
}

export async function recordLogin(db, subject, email, method) {
  await db.prepare(`UPDATE users SET last_login=unixepoch(), last_method=?, logins=logins+1
    WHERE google_sub=? AND email=? COLLATE NOCASE`).bind(method, subject, email).run()
}

export async function createGoogleSession(db, user, request) {
  const token = 'sess:' + crypto.randomUUID() + crypto.randomUUID()
  await db.prepare('DELETE FROM sessions WHERE expires<=unixepoch()').run()
  await db.prepare(`INSERT INTO sessions(digest,subject,email,device,expires) VALUES(?,?,?,?,unixepoch()+?)`)
    .bind(await hash(token), user.subject, user.email, device(request), IDLE).run()
  await recordLogin(db, user.subject, user.email, 'google')
  return token
}

// Each use pushes the idle deadline forward (at most once per 5 minutes), capped by the absolute limit.
export async function touch(db, table, digest) {
  await db.prepare(`UPDATE ${table} SET last_seen=unixepoch(),
      expires=min(CASE WHEN created>0 THEN created ELSE unixepoch() END + ?, unixepoch() + ?)
    WHERE digest=? AND last_seen < unixepoch()-300`).bind(ABSOLUTE, IDLE, digest).run()
}

export async function googleSession(token, env) {
  const digest = await hash(token)
  const row = await env.DB.prepare('SELECT subject,email FROM sessions WHERE digest=? AND expires>unixepoch()').bind(digest).first()
  if (!row) throw Error()
  let role = 'owner'
  if (row.email !== env.ADMIN_EMAIL) {
    const account = await env.DB.prepare('SELECT role FROM users WHERE google_sub=? AND email=?').bind(row.subject, row.email).first()
    if (!account) throw Error()
    role = account.role
  }
  await touch(env.DB, 'sessions', digest)
  return { email: row.email, role, subject: row.subject }
}
