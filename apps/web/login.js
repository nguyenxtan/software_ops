const status = document.querySelector('p')
const logout = document.querySelector('button')
const slot = document.querySelector('#google')
const fail = () => { status.textContent = 'Không thể đăng nhập. Vui lòng tải lại trang.' }

function display(user) {
  if (user.role === 'admin') return location.replace('/menu')
  document.querySelector('h1').textContent = 'Chờ cấp quyền'
  status.textContent = user.email
  slot.replaceChildren()
  logout.hidden = false
}

logout.onclick = async () => {
  try {
    const result = await fetch('/api/logout', { method: 'POST' })
    if (result.ok) location.reload()
    else fail()
  } catch { fail() }
}

async function login({ credential }) {
  try {
    const result = await fetch('/api/login', { method: 'POST', body: credential })
    if (result.ok) display(await result.json())
    else fail()
  } catch { fail() }
}

async function start() {
  const me = await fetch('/api/me')
  if (me.ok) return display(await me.json())
  const { clientId } = await (await fetch('/api/config')).json()
  if (!clientId) return fail()
  status.textContent = 'Tiếp tục bằng tài khoản Google của bạn.'
  const script = document.createElement('script')
  script.src = 'https://accounts.google.com/gsi/client?hl=vi'
  script.onerror = fail
  script.onload = () => {
    google.accounts.id.initialize({ client_id: clientId, callback: login })
    google.accounts.id.renderButton(slot, { size: 'large', shape: 'pill', locale: 'vi' })
  }
  document.head.append(script)
}
start().catch(fail)
