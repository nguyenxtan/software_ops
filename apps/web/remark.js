import { norm, validate } from './remark-rules.js'
import { checkSize } from './remark-size.js'

let workbook=null, errorRows=[], validRows=[], currentView="errors", sheetName="", header=[], remarkIndex=-1, gidInvoice=-1, gidRemark=-1;
const $=id=>document.getElementById(id);
const report = (text, error=false) => {
  $('status').toggleAttribute('data-error',error)
  $('status').textContent=text
}
$('copy').onclick=async()=>{
  const label=$('copy').querySelector('span')
  try {
    await navigator.clipboard.writeText(document.querySelector('blockquote').textContent)
    label.textContent='Đã sao chép'
  } catch { label.textContent='Hãy sao chép thủ công' }
  setTimeout(()=>{label.textContent='Sao chép'},2200)
}
const drop=$('drop')
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')}
drop.ondragleave=()=>drop.classList.remove('over')
drop.ondrop=e=>{
  e.preventDefault()
  drop.classList.remove('over')
  if ($('file').disabled) return
  if (e.dataTransfer.files.length!==1) return report('Chỉ chọn một tệp Excel mỗi lần.',true)
  $('file').files=e.dataTransfer.files
  $('file').dispatchEvent(new Event('change'))
}
$('file').addEventListener('change',e=>{
 const f=e.target.files[0]
 $('filename').textContent=f?f.name:'Chọn tệp Excel'
 $('hint').textContent=f?' · Đổi tệp':' hoặc kéo thả vào đây'
 $('download').disabled=true
 $('results').style.display='none'
 $('check').disabled=true
 report('')
 if(!f)return
 if(!/\.xls[xm]?$/i.test(f.name))return report('Chọn tệp .xlsx, .xls hoặc .xlsm.',true)
 if(f.size>10*1024*1024)return report('Tệp vượt quá 10 MB.',true)
 $('check').disabled=false
})
$('check').addEventListener('click',()=>{
 const f=$('file').files[0]; if(!f)return;
 report('Đang đọc và kiểm tra tệp…');
 if(f.size>10*1024*1024){$('status').textContent='Tệp vượt quá 10 MB.';return;}
 $('check').disabled=true;
 $('file').disabled=true;
 const reader=new FileReader();
 reader.onloadend=()=>{ $('check').disabled=false; $('file').disabled=false; };
 reader.onerror=()=>{ report('Không đọc được tệp.',true); };
 reader.onload=ev=>{
  try{
   checkSize(ev.target.result);
   workbook=XLSX.read(ev.target.result,{type:'array',cellDates:true,sheets:0,cellFormula:false,cellHTML:false});
   sheetName=workbook.SheetNames[0];
   const ws=workbook.Sheets[sheetName];
   if(!ws?.['!ref']) throw Error('Trang tính đầu tiên trống.');
   const {s,e}=XLSX.utils.decode_range(ws['!ref']);
   if((e.r-s.r+1)*(e.c-s.c+1)>2000000) throw Error('Vùng dữ liệu vượt quá 2 triệu ô.');
   const matrix=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:false});
   if(!matrix.length)throw new Error('Sheet đầu tiên không có dữ liệu.');
   header=matrix[0].map(x=>String(x??'').trim());
   remarkIndex=header.findIndex(x=>norm(x)==='remark_text');
   gidInvoice=header.findIndex(x=>norm(x)==='invoice_gid');
   gidRemark=header.findIndex(x=>norm(x)==='remark_gid');
   if(remarkIndex<0)throw new Error('Không tìm thấy cột REMARK_TEXT ở dòng tiêu đề của sheet đầu tiên.');
   errorRows=[];
   validRows=[];
   let checked=0, pass=0, skipped=0;
   matrix.slice(1).forEach((r,i)=>{
    const text=String(r[remarkIndex]??'').trim();
    if(!text && r.every(v=>String(v??'').trim()===''))return;
    // Chỉ kiểm tra các remark có chứa cụm "vận chuyển".
    // Các dòng không có cụm này được bỏ qua, không tính là lỗi.
    if(!norm(text).includes('vận chuyển')) { skipped++; return; }
    checked++;
    const errs=validate(text);
    const item={excelRow:s.r+i+2, invoice:gidInvoice>=0?r[gidInvoice]:'', remark:gidRemark>=0?r[gidRemark]:'', text, errors:errs.join('; ')};
    if(errs.length) errorRows.push(item);
    else { validRows.push(item); pass++; }
   });
   $('total').textContent=checked.toLocaleString('vi-VN');
   $('passed').textContent=pass.toLocaleString('vi-VN');
   $('failed').textContent=errorRows.length.toLocaleString('vi-VN');
   $('summary').textContent=`Trang tính ${sheetName} · Bỏ qua ${skipped.toLocaleString('vi-VN')} dòng không chứa “vận chuyển”`;
   $('results').style.display='block';
   $('download').disabled=errorRows.length===0;
   renderRows(errorRows.length?'errors':'valid');
   report(!checked?'Không có dòng chứa “vận chuyển” để kiểm tra.':errorRows.length?'Kiểm tra hoàn tất.':'Tất cả các dòng đã kiểm tra đều hợp lệ.');
  }catch(err){report('Lỗi: '+err.message,true);}
 };
 reader.readAsArrayBuffer(f);
});

const limit=100
let page=0
function renderRows(view,index=0){
 currentView=view
 page=index
 const all=view==='valid'?validRows:errorRows
 const start=page*limit
 const rows=all.slice(start,start+limit)
 $('pages').hidden=all.length<=limit
 $('range').textContent=`${start+1}–${start+rows.length} / ${all.length}`
 $('prev').disabled=page===0
 $('next').disabled=start+limit>=all.length
 $('validCard').setAttribute('aria-pressed',String(view==='valid'))
 $('errorCard').setAttribute('aria-pressed',String(view==='errors'))
 document.querySelector('.tablebox').scrollTop=0
 $('body').innerHTML=rows.map(x=>`<tr><td><b>${x.excelRow}</b></td><td>${esc(x.invoice)}</td><td>${esc(x.remark)}</td><td>${esc(x.text)}</td><td class="${x.errors?'error':'good'}">${x.errors?esc(x.errors):'Hợp lệ'}</td></tr>`).join('')||`<tr><td colspan="5" class="${view==="valid"?'warn':'good'}">${view==="valid"?'Không có dòng hợp lệ.':'Không phát hiện dòng lỗi.'}</td></tr>`;
}
$('validCard').onclick=()=>renderRows('valid')
$('errorCard').onclick=()=>renderRows('errors')
$('prev').onclick=()=>renderRows(currentView,page-1)
$('next').onclick=()=>renderRows(currentView,page+1)

function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('download').addEventListener('click',()=>{
 const data=[['DÒNG EXCEL','INVOICE_GID','REMARK_GID','REMARK_TEXT','NỘI DUNG LỖI'],...errorRows.map(x=>[x.excelRow,x.invoice,x.remark,x.text,x.errors])];
 const ws=XLSX.utils.aoa_to_sheet(data); ws['!cols']=[{wch:13},{wch:34},{wch:34},{wch:90},{wch:65}];
 const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Dong_loi');
 XLSX.writeFile(wb,'Bao_cao_loi_REMARK_TEXT.xlsx');
});
$('file').disabled=false;
