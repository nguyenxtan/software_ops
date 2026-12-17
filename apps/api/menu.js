import {logPage} from './log-page.js'
import remark from './remark.js'
import {tools,toolPage} from './tools.js'
const invoice = ['remark','Kiểm tra remark','Kiểm tra REMARK_TEXT trong Excel và xuất các dòng lỗi.','M5 2h10l5 5v15H5zM9 14l3 3 5-6']
const access = ['access', 'Phân quyền', 'Quản lý quyền truy cập của từng tài khoản.', 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6']
const icon = path => `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const href = id => id === 'logs' ? '/logs' : id === 'access' ? '/users' : id === 'feedback' ? '/feedback' : '/menu?view=' + id

export default function menu(role, content, view) {
  const owner = role === 'owner'
  const admin = owner || role === 'admin'
  const feedback = ['feedback',owner ? 'Hộp thư góp ý' : 'Góp ý','','M3 4h18v13H9l-6 4zM8 9h8m-8 4h5']
  const logs = ['logs',owner?'Nhật ký lỗi':'Nhật ký lỗi của tôi','','M5 3h14v18H5zM8 8h8M8 12h8M8 16h5']
  const tool = Object.hasOwn(tools,view) ? tools[view] : null
  const current = tool || (view === 'logs' ? logs : owner && view === 'access' ? access : content ? feedback : invoice)
  const link = ([id,title,,path]) => `<a href="${href(id)}" ${id === current[0] ? 'aria-current="page"' : ''}>${icon(path)}${title}</a>`
  return `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${current[1]} · SNP Operations App</title>
<link rel="stylesheet" href="/workspace.css">
<aside id="sidebar">
  <div class="brand">${icon('M2 7 12 2 22 7 12 12zM2 12l10 5 10-5M2 17l10 5 10-5')}<b>SNP <span>Ops</span><small>Operations App</small></b><button class="mobile" aria-label="Đóng menu" onclick="toggle(false)">×</button></div>
  <nav><small>Hoá đơn điện tử</small>${link(invoice)}
  <small>CÔNG CỤ DỮ LIỆU</small>${Object.values(tools).map(link).join('')}
  ${owner ? '<small>QUẢN TRỊ</small>' + link(access) + link(logs) + link(feedback) : '<small>Cá nhân</small>' + link(logs) + '<small>PHẢN HỒI</small>' + link(feedback)}</nav>
  <form method="post" action="/menu"><button>${icon('M10 3H3v18h7M8 12h13l-5-5m5 5-5 5')}Đăng xuất</button></form>
</aside>
<button class="shade" aria-label="Đóng" onclick="toggle(false)"></button>
<header><button id="openNav" class="mobile" aria-label="Mở menu" aria-controls="sidebar" aria-expanded="false" onclick="toggle(true)">☰</button>
<b data-group="${current === logs ? (owner ? 'Quản trị' : 'Cá nhân') : current === invoice ? 'Hoá đơn điện tử' : tool ? 'Công cụ dữ liệu' : current === access || owner ? 'Quản trị' : 'Phản hồi'}">${current[1]}</b><div class="role">${owner ? 'Chủ hệ thống' : admin ? 'Admin' : 'Người dùng'}${icon('M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0')}</div></header>
<main>${tool ? toolPage(tool[0]) : current === logs ? logPage(owner) : content || remark}</main>
<script>
function toggle(open) {
  document.body.classList.toggle('shown',open)
  const trigger = document.querySelector('#openNav')
  trigger.setAttribute('aria-expanded',String(open))
  document.querySelector('main').inert = open
  if(open) document.querySelector('aside button').focus()
  else trigger.focus()
}
addEventListener('keydown', e => { if(e.key === 'Escape') toggle(false) })
matchMedia('(max-width: 800px)').onchange = () => toggle(false)
// Open the date picker from anywhere in the field, not just the icon.
addEventListener('click', e => { const d = e.target.closest?.('input[type=date]'); try { d?.showPicker() } catch {} })
${owner ? `// Unread feedback: badge on the inbox link, count in the tab title, popup when new mail arrives.
let lastSeen = 0; try { lastSeen = Number(sessionStorage.getItem('inboxLatest') || 0) } catch {}
const inbox = document.querySelector('nav a[href="/feedback"]'), baseTitle = document.title
async function pollInbox() {
  try {
    const r = await fetch('/api/feedback-unread', { cache: 'no-store' })
    if (!r.ok) return
    const { count, latest, email, title } = await r.json()
    inbox.querySelector('.count')?.remove()
    if (count) inbox.insertAdjacentHTML('beforeend', '<span class="count">' + (count > 99 ? '99+' : count) + '</span>')
    document.title = (count ? '(' + count + ') ' : '') + baseTitle
    if (lastSeen && latest > lastSeen && count && location.pathname !== '/feedback') {
      const box = document.createElement('a')
      box.className = 'inboxPop'; box.href = '/feedback'
      box.innerHTML = '<b>Có góp ý mới</b><span></span><small>Bấm để mở Hộp thư góp ý</small>'
      box.querySelector('span').textContent = (title ? title + ' · ' : '') + 'Từ ' + email
      document.body.append(box); setTimeout(() => box.remove(), 10000)
    }
    lastSeen = latest; try { sessionStorage.setItem('inboxLatest', latest) } catch {}
  } catch {}
}
pollInbox(); setInterval(() => { if (!document.hidden) pollInbox() }, 60000)
addEventListener('visibilitychange', () => { if (!document.hidden) pollInbox() })` : ''}
// Heartbeat while the tab is visible so presence stays accurate.
setInterval(() => { if (!document.hidden) fetch('/api/me', { cache: 'no-store' }).catch(() => {}) }, 120000)
onpageshow = e => { if(e.persisted) location.reload() }
</script></html>`
}
