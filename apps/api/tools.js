// Data tools ported from Tool APP OPS. Everything runs in the browser; only failures are logged.
export const tools = {
  convert:['convert','Convert & Duplicate','Chuyển danh sách sang SQL/CSV, kiểm tra và loại bỏ trùng lặp.','M4 7h13l-3-3m3 13H4l3 3'],
  compare:['compare','So sánh dữ liệu','Tìm giá trị chỉ có ở Main, chỉ có ở Check, hoặc có ở cả hai.','M9 4H4v16h5M15 4h5v16h-5M12 2v20'],
  split:['split','Chia data Excel','Lấy 1 cột trong file Excel và chia thành nhiều phần để copy lần lượt.','M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12'],
  xml:['xml','JSON → XML','Chuyển JSON sang SOAP XML cho OTM.','m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16']
}

const output = `<section class="panel out">
  <div class="outHead"><h2>Output <small id="outMeta"></small></h2>
  <span><button type="button" id="copyOut">Copy</button><button type="button" id="clearOut">Xoá</button></span></div>
  <textarea id="output" placeholder="Kết quả hiện ở đây…" spellcheck="false"></textarea>
</section>`

const pages = {
  convert:`<section class="panel">
  <label>Đọc cột từ file <span class="hint">TXT/CSV/export OTM · tự nhận UTF-8/UTF-16 · tab, phẩy, chấm phẩy</span>
  <input type="file" id="txtFile" accept=".txt,.csv,.tsv"></label>
  <p id="fileInfo" class="meta"></p>
  <div id="colPicker" hidden class="row">
    <label class="grow">Chọn cột cần lấy<select id="colSelect"></select></label>
    <button type="button" class="primary" data-extract="input">Đưa cột vào Input</button>
    <button type="button" data-extract="output">Lấy cột → Output</button>
  </div>
  <p id="colPreview" class="meta"></p>
  <label>Input <span class="hint">mỗi dòng 1 giá trị, hoặc phân tách bằng dấu phẩy</span>
  <textarea id="input" placeholder="VD:&#10;OOLU1234567&#10;TCLU7654321" spellcheck="false"></textarea></label>
  <div class="actions">
    <button type="button" class="primary" data-run="sql">Convert SQL</button>
    <button type="button" class="primary" data-run="csv">Convert CSV</button>
    <button type="button" data-run="dup">Check Duplicate</button>
    <button type="button" data-run="dedupe">Remove Duplicate</button>
    <button type="button" data-run="count">Count</button>
    <button type="button" class="danger" data-run="clear">Xoá tất cả</button>
  </div>
  <div id="stats" class="stats"></div>
</section>`,
  compare:`<section class="panel">
  <div class="row two">
    <label>Data Main<textarea id="col1" spellcheck="false"></textarea></label>
    <label>Data Check<textarea id="col2" spellcheck="false"></textarea></label>
  </div>
  <div class="actions">
    <button type="button" class="primary" data-run="main">Only In Main</button>
    <button type="button" class="primary" data-run="check">Only In Check</button>
    <button type="button" class="primary" data-run="both">Intersection</button>
    <button type="button" class="danger" data-run="clear">Xoá tất cả</button>
  </div>
</section>`,
  split:`<section class="panel">
  <label>File Excel <span class="hint">.xlsx · .xls · .csv · bôi màu chỉ hỗ trợ .xlsx/.xlsm</span>
  <input type="file" id="xlsFile" accept=".xlsx,.xls,.xlsm,.csv"></label>
  <p id="xlsInfo" class="meta"></p>
  <div id="xlsControls" hidden>
    <div class="row">
      <label class="grow">Sheet<select id="sheetSelect"></select></label>
      <label class="narrow">Dòng tiêu đề<input type="number" id="headerRow" value="1" min="1"></label>
      <label class="grow">Cột cần lấy<select id="xlsColSelect"></select></label>
      <label class="narrow">Số dòng mỗi phần<input type="number" id="chunkSize" value="1000" min="1"></label>
    </div>
    <p id="xlsColPreview" class="meta"></p>
    <div class="actions"><button type="button" class="primary" id="splitBtn">Chia data</button></div>
    <div id="splitProgress" class="stats"></div>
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
  ${pages[id]}${id === 'xml' ? '' : output}
  <div id="toast" role="status" aria-live="polite"></div></div>
  ${id === 'split' ? '<script src="/sheetjs.js"></script><script src="/exceljs.js"></script>' : ''}
  <script type="module" src="/tools.js"></script>`
}
