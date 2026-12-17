import {esc} from './issue-list.js'
import {HIDDEN_RE,STRANGE_RE} from './remark-rules.js'

// Keep offsets in the original cell, even for decomposed Vietnamese diacritics.
function sourceMap(raw){
  let text=''
  const offsets=[]
  for(const part of raw.matchAll(/\P{M}\p{M}*|\p{M}+/gu)){
    const normalized=part[0].normalize('NFC')
    for(let i=0;i<normalized.length;i++)offsets.push(part.index)
    text+=normalized
  }
  offsets.push(raw.length)
  return {text,offsets}
}

// Highlight only the parts that already follow the syntax; errors are listed in the result column.
export function highlight(raw,ids){
  const {text,offsets}=sourceMap(raw)
  const bad=id=>ids.includes(id)
  const marks=[]
  const plate=/\(\s*biển\s+kiểm\s+soát\s*:\s*[^)]*\)/iu.exec(text)
  const stop=plate?.index ?? text.length
  const route=text.slice(0,stop).trimEnd()
  const from=/(?<!\w)từ(?!\w)/iu.exec(route)
  const to=/(?<!\w)đến(?!\w)/iu.exec(route)
  const order=!(from && to && to.index<from.index)
  // "từ" is always marked; its origin only when "đến" fixes where it ends.
  if(from && order)marks.push([from.index,to && !bad('ORIGIN') && !bad('ORIGIN_LONG') ? route.slice(0,to.index).trimEnd().length : from.index+from[0].length])
  if(to && order && !bad('DESTINATION') && !bad('FORBIDDEN') && !bad('DEST_LONG'))marks.push([to.index,route.length])
  if(plate && !bad('PLATE') && !bad('EMPTY') && !bad('LENGTH') && !bad('PLATE_LABEL') && !bad('PLATE_MULTI'))marks.push([stop,stop+plate[0].length])
  // Hidden/strange characters sit at exact positions, so they are marked in place (text unchanged).
  const emit=str=>[...str].map(ch=>{
    if(!HIDDEN_RE.test(ch)&&!STRANGE_RE.test(ch))return esc(ch)
    const code='U+'+ch.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')
    return `<mark class="ktl" data-code="${code}" title="Ký tự ẩn/lạ ${code}">${esc(ch)}</mark>`
  }).join('')
  let html='',cursor=0
  for(const [start,end] of marks){
    html+=emit(raw.slice(cursor,offsets[start]))+'<mark class="ok">'+emit(raw.slice(offsets[start],offsets[end]))+'</mark>'
    cursor=offsets[end]
  }
  return html+emit(raw.slice(cursor))
}
