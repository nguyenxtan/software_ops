import menu from './menu.js'

export async function resolveRole(db, sub, email) {
  const existing = await db.prepare('SELECT email, role FROM users WHERE google_sub=?').bind(sub).first()
  if (existing?.email === email) return existing.role
  // A changed email needs a fresh grant from the owner.
  await db.prepare(`INSERT INTO users(google_sub,email) VALUES(?,?)
    ON CONFLICT(google_sub) DO UPDATE SET email=excluded.email,role='user'
    WHERE users.email <> excluded.email`).bind(sub,email).run()
  // Read after the database trigger has consumed any pending assignment.
  const account = await db.prepare('SELECT role FROM users WHERE google_sub=? AND email=?').bind(sub,email).first()
  return account?.role || 'user'
}

const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

export async function users(request, actor, db) {
  const headers = { 'Cache-Control':'private, no-store', 'Content-Type':'text/html; charset=utf-8' }
  const error = (status, text) => new Response(text, { status, headers })
  if (actor.role !== 'owner') return error(403,'Bạn không có quyền quản lý người dùng.')
  const url = new URL(request.url)
  if (request.method === 'POST') {
    const data = new URLSearchParams(await request.text())
    const id = Number(data.get('id'))
    const role = data.get('role')
    if (data.get('action') === 'add') {
      const email = (data.get('email') || '').trim().toLowerCase()
      if (!['admin','user'].includes(role) || email.length > 254 ||
          !/^[a-z0-9_%+.-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) ||
          email.includes('..') || email.startsWith('.') || email.includes('.@'))
        return error(400,'Email hoặc vai trò không hợp lệ.')
      if (email === actor.email.toLowerCase()) return error(400,'Không thể thay đổi chủ hệ thống.')
      const result = await db.prepare(`INSERT INTO pending_users(email,role)
        SELECT ?,? WHERE NOT EXISTS(SELECT 1 FROM users WHERE email=? COLLATE NOCASE)
        ON CONFLICT(email) DO NOTHING`).bind(email,role,email).run()
      const status = result.meta.changes ? 'added' : 'duplicate'
      return new Response(null,{status:303,headers:{...headers,Location:'/users?notice='+status+'&q='+encodeURIComponent(email)}})
    }
    if (data.get('action') === 'revoke') {
      if (!Number.isSafeInteger(id) || id <= 0) return error(400,'Tài khoản không hợp lệ.')
      const account = await db.prepare('SELECT google_sub,email FROM users WHERE id=? AND email=?').bind(id,data.get('email') || '').first()
      if (!account || account.email === actor.email) return error(409,'Tài khoản đã thay đổi. Hãy tải lại danh sách.')
      await db.prepare('DELETE FROM sessions WHERE subject=?').bind(account.google_sub).run()
      await db.prepare('DELETE FROM email_sessions WHERE uid=?').bind(id).run()
      url.searchParams.set('saved','revoked'+id)
      return new Response(null,{status:303,headers:{...headers,Location:url.pathname+url.search}})
    }
    if (!Number.isSafeInteger(id) || id <= 0 || !['admin','user'].includes(role))
      return error(400,'Tài khoản hoặc vai trò không hợp lệ.')
    const pending = data.get('kind') === 'pending'
    const table = pending ? 'pending_users' : 'users'
    const result = await db.prepare(`UPDATE ${table} SET role=? WHERE id=? AND email=? AND email<>?`)
      .bind(role,id,data.get('email') || '',actor.email).run()
    if (!result.meta.changes) return error(409,'Tài khoản đã thay đổi. Hãy tải lại danh sách.')
    url.searchParams.set('saved', (pending ? 'pending' : 'active') + id)
    return new Response(null,{status:303,headers:{...headers,Location:url.pathname+url.search}})
  }
  if (request.method !== 'GET') return error(405,'Phương thức không hợp lệ.')
  const q = (url.searchParams.get('q') || '').trim().slice(0,254)
  const size = [20,50,100].includes(Number(url.searchParams.get('limit'))) ? Number(url.searchParams.get('limit')) : 20
  const offset = Math.max(0,Math.min(10000000,parseInt(url.searchParams.get('offset'),10)||0))
  const { results } = await db.prepare(`SELECT * FROM (
    SELECT id,email,role,'pending' AS kind,NULL AS last_login,NULL AS last_method,0 AS logins,0 AS open,NULL AS seen FROM pending_users
    UNION ALL SELECT u.id,u.email,u.role,'active',u.last_login,u.last_method,u.logins,
      (SELECT count(*) FROM sessions WHERE subject=u.google_sub AND expires>unixepoch())
        +(SELECT count(*) FROM email_sessions WHERE uid=u.id AND expires>unixepoch()),
      max(coalesce((SELECT max(last_seen) FROM sessions WHERE subject=u.google_sub),0),
          coalesce((SELECT max(last_seen) FROM email_sessions WHERE uid=u.id),0))
    FROM users u
  ) WHERE email<>? AND instr(lower(email),lower(?))>0 ORDER BY kind DESC,id DESC LIMIT ? OFFSET ?`)
    .bind(actor.email,q,size+1,offset).all()
  const stats = await db.prepare(`SELECT
      (SELECT count(*) FROM users WHERE email<>? AND role='admin') AS admins,
      (SELECT count(*) FROM users WHERE email<>? AND role<>'admin') AS members,
      (SELECT count(*) FROM pending_users) AS pending`).bind(actor.email,actor.email).first()
  const link = (n,l=size) => '/users?q='+encodeURIComponent(q)+'&amp;limit='+l+'&amp;offset='+n
  const initial = email => escape(email.slice(0,1).toUpperCase())
  const saved = url.searchParams.get('saved')
  const ownerInfo = await db.prepare(`SELECT count(*) AS open, max(last_seen) AS seen, max(created) AS last_login
    FROM sessions WHERE email=? AND expires>unixepoch()`).bind(actor.email).first()
  const vn = new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'})
  const ago = t => { const d = Math.floor(Date.now()/1000) - t
    return d < 120 ? 'vừa xong' : d < 3600 ? Math.floor(d/60)+' phút trước' : d < 86400 ? Math.floor(d/3600)+' giờ trước' : d < 30*86400 ? Math.floor(d/86400)+' ngày trước' : vn.format(t*1000) }
  const method = m => m === 'google' ? 'Google' : m === 'email' ? 'Email + mật khẩu' : ''
  // Sign-in facts under each account: last login, method, last activity, open sessions.
  const loginInfo = ({kind,last_login,last_method,logins,open,seen}) => kind === 'pending'
    ? '<span class="login none">Chưa đăng nhập lần nào</span>'
    : `<span class="login">${last_login ? `Đăng nhập lần cuối <b>${vn.format(last_login*1000)}</b>${method(last_method) ? ' qua '+method(last_method) : ''}${logins > 1 ? ' · '+logins+' lần' : ''}` : 'Chưa ghi nhận lần đăng nhập'}${seen ? ` · Hoạt động ${ago(seen)}` : ''}${open ? ` · <span class="live">${open} phiên đang mở</span>` : ''}</span>`
  const rows = results.slice(0,size).map(({id,email,role,kind,...info}) => `
    <form class="person" method="post" action="${link(offset)}">
      <input type="hidden" name="kind" value="${kind}">
      <input type="hidden" name="id" value="${id}">
      <input type="hidden" name="email" value="${escape(email)}">
      <i class="avatar">${initial(email)}</i>
      <div><strong>${escape(email)}</strong>
      <p><em class="role ${role}">${role === 'admin' ? 'Admin' : 'Người dùng'}</em><em class="state ${kind}">${kind === 'pending' ? 'Chờ đăng nhập' : 'Đã đăng nhập'}</em>${saved === kind + id ? '<em class="saved">✓ Đã lưu</em>' : saved === 'revoked' + id ? '<em class="saved">✓ Đã đăng xuất mọi thiết bị</em>' : ''}</p>${loginInfo({kind,...info})}</div>
      ${kind === 'active' && info.open ? `<button name="action" value="revoke" class="revoke" formnovalidate title="Buộc đăng xuất ${escape(email)} trên mọi thiết bị" onclick="return confirm('Đăng xuất ${escape(email)} khỏi mọi thiết bị?')">Đăng xuất</button>` : ''}
      <select name="role" aria-label="Vai trò của ${escape(email)}" onchange="this.form.querySelector('button').disabled=this.value===this.dataset.role" data-role="${role}">
        <option value="user">Người dùng</option>
        <option value="admin" ${role === 'admin' ? 'selected' : ''}>Admin</option>
      </select><button disabled>Lưu</button>
    </form>`).join('')
  const notice = {added:'Đã thêm tài khoản chờ đăng nhập.',duplicate:'Email đã có trong danh sách. Vai trò hiện tại được giữ nguyên.'}[url.searchParams.get('notice')]
  const content = `<h1>Quản lý người dùng</h1>
    <p>Chỉ chủ hệ thống được phân quyền và đọc hộp thư góp ý.</p>
    <div class="userStats"><div><b>${stats.admins}</b>Admin</div><div><b>${stats.members}</b>Người dùng</div><div><b>${stats.pending}</b>Chờ đăng nhập</div></div>
    ${notice ? `<p class="notice" role="status">${notice}</p>` : ''}
    <section class="directory">
      <h2>Thêm bằng email</h2>
      <form class="lookup" method="post" action="/users">
        <input type="hidden" name="action" value="add">
        <input type="email" required name="email" maxlength="254" placeholder="Địa chỉ email" aria-label="Địa chỉ email">
        <select name="role" aria-label="Vai trò ban đầu"><option value="user">Người dùng</option><option value="admin">Admin</option></select>
        <button>Thêm người dùng</button>
      </form>
      <p>Quyền có hiệu lực khi đăng nhập đúng email. Hệ thống không gửi thư mời.</p>
    </section>
    <section class="directory">
      <div class="dirHead"><h2>Danh sách tài khoản</h2>
      <form class="lookup" action="/users"><input type="search" name="q" maxlength="254" placeholder="Tìm theo email" aria-label="Tìm theo email" value="${escape(q)}"><button>Tìm</button>${q ? '<a href="/users">Xóa lọc</a>' : ''}</form></div>
      <div class="person owner"><i class="avatar">${initial(actor.email)}</i><div><strong>${escape(actor.email)}</strong><p><em class="role owner">Chủ hệ thống</em><em class="state">Cố định</em></p>${loginInfo({kind:'active',last_login:ownerInfo?.last_login,last_method:ownerInfo?.last_login?'google':null,logins:0,open:ownerInfo?.open||0,seen:ownerInfo?.seen})}</div></div>
      ${rows || `<p class="empty">${q ? 'Không tìm thấy tài khoản.' : 'Chưa có tài khoản khác. Thêm email ở trên để cấp quyền trước.'}</p>`}
      ${offset || results.length > size ? `<nav class="pager"><span class="pageSize">Hiển thị ${[20,50,100].map(n=>n===size?`<b>${n}</b>`:`<a href="${link(0,n)}">${n}</a>`).join(' · ')} dòng</span>
      <span class="nav">${offset ? `<a href="${link(Math.max(0,offset-size))}">← Trước</a>` : '<span class="off">← Trước</span>'}<span>Trang ${Math.floor(offset/size)+1}</span>${results.length > size ? `<a href="${link(offset+size)}">Sau →</a>` : '<span class="off">Sau →</span>'}</span></nav>` : ''}
    </section>`
  return new Response(menu(actor.role,content,'access'),{headers})
}
