export default `<link rel="stylesheet" href="/remark.css">
<div class="wrap">
<h1>Kiểm tra remark</h1>
<div class="muted">Chọn tệp Excel có cột REMARK_TEXT ở trang tính đầu tiên. Dữ liệu được xử lý ngay trên trình duyệt, không gửi lên máy chủ.</div>
<details class="panel rules" open>
<summary>Quy tắc kiểm tra</summary>
<ul>
<li>Chỉ kiểm tra remark <strong>Phí vận chuyển</strong>.</li>
<li>Phải có đủ hai từ “<strong>từ</strong>” và “<strong>đến</strong>”, theo đúng thứ tự.</li>
<li>Sau chữ “<strong>đến</strong>” chỉ được ghi địa chỉ điểm đến. Không được thêm Bill, Booking, Cont, Container, Invoice, INV, B/L…</li>
<li>Phải có trường <strong>(Biển kiểm soát: ...)</strong> ở cuối remark. Biển số không được để trống và dài tối đa 50 ký tự.</li>
</ul>
<figure class="remark-example">
<figcaption>Ví dụ đúng cú pháp</figcaption>
<blockquote><strong>Cước vận chuyển</strong> <span>cont CSNU7996876 + TTHQ +Dịch vụ rút ruột + lưu kho bãi + Nâng hạ + phí CSHT + phí phủ bạt + dịch vụ phủ bạt</span> <strong class="route"><mark>từ</mark> Cảng Lạch Huyện <mark>đến</mark> kho bãi ICD Tân Cảng <mark>(Biển kiểm soát: 15H12218)</mark></strong></blockquote>
</figure>
<div class="muted">Công cụ nhận diện các dòng chứa “vận chuyển”, bao gồm cả “Phí vận chuyển” và “Cước vận chuyển”.</div>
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
