const items = [
  ['Kiểm tra UploadTool', 'Kiểm tra định dạng và phát hiện lỗi trong tệp.'],
  ['Chuyển đổi cú pháp', 'Chuyển dữ liệu sang cú pháp cần dùng.'],
  ['Tra cứu tri thức', 'Tìm hướng dẫn theo mã lỗi hoặc từ khóa.'],
  ['Quản lý tài liệu', 'Duyệt và cập nhật tài liệu vận hành.'],
  ['Phân quyền', 'Quản lý quyền truy cập của từng tài khoản.']
]

export default `<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Snpops.app · Menu vận hành</title>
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
</style>
<main>
<header><strong>Snpops<span style="font-size:inherit">.app</span></strong>
<form method="post" action="/menu"><button>Đăng xuất</button></form></header>
<small>Quản trị viên</small>
<h1>Menu vận hành</h1>
${items.map(([title, description]) => `<details><summary>${title}<span>Sắp ra mắt</span></summary><p>${description}</p></details>`).join('')}
</main>
<script>onpageshow = event => { if (event.persisted) location.reload() }</script>
</html>`
