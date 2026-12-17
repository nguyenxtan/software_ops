import {esc} from './issue-list.js'
const $=id=>document.getElementById(id)
const tool=document.querySelector('[data-tool]').dataset.tool
const out=$('output')||document.createElement('textarea')

// Problems go to the shared error log (Nhật ký lỗi) under this tool's menu.
function logIssue(id){
  fetch('/api/remark-errors?menu=tools-'+tool,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify([[1,id]])}).catch(()=>{})
}
const getData=id=>$(id).value.replace(/'/g,'').replace(/,/g,'\n').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
let toastTimer
function toast(msg,type='ok'){
  const t=$('toast')
  t.textContent=msg;t.className='show '+type
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='',2600)
}
function fail(msg,id){toast(msg,'error');if(id)logIssue(id)}

async function copyText(text){
  try{await navigator.clipboard.writeText(text)}
  catch{
    const ta=document.createElement('textarea');ta.value=text;document.body.append(ta);ta.select()
    const ok=document.execCommand('copy');ta.remove()
    if(!ok)throw Error()
  }
}
let updateMeta=function(){
  const v=out.value
  if($('outMeta'))$('outMeta').textContent=v?v.split('\n').length.toLocaleString('vi-VN')+' dòng · '+v.length.toLocaleString('vi-VN')+' ký tự':''
}
function setOutput(value,copy=true){
  out.value=value;updateMeta()
  out.classList.add('flash');setTimeout(()=>out.classList.remove('flash'),800)
  out.scrollIntoView({behavior:'smooth',block:'nearest'})
  if(copy&&value)copyText(value).then(()=>toast('Đã có kết quả và tự copy')).catch(()=>fail('Có kết quả nhưng không tự copy được','COPY_FAIL'))
}
// Line-number gutters that follow the textarea scroll.
const editors=[...document.querySelectorAll('.editor')].map(ed=>{
  const ta=ed.querySelector('textarea'),g=ed.querySelector('.gutter')
  const draw=()=>{g.textContent=Array.from({length:Math.max(1,ta.value.split('\n').length)},(_,i)=>i+1).join('\n');g.scrollTop=ta.scrollTop}
  ta.addEventListener('input',draw);ta.addEventListener('scroll',()=>g.scrollTop=ta.scrollTop)
  draw();return draw
})
const counts={input:'inMeta',col1:'mainMeta',col2:'checkMeta'}
const recount=()=>{for(const [id,m] of Object.entries(counts))if($(id)&&$(m)){const n=getData(id).length;$(m).textContent=n?n.toLocaleString('vi-VN')+' giá trị':''}}
const redraw=()=>{editors.forEach(d=>d());recount()}
const baseMeta=updateMeta;updateMeta=()=>{baseMeta();redraw()}
for(const id of Object.keys(counts))$(id)?.addEventListener('input',recount)
out.oninput=updateMeta
if($('copyOut'))$('copyOut').onclick=()=>{
  if(!out.value)return toast('Output đang trống','warn')
  copyText(out.value).then(()=>toast('Đã copy dữ liệu')).catch(()=>fail('Không thể copy','COPY_FAIL'))
}
if($('clearOut'))$('clearOut').onclick=()=>{out.value='';updateMeta()}

function clearAll(){
  for(const id of ['input','col1','col2','jsonInput'])if($(id))$(id).value=''
  if($('stats'))$('stats').innerHTML=''
  if($('txtFile')){$('txtFile').value='';$('colPicker').hidden=true;$('colPreview').textContent='';txtRows=[]}
  out.value='';updateMeta();toast('Đã xoá tất cả','info')
}

const run={
  sql:()=>setOutput("'"+getData('input').join("','")+"'"),
  csv:()=>setOutput(getData('input').join(',')),
  dup:()=>{
    const count={}
    for(const x of getData('input'))count[x]=(count[x]||0)+1
    const dup=Object.entries(count).filter(([,n])=>n>1).map(([k,n])=>`${k} (${n})`)
    if(dup.length)setOutput(dup.join('\n'))
    else{setOutput('No Duplicate',false);toast('Không có giá trị trùng')}
  },
  dedupe:()=>setOutput([...new Set(getData('input'))].join('\n')),
  count:()=>{
    const data=getData('input'),unique=new Set(data).size,dup=data.length-unique
    $('stats').innerHTML=`<span class="badge">Tổng: ${data.length}</span><span class="badge ok">Duy nhất: ${unique}</span><span class="badge ${dup?'warn':''}">Trùng: ${dup}</span>`
  },
  main:()=>{const c=new Set(getData('col2'));setOutput(getData('col1').filter(x=>!c.has(x)).join('\n'))},
  check:()=>{const m=new Set(getData('col1'));setOutput(getData('col2').filter(x=>!m.has(x)).join('\n'))},
  both:()=>{const c=new Set(getData('col2'));setOutput(getData('col1').filter(x=>c.has(x)).join('\n'))},
  xml:convertJsonToXml,
  clear:clearAll
}
for(const b of document.querySelectorAll('[data-run]'))b.onclick=()=>run[b.dataset.run]()

/* ---------- Đọc cột từ file TXT/CSV ---------- */
let txtRows=[]
function decodeTxt(buf){
  const b=new Uint8Array(buf)
  if(b[0]===0xFF&&b[1]===0xFE)return new TextDecoder('utf-16le').decode(buf)
  if(b[0]===0xFE&&b[1]===0xFF)return new TextDecoder('utf-16be').decode(buf)
  let zeros=0
  for(let i=1;i<Math.min(b.length,200);i+=2)if(b[i]===0)zeros++
  return new TextDecoder(zeros>40?'utf-16le':'utf-8').decode(buf)
}
if($('txtFile')){
  $('txtFile').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    try{
      const lines=decodeTxt(await file.arrayBuffer()).replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim())
      if(!lines.length)return fail('File rỗng','FILE_EMPTY')
      const delim=lines[0].includes('\t')?'\t':lines[0].includes(';')?';':','
      txtRows=lines.map(l=>l.split(delim).map(c=>c.trim()))
      $('colSelect').innerHTML=txtRows[0].map((h,i)=>`<option value="${i}">${i+1}. ${esc(h||'(không tên)')}</option>`).join('')
      $('colPicker').hidden=false
      $('fileInfo').textContent=`${file.name} · ${txtRows.length-1} dòng dữ liệu · ${txtRows[0].length} cột · phân tách: ${delim==='\t'?'Tab':delim===';'?'Chấm phẩy':'Phẩy'}`
      preview();toast('Đã đọc file')
    }catch{fail('Không đọc được file','FILE_READ')}
  }
  const preview=()=>{
    const i=+$('colSelect').value
    $('colPreview').textContent='Ví dụ: '+txtRows.slice(1,4).map(r=>r[i]||'(rỗng)').join('  |  ')
  }
  $('colSelect').onchange=preview
  for(const b of document.querySelectorAll('[data-extract]'))b.onclick=()=>{
    const i=+$('colSelect').value
    const values=txtRows.slice(1).map(r=>(r[i]||'').trim()).filter(Boolean)
    if(!values.length)return fail('Cột này không có dữ liệu','FILE_EMPTY')
    if(b.dataset.extract==='input'){$('input').value=values.join('\n');redraw();toast(`Đã đưa ${values.length} giá trị vào Input`)}
    else setOutput(values.join('\n'))
  }
}

/* ---------- Chia data từ Excel ---------- */
let wb,rows=[],batches=[],batchRows=[],done=[],fileBuf,fileName=''
if($('xlsFile')){
  $('xlsFile').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    try{fileBuf=await file.arrayBuffer();wb=XLSX.read(fileBuf,{type:'array'})}
    catch{return fail('Không đọc được file này','FILE_READ')}
    fileName=file.name
    $('sheetSelect').innerHTML=wb.SheetNames.map((n,i)=>`<option value="${i}">${esc(n)}</option>`).join('')
    $('xlsInfo').textContent=file.name;$('xlsDrop').classList.add('loaded')
    $('xlsControls').hidden=false
    loadSheet();toast('Đã đọc file')
  }
  const loadSheet=()=>{
    rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[+$('sheetSelect').value]],{header:1,raw:false,defval:'',blankrows:true})
    // Reports often have company headers on top: first row with 3+ filled cells is the real header.
    let hr=1
    for(let i=0;i<Math.min(rows.length,50);i++)if((rows[i]||[]).filter(c=>c!=='').length>=3){hr=i+1;break}
    $('headerRow').value=hr
    buildColumns()
  }
  const headerRow=()=>Math.max(1,parseInt($('headerRow').value,10)||1)
  const buildColumns=()=>{
    $('xlsColSelect').innerHTML=(rows[headerRow()-1]||[]).map((h,i)=>`<option value="${i}">${i+1}. ${esc(String(h??'').trim()||'(không tên)')}</option>`).join('')
    batches=[];done=[];$('batchList').innerHTML='';$('splitProgress').innerHTML=''
    previewCol()
  }
  const entries=()=>{
    const idx=+$('xlsColSelect').value,res=[]
    for(let k=headerRow();k<rows.length;k++){const v=String(rows[k]?.[idx]??'').trim();if(v)res.push({v,row:k+1})}
    return res
  }
  const previewCol=()=>{
    const e=entries()
    $('xlsColPreview').textContent=e.length?`${e.length} giá trị · Ví dụ: ${e.slice(0,3).map(x=>x.v).join('  |  ')}`:'Cột này không có dữ liệu'
  }
  $('sheetSelect').onchange=loadSheet
  $('headerRow').onchange=buildColumns
  $('xlsColSelect').onchange=previewCol
  $('splitBtn').onclick=()=>{
    const size=Math.max(1,parseInt($('chunkSize').value,10)||1000)
    const list=entries()
    if(!list.length)return fail('Cột không có dữ liệu','FILE_EMPTY')
    batches=[];batchRows=[]
    for(let i=0;i<list.length;i+=size){const p=list.slice(i,i+size);batches.push(p.map(x=>x.v));batchRows.push(p.map(x=>x.row))}
    done=batches.map(()=>false)
    $('batchList').innerHTML=batches.map((b,i)=>`<div class="batch" id="batch-${i}"><span class="num">${i+1}</span><div><b>Phần ${i+1}/${batches.length}</b><small>Giá trị ${i*size+1}–${i*size+b.length} (${b.length} dòng)</small></div><button type="button" class="primary" data-batch="${i}">Copy</button></div>`).join('')
    for(const b of document.querySelectorAll('[data-batch]'))b.onclick=()=>copyBatch(+b.dataset.batch)
    progress();toast(`Đã chia ${list.length} giá trị thành ${batches.length} phần`)
  }
  const copyBatch=i=>copyText(batches[i].join('\n')).then(()=>{
    done[i]=true
    const card=$('batch-'+i);card.classList.add('done');card.querySelector('button').textContent='✓ Đã copy'
    progress();toast(`Đã copy phần ${i+1} (${batches[i].length} dòng)`)
  }).catch(()=>fail('Không thể copy','COPY_FAIL'))
  const progress=()=>{
    const n=done.filter(Boolean).length
    const pct=Math.round(n/batches.length*100)
    $('splitProgress').innerHTML=`<div class="pHead"><b>${n===batches.length?'Hoàn thành tất cả':'Đã copy'} ${n}/${batches.length} phần</b><span class="sp"></span>${n?`<button type="button" class="primary" id="exportBtn">Xuất Excel bôi màu ${n} phần</button>`:'<small>Bấm Copy từng phần bên dưới</small>'}</div><div class="bar"><i style="width:${pct}%"></i></div>`
    if(n)$('exportBtn').onclick=exportMarked
  }
  async function exportMarked(){
    if(!/\.(xlsx|xlsm)$/i.test(fileName))return fail('Chỉ hỗ trợ bôi màu file .xlsx/.xlsm','EXPORT_FORMAT')
    toast('Đang tạo file đánh dấu…','info')
    try{
      const book=new ExcelJS.Workbook()
      await book.xlsx.load(fileBuf)
      const ws=book.worksheets[+$('sheetSelect').value]
      const maxCol=Math.max(1,(rows[headerRow()-1]||[]).length)
      done.forEach((d,bi)=>d&&batchRows[bi].forEach(rn=>{
        const row=ws.getRow(rn)
        for(let c=1;c<=maxCol;c++){
          const cell=row.getCell(c)
          // ExcelJS shares style objects between cells; clone before filling.
          cell.style=JSON.parse(JSON.stringify(cell.style||{}))
          cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFC6EFCE'}}
        }
      }))
      const blob=new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob);a.download=fileName.replace(/\.(xlsx|xlsm)$/i,'')+'_DANHDAU.xlsx';a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1000)
      toast(`Đã xuất file bôi màu ${done.filter(Boolean).length} phần`)
    }catch{fail('Lỗi xuất file bôi màu','EXPORT_FAIL')}
  }
  // Warn before leaving while batches are still being copied.
  addEventListener('beforeunload',e=>{if(batches.length&&done.some(d=>!d)){e.preventDefault();e.returnValue=''}})
}

/* ---------- JSON → XML (SOAP OTM) ---------- */
function jsonToXml(obj,tab=''){
  let xml=''
  for(const [key,value] of Object.entries(obj??{})){
    if(value&&typeof value==='object'&&!Array.isArray(value))xml+=`${tab}<${key}>\n${jsonToXml(value,tab+'\t')}${tab}</${key}>\n`
    else if(Array.isArray(value))value.forEach(el=>{
      xml+=typeof el==='object'?`${tab}\t\t<ship:${key}>\n${jsonToXml(el,tab+'\t')}${tab}</ship:${key}>\n`:`${tab}\t\t<ship:${key}>${el}</ship:${key}>\n`
    })
    else xml+=`\t\t\t${tab}<ship:${key}>${value}</ship:${key}>\n`
  }
  return xml
}
function convertJsonToXml(){
  const text=$('jsonInput').value
  let json
  try{json=JSON.parse(text)}catch{return fail('JSON không hợp lệ','JSON_INVALID')}
  const body=jsonToXml(json.data)
  const envelope=ns=>`<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ship="http://snp.com.vn/OTM/${ns}">\n\t<soapenv:Header/>\n\t<soapenv:Body>`
  const suffix='\n\t</soapenv:Body>\n</soapenv:Envelope>'
  if(text.includes('EventDate'))setOutput(envelope('ShipmentStatus')+`\n\t\t<ship:ShipmentStatus>\n${body}\t\t\t<ship:Description>rework</ship:Description>\n\t\t</ship:ShipmentStatus>`+suffix)
  else if(text.includes('DriverId')||text.includes('PowerUnitId'))setOutput(envelope('Shipment')+`\n\t\t<ship:ShipmentFleetAssign>\n${body}\t\t</ship:ShipmentFleetAssign>`+suffix)
  else fail('Không nhận ra loại message: cần EventDate hoặc DriverId / PowerUnitId','XML_TYPE')
}

if(tool==='xml'){
  const input=$('jsonInput')
  const kind=t=>t.includes('EventDate')?'Shipment Status':(t.includes('DriverId')||t.includes('PowerUnitId'))?'Fleet Assign':''
  const check=()=>{
    const t=input.value.trim(),d=$('detect'),err=$('jsonErr')
    $('jsonMeta').textContent=t?t.split('\n').length+' dòng':'';redraw()
    err.hidden=true
    if(!t){d.dataset.state='empty';d.textContent='Chưa có JSON';return}
    try{JSON.parse(t)}catch(e){d.dataset.state='bad';d.textContent='JSON chưa hợp lệ';err.textContent=e.message;err.hidden=false;return}
    const k=kind(t)
    d.dataset.state=k?'ok':'warn'
    d.textContent=k?'Nhận dạng: '+k:'Không nhận ra loại message'
  }
  input.oninput=check
  input.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run.xml()}}
  $('formatJson').onclick=()=>{
    try{input.value=JSON.stringify(JSON.parse(input.value),null,2);check();toast('Đã beautify JSON')}
    catch{fail('JSON không hợp lệ','JSON_INVALID')}
  }
  $('downloadXml').onclick=()=>{
    if(!out.value)return toast('Chưa có XML để tải','warn')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([out.value],{type:'application/xml'}))
    a.download=(kind(input.value).replace(' ','')||'otm')+'.xml';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  // Re-indent XML with 2 spaces; text-only elements stay on one line.
  const beautifyXml=quiet=>{
    const xml=out.value.trim()
    if(!xml)return toast('Chưa có XML','warn')
    const doc=new DOMParser().parseFromString(xml,'application/xml')
    if(doc.querySelector('parsererror'))return fail('XML không hợp lệ','XML_INVALID')
    const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    const attrs=n=>[...n.attributes].map(a=>` ${a.name}="${esc(a.value).replace(/"/g,'&quot;')}"`).join('')
    const walk=(n,d)=>{
      const pad='  '.repeat(d)
      const kids=[...n.childNodes].filter(c=>c.nodeType===1||(c.nodeType===3&&c.nodeValue.trim())||c.nodeType===8)
      if(!kids.length)return `${pad}<${n.nodeName}${attrs(n)}/>`
      if(kids.every(c=>c.nodeType===3))return `${pad}<${n.nodeName}${attrs(n)}>${esc(n.textContent.trim())}</${n.nodeName}>`
      return `${pad}<${n.nodeName}${attrs(n)}>\n`+kids.map(c=>c.nodeType===1?walk(c,d+1):c.nodeType===8?`${pad}  <!--${c.nodeValue}-->`:pad+'  '+esc(c.nodeValue.trim())).join('\n')+`\n${pad}</${n.nodeName}>`
    }
    out.value=walk(doc.documentElement,0);updateMeta();if(!quiet)toast('Đã beautify XML')
  }
  $('beautifyXml').onclick=()=>beautifyXml()
  // Converted XML is always shown beautified.
  const convert=run.xml
  run.xml=()=>{const before=out.value;convert();if(out.value && out.value!==before){beautifyXml(true);copyText(out.value).catch(()=>{})}}
  const clear=run.clear
  run.clear=()=>{clear();check()}
  check()
}
