# Hợp đồng tích hợp chỉ đọc ban đầu
| HTTP | MCP | Chức năng |
|---|---|---|
| POST /api/v1/search | search_knowledge | Tìm đoạn nguồn theo câu hỏi, hệ thống, phân hệ, phiên bản |
| GET /api/v1/systems/{systemId}/errors/{code} | lookup_error | Tra mã lỗi, bước xác minh và hướng dẫn |
| GET /api/v1/versions/{versionId}/sections/{sectionId} | get_section | Đọc đúng đoạn đã trích dẫn |

Đầu vào tìm kiếm có query, systemId, moduleId, productVersion, limit và cursor để lấy trang tiếp. Giới hạn mặc định 10, tối đa 50. Danh tính lấy từ phiên xác thực, không tin vai trò do bên gọi gửi trong nội dung.

Đầu ra có requestId để truy vết, status, items, nextCursor. Mỗi kết quả có systemId, title, excerpt, documentId, versionId, sectionId, locator, sourceUrl và effectiveFrom. Đường dẫn nguồn qua kiểm tra quyền. Trạng thái nghiệp vụ gồm ok, no_evidence, needs_context và conflicting_sources. Tách lỗi kỹ thuật gồm 400, 401, 403, 404, 429 và 503. Không tiết lộ sự tồn tại của tài liệu bị ẩn. Trả lỗi theo RFC 9457, không trả chi tiết máy chủ.

Đặc tả OpenAPI và lược đồ công cụ MCP cùng dùng hợp đồng chung. Kiểm thử tương thích trước khi hợp nhất. Thay đổi phá vỡ tương thích phải có phiên bản mới và kế hoạch chuyển đổi. MCP từ xa dùng Streamable HTTP và OAuth theo đặc tả áp dụng. Xác minh bên cấp, đích nhận, hạn dùng và phạm vi quyền. Không chuyển nguyên mã truy cập sang hệ thống khác.
