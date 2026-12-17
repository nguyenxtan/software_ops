export default `<link rel="stylesheet" href="/remark.css">
<div class="wrap">
<h1>Kiểm tra remark</h1>
<div class="muted">Chọn tệp Excel có cột REMARK_TEXT ở trang tính đầu tiên. Dữ liệu được xử lý ngay trên trình duyệt, không gửi lên máy chủ.</div>
<details class="panel rules">
<summary>Quy tắc kiểm tra</summary>
<ul>
<li>Chỉ kiểm tra remark có chứa chữ <b>“vận chuyển”</b>.</li>
<li>Phải có đủ từ <b>“từ”</b> và <b>“đến”</b>, theo đúng thứ tự.</li>
<li>Sau chữ <b>“đến”</b> chỉ được ghi địa chỉ điểm đến; không được thêm Bill, Booking, Cont, Container, Invoice, INV, B/L...</li>
<li>Phải có trường <b>(Biển kiểm soát: ...)</b>, biển số không được để trống và trường này phải nằm cuối remark.</li>
</ul>
<div class="muted">Bỏ qua các dòng không chứa “vận chuyển”. Biển kiểm soát dài tối đa 50 ký tự.</div>
</details>
<div class="panel">
<div class="drop"><b>Chọn file Excel (.xlsx, .xls, .xlsm · tối đa 10 MB)</b><br><input id="file" disabled type="file" accept=".xlsx,.xls,.xlsm"><div id="filename" class="muted">Chưa chọn file</div></div>
<div class="actions"><button id="check" disabled>Kiểm tra dữ liệu</button><button id="download" class="secondary" disabled>Xuất Excel các dòng lỗi</button></div>
<div id="status" role="status" class="muted" style="margin-top:12px"></div>
</div>
<div id="results" style="display:none">
<div class="panel stats">
<div class="stat">Dòng đã kiểm tra<b id="total">0</b></div>
<div class="stat clickable" id="validCard" role="button" tabindex="0" title="Bấm để xem các dòng hợp lệ">Dòng hợp lệ<b class="good" id="passed">0</b><div class="stat-hint">Bấm để xem dữ liệu đúng</div></div>
<div class="stat clickable" id="errorCard" role="button" tabindex="0" title="Bấm để xem các dòng lỗi">Dòng lỗi<b class="bad" id="failed">0</b><div class="stat-hint">Bấm để xem dữ liệu sai</div></div>
</div>
<div class="panel">
<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><h3 id="resultTitle" style="margin:0">Kết quả kiểm tra</h3><button id="showAll" class="secondary" type="button">Xem tất cả dòng lỗi</button></div>
<div class="muted" id="summary" style="margin-top:8px"></div>
<div class="tablebox" style="margin-top:12px"><table><thead><tr><th>Dòng Excel</th><th>INVOICE_GID</th><th>REMARK_GID</th><th>REMARK_TEXT</th><th>Lỗi</th></tr></thead><tbody id="body"></tbody></table></div>
</div></div>
</div>
<script src="/sheetjs.js"></script><script type="module" src="/remark.js"></script>`
