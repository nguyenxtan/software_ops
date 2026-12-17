import {esc} from './issue-list.js'
import {reasons} from './remark-rules.js'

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

export function highlight(raw,ids){
  if(!ids.length)return esc(raw)
  const {text,offsets}=sourceMap(raw)
  const marks=[]
  function add(id,start,end,label=''){
    if(ids.includes(id))marks.push({id,start,end,label})
  }
  const plate=/\(\s*biển\s+kiểm\s+soát\s*:\s*[^)]*\)/iu.exec(text)
  const stop=plate?.index ?? text.length
  const route=text.slice(0,stop).trimEnd()
  const from=/(?<!\w)từ(?!\w)/iu.exec(route)
  const to=/(?<!\w)đến(?!\w)/iu.exec(route)
  const afterFrom=from ? from.index+from[0].length : 0
  const afterTo=to ? to.index+to[0].length : 0
  const separators=[...route.slice(afterFrom).matchAll(/\s+[-–—→]\s+/gu)]
  const split=separators.length===1 ? afterFrom+separators[0].index+1 : null
  // Mark only where the syntax pins an exact position; otherwise the badge alone reports it.
  if(split!==null)add('TO',split,split,'thiếu “đến”')
  add('ORIGIN',afterFrom,afterFrom,'thiếu điểm đi')
  add('DESTINATION',afterTo,afterTo,'thiếu điểm đến')
  if(from && to)add('ORDER',to.index,afterFrom,'sai thứ tự')
  if(ids.includes('FORBIDDEN')){
    for(const match of route.slice(afterTo).matchAll(/\b(?:bill|booking|cont(?:ainer)?s?|invoice|inv|b\s*\/\s*l)\b/gi)){
      const pos=afterTo+match.index
      add('FORBIDDEN',pos,pos+match[0].length)
    }
  }
  if(plate){
    const end=stop+plate[0].length
    add('EMPTY',end-1,end-1,'trống')
    add('LENGTH',end-1,end-1,'quá 50 ký tự')
    add('TRAILING',end,text.length,'nội dung thừa')
  }else{
    add('PLATE',text.length,text.length,'thiếu / sai BKS')
  }
  let html='',cursor=0
  for(const {id,start,end,label} of marks.sort((a,b)=>a.start-b.start||a.end-b.end)){
    const left=Math.max(cursor,offsets[start])
    const right=Math.max(left,offsets[end])
    html+=esc(raw.slice(cursor,left))
    const title=esc(reasons[id].join(' · '))
    if(label)html+='<span class="missing" aria-hidden="true" data-note="'+esc(label)+'" title="'+title+'"></span>'
    if(right>left)html+='<mark class="fault" title="'+title+'">'+esc(raw.slice(left,right))+'</mark>'
    cursor=right
  }
  return html+esc(raw.slice(cursor))
}
