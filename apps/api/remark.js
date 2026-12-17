const example = [
  ['Loại phí', '<b>Cước vận chuyển</b>'],
  ['Thông tin bổ sung', 'cont CSNU7996876 + TTHQ +Dịch vụ rút ruột + lưu kho bãi + Nâng hạ + phí CSHT + phí phủ bạt + dịch vụ phủ bạt'],
  ['Điểm đi', '<mark>từ</mark> Cảng Lạch Huyện'],
  ['Điểm đến', '<mark>đến</mark> kho bãi ICD Tân Cảng'],
  ['Trường cuối remark', '<mark>(Biển kiểm soát:</mark> 15H12218<mark>)</mark>']
]
const icon = d => `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`

export default owner => `<link rel="stylesheet" href="/remark.css">
<div class="wrap">
<div class="bar"><h1>Kiểm tra remark</h1><button id="history">Nhật ký lỗi</button></div>
<dialog id="log" aria-labelledby="logTitle">
<div class="bar"><h2 id="logTitle">${owner?'Nhật ký lỗi · Tất cả tài khoản':'Nhật ký lỗi của tôi'}</h2><form method="dialog"><button>Đóng</button></form></div>
${owner ? `<form id="logFilters">
<label>Email<input type="search" name="email" maxlength="254" placeholder="Tìm theo email"></label>
<label>Từ ngày<input type="date" name="from"></label>
<label>Đến ngày<input type="date" name="to"></label>
<button type="submit">Lọc</button><button type="reset">Xóa lọc</button>
</form><p>Thời gian theo giờ Việt Nam. Chọn cùng một ngày ở cả hai ô để xem riêng ngày đó.</p>` : ''}
<p>DDI · Điểm đi　 DDEN · Điểm đến　 BKS · Biển kiểm soát</p>
<div id="entries" aria-live="polite"></div><button id="older" hidden>Xem cũ hơn</button>
</dialog>
<p>Đối chiếu cột <code>REMARK_TEXT</code> trên trang tính đầu tiên và xuất báo cáo các dòng lỗi.</p>
<div class="panel upload">
<div class="bar">
<label class="drop" id="drop">
  <input id="file" disabled type="file" accept=".xlsx,.xls,.xlsm" aria-label="Chọn tệp Excel">
  ${icon('M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5')}
  <span><strong id="filename">Chọn tệp Excel</strong><span id="hint"> hoặc kéo thả vào đây</span><em>.xlsx, .xls, .xlsm · Tối đa 10 MB</em></span>
</label>
<button id="check" disabled>Kiểm tra dữ liệu ${icon('M4 12h16m-6-6 6 6-6 6')}</button>
</div>
<div class="local">${icon('M12 2 3 6v6q1 6 9 10 8-4 9-10V6zM8 12l3 3 5-6')}Tệp ở lại trình duyệt. Nhật ký chỉ lưu thời gian, số dòng Excel và loại lỗi theo tài khoản. Chủ hệ thống có thể xem nhật ký.</div>
<div id="status" role="status"></div><div id="saved" aria-live="polite"></div>
</div>
<div id="results" class="panel" style="display:none">
<div class="bar"><h2>Kết quả kiểm tra</h2>
<button id="download" disabled>${icon('M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5')}Xuất Excel dòng lỗi</button></div>
<p id="summary"></p>
<div class="filters">
<span>Đã kiểm tra <b id="total">0</b></span>
<button id="errorCard">Có lỗi <b id="failed">0</b></button>
<button id="validCard">Hợp lệ <b id="passed">0</b></button>
</div>
<div class="tablebox" tabindex="0" role="region" aria-label="Kết quả theo dòng Excel">
<table><thead><tr><th>Dòng</th><th>Hóa đơn / Remark ID</th><th>REMARK_TEXT</th><th>Kết quả</th></tr></thead><tbody id="body"></tbody></table>
</div>
<div id="pages" hidden><button id="prev">← Trước</button><span id="range" aria-live="polite"></span><button id="next">Sau →</button></div>
</div>
<div class="panel guide">
<div class="bar"><h2>Ví dụ đúng cú pháp</h2><button id="copy">${icon('M8 8h12v13H8zM4 16V3h12v2')}<span aria-live="polite">Sao chép</span></button></div>
<blockquote>${example.map(([label,text])=>`<span data-label="${label}">${text}</span>`).join(' ')}</blockquote>
<details open><summary>Quy tắc kiểm tra</summary>
<ol>
<li>Chỉ kiểm tra remark chứa “vận chuyển”, bao gồm <strong>Phí vận chuyển</strong> và <strong>Cước vận chuyển</strong>.</li>
<li>Phải có đủ hai từ “<strong>từ</strong>” và “<strong>đến</strong>”, theo đúng thứ tự và có địa chỉ điểm đi, điểm đến.</li>
<li>Sau chữ “<strong>đến</strong>” chỉ ghi địa chỉ điểm đến. Không thêm Bill, Booking, Cont, Container, Invoice, INV, B/L…</li>
<li>Đặt <strong>(Biển kiểm soát: ...)</strong> ở cuối remark. Biển số không được để trống và dài tối đa 50 ký tự.</li>
</ol></details>
</div>
</div>
<script src="/sheetjs.js"></script><script type="module" src="/remark.js"></script>`
