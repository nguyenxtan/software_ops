import remark from './remark.js'
const invoice = ['remark','Kiểm tra remark','Kiểm tra REMARK_TEXT trong Excel và xuất các dòng lỗi.','M5 2h10l5 5v15H5zM9 14l3 3 5-6']
const access = ['access', 'Phân quyền', 'Quản lý quyền truy cập của từng tài khoản.', 'M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6']
const icon = path => `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const home = ['home','Tổng quan','','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z']
const href = id => id === 'access' ? '/users' : id === 'feedback' ? '/feedback' : id === 'home' ? '/menu' : '/menu?view=' + id

export default function menu(role, content, view) {
  const owner = role === 'owner'
  const admin = owner || role === 'admin'
  const feedback = ['feedback',owner ? 'Hộp thư góp ý' : 'Góp ý','','M3 4h18v13H9l-6 4zM8 9h8m-8 4h5']
  const current = view === 'remark' ? invoice : content && view !== 'access' ? feedback : owner && view === 'access' ? access : home
  const link = ([id,title,,path]) => `<a href="${href(id)}" ${id === current[0] ? 'aria-current="page"' : ''}>${icon(path)}${title}</a>`
  const overview = `
    <div class="hero"><div><small>SNPOPS.APP</small><h1>Không gian vận hành</h1>
    <p>Công cụ và hướng dẫn cho công việc hằng ngày.</p></div></div>
    <h2>Hoá đơn điện tử</h2>
    <a class="notice" href="${href(invoice[0])}"><i>${icon(invoice[3])}</i><div><strong>${invoice[1]}</strong>
    <p>${invoice[2]}</p></div>→</a>
    <a class="notice" href="/feedback"><i>${icon(feedback[3])}</i><div><strong>${feedback[1]}</strong>
    <p>${owner ? 'Xem phản hồi mới nhất từ người dùng.' : 'Gửi ý tưởng hoặc báo lỗi cho chủ hệ thống.'}</p></div>→</a>`
  return `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${current[1]} · Snpops.app</title>
<link rel="stylesheet" href="/workspace.css">
<aside id="sidebar">
  <div class="brand">${icon('M2 7 12 2 22 7 12 12zM2 12l10 5 10-5M2 17l10 5 10-5')}Snpops<span>.app</span><button class="mobile" aria-label="Đóng menu" onclick="toggle(false)">×</button></div>
  <nav>${link(home)}<small>Hoá đơn điện tử</small>${link(invoice)}
  ${owner ? '<small>QUẢN TRỊ</small>' + link(access) : ''}
  <small>PHẢN HỒI</small>${link(feedback)}</nav>
  <form method="post" action="/menu"><button>${icon('M10 3H3v18h7M8 12h13l-5-5m5 5-5 5')}Đăng xuất</button></form>
</aside>
<button class="shade" aria-label="Đóng" onclick="toggle(false)"></button>
<header><button id="openNav" class="mobile" aria-label="Mở menu" aria-controls="sidebar" aria-expanded="false" onclick="toggle(true)">☰</button>
<b>${current[1]}</b><div class="role">${owner ? 'Chủ hệ thống' : admin ? 'Admin' : 'Người dùng'}${icon('M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0')}</div></header>
<main>${current === invoice ? remark : content || overview}</main>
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
onpageshow = e => { if(e.persisted) location.reload() }
</script></html>`
}
