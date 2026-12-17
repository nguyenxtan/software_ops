import {esc,bullets} from './issue-list.js'
const $=id=>document.getElementById(id)
const endpoint='/api/remark-errors'
let cursor=0
let filters=new URLSearchParams()
let active
const filterForm=$('logFilters')
const owner=!!filterForm.elements.email
function logEntry(data){
  const entry=document.createElement('details')
  entry.className='logEntry'

  const time=new Date(data.created*1000).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})
  const account=owner ? '<strong>'+esc(data.account || 'Không rõ email')+'</strong> ' : ''
  entry.innerHTML=`<summary><span class="category">${esc(data.category)}</span>${account}${time} · ${data.issues.length} dòng lỗi</summary>`
  const show=()=>{
    if(!entry.open || entry.childElementCount>1)return
    entry.insertAdjacentHTML('beforeend',data.issues.map(([line,...ids])=>
      `<div class="logrow"><span>Dòng ${line}</span>${bullets(ids)}</div>`).join(''))
  }
  entry.ontoggle=show
  show()
  return entry
}

async function loadLog(reset=false){
  active?.abort()
  active=new AbortController()
  const {signal}=active
  $('older').hidden=true
  if(reset){
    cursor=0
    $('entries').replaceChildren()
    filters=new URLSearchParams(new FormData(filterForm))
    filters.set('scope',owner?'all':'mine')
  }
  const message=document.createElement('p')
  $('entries').append(message)
  const from=filters.get('from'),to=filters.get('to')
  if(from && to && from>to){
    message.textContent='Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.'
    return
  }
  message.textContent='Đang tải…'
  filters.set('before',cursor)
  try{
    const response=await fetch(endpoint+'?'+filters,{signal})
    if(!response.ok)throw Error()
    const data=await response.json()
    if(signal.aborted)return
    const entries=data.entries
    if(!entries.length){
      message.textContent=cursor?'Đã hết nhật ký.':'Không có nhật ký phù hợp.'
      return
    }
    message.replaceWith(...entries.map(logEntry))
    cursor=entries.at(-1).id
    $('older').hidden=!data.more
  }catch{
    if(!signal.aborted)message.textContent='Không tải được nhật ký. Vui lòng thử lại.'
  }
}
$('older').onclick=()=>loadLog()
filterForm.onsubmit=e=>{e.preventDefault();loadLog(true)}
filterForm.onreset=()=>setTimeout(()=>loadLog(true),0)
loadLog(true)
