# Quyết định kiến trúc
Xây một lõi tra cứu dùng chung. Web, API (giao diện tích hợp ứng dụng) và MCP (giao thức để trợ lý AI gọi công cụ) chỉ chuyển đổi yêu cầu và kết quả. Cùng danh tính, quyền, truy vấn, phiên bản dữ liệu và cấu hình phải trả cùng nguồn theo cùng thứ tự. Tra cứu hoạt động khi không có mô hình AI.

Dùng một kho mã, chia theo nghiệp vụ. Ban đầu triển khai web và API cùng Cloudflare Worker, tách tác vụ lập chỉ mục khi nhập tài liệu. Chỉ mở máy chủ MCP khi có bên tích hợp. Không tạo dịch vụ mạng riêng cho từng công cụ.

## Luồng tra cứu

```mermaid
flowchart TD
  Web --> API
  SNPApp --> API
  Chatbot --> MCP
  API --> Auth[Kiểm tra danh tính và quyền]
  MCP --> Auth
  Auth --> Search[Tra cứu và xếp hạng]
  Search --> Index[Chỉ mục được phép]
  Search --> Graph[Quan hệ đã duyệt]
  Search --> Source[Đọc lại nguồn và xác minh quyền]
```

API là giao diện cho ứng dụng khác gọi nghiệp vụ. MCP là giao thức để trợ lý AI gọi công cụ. Hai kênh phải dùng chung bộ kiểm thử [tình huống](scenarios.md).

## Căn cứ để thay đổi kiến trúc

- Ưu tiên xử lý tệp tại máy người dùng để giảm dữ liệu truyền đi. Khi trình duyệt thiếu tài nguyên, trả giới hạn rõ ràng. Không tự chuyển tệp lên máy chủ.
- Ban đầu lưu quan hệ bằng bảng có khóa nguồn và đích. Chỉ xem xét cơ sở dữ liệu đồ thị khi đo được truy vấn nhiều bước vượt ngân sách thời gian và tối ưu hiện tại chưa đủ.
- Khi chính sách không cho phép lưu trên đám mây, thay bộ kết nối lưu trữ và chạy phần xử lý liên quan trong vùng được phép. Phải kiểm thử lại khả năng tương thích trước khi chuyển.
