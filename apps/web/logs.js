import {esc,bullets} from './issue-list.js'
import {reasons} from './remark-rules.js'
import {pager,pageSize} from './pager.js'
const $=id=>document.getElementById(id)
const endpoint='/api/remark-errors'
let page=0,size=pageSize()
let filters=new URLSearchParams()
let active
const filterForm=$('logFilters')
const owner=!!filterForm.elements.email
const tz={timeZone:'Asia/Ho_Chi_Minh'}
const dayKey=d=>d.toLocaleDateString('en-CA',tz)
let lastDay=''
function dayLabel(d){
  const key=dayKey(d),now=new Date()
  if(key===dayKey(now))return 'Hôm nay'
  if(key===dayKey(new Date(now-864e5)))return 'Hôm qua'
  return d.toLocaleDateString('vi-VN',{...tz,weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'})
}
function chips(issues){
  const count={}
  for(const [,...ids] of issues)for(const code of new Set(ids.map(id=>reasons[id]?.[0]).filter(Boolean)))count[code]=(count[code]||0)+1
  return ['DDI','DDEN','BKS','KTL','TOOL'].filter(c=>count[c]).map(c=>`<span class="chip" title="${count[c]} dòng lỗi ${c}">${c} <b>${count[c]}</b></span>`).join('')
}
function logEntry(data){
  const nodes=[]
  const date=new Date(data.created*1000)
  if(dayKey(date)!==lastDay){
    lastDay=dayKey(date)
    const h=document.createElement('h2');h.className='logDay';h.textContent=dayLabel(date);nodes.push(h)
  }
  const entry=document.createElement('details')
  entry.className=owner?'logEntry':'logEntry mine'
  const time=date.toLocaleTimeString('vi-VN',{...tz,hour12:false})
  const menu=esc(String(data.category||'').split(' / ').at(-1))
  const account=owner ? `<span class="who" title="${esc(data.account||'')}">${esc(data.account || 'Không rõ email')}</span>` : ''
  entry.innerHTML=`<summary><time>${time}</time>${account}<span class="menuName" title="${esc(data.category)}">${menu}</span><span class="chips">${chips(data.issues)}</span><span class="total">${data.menu==='remark'?data.issues.length+' dòng lỗi':'Lỗi công cụ'}</span></summary>`
  entry.ontoggle=()=>{
    if(!entry.open || entry.querySelector('table'))return
    entry.insertAdjacentHTML('beforeend','<table class="logTable"><thead><tr><th>Dòng</th><th>Lỗi</th></tr></thead><tbody>'+
      data.issues.map(([line,...ids])=>`<tr><td>${data.menu==='remark'?esc(line):'—'}</td><td>${bullets(ids)}</td></tr>`).join('')+'</tbody></table>')
  }
  nodes.push(entry)
  return nodes
}

async function loadLog(reset=false){
  active?.abort()
  active=new AbortController()
  const {signal}=active
  if(reset){
    page=0
    filters=new URLSearchParams(new FormData(filterForm))
    filters.set('scope',owner?'all':'mine')
  }
  lastDay=''
  $('pages').hidden=true
  const message=document.createElement('p')
  $('entries').replaceChildren(message)
  const from=filters.get('from'),to=filters.get('to')
  if(from && to && from>to){
    message.textContent='Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.'
    return
  }
  message.textContent='Đang tải…'
  filters.set('limit',size)
  filters.set('offset',page*size)
  try{
    const response=await fetch(endpoint+'?'+filters,{signal})
    if(!response.ok)throw Error()
    const data=await response.json()
    if(signal.aborted)return
    if(!data.entries.length){
      message.textContent='Không có nhật ký phù hợp.'
      return
    }
    message.replaceWith(...data.entries.flatMap(logEntry))
    pager($('pages'),{total:data.total,page,size,onChange:(p,n)=>{page=p;size=n;loadLog();$('log').scrollIntoView()}})
  }catch{
    if(!signal.aborted)message.textContent='Không tải được nhật ký. Vui lòng thử lại.'
  }
}
filterForm.onsubmit=e=>{e.preventDefault();loadLog(true)}
filterForm.onreset=()=>setTimeout(()=>loadLog(true),0)
loadLog(true)
