import {groups} from './remark-rules.js'
export function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function bullets(ids){
  return '<ul class="issues">'+groups(ids).map(([code,message])=>
    `<li><b>${code}</b> ${esc(message)}</li>`).join('')+'</ul>'
}
