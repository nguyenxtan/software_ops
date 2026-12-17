const items = [
  ['Kiểm tra UploadTool', 'Kiểm tra định dạng và phát hiện lỗi trong tệp.'],
  ['Chuyển đổi cú pháp', 'Chuyển dữ liệu sang cú pháp cần dùng.'],
  ['Tra cứu tri thức', 'Tìm hướng dẫn theo mã lỗi hoặc từ khóa.'],
]
const adminItems = [
  ['Quản lý tài liệu', 'Duyệt và cập nhật tài liệu vận hành.'],
  ['Phân quyền', 'Quản lý quyền truy cập của từng tài khoản.']
]

export default (admin, content) => `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Snpops.app · ${content ? 'Góp ý' : 'Menu vận hành'}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 50% 110%,#10434c,transparent 65%),#071420;color:#f5faff;font:16px system-ui,sans-serif;min-height:100svh}
main{max-width:790px;margin:auto;padding:32px 5vw 60px}
header,summary{display:flex;align-items:center;justify-content:space-between;gap:12px}
header{font-size:21px;letter-spacing:-.6px}
button,details{border:1px solid #294455;background:#102232;color:inherit;border-radius:16px}
button{cursor:pointer;padding:10px 16px;font-weight:600;border-radius:24px}
h1{font-size:clamp(30px,6vw,44px);letter-spacing:-.05em;margin:6px 0 28px}
small,span{color:#53e4c1}
small{display:block;margin-top:48px;font-weight:600}
details{margin:12px 0}
summary{padding:20px;cursor:pointer;font-weight:600;list-style:none}
summary::-webkit-details-marker{display:none}
summary:after{content:'+';font-size:20px;color:#81adbb}
details[open] summary:after{content:'−'}
span{margin-left:auto;font-size:12px;white-space:nowrap}
p{margin:0;padding:0 20px 20px;color:#bbced9;line-height:1.6}
details[open],details:hover,button:hover{border-color:#53e4c1}
a{color:#53e4c1;text-decoration:none}
.link,article,section{display:block;background:#102232;border:1px solid #294455;border-radius:16px;padding:20px;margin:12px 0;overflow-wrap:anywhere}
.link{font-weight:600;border-color:#338779}
.link b{float:right}
textarea{display:block;width:100%;font:inherit;background:#071420;color:inherit;border:1px solid #426071;border-radius:10px;margin:14px 0;padding:14px;resize:vertical}
article p,section p{padding:12px 0 0;white-space:pre-wrap}
time{display:block;color:#81adbb;font-size:13px;margin-top:6px}
section button{margin-top:18px;background:#53e4c1;color:#071420}
</style>
<main>
<header><strong>Snpops<span style="font-size:inherit">.app</span></strong>
<form method="post" action="/menu"><button>Đăng xuất</button></form></header>
<small>${admin ? 'Quản trị viên' : 'Người dùng'}</small>
${content || `
<h1>Menu vận hành</h1>
${(admin ? [...items, ...adminItems] : items).map(([title, description]) => `<details><summary>${title}<span>Sắp ra mắt</span></summary><p>${description}</p></details>`).join('')}
<a class="link" href="/feedback">${admin ? 'Hộp thư góp ý' : 'Góp ý'} <b>→</b></a>`}
</main>
<script>onpageshow = event => { if (event.persisted) location.reload() }</script>
</html>`
