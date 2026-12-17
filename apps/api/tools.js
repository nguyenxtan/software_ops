// Data tools ported from Tool APP OPS. Everything runs in the browser; only failures are logged.
export const tools = {
  convert:['convert','Convert & Duplicate','Chuyển danh sách sang SQL/CSV, kiểm tra và loại bỏ trùng lặp.','M4 7h13l-3-3m3 13H4l3 3'],
  compare:['compare','So sánh dữ liệu','Tìm giá trị chỉ có ở Main, chỉ có ở Check, hoặc có ở cả hai.','M9 4H4v16h5M15 4h5v16h-5M12 2v20'],
  split:['split','Chia data Excel','Lấy 1 cột trong file Excel và chia thành nhiều phần để copy lần lượt.','M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12'],
  xml:['xml','JSON → XML','Chuyển JSON sang SOAP XML cho OTM.','m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16']
}

const editor = (id, placeholder, cls = '') => `<div class="editor ${cls}"><pre class="gutter" aria-hidden="true"></pre><textarea id="${id}" placeholder="${placeholder}" spellcheck="false"></textarea></div>`
const outPane = (label = 'Kết quả') => `<div class="pane">
  <div class="paneHead"><span class="tag res">OUT</span><b>${label}</b><small id="outMeta"></small><span class="sp"></span>
    <button type="button" class="ghost" id="copyOut">Copy</button><button type="button" class="ghost" id="clearOut">Xoá</button></div>
  ${editor('output','Kết quả hiện ở đây…','result')}
</div>`
const UP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5"/></svg>'

const pages = {
  convert:`<section class="xmlTool">
  <div class="toolbar">
    <div class="group"><span class="glabel">Chuyển đổi</span>
      <button type="button" class="seg" data-run="sql">SQL <code>'a','b'</code></button><button type="button" class="seg" data-run="csv">CSV <code>a,b</code></button></div>
    <div class="group"><span class="glabel">Trùng lặp</span>
      <button type="button" class="seg" data-run="dup">Check</button><button type="button" class="seg" data-run="dedupe">Remove</button><button type="button" class="seg" data-run="count">Count</button></div>
    <span class="sp"></span>
    <button type="button" class="ghost danger" data-run="clear">Xoá tất cả</button>
  </div>
  <div id="colPicker" class="filebar" hidden>
    <span class="fileName" id="fileInfo"></span>
    <label>Cột<select id="colSelect"></select></label>
    <span class="meta" id="colPreview"></span>
    <span class="sp"></span>
    <button type="button" class="ghost" data-extract="input">Đưa vào Input</button>
    <button type="button" class="ghost" data-extract="output">Lấy ra Kết quả</button>
  </div>
  <div class="xmlGrid">
    <div class="pane">
      <div class="paneHead"><span class="tag json">IN</span><b>Danh sách</b><small id="inMeta"></small><span class="sp"></span>
        <label class="ghost fileBtn">${UP}Nhập từ file<input type="file" id="txtFile" accept=".txt,.csv,.tsv"></label></div>
      ${editor('input','Mỗi dòng 1 giá trị, hoặc phân tách bằng dấu phẩy&#10;OOLU1234567&#10;TCLU7654321')}
      <div class="stats paneFoot" id="stats"></div>
    </div>
    <div class="convert"><span class="arrow">→</span></div>
    ${outPane()}
  </div>
  <p class="toolNote">Đọc file TXT/CSV/export OTM · tự nhận UTF-8/UTF-16 · phân tách tab, phẩy hoặc chấm phẩy. Kết quả tự copy.</p>
</section>`,
  compare:`<section class="xmlTool">
  <div class="toolbar">
    <div class="group"><span class="glabel">Lấy ra</span>
      <button type="button" class="seg" data-run="main">Chỉ có ở Main</button><button type="button" class="seg" data-run="check">Chỉ có ở Check</button><button type="button" class="seg" data-run="both">Có ở cả hai</button></div>
    <span class="sp"></span>
    <button type="button" class="ghost danger" data-run="clear">Xoá tất cả</button>
  </div>
  <div class="grid3">
    <div class="pane"><div class="paneHead"><span class="tag json">A</span><b>Data Main</b><small id="mainMeta"></small></div>${editor('col1','Dán danh sách chính…')}</div>
    <div class="pane"><div class="paneHead"><span class="tag xml">B</span><b>Data Check</b><small id="checkMeta"></small></div>${editor('col2','Dán danh sách cần đối chiếu…')}</div>
    ${outPane()}
  </div>
</section>`,
  split:`<section class="xmlTool">
  <label class="dropCard" id="xlsDrop">
    <input type="file" id="xlsFile" accept=".xlsx,.xls,.xlsm,.csv">
    <span class="dropIcon">${UP}</span>
    <span><strong id="xlsInfo">Chọn file Excel</strong><em>.xlsx · .xls · .xlsm · .csv — bôi màu phần đã copy chỉ hỗ trợ .xlsx/.xlsm</em></span>
  </label>
  <div id="xlsControls" hidden>
    <div class="card settings">
      <label>Sheet<select id="sheetSelect"></select></label>
      <label class="sm">Dòng tiêu đề<input type="number" id="headerRow" value="1" min="1"></label>
      <label>Cột cần lấy<select id="xlsColSelect"></select></label>
      <label class="sm">Số dòng / phần<input type="number" id="chunkSize" value="1000" min="1"></label>
      <button type="button" class="primary" id="splitBtn">Chia data</button>
      <p class="meta" id="xlsColPreview"></p>
    </div>
    <div id="splitProgress" class="progressCard"></div>
    <div id="batchList" class="batches"></div>
  </div>
</section>`,
  xml:`<section class="xmlTool">
  <div class="xmlBar">
    <span class="detect" id="detect" data-state="empty">Chưa có JSON</span>
    <span class="sp"></span>
    <span class="kbdHint"><kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> để convert</span>
    <button type="button" class="ghost danger" data-run="clear">Xoá tất cả</button>
  </div>
  <div class="xmlGrid">
    <div class="pane">
      <div class="paneHead"><span class="tag json">JSON</span><b>Input</b><small id="jsonMeta"></small><span class="sp"></span>
        <button type="button" class="ghost" id="formatJson">Beautify JSON</button></div>
      <div class="editor"><pre class="gutter" aria-hidden="true"></pre><textarea id="jsonInput" placeholder='{"data": { ... }}' spellcheck="false"></textarea></div>
      <p class="paneErr" id="jsonErr" hidden></p>
    </div>
    <div class="convert"><button type="button" class="go" data-run="xml" title="Convert (Ctrl/⌘ + Enter)" aria-label="Convert sang XML">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button><small>Convert</small></div>
    <div class="pane">
      <div class="paneHead"><span class="tag xml">XML</span><b>SOAP</b><small id="outMeta"></small><span class="sp"></span>
        <button type="button" class="ghost" id="beautifyXml">Beautify XML</button><button type="button" class="ghost" id="copyOut">Copy</button><button type="button" class="ghost" id="downloadXml">Tải .xml</button><button type="button" id="clearOut" hidden>Xoá</button></div>
      <div class="editor result"><pre class="gutter" aria-hidden="true"></pre><textarea id="output" placeholder="XML hiện ở đây…" spellcheck="false"></textarea></div>
    </div>
  </div>
  <div class="xmlHelp">
    <div><span class="tag ok">Shipment Status</span>JSON có <code>EventDate</code> → <code>OTM/ShipmentStatus</code>, tự thêm <code>Description = rework</code></div>
    <div><span class="tag ok">Fleet Assign</span>JSON có <code>DriverId</code> / <code>PowerUnitId</code> → <code>OTM/Shipment</code></div>
  </div>
</section>`
}

export function toolPage(view){
  const [id,title,intro] = tools[view]
  return `<link rel="stylesheet" href="/tools.css">
  <div class="wrap tools" data-tool="${id}">
  <h1>${title}</h1><p>${intro} Dữ liệu chỉ xử lý trong trình duyệt.</p>
  ${pages[id]}
  <div id="toast" role="status" aria-live="polite"></div></div>
  ${id === 'split' ? '<script src="/sheetjs.js"></script><script src="/exceljs.js"></script>' : ''}
  <script type="module" src="/tools.js"></script>`
}
