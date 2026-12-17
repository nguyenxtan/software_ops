const status = document.querySelector('#status')
const slot = document.querySelector('#google')
const fail = () => { document.querySelector('button').hidden = false; slot.hidden = true; status.textContent = 'Không thể đăng nhập. Vui lòng tải lại trang.' }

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
  status.textContent = 'Tiếp tục bằng tài khoản Google của bạn.'
  const script = document.createElement('script')
  script.src = 'https://accounts.google.com/gsi/client?hl=vi'
  script.onerror = fail
  script.onload = () => {
    google.accounts.id.initialize({ client_id: clientId, callback: login })
    google.accounts.id.renderButton(slot, { size: 'large', shape: 'rectangular', width: Math.min(368, slot.clientWidth), locale: 'vi' })
  }
  document.head.append(script)
}
start().catch(fail)
