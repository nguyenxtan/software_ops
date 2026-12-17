# Công cụ đầu tiên
UploadTool kiểm tra tệp ngay trên trình duyệt khi có thể. Không gửi nội dung tệp, giá trị ô hay tên tệp vào nhật ký. Chặn tệp quá lớn hoặc giải nén vượt giới hạn. Không thực thi macro hay công thức. Công cụ chuyển đổi phải nêu cú pháp đầu vào, đầu ra và trường hợp mất thông tin, giữ nguyên bản gốc.

Mỗi quy tắc có mã ổn định, phiên bản, hệ thống, mức độ, mô tả, cách sửa, ví dụ đúng/sai và liên kết tra cứu. Kết quả chỉ rõ trang tính, dòng, cột khi áp dụng. Tách mã quy tắc khỏi câu chữ hiển thị. Không cố định số dòng.

Ví dụ giả lập UPLOAD.DATE.INVALID → web đánh dấu ô lỗi → người dùng chọn Xem hướng dẫn → lõi tra theo hệ thống, phiên bản mẫu và mã quy tắc → trả mục hướng dẫn đã duyệt. SNPApp gửi cùng mã với quyền tương ứng sẽ thấy cùng nguồn. Nếu chưa có tài liệu, vẫn hiển thị lỗi kiểm tra xác định được và ghi nhận thiếu hướng dẫn.

## Hoá đơn điện tử · Kiểm tra remark v1

Mẫu v1 dùng trang tính đầu tiên, bắt buộc REMARK_TEXT, tùy chọn INVOICE_GID và REMARK_GID. Giới hạn 10 MB, 64 MB theo thông tin giải nén ZIP và 2 triệu ô trong vùng dữ liệu. Bỏ qua dòng không có “vận chuyển”. Ví dụ đúng “Vận chuyển từ A đến B (Biển kiểm soát: TEST)”. Nếu thêm “Bill 123” sau B, kết quả là lỗi DDEN. Xóa phần này để sửa. Các lỗi DDI, DDEN, BKS trong apps/web/remark-rules.js đều chặn dòng hợp lệ và có mô tả tại mục Quy tắc kiểm tra trên /menu?view=remark.

Nhật ký remark chỉ lưu các dòng lỗi, nhóm tối đa 1.000 dòng mỗi bản ghi, theo tài khoản Google. DDI gồm điểm đi và thứ tự, DDEN gồm điểm đến và thông tin thừa, BKS gồm các lỗi biển kiểm soát. Chỉ gửi số dòng và khóa lý do định sẵn. Không lưu tên tệp, tên trang tính, nội dung ô hoặc dòng hợp lệ.
