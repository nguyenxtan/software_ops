# Xử lý sự cố và phục hồi

Áp dụng khi có môi trường triển khai. Trước khi chạy thật phải điền người trực, đầu mối an toàn thông tin, kênh báo sự cố, thời gian phục hồi và mức mất dữ liệu tối đa được chấp nhận.

## Nguồn sai hoặc lộ quyền

1. Ghi mã yêu cầu, thời điểm, phạm vi và phiên bản liên quan. Không sao chép nội dung nhạy cảm vào phiếu công khai.
2. Thu hồi nguồn hoặc tạm khóa kênh bị ảnh hưởng. Nếu không xác minh được quyền, dừng trả dữ liệu thuộc phạm vi đó.
3. Vô hiệu hóa bộ nhớ đệm, kiểm tra các quan hệ và chỉ mục liên quan. Báo đầu mối an toàn thông tin nếu nghi lộ dữ liệu.
4. Thử lại bằng tài khoản được phép và bị từ chối trên mọi kênh. Chỉ mở lại sau khi xác minh và ghi nhận người quyết định.

## Nhập tài liệu bị gián đoạn

Kiểm tra tuổi tác vụ cũ nhất, mã phiên bản, lỗi trích xuất và số lần thử. Cách ly tệp lỗi. Giữ bản trước nếu còn hiệu lực. Sau khi sửa, chạy lại theo khóa phiên bản, so số đoạn và thử mở nguồn trước khi kích hoạt.

## Phục hồi từ bản sao lưu

Khôi phục trong môi trường cách ly. Kiểm tra mã toàn vẹn tệp, phiên bản và quan hệ. Đối chiếu các quyền đã thu hồi kể từ thời điểm sao lưu trước khi mở truy cập. Dựng lại chỉ mục từ nguồn được duyệt. Chạy T03, T05, T06 và T14 trong [bộ nghiệm thu](scenarios.md). Ghi thời gian thực tế, dữ liệu thiếu và quyết định chuyển lại môi trường chính.

## Mất kết nối nội bộ

Nếu sau này có bộ thu thập được phê duyệt, theo dõi tín hiệu định kỳ từ một nơi độc lập. Khi mất tín hiệu, hiển thị thời điểm dữ liệu cuối, cảnh báo người trực và phân biệt máy tắt, mất VPN, hết quyền hoặc tác vụ dừng. Không bỏ qua VPN để khôi phục kết nối.

Trang /logs phân loại nhật ký theo menu phát sinh lỗi. Owner truy cập qua Quản trị, lọc theo menu, email và khoảng ngày. Admin và User truy cập qua Cá nhân, chỉ lọc nhật ký của mình theo menu và khoảng ngày.
