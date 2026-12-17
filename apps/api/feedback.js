import menu from './menu.js'

const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const date = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short'
})

export async function feedback(request, user, db) {
  const owner = user.role === 'owner'
  const url = new URL(request.url)
  const page = (content, status = 200) => new Response(menu(user.role,
    '<h1>' + (owner ? 'Hộp thư góp ý' : 'Góp ý') + '</h1>' + content
  ), { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } })

  if (owner) {
    if (request.method !== 'GET') return page('', 405)
    const before = Number(url.searchParams.get('before'))
    const { results } = await db.prepare(
      'SELECT * FROM feedback WHERE id < ? ORDER BY id DESC LIMIT 21'
    ).bind(Number.isSafeInteger(before) && before > 0 ? before : Number.MAX_SAFE_INTEGER).all()
    // Opening the newest page marks everything as read.
    if (!before && results[0]) await db.prepare(`INSERT INTO inbox_seen(subject,last_id) VALUES(?,?)
      ON CONFLICT(subject) DO UPDATE SET last_id=max(last_id,excluded.last_id)`).bind(user.subject, results[0].id).run()
    const list = results.slice(0, 20).map(row =>
      `<article><strong>${escape(row.email)}</strong><time>${date.format(row.created * 1000)} · Giờ Việt Nam</time><p>${escape(row.message)}</p></article>`
    ).join('')
    return page('<div class="inbox"><p>Góp ý mới nhất hiển thị trước.</p><a href="/feedback">↻ Làm mới</a></div>' +
      (!before ? '<script>setInterval(() => { if (!document.hidden && !scrollY && !getSelection().toString()) location.reload() }, 30000)</script>' : '') +
      (list || '<section class="empty"><strong>Chưa có góp ý nào</strong><p>Phản hồi từ người dùng sẽ xuất hiện tại đây.</p></section>') +
      (results.length > 20 ? `<a href="?before=${results[19].id}">Góp ý cũ hơn →</a>` : ''))
  }

  const form = (notice = '', status = 200, draft = '') => page(`
    <section class="compose">${notice ? `<p role="status">${notice}</p>` : ''}
    <form method="post" action="/feedback">
      <label for="message">Bạn muốn cải thiện điều gì ở SNP Ops?</label>
      <textarea id="message" name="message" rows="6" required maxlength="2000" placeholder="Nhập góp ý của bạn…">${escape(draft)}</textarea>
      <div class="inbox"><p>Chủ hệ thống sẽ thấy email ${escape(user.email)}.</p><output id="count">${draft.length}/2000</output></div>
      <p>Không gửi mật khẩu hoặc dữ liệu nội bộ.</p>
      <button>Gửi góp ý</button>
      <script>document.querySelector('#message').oninput = e => document.querySelector('#count').textContent = e.target.value.length + '/2000'</script>
    </form></section>`, status)

  if (request.method === 'GET') return form(url.searchParams.has('sent') ? 'Đã gửi góp ý đến chủ hệ thống. Cảm ơn bạn!' : '')
  if (request.method !== 'POST') return page('', 405)
  if (Number(request.headers.get('content-length')) > 32000) return form('Nội dung quá dài.', 413)
  const message = new URLSearchParams(await request.text()).get('message')?.trim()
  if (!message || message.length > 2000 || message.includes('\0')) return form('Vui lòng nhập từ 1 đến 2.000 ký tự.', 400)
  const result = await db.prepare(`INSERT INTO feedback(email,message)
    SELECT ?,? WHERE NOT EXISTS (SELECT 1 FROM feedback WHERE email=? AND created > unixepoch()-15)`)
    .bind(user.email, message, user.email).run()
  if (!result.meta.changes) return form('Vui lòng chờ 15 giây rồi gửi lại.', 429, message)
  return new Response(null, { status: 303, headers: { Location: '/feedback?sent=1' } })
}

export async function unread(user, db) {
  const row = await db.prepare(`SELECT count(*) AS count,
      (SELECT email FROM feedback ORDER BY id DESC LIMIT 1) AS email,
      (SELECT max(id) FROM feedback) AS latest
    FROM feedback WHERE id > coalesce((SELECT last_id FROM inbox_seen WHERE subject=?),0)`).bind(user.subject).first()
  return { count: row?.count || 0, latest: row?.latest || 0, email: row?.count ? row.email : '' }
}
