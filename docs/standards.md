# 20 tiêu chuẩn phát triển

Áp dụng khi thành phần liên quan được triển khai. Trong đề nghị hợp nhất mã, ghi bằng chứng hoặc lý do chưa áp dụng.

| Mã | Yêu cầu | Bằng chứng kiểm tra |
|---|---|---|
| STD-01 | Lõi độc lập với giao diện và hạ tầng | Kiểm tra chiều phụ thuộc và vòng lặp |
| STD-02 | Tên tệp chữ thường nối bằng gạch ngang, kiểu dữ liệu PascalCase, biến camelCase | Kiểm tra định dạng và kiểu nghiêm ngặt |
| STD-03 | Đoạn tri thức truy ngược được đến nguồn | Mở đúng mục và phiên bản |
| STD-04 | Mã lỗi ổn định, không tái sử dụng cho nghĩa khác | Danh mục mã và mẫu đúng, sai |
| STD-05 | API có phiên bản và mô tả OpenAPI | So sánh hợp đồng với bản trước |
| STD-06 | MCP dùng chung nghiệp vụ và quyền với API | So sánh nguồn trả về qua hai kênh |
| STD-07 | Phiên bản đã duyệt bất biến | Thử thay thế và thu hồi |
| STD-08 | Mặc định từ chối ngoài phạm vi | Thử chéo người dùng, hệ thống và ứng dụng |
| STD-09 | Không đưa dữ liệu thật, khóa hoặc tệp nội bộ vào Git | Quét bí mật và duyệt dữ liệu mẫu |
| STD-10 | Truy vết bằng mã yêu cầu | Kiểm tra nhật ký không lưu dữ liệu đầu vào nhạy cảm |
| STD-11 | Sửa lỗi kèm ca tái hiện | Ca thử thất bại trước sửa và đạt sau sửa |
| STD-12 | Đo chất lượng tra cứu theo nhóm câu hỏi | Báo cáo theo [mục tiêu](quality.md) |
| STD-13 | Thay đổi dữ liệu có thứ tự và phương án phục hồi | Thử nâng cấp từ bản trước trên dữ liệu giả |
| STD-14 | Sao lưu cả nguồn, quyền và phiên bản | Biên bản diễn tập phục hồi |
| STD-15 | Mỗi thay đổi có phạm vi và người rà soát | Bản so sánh mã và kết quả kiểm tra |
| STD-16 | Tách môi trường và có bản quay lui | Kiểm thử trên môi trường thử nghiệm |
| STD-17 | Cập nhật tài liệu cùng thay đổi nghiệp vụ | Kiểm tra liên kết và ví dụ |
| STD-18 | Trợ lý lập trình tuân thủ [AGENTS.md](../AGENTS.md) | Báo cáo phạm vi và phần chưa kiểm thử |
| STD-19 | Câu trả lời AI có căn cứ | Thử thiếu nguồn, xung đột và chỉ dẫn độc hại |
| STD-20 | Mỗi tích hợp có chủ quản, phạm vi, thời hạn chờ và phương án ngắt | Thử mất kết nối, hết quyền và yêu cầu lặp |
