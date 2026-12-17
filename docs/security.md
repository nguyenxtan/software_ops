# Quyền và ranh giới dữ liệu
Chủ hệ thống (owner) là tài khoản Google đã xác minh trùng chính xác ADMIN_EMAIL. Chỉ chủ hệ thống được phân quyền và xem hộp thư góp ý. Admin thấy thêm Quản lý tài liệu. Người dùng và Admin có thể gửi góp ý. Mỗi yêu cầu kiểm tra lại vai trò theo định danh tài khoản. Đổi email sẽ đặt lại quyền người dùng. Quyền quản trị không tự mở toàn bộ dữ liệu.

SNPApp cần truyền danh tính người dùng theo cơ chế ủy quyền được phê duyệt. Quyền thực tế là giao giữa quyền ứng dụng, quyền người dùng và chính sách tài liệu. Nếu chỉ xác thực được ứng dụng, giới hạn ở kho được phê duyệt riêng cho ứng dụng đó. Không dùng tài khoản quản trị chung.

Mọi kết nối tới phần mềm nội bộ vẫn qua VPN. Trước khi được duyệt chỉ dùng dữ liệu giả lập hoặc đã được phép. Phân loại riêng tệp, đoạn trích, chỉ mục, biểu diễn số của văn bản, truy vấn, nhật ký và dữ liệu gửi tới AI. Nếu không được ra ngoài, giữ xử lý và lưu trữ trong nội bộ. Chưa mở kết nối từ Cloudflare vào mạng nội bộ.

Logapp2, Logapp3, ELK thuộc luồng nghiên cứu riêng. Ưu tiên kênh tích hợp chính thức. Xác định quyền đọc, lọc dữ liệu nhạy cảm, thời hạn lưu, cảnh báo mất kết nối và cơ chế thu hồi. Không tự động biến nhật ký thô thành tri thức đã duyệt.

Chủ hệ thống có thể gán trước vai trò theo email. Quyền chờ được chuyển một lần sang tài khoản có email đã xác minh tương ứng, không phân biệt hoa thường. Không tự gộp địa chỉ có dấu chấm hoặc hậu tố +. Thêm trùng không thay đổi quyền.

Chỉ Owner được xem nhật ký lỗi remark của mọi tài khoản. Đối chiếu email hiện tại theo định danh tài khoản. Khoảng ngày bao gồm cả hai ngày theo giờ Việt Nam. Admin và User chỉ được xem nhật ký cá nhân.

## Đăng nhập email

Trang /register cho phép tạo tài khoản sau khi xác minh email. Mã gồm 8 chữ số, dùng một lần trong 10 phút, tối đa 5 lần thử. Mỗi lần gửi cách nhau ít nhất 60 giây. Người dùng nhập mã trong chính trang đã yêu cầu. Phiên email có hiệu lực một giờ và bị thu hồi khi đăng xuất. Không ghi mã hay cookie vào nhật ký. Owner tiếp tục dùng Google. Gmail và Google Workspace đã xác minh có thể liên kết với tài khoản email cùng địa chỉ, giữ quyền và lịch sử lỗi.

Đăng nhập thông thường dùng email và mật khẩu hoặc Google. OTP chỉ dùng để đăng ký và đặt lại mật khẩu tại /forgot-password. Mã của hai luồng không dùng thay nhau. Tài khoản email cũ dùng Quên mật khẩu để đặt lần đầu. Mật khẩu dài 12–128 ký tự, lưu dưới dạng băm scrypt với salt riêng. Đặt lại mật khẩu thu hồi các phiên email cũ. Khi đổi địa chỉ email, xóa mật khẩu cũ. Không ghi mật khẩu vào log.
