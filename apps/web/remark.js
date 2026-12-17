import { norm, validate } from './remark-rules.js'
import { checkSize } from './remark-size.js'

let workbook=null, errorRows=[], validRows=[], currentView="errors", sheetName="", header=[], remarkIndex=-1, gidInvoice=-1, gidRemark=-1;
const $=id=>document.getElementById(id);
$('file').addEventListener('change',e=>{
 const f=e.target.files[0]; $('filename').textContent=f?f.name:'Chưa chọn file';
 $('check').disabled=!f; $('download').disabled=true; $('results').style.display='none'; $('status').textContent='';
});
$('check').addEventListener('click',()=>{
 const f=$('file').files[0]; if(!f)return;
 $('status').textContent='Đang đọc và kiểm tra file...';
 if(f.size>10*1024*1024){$('status').textContent='Tệp vượt quá 10 MB.';return;}
 $('check').disabled=true;
 $('file').disabled=true;
 const reader=new FileReader();
 reader.onloadend=()=>{ $('check').disabled=false; $('file').disabled=false; };
 reader.onerror=()=>{ $('status').textContent='Không đọc được tệp.'; };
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
   $('summary').textContent=`Sheet: ${sheetName} • Chỉ phân tích remark có chữ “vận chuyển” • Đã bỏ qua ${skipped.toLocaleString('vi-VN')} dòng không liên quan • Số dòng lỗi: ${errorRows.length}`;
   $('results').style.display='block';
   $('download').disabled=errorRows.length===0;
   renderRows("errors");
   $('status').textContent='Kiểm tra hoàn tất.';
  }catch(err){$('status').textContent='Lỗi: '+err.message;}
 };
 reader.readAsArrayBuffer(f);
});

function renderRows(view){
 currentView=view;
 const rows=view==="valid"?validRows:errorRows;
 $('resultTitle').textContent=view==="valid"?"Các dòng hợp lệ":"Các dòng bị lỗi";
 $('showAll').textContent=view==="valid"?"Xem tất cả dòng lỗi":"Đang xem danh sách lỗi";
 $('showAll').disabled=view!=="valid" && errorRows.length===0;
 $('validCard').classList.toggle('active',view==="valid");
 $('errorCard').classList.toggle('active',view==="errors");
 $('body').innerHTML=rows.map(x=>`<tr><td><b>${x.excelRow}</b></td><td>${esc(x.invoice)}</td><td>${esc(x.remark)}</td><td>${esc(x.text)}</td><td class="${x.errors?'error':'good'}">${x.errors?esc(x.errors):'Hợp lệ'}</td></tr>`).join('')||`<tr><td colspan="5" class="${view==="valid"?'warn':'good'}">${view==="valid"?'Không có dòng hợp lệ.':'Không phát hiện dòng lỗi.'}</td></tr>`;
}
function bindCard(id,view){
 const el=$(id);
 el.addEventListener('click',()=>renderRows(view));
 el.addEventListener('keydown',e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();renderRows(view);}});
}
bindCard('validCard','valid');
bindCard('errorCard','errors');
$('showAll').addEventListener('click',()=>renderRows('errors'));

function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('download').addEventListener('click',()=>{
 const data=[['DÒNG EXCEL','INVOICE_GID','REMARK_GID','REMARK_TEXT','NỘI DUNG LỖI'],...errorRows.map(x=>[x.excelRow,x.invoice,x.remark,x.text,x.errors])];
 const ws=XLSX.utils.aoa_to_sheet(data); ws['!cols']=[{wch:13},{wch:34},{wch:34},{wch:90},{wch:65}];
 const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Dong_loi');
 XLSX.writeFile(wb,'Bao_cao_loi_REMARK_TEXT.xlsx');
});
$('file').disabled=false;
