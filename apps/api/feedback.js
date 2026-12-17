import menu from './menu.js'

const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const date = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short'
})

// Allowed attachments: extension → served content type + signature check on the first bytes.
const zip = b => b[0] === 0x50 && b[1] === 0x4B && b[2] === 0x03 && b[3] === 0x04
const ole = b => b[0] === 0xD0 && b[1] === 0xCF && b[2] === 0x11 && b[3] === 0xE0
const text = b => !b.includes(0)
export const fileTypes = {
  pdf: ['application/pdf', b => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', zip],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip],
  doc: ['application/msword', ole],
  xls: ['application/vnd.ms-excel', ole],
  txt: ['text/plain; charset=utf-8', text],
  md: ['text/markdown; charset=utf-8', text],
  png: ['image/png', b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47],
  jpg: ['image/jpeg', b => b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF],
  jpeg: ['image/jpeg', b => b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF]
}
export const LIMITS = { files: 5, fileSize: 10 * 1024 * 1024, total: 20 * 1024 * 1024, subject: 150, message: 2000 }
const accept = Object.keys(fileTypes).map(e => '.' + e).join(',')
const size = n => n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1024 / 1024).toFixed(1) + ' MB'
const isImage = ext => ['png', 'jpg', 'jpeg'].includes(ext)

async function checkFiles(files) {
  if (files.length > LIMITS.files) return `Chỉ đính kèm tối đa ${LIMITS.files} file.`
  let total = 0
  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase()
    if (!Object.hasOwn(fileTypes, ext) || !file.name.includes('.'))
      return `“${file.name}” không đúng định dạng. Chỉ nhận DOCX, DOC, XLSX, XLS, PDF, TXT, MD, PNG, JPG.`
    if (!file.size) return `“${file.name}” là file rỗng.`
    if (file.size > LIMITS.fileSize) return `“${file.name}” lớn hơn 10 MB.`
    total += file.size
    const head = new Uint8Array(await file.slice(0, 4096).arrayBuffer())
    if (!fileTypes[ext][1](head)) return `Nội dung “${file.name}” không khớp đuôi .${ext}. Hãy mở và lưu lại file rồi gửi lại.`
  }
  if (total > LIMITS.total) return 'Tổng dung lượng file đính kèm vượt quá 20 MB.'
  return ''
}

export async function feedback(request, user, db, bucket) {
  const owner = user.role === 'owner'
  const url = new URL(request.url)
  const page = (content, status = 200) => new Response(menu(user.role,
    '<h1>' + (owner ? 'Hộp thư góp ý' : 'Góp ý') + '</h1>' + content
  ), { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } })

  if (url.pathname === '/feedback/file') {
    if (!owner) return new Response('Bạn không có quyền tải file này.', { status: 403 })
    const row = await db.prepare('SELECT * FROM feedback_files WHERE id=?').bind(Number(url.searchParams.get('id')) || 0).first()
    const object = row && bucket && await bucket.get(row.key)
    if (!object) return new Response('Không tìm thấy file.', { status: 404 })
    const inline = url.searchParams.has('view') && isImage(row.ext)
    return new Response(object.body, { headers: {
      'Content-Type': fileTypes[row.ext][0],
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(row.name)}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; sandbox",
      'Cache-Control': 'private, no-store'
    } })
  }

  if (owner) {
    if (request.method !== 'GET') return page('', 405)
    const before = Number(url.searchParams.get('before'))
    const { results } = await db.prepare(
      'SELECT * FROM feedback WHERE id < ? ORDER BY id DESC LIMIT 21'
    ).bind(Number.isSafeInteger(before) && before > 0 ? before : Number.MAX_SAFE_INTEGER).all()
    // Opening the newest page marks everything as read.
    if (!before && results[0]) await db.prepare(`INSERT INTO inbox_seen(subject,last_id) VALUES(?,?)
      ON CONFLICT(subject) DO UPDATE SET last_id=max(last_id,excluded.last_id)`).bind(user.subject, results[0].id).run()
    const shown = results.slice(0, 20)
    const files = shown.length ? (await db.prepare(
      `SELECT id,feedback_id,name,ext,size FROM feedback_files WHERE feedback_id IN (${shown.map(() => '?').join(',')}) ORDER BY id`
    ).bind(...shown.map(r => r.id)).all()).results : []
    const list = shown.map(row => {
      const attached = files.filter(f => f.feedback_id === row.id)
      return `<article class="mail">
        <div class="mailHead"><h2>${row.subject ? escape(row.subject) : '<em>(Không có tiêu đề)</em>'}</h2>
        <div class="from"><i class="avatar">${escape(row.email.slice(0, 1).toUpperCase())}</i><strong>${escape(row.email)}</strong><time>${date.format(row.created * 1000)}</time></div></div>
        <p class="body">${escape(row.message)}</p>
        ${attached.length ? `<div class="attachments"><small>${attached.length} file đính kèm</small><div>${attached.map(f =>
          `<a class="file ${isImage(f.ext) ? 'img' : ''}" href="/feedback/file?id=${f.id}" download>${isImage(f.ext)
            ? `<img src="/feedback/file?id=${f.id}&amp;view" alt="" loading="lazy">` : `<span class="ext">${escape(f.ext.toUpperCase())}</span>`}<span class="fname">${escape(f.name)}<small>${size(f.size)}</small></span></a>`).join('')}</div></div>` : ''}
      </article>`
    }).join('')
    return page('<div class="inbox"><p>Góp ý mới nhất hiển thị trước · Giờ Việt Nam.</p><a href="/feedback">↻ Làm mới</a></div>' +
      (!before ? '<script>setInterval(() => { if (!document.hidden && !scrollY && !getSelection().toString()) location.reload() }, 30000)</script>' : '') +
      (list || '<section class="empty"><strong>Chưa có góp ý nào</strong><p>Phản hồi từ người dùng sẽ xuất hiện tại đây.</p></section>') +
      (results.length > 20 ? `<a href="?before=${results[19].id}">Góp ý cũ hơn →</a>` : ''))
  }

  const form = (notice = '', status = 200, draft = {}) => page(`
    <section class="compose">${notice ? `<p class="${status < 300 ? 'ok' : 'err'}" role="${status < 300 ? 'status' : 'alert'}">${notice}</p>` : ''}
    <form method="post" action="/feedback" enctype="multipart/form-data" id="fbForm">
      <label for="subject">Tiêu đề</label>
      <input id="subject" name="subject" required maxlength="${LIMITS.subject}" placeholder="VD: Kiểm tra remark báo sai dòng có biển số" value="${escape(draft.subject)}">
      <label for="message">Nội dung</label>
      <textarea id="message" name="message" rows="8" required maxlength="${LIMITS.message}" placeholder="Mô tả chi tiết: bạn đang làm gì, kết quả mong muốn, kết quả thực tế…">${escape(draft.message)}</textarea>
      <div class="inbox"><p>Chủ hệ thống sẽ thấy email ${escape(user.email)}.</p><output id="count">${(draft.message || '').length}/${LIMITS.message}</output></div>
      <label>File đính kèm <span class="hint">không bắt buộc · tối đa ${LIMITS.files} file, mỗi file ≤ 10 MB</span></label>
      <label class="attach" id="attach">
        <input type="file" name="files" id="files" multiple accept="${accept}">
        <b>Chọn file</b> hoặc kéo thả vào đây
        <small>DOCX · DOC · XLSX · XLS · PDF · TXT · MD · PNG · JPG</small>
      </label>
      <ul class="picked" id="picked"></ul>
      ${draft.subject || draft.message ? '<p class="note">Nếu đã chọn file, vui lòng chọn lại trước khi gửi.</p>' : ''}
      <p>Không gửi mật khẩu hoặc dữ liệu nội bộ nhạy cảm.</p>
      <button id="send">Gửi góp ý</button>
    </form></section>
    <script type="module" src="/feedback.js"></script>`, status)

  if (request.method === 'GET') return form(url.searchParams.has('sent') ? 'Đã gửi góp ý đến chủ hệ thống. Cảm ơn bạn!' : '')
  if (request.method !== 'POST') return page('', 405)
  if (Number(request.headers.get('content-length')) > LIMITS.total + 64000) return form('Tổng dung lượng file đính kèm vượt quá 20 MB.', 413)
  let data
  try { data = await request.formData() } catch { return form('Không đọc được nội dung gửi lên. Vui lòng thử lại.', 400) }
  const subject = String(data.get('subject') ?? '').trim()
  const message = String(data.get('message') ?? '').trim()
  const draft = { subject, message }
  const files = data.getAll('files').filter(f => typeof f === 'object' && f && f.size !== undefined && f.name)
  if (!subject || subject.length > LIMITS.subject || subject.includes('\0')) return form('Vui lòng nhập tiêu đề (tối đa 150 ký tự).', 400, draft)
  if (!message || message.length > LIMITS.message || message.includes('\0')) return form('Vui lòng nhập nội dung từ 1 đến 2.000 ký tự.', 400, draft)
  const problem = await checkFiles(files)
  if (problem) return form(problem, 400, draft)
  if (files.length && !bucket) return form('Chưa thể nhận file đính kèm lúc này. Vui lòng gửi không kèm file hoặc thử lại sau.', 503, draft)
  const result = await db.prepare(`INSERT INTO feedback(email,message,subject)
    SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM feedback WHERE email=? AND created > unixepoch()-15)`)
    .bind(user.email, message, subject || null, user.email).run()
  if (!result.meta.changes) return form('Vui lòng chờ 15 giây rồi gửi lại.', 429, draft)
  const id = Number(result.meta.last_row_id ?? result.meta.lastInsertRowid)
  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase()
    const key = `feedback/${id}/${crypto.randomUUID()}.${ext}`
    await bucket.put(key, file.stream(), { httpMetadata: { contentType: fileTypes[ext][0] } })
    await db.prepare('INSERT INTO feedback_files(feedback_id,name,ext,size,key) VALUES(?,?,?,?,?)')
      .bind(id, file.name.slice(0, 200), ext, file.size, key).run()
  }
  return new Response(null, { status: 303, headers: { Location: '/feedback?sent=1' } })
}

export async function unread(user, db) {
  const row = await db.prepare(`SELECT count(*) AS count,
      (SELECT email FROM feedback ORDER BY id DESC LIMIT 1) AS email,
      (SELECT subject FROM feedback ORDER BY id DESC LIMIT 1) AS title,
      (SELECT max(id) FROM feedback) AS latest
    FROM feedback WHERE id > coalesce((SELECT last_id FROM inbox_seen WHERE subject=?),0)`).bind(user.subject).first()
  return { count: row?.count || 0, latest: row?.latest || 0, email: row?.count ? row.email : '', title: row?.count ? row.title || '' : '' }
}
