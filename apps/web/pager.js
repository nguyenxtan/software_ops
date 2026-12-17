// Shared pagination rule: 20 rows by default, choice of 20/50/100.
export const sizes=[20,50,100]
export function pageSize(value){return sizes.includes(Number(value))?Number(value):20}
export function pager(box,{total,page,size,onChange}){
  const pages=Math.max(1,Math.ceil(total/size))
  box.hidden=total<=sizes[0]
  if(box.hidden)return
  const start=page*size
  box.innerHTML=`<label class="pageSize">Hiển thị <select aria-label="Số dòng mỗi trang">${sizes.map(n=>`<option ${n===size?'selected':''}>${n}</option>`).join('')}</select> dòng</label>
  <span class="range">${start+1}–${Math.min(total,start+size)} / ${total}</span>
  <span class="nav"><button type="button" data-go="${page-1}" ${page?'':'disabled'}>← Trước</button><span>Trang ${page+1}/${pages}</span><button type="button" data-go="${page+1}" ${page+1<pages?'':'disabled'}>Sau →</button></span>`
  box.querySelector('select').onchange=e=>onChange(0,Number(e.target.value))
  for(const b of box.querySelectorAll('[data-go]'))b.onclick=()=>onChange(Number(b.dataset.go),size)
}
