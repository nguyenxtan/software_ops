const status = document.querySelector('#status')
const slot = document.querySelector('#google')
const byId=id=>document.getElementById(id)
const register=location.pathname.replace(/\/$/,'')==='/register'
const fail=()=>{status.textContent='Không thể đăng nhập Google. Hãy thử lại hoặc dùng email.'}
if(register){
  document.title='Đăng ký · Snpops.app'
  byId('title').textContent='Tạo tài khoản'
  byId('switch').innerHTML='Đã có tài khoản? <a href="/">Đăng nhập</a>'
  byId('submit').textContent='Nhận mã đăng ký'
}
const email=byId('email'),code=byId('code'),notice=byId('notice')
let challenge='', timer
function step(next){
  challenge=next
  email.readOnly=code.required=!!next
  byId('actions').hidden=byId('verify').hidden=!next
  byId('submit').textContent=next?'Xác minh và tiếp tục':register?'Nhận mã đăng ký':'Nhận mã đăng nhập'
  code.value=''
  code.disabled=!next
  if(next)code.focus()
  else email.focus()
}
byId('change').onclick=()=>{notice.textContent='';step('')}
function countdown(){
  clearInterval(timer)
  let seconds=60
  const resend=byId('resend')
  resend.disabled=true
  resend.textContent='Gửi lại sau 60s'
  timer=setInterval(()=>{
    seconds--
    resend.textContent=seconds?'Gửi lại sau '+seconds+'s':'Gửi lại mã'
    if(!seconds){clearInterval(timer);resend.disabled=false}
  },1000)
}
let busy=false
async function submit(verify){
  if(busy)return
  busy=true
  const address=email.value.trim()
  byId('submit').disabled=byId('change').disabled=email.disabled=true
  notice.textContent=verify?'Đang xác minh…':'Đang gửi mã…'
  try{
    const result=await fetch(verify?'/api/email/verify':'/api/email/send',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email:address,register,challenge,code:verify?code.value:''})
    })
    if(result.ok){
      if(verify)return location.replace('/menu?view=remark')
      step((await result.json()).challenge)
      notice.textContent='Đã gửi mã 8 chữ số. Mã có hiệu lực 10 phút. Hãy kiểm tra cả thư rác.'
      countdown()
    }else{
      notice.textContent=({
        400:'Kiểm tra lại email hoặc mã xác minh.',
        401:'Mã không đúng hoặc đã hết hạn. Vui lòng thử lại.',
        403:'Vui lòng dùng nút Google cho tài khoản này.',
        404:'Email chưa đăng ký. Hãy chọn Đăng ký bên dưới.',
        409:'Vui lòng đăng nhập bằng Google.',
        429:'Bạn đã yêu cầu mã quá nhanh. Hãy chờ ít nhất 60 giây trước khi thử lại.'
      })[result.status] || 'Dịch vụ email chưa sẵn sàng. Vui lòng thử lại hoặc dùng Google.'
    }
  }catch{notice.textContent='Không thể kết nối. Vui lòng thử lại.'}
  finally{busy=false;byId('submit').disabled=byId('change').disabled=email.disabled=false}
}
byId('emailForm').onsubmit=e=>{e.preventDefault();submit(!!challenge)}
byId('resend').onclick=()=>submit(false)

async function login({ credential }) {
  try {
    const result = await fetch('/api/login', { method: 'POST', body: credential })
    if (result.ok) location.replace('/menu?view=remark')
    else fail()
  } catch { fail() }
}

async function start() {
  const me = await fetch('/api/me')
  if (me.ok) return location.replace('/menu?view=remark')
  const { clientId } = await (await fetch('/api/config')).json()
  if (!clientId) return fail()
  status.textContent = register ? 'Đăng ký bằng Google hoặc xác minh email.' : 'Chọn cách đăng nhập vào Snpops.'
  const script = document.createElement('script')
  script.src = 'https://accounts.google.com/gsi/client?hl=vi'
  script.onerror = fail
  script.onload = () => {
    google.accounts.id.initialize({ client_id: clientId, callback: login })
    let width = 0
    new ResizeObserver(() => {
      if (!slot.clientWidth || width === slot.clientWidth) return
      width = slot.clientWidth
      slot.replaceChildren()
      google.accounts.id.renderButton(slot, { size: 'large', shape: 'rectangular', text: register?'signup_with':'signin_with', width, locale: 'vi' })
    }).observe(slot)
  }
  document.head.append(script)
}
start().catch(fail)
