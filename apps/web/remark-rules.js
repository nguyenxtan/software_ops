export function norm(s){return String(s??'').normalize('NFC').toLocaleLowerCase('vi-VN').replace(/\s+/g,' ').trim();}
export function validate(text){
 const original=String(text??'').normalize('NFC').replace(/\s+/g,' ').trim();
 const t=norm(original), errors=[];
 const fromMatches=[...t.matchAll(/(^|\W)từ(?=\W|$)/giu)];
 const toMatches=[...t.matchAll(/(^|\W)đến(?=\W|$)/giu)];
 if(!fromMatches.length) errors.push('REMARK.FROM · Thiếu từ “từ” để xác định điểm đi');
 if(!toMatches.length) errors.push('REMARK.TO · Thiếu từ “đến” để xác định điểm đến');
 if(fromMatches.length && toMatches.length && fromMatches[0].index > toMatches[0].index)
   errors.push('REMARK.ORDER · Sai thứ tự: “từ” phải đứng trước “đến”');

 const plateRe=/\(\s*biển\s+kiểm\s+soát\s*:\s*([^)]*?)\s*\)/iu;
 const plate=plateRe.exec(original);
 if(!plate) {
   errors.push('REMARK.PLATE · Thiếu trường đúng định dạng “(Biển kiểm soát: ...)”');
 } else {
   const plateValue=plate[1].trim();
   if(!plateValue) errors.push('REMARK.EMPTY · Biển kiểm soát đang để trống');
   if(plateValue.length>50) errors.push('REMARK.LENGTH · Biển kiểm soát vượt quá 50 ký tự (hiện tại: '+plateValue.length+' ký tự)');
   if(original.slice(plate.index+plate[0].length).trim())
     errors.push('REMARK.TRAILING · Sau trường Biển kiểm soát không được có nội dung khác');
 }

 if(toMatches.length){
   const toPos=toMatches[0].index + toMatches[0][0].length;
   const bksPos=plate ? plate.index : original.length;
   const destination=original.slice(toPos,bksPos).trim();
   if(!destination) errors.push('REMARK.DESTINATION · Thiếu địa chỉ nơi đến sau chữ “đến”');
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
     errors.push('REMARK.FORBIDDEN · Sau chữ “đến” có thông tin không được phép: '+[...new Set(found)].join(', ')+'. Chỉ được ghi địa chỉ điểm đến');
 }
 return [...new Set(errors)];
}
