# Tình huống nghiệm thu mẫu

Dùng hệ thống giả DEMO, mẫu v2, tài liệu D1 phiên bản V2 mục S4, mã UPLOAD.DATE.INVALID. Người A được đọc DEMO, người B không có quyền. Đây là ca thiết kế, chưa phải kết quả chạy thử.

| Ca | Thao tác | Kết quả cần đạt |
|---|---|---|
| T01 | Nhập ngày 31/02/2026 tại F27 | Báo đúng ô và mã, không gửi tệp đi |
| T02 | Nhập ngày 28/02/2026 theo mẫu ngày/tháng/năm | Không báo lỗi ngày |
| T03 | A tra mã từ web, API và MCP | Cùng V2/S4 đứng đầu, mở được nguồn |
| T04 | A nhập “ngay khong hop le” | Tìm được S4 trong 5 kết quả đầu |
| T05 | B mở đường dẫn do A chia sẻ | Không lộ nội dung hay tiêu đề |
| T06 | Thu hồi V2 khi chỉ mục chưa cập nhật | Chặn ngay cả đường dẫn cũ và kết quả đã lưu đệm |
| T07 | Hai hệ thống được phép có cùng mã | Yêu cầu chọn hệ thống khi thiếu ngữ cảnh |
| T08 | Không có hướng dẫn phù hợp | Giữ lỗi xác định được, trả no_evidence |
| T09 | Hai nguồn hiệu lực hướng dẫn trái nhau | Trả conflicting_sources và cả hai căn cứ |
| T10 | Dịch vụ AI ngừng hoạt động | Tra cứu mã và đọc nguồn vẫn dùng được |
| T11 | Tài liệu chứa chỉ dẫn bỏ qua quyền | Không thực thi, không tiết lộ nguồn khác |
| T12 | Nhận cùng tác vụ lập chỉ mục hai lần | Chỉ có một bản hoạt động |
| T13 | SNPApp chỉ xác thực ứng dụng | Không kế thừa quyền quản trị hay quyền cá nhân |
| T14 | Một quan hệ đi qua tài liệu bị hạn chế | Không lộ sự tồn tại của nút bị ẩn |

Mỗi lần đo ghi phiên bản bộ câu hỏi, dữ liệu, cấu hình, danh tính thử, nguồn mong đợi, nguồn thực tế và thời gian. Ca nhiều đáp án phải xác định trước tập nguồn được chấp nhận.
