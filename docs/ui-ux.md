# UI/UX Snpops · Enterprise Minimal

Áp dụng phong cách giao diện doanh nghiệp tối giản cho trang đăng nhập, công cụ vận hành và màn hình quản trị. Tham khảo Linear, Vercel và Stripe Dashboard về cách tổ chức điều hướng, phân cấp thông tin và trình bày dữ liệu. Giữ nhận diện Navy & Teal của Snpops.

## Ưu tiên thao tác vận hành

- Đặt tác vụ chính trong tầm nhìn khi mở trang. Giảm số lần nhấp, cuộn và chuyển màn hình trong các công việc lặp lại.
- Dùng chữ nhỏ gọn, dễ đọc tiếng Việt. Dùng khoảng trắng để nhóm thông tin liên quan và tách các bước. Giữ bảng dữ liệu đủ gọn để đối chiếu nhiều dòng.
- Dùng Navy cho chữ chính và điều hướng, Teal cho thao tác chính, mục đang chọn và điểm nhấn. Dùng nền trung tính, đường phân cách mảnh.
- Thể hiện đúng và sai bằng nhãn rõ nghĩa, kết hợp màu xanh hoặc đỏ tiết chế. Người dùng vẫn phải phân biệt được trạng thái khi không nhìn thấy màu.
- Giữ thứ tự bàn phím tự nhiên, hiển thị rõ vị trí con trỏ và trạng thái đang xử lý. Sau khi kiểm tra, cho phép lọc dòng lỗi và xuất báo cáo ngay tại kết quả.

## Ví dụ áp dụng cho Kiểm tra remark

Trình bày ví dụ trong một khối cú pháp có thể sao chép nguyên văn. Dùng phông đơn cách hỗ trợ tiếng Việt, cho phép xuống dòng theo chiều rộng màn hình.

> **Cước vận chuyển** cont ABCD1234567 + dịch vụ nâng hạ **từ** Cảng A **đến** Kho B **(Biển kiểm soát: TEST)**

| Thành phần | Cách trình bày | Chú thích |
|---|---|---|
| Cước vận chuyển | Đậm, màu Navy | Loại phí |
| cont ABCD1234567 + dịch vụ nâng hạ | Chữ trung tính, giảm độ nổi nhưng vẫn dễ đọc | Thông tin bổ sung |
| **từ** Cảng A | Nhấn từ khóa bằng Teal, địa điểm bằng Navy | Điểm đi |
| **đến** Kho B | Nhấn từ khóa bằng Teal, địa điểm bằng Navy | Điểm đến |
| **(Biển kiểm soát: TEST)** | Nhấn tên trường và giữ rõ dấu ngoặc | Biển kiểm soát ở cuối remark |

Dùng đường dẫn chú thích mảnh nối từng nhãn với đúng đoạn văn bản. Khi câu xuống dòng, đường dẫn phải bám theo đoạn tương ứng. Trên màn hình hẹp, đặt nhãn sát đoạn cần giải thích nếu đường dẫn có thể chồng lên chữ. Khi sao chép, chỉ lấy nội dung remark.

Ví dụ minh họa cách trình bày. Quy tắc kiểm tra dữ liệu được mô tả trong [tiêu chuẩn công cụ](tools.md).

## Kiểm tra trước khi phát hành

Kiểm tra trên máy tính và điện thoại với ví dụ dài, bảng nhiều dòng, tệp không có lỗi và tệp có lỗi. Xác nhận người vận hành tìm được thao tác chính, đọc được lỗi, nhận diện đúng dòng Excel và xuất được báo cáo bằng bàn phím.
