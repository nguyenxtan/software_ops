# Cấu trúc đích
| Đường dẫn | Trách nhiệm |
|---|---|
| apps/web | Tra cứu, xem nguồn, công cụ, quản trị |
| apps/api | Xác thực, kiểm tra yêu cầu, trả kết quả HTTP |
| apps/indexer | Nhận việc, trích xuất, lập chỉ mục, thử lại |
| apps/mcp | Chuyển lời gọi MCP sang cùng nghiệp vụ với API |
| packages/knowledge | Tài liệu, phiên bản, công bố, quan hệ tri thức |
| packages/retrieval | Phân tích truy vấn, lọc quyền, xếp hạng, trích nguồn |
| packages/tools | Mỗi công cụ một thư mục có quy tắc, mẫu và kiểm thử |
| packages/access | Danh tính, vai trò và phạm vi dữ liệu |
| packages/contracts | Kiểu dữ liệu chung, hợp đồng API, mã lỗi |
| packages/adapters | Kết nối D1, R2, hàng đợi, nhà cung cấp tìm kiếm |
| infra | Cấu hình môi trường, thay đổi cấu trúc dữ liệu, khôi phục |
| tests | Kiểm thử tích hợp, hợp đồng, phân quyền, chất lượng tra cứu |
| docs | Kiến trúc, quyết định, danh mục dữ liệu, tích hợp, hướng dẫn vận hành |

Chỉ tạo thư mục khi có mã hoặc tài liệu thực. Lõi nghiệp vụ khai báo giao diện cần dùng, không nhập SDK Cloudflare, React hoặc MCP. Ứng dụng lắp các bộ kết nối vào lõi. Cấm truy cập cơ sở dữ liệu trực tiếp từ giao diện và công cụ MCP. Kiểm tra phụ thuộc vòng và ranh giới gói trong mỗi lần đề nghị hợp nhất mã.
