# Snpops.app

Hỗ trợ các công việc vận hành.

**Giai đoạn P0 · Thiết kế v0.1 · 17/12/2026**  
Kho này mô tả kiến trúc dự kiến. Chưa có ứng dụng chạy thật. Ưu tiên công cụ kiểm tra UploadTool và chuyển đổi cú pháp. Mỗi lỗi có mã ổn định để web, SNPApp và trợ lý AI cùng tra cứu hướng dẫn.

## Đọc theo nhu cầu

- [Quyết định kiến trúc](docs/architecture.md)
- [Nền tảng đề xuất](docs/platform.md)
- [Cấu trúc đích](docs/structure.md)
- [Chuẩn tri thức và tra cứu](docs/knowledge.md)
- [Công cụ đầu tiên](docs/tools.md)
- [Hợp đồng tích hợp chỉ đọc ban đầu](docs/integration.md)
- [Quyền và ranh giới dữ liệu](docs/security.md)
- [Tiêu chuẩn nghiệm thu đề xuất](docs/quality.md)
- [Thứ tự triển khai](docs/roadmap.md)
- [20 tiêu chuẩn phát triển](docs/standards.md)
- [Bộ tình huống nghiệm thu](docs/scenarios.md)
- [Xử lý sự cố và phục hồi](docs/operations.md)
- [Quy trình đóng góp](CONTRIBUTING.md) và [hướng dẫn trợ lý lập trình](AGENTS.md)

## Bắt đầu công việc đầu tiên

Chọn một mẫu UploadTool đã loại dữ liệu nhạy cảm. Người phụ trách nghiệp vụ xác nhận định dạng, quy tắc và kết quả mong đợi trước khi lập trình. Chỉ dùng dữ liệu giả trong Git. Đọc [ranh giới dữ liệu](docs/security.md) trước khi đề xuất tích hợp nội bộ.
