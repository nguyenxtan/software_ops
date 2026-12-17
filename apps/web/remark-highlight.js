import {esc} from './issue-list.js'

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
  if(from && order)marks.push([from.index,to && !bad('ORIGIN') ? route.slice(0,to.index).trimEnd().length : from.index+from[0].length])
  if(to && order && !bad('DESTINATION') && !bad('FORBIDDEN'))marks.push([to.index,route.length])
  if(plate && !bad('PLATE') && !bad('EMPTY') && !bad('LENGTH'))marks.push([stop,stop+plate[0].length])
  let html='',cursor=0
  for(const [start,end] of marks){
    html+=esc(raw.slice(cursor,offsets[start]))+'<mark class="ok">'+esc(raw.slice(offsets[start],offsets[end]))+'</mark>'
    cursor=offsets[end]
  }
  return html+esc(raw.slice(cursor))
}
