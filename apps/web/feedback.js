// Feedback compose: live counter, picked-file list with remove, client-side checks before upload.
const $=id=>document.getElementById(id)
const allowed=['docx','doc','xlsx','xls','pdf','txt','md','png','jpg','jpeg']
const MAX=5,EACH=10*1024*1024,TOTAL=20*1024*1024
const input=$('files'),picked=$('picked'),form=$('fbForm')
let chosen=[]
const size=n=>n<1048576?Math.max(1,Math.round(n/1024))+' KB':(n/1048576).toFixed(1)+' MB'
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
function problem(file){
  const ext=file.name.includes('.')?file.name.split('.').pop().toLowerCase():''
  if(!allowed.includes(ext))return 'Không đúng định dạng'
  if(!file.size)return 'File rỗng'
  if(file.size>EACH)return 'Lớn hơn 10 MB'
  return ''
}
function sync(){
  const dt=new DataTransfer()
  chosen.filter(f=>!problem(f)).forEach(f=>dt.items.add(f))
  input.files=dt.files
  const total=chosen.reduce((a,f)=>a+f.size,0)
  picked.innerHTML=chosen.map((f,i)=>{
    const p=problem(f),ext=f.name.split('.').pop().toUpperCase()
    return `<li class="${p?'bad':''}"><span class="ext">${esc(ext.slice(0,4))}</span><span class="fname">${esc(f.name)}<small>${p?esc(p)+' · sẽ không được gửi':size(f.size)}</small></span><button type="button" data-i="${i}" aria-label="Bỏ ${esc(f.name)}">×</button></li>`
  }).join('')+(chosen.length>MAX?`<li class="warn">Chỉ gửi được tối đa ${MAX} file. Bỏ bớt ${chosen.length-MAX} file.</li>`:'')+(total>TOTAL?'<li class="warn">Tổng dung lượng vượt quá 20 MB. Bỏ bớt file.</li>':'')
  for(const b of picked.querySelectorAll('[data-i]'))b.onclick=()=>{chosen.splice(+b.dataset.i,1);sync()}
  $('send').disabled=chosen.length>MAX||total>TOTAL
}
function add(list){
  for(const f of list)if(!chosen.some(c=>c.name===f.name&&c.size===f.size))chosen.push(f)
  sync()
}
input.onchange=()=>add([...input.files])
const zone=$('attach')
zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')}
zone.ondragleave=()=>zone.classList.remove('over')
zone.ondrop=e=>{e.preventDefault();zone.classList.remove('over');add([...e.dataTransfer.files])}
$('message').oninput=e=>$('count').textContent=e.target.value.length+'/2000'
form.onsubmit=()=>{$('send').disabled=true;$('send').textContent=chosen.length?'Đang gửi và tải file lên…':'Đang gửi…'}
