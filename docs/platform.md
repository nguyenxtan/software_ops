# Nền tảng đề xuất
- TypeScript strict, pnpm workspaces quản lý nhiều gói trong một kho. React và Vite cho web. Hono trên Workers cho API. Zod kiểm tra dữ liệu đầu vào và tạo hợp đồng OpenAPI để ứng dụng khác tích hợp.
- D1 cho dữ liệu có cấu trúc và FTS5 tìm toàn văn. R2 riêng tư cho tệp nguồn được phép lưu. Queues xử lý nhập tài liệu nền. Chỉ bổ sung Vectorize để tìm theo nghĩa nếu thử nghiệm chứng minh cải thiện. Chưa cần cơ sở dữ liệu đồ thị riêng.
- Vitest kiểm thử logic, Playwright kiểm thử thao tác trình duyệt, GitHub Actions kiểm tra thay đổi, Wrangler quản lý triển khai. Khóa phiên bản công cụ và thư viện.
- snpops.app cho web, /api/v1 cho ứng dụng, /mcp cho trợ lý. Tách môi trường phát triển, thử nghiệm và thật, mỗi nơi có dữ liệu, khóa và quyền riêng.

## Tài liệu kỹ thuật tham chiếu
- https://developers.cloudflare.com/d1/sql-api/sql-statements/
- https://developers.cloudflare.com/workers/local-development/bindings-per-env/
- https://modelcontextprotocol.io/specification/latest/basic/authorization
- https://modelcontextprotocol.io/specification/latest/basic/transports
