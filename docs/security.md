# Quyền và ranh giới dữ liệu
Hai vai trò gồm người dùng và quản trị. Người dùng tra cứu và dùng công cụ trong phạm vi được cấp. Quản trị quản lý tài liệu, duyệt, thu hồi và phân quyền trong phạm vi phụ trách. Mặc định từ chối. Quyền quản trị không tự mở toàn bộ dữ liệu.

SNPApp cần truyền danh tính người dùng theo cơ chế ủy quyền được phê duyệt. Quyền thực tế là giao giữa quyền ứng dụng, quyền người dùng và chính sách tài liệu. Nếu chỉ xác thực được ứng dụng, giới hạn ở kho được phê duyệt riêng cho ứng dụng đó. Không dùng tài khoản quản trị chung.

Mọi kết nối tới phần mềm nội bộ vẫn qua VPN. Trước khi được duyệt chỉ dùng dữ liệu giả lập hoặc đã được phép. Phân loại riêng tệp, đoạn trích, chỉ mục, biểu diễn số của văn bản, truy vấn, nhật ký và dữ liệu gửi tới AI. Nếu không được ra ngoài, giữ xử lý và lưu trữ trong nội bộ. Chưa mở kết nối từ Cloudflare vào mạng nội bộ.

Logapp2, Logapp3, ELK thuộc luồng nghiên cứu riêng. Ưu tiên kênh tích hợp chính thức. Xác định quyền đọc, lọc dữ liệu nhạy cảm, thời hạn lưu, cảnh báo mất kết nối và cơ chế thu hồi. Không tự động biến nhật ký thô thành tri thức đã duyệt.
