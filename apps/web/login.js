const status = document.querySelector('#status')
const slot = document.querySelector('#google')
const fail = () => { document.querySelector('main > section > button').hidden = false; slot.hidden = true; status.textContent = 'Không thể đăng nhập. Vui lòng tải lại trang.' }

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
  status.textContent = 'Dùng tài khoản Google để vào Snpops.'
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
      google.accounts.id.renderButton(slot, { size: 'large', shape: 'rectangular', width, locale: 'vi' })
    }).observe(slot)
  }
  document.head.append(script)
}
start().catch(fail)
