// Check ZIP directory sizes before passing an Excel workbook to SheetJS.
export function checkSize(buffer) {
  const data = new DataView(buffer)
  if (data.byteLength < 4) throw Error('Tệp không hợp lệ.')
  if (data.getUint32(0) === 0xd0cf11e0) return // legacy XLS
  const u32 = i => data.getUint32(i,true)
  const u16 = i => data.getUint16(i,true)
  if (u32(0) !== 0x04034b50) throw Error('Chỉ hỗ trợ tệp Excel.')
  let end = data.byteLength - 22
  while (end >= 0 && u32(end) !== 0x06054b50) end--
  if (end < 0) throw Error('Tệp Excel không hợp lệ.')
  let pos = u32(end+16), total = 0
  for (let i=0; i<u16(end+10); i++) {
    if (u32(pos) !== 0x02014b50) throw Error('Cấu trúc tệp không hợp lệ.')
    total += Math.max(u32(pos+24),u32(u32(pos+42)+22))
    if (total > 64*1024*1024) throw Error('Dung lượng sau giải nén vượt 64 MB.')
    pos += 46 + u16(pos+28) + u16(pos+30) + u16(pos+32)
  }
  if (pos !== end) throw Error('Cấu trúc tệp không được hỗ trợ.')
}
