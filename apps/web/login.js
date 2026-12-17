const status = document.querySelector('#status')
const slot = document.querySelector('#google')
const byId=id=>document.getElementById(id)
const path=location.pathname.replace(/\/$/,'')
const register=path==='/register'
const reset=path==='/forgot-password'
const purpose=register?'register':reset?'reset':'login'
const loginMode=purpose==='login'
const fail=()=>{status.textContent='Không thể đăng nhập Google. Hãy thử lại hoặc dùng email.'}
const email=byId('email'),code=byId('code'),notice=byId('notice')
const password=byId('password'),confirmField=byId('confirm')
const submitButton=byId('submit')
let challenge='', timer
const title=register?'Tạo tài khoản':reset?'Quên mật khẩu':'Đăng nhập'
byId('title').textContent=title
document.title=title+' · Snpops.app'
byId('forgot').hidden=!loginMode
if(!loginMode){
  byId('switch').innerHTML='<a href="/">Quay lại đăng nhập</a>'
  password.autocomplete='new-password'
  password.minLength=12
  password.placeholder='Tối thiểu 12 ký tự'
  byId('repeat').hidden=false
}
if(reset){
  slot.hidden=true
  document.querySelector('.divider').hidden=true
  status.textContent='Nhập email đã đăng ký để nhận mã đặt lại mật khẩu.'
  document.querySelector('label[for=password]').textContent='Mật khẩu mới'
}
if(loginMode && location.search==='?reset=done')notice.textContent='Đã đặt lại mật khẩu. Hãy đăng nhập bằng mật khẩu mới.'
function step(next){
  challenge=next
  email.readOnly=code.required=!!next
  byId('actions').hidden=byId('verify').hidden=code.disabled=!next
  byId('passwordFields').hidden=password.disabled=reset&&!next
  confirmField.disabled=loginMode||password.disabled
  confirmField.required=!confirmField.disabled
  submitButton.textContent=loginMode?'Đăng nhập':next?(reset?'Đặt lại mật khẩu':'Xác minh và đăng ký'):'Gửi mã xác minh'
  code.value=''
  if(next)(reset?password:code).focus()
}
step('')
submitButton.disabled=false
byId('change').onclick=()=>{notice.textContent='';step('');email.focus()}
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
async function submit(action){
  if(busy)return
  const send=action==='send'
  if(!loginMode && !password.disabled && password.value!==confirmField.value){
    notice.textContent='Mật khẩu xác nhận không khớp.'
    confirmField.focus()
    return
  }
  busy=true
  const body={email:email.value.trim(),purpose}
  if(!send)body.password=password.value
  if(action==='verify')Object.assign(body,{challenge,code:code.value})
  submitButton.disabled=byId('change').disabled=email.disabled=true
  notice.textContent=send?'Đang gửi mã…':loginMode?'Đang đăng nhập…':'Đang xác minh…'
  try{
    const result=await fetch('/api/email/'+action,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
    })
    if(result.ok){
      if(!send)return location.replace(reset?'/?reset=done':'/menu?view=remark')
      step((await result.json()).challenge)
      notice.textContent='Mã 8 chữ số có hiệu lực 10 phút. Hãy kiểm tra cả thư rác.'
      countdown()
    }else{
      notice.textContent=({
        400:'Kiểm tra lại email, mật khẩu hoặc mã xác minh.',
        401:loginMode?'Email hoặc mật khẩu không đúng. Nếu chưa có mật khẩu, chọn Quên mật khẩu.':'Mã không đúng hoặc đã hết hạn.',
        403:'Tài khoản này dùng Google. Hãy đăng nhập bằng Google.',
        404:'Không tìm thấy tài khoản duy nhất cho email này. Hãy kiểm tra lại email.',
        409:'Email đã đăng ký. Hãy đăng nhập hoặc chọn Quên mật khẩu.',
        429:'Quá nhiều lần thử. Vui lòng thử lại sau.'
      })[result.status] || 'Không thể xử lý yêu cầu. Vui lòng thử lại sau.'
    }
  }catch{notice.textContent='Không thể kết nối. Vui lòng thử lại.'}
  finally{busy=false;submitButton.disabled=byId('change').disabled=email.disabled=false}
}
byId('emailForm').onsubmit=e=>{e.preventDefault();submit(loginMode?'login':challenge?'verify':'send')}
byId('resend').onclick=()=>submit('send')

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
if(!reset)start().catch(fail)
