// Stable reason keys are persisted. Only the group codes (DDI, DDEN, BKS, KTL, TOOL) are displayed.
export const reasons = {
  FROM:['DDI','Thiếu chữ “từ” để xác định điểm đi'],
  ORIGIN:['DDI','Thiếu địa chỉ điểm đi sau chữ “từ”'],
  ORDER:['DDI','Chữ “từ” phải đứng trước “đến”'],
  ORIGIN_LONG:['DDI','Địa chỉ điểm đi vượt quá 255 ký tự'],
  TO:['DDEN','Thiếu chữ “đến” để xác định điểm đến'],
  DESTINATION:['DDEN','Thiếu địa chỉ điểm đến sau chữ “đến”'],
  DEST_LONG:['DDEN','Địa chỉ điểm đến vượt quá 255 ký tự'],
  FORBIDDEN:['DDEN','Chỉ ghi địa chỉ sau “đến”, bỏ thông tin chứng từ hoặc container'],
  PLATE:['BKS','Thiếu hoặc sai định dạng (Biển kiểm soát: ...)'],
  EMPTY:['BKS','Biển kiểm soát đang để trống'],
  LENGTH:['BKS','Biển kiểm soát vượt quá 50 ký tự'],
  TRAILING:['BKS','Biển kiểm soát phải nằm cuối remark'],
  PLATE_LABEL:['BKS','Sai cú pháp nhãn: phải viết đúng “(Biển kiểm soát: ” — chữ B hoa, không cách trước dấu :, đúng một dấu cách thường sau dấu :'],
  PLATE_MULTI:['BKS','Có nhiều hơn một nhãn “Biển kiểm soát”'],
  // Hidden or unusual characters that break the downstream extraction (XSLT/VNPT).
  HIDDEN:['KTL','Có ký tự ẩn hoặc khoảng trắng đặc biệt (NBSP, zero-width, tab, xuống dòng…)'],
  COMBINING:['KTL','Chữ có dấu gõ dạng tổ hợp (không chuẩn Unicode dựng sẵn)'],
  STRANGE:['KTL','Có ký tự lạ (ký tự điều khiển, ký tự lỗi �, ký tự riêng)'],
  // Data tool failures (Công cụ dữ liệu).
  FILE_READ:['TOOL','Không đọc được file'],
  FILE_EMPTY:['TOOL','File rỗng hoặc cột không có dữ liệu'],
  COPY_FAIL:['TOOL','Không copy được vào clipboard'],
  EXPORT_FORMAT:['TOOL','Bôi màu chỉ hỗ trợ file .xlsx/.xlsm'],
  EXPORT_FAIL:['TOOL','Lỗi khi xuất file Excel bôi màu'],
  JSON_INVALID:['TOOL','JSON không hợp lệ'],
  XML_INVALID:['TOOL','XML không hợp lệ'],
  DATA_MISSING:['TOOL','JSON thiếu khoá data'],
  XML_TYPE:['TOOL','Không nhận ra loại message (cần EventDate hoặc DriverId / PowerUnitId)']
}
export function groups(ids){
  return ['DDI','DDEN','BKS','KTL','TOOL'].flatMap(code=>{
    const messages=ids.filter(id=>reasons[id][0]===code).map(id=>reasons[id][1])
    return messages.length ? [[code,messages.join('; ')]] : []
  })
}
export function norm(s){return String(s??'').normalize('NFC').toLocaleLowerCase('vi-VN').replace(/\s+/g,' ').trim();}
// Character classes shared with the highlighter so marks match the reported errors exactly.
export const HIDDEN_RE=/[\u00a0\u1680\u2000-\u200f\u2028\u2029\u202a-\u202f\u205f-\u2064\u3000\ufeff\t\r\n\v\f]/u
export const STRANGE_RE=/[\u0000-\u0008\u000e-\u001f\u007f-\u009f\ufffd\ue000-\uf8ff\ufff0-\ufffc]/u
export function validate(text){
 const raw=String(text??'')
 const nfc=raw.normalize('NFC')
 const original=String(text??'').normalize('NFC').replace(/\s+/g,' ').trim();
 const t=norm(original), errors=[];
 const fromMatches=[...t.matchAll(/(^|\W)từ(?=\W|$)/giu)];
 const toMatches=[...t.matchAll(/(^|\W)đến(?=\W|$)/giu)];
 if(!fromMatches.length) errors.push('FROM');
 if(!toMatches.length) errors.push('TO');
 if(fromMatches.length && toMatches.length && fromMatches[0].index > toMatches[0].index)
   errors.push('ORDER');

 if(fromMatches.length && toMatches.length && fromMatches[0].index < toMatches[0].index &&
    !t.slice(fromMatches[0].index+fromMatches[0][0].length,toMatches[0].index).trim())
   errors.push('ORIGIN');
 const plateRe=/\(\s*biển\s+kiểm\s+soát\s*:\s*([^)]*?)\s*\)/iu;
 const plate=plateRe.exec(original);
 if(!plate) {
   errors.push('PLATE');
 } else {
   const plateValue=plate[1].trim();
   if(!plateValue) errors.push('EMPTY');
   if(Array.from(plateValue).length>50) errors.push('LENGTH');
   // Downstream extraction searches the exact text "Biển kiểm soát: " then reads up to ")".
   if(!/\(Biển kiểm soát: [^\s)]/u.test(nfc) && plateValue) errors.push('PLATE_LABEL');
   if(original.slice(plate.index+plate[0].length).trim())
     errors.push('TRAILING');
 }

 if((t.match(/biển\s*kiểm\s*soát/gu)||[]).length>1) errors.push('PLATE_MULTI');
 if(fromMatches.length && toMatches.length && fromMatches[0].index < toMatches[0].index &&
    Array.from(t.slice(fromMatches[0].index+fromMatches[0][0].length,toMatches[0].index).trim()).length>255)
   errors.push('ORIGIN_LONG');
 if(toMatches.length){
   const toPos=toMatches[0].index + toMatches[0][0].length;
   const bksPos=plate ? plate.index : original.length;
   const destination=original.slice(toPos,bksPos).trim();
   if(!destination) errors.push('DESTINATION');
   if(Array.from(destination).length>255) errors.push('DEST_LONG');
   const forbidden=[
     ['Bill', /\bbill\b/i],
     ['Booking', /\bbooking\b/i],
     ['Cont/Container', /\bcont(?:ainer)?s?\b/i],
     ['Invoice', /\binvoice\b/i],
     ['INV', /\binv\b/i],
     ['B/L', /\bb\s*\/\s*l\b/i],
     ['số booking', /số\s+booking/i],
     ['số bill', /số\s+bill/i]
   ];
   const found=forbidden.filter(([name,re])=>re.test(destination)).map(([name])=>name);
   if(found.length)
     errors.push('FORBIDDEN');
 }
 if(HIDDEN_RE.test(raw.trim())) errors.push('HIDDEN');
 if(nfc!==raw) errors.push('COMBINING');
 if(STRANGE_RE.test(raw)) errors.push('STRANGE');
 return [...new Set(errors)];
}
