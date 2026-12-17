export const categories = {
  remark:'Hoá đơn điện tử / Kiểm tra remark',
  'tools-convert':'Công cụ dữ liệu / Convert & Duplicate',
  'tools-compare':'Công cụ dữ liệu / So sánh dữ liệu',
  'tools-split':'Công cụ dữ liệu / Chia data Excel',
  'tools-xml':'Công cụ dữ liệu / JSON → XML'
}

export function logPage(owner){
  return `<link rel="stylesheet" href="/remark.css">
  <div class="wrap" id="log">
  <h1>${owner?'Nhật ký lỗi':'Nhật ký lỗi của tôi'}</h1>
  <p>${owner?'Tất cả tài khoản':'Chỉ tài khoản của bạn'} · Giờ Việt Nam (UTC+7)</p>
  <section class="panel">
    <form id="logFilters">
      <label>Menu<select name="menu"><option value="">Tất cả menu</option>
      ${Object.entries(categories).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label>
      ${owner?'<label>Email<input type="search" name="email" maxlength="254" placeholder="Tìm theo email"></label>':''}
      <label>Từ ngày<input type="date" name="from"></label>
      <label>Đến ngày<input type="date" name="to"></label>
      <button type="submit">Lọc</button><button type="reset">Xóa lọc</button>
    </form>
    <div id="entries" aria-live="polite"></div><div id="pages" class="pager" hidden></div>
  </section></div>
  <script type="module" src="/logs.js"></script>`
}
