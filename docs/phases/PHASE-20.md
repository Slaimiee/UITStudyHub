# Phase 20 · Tiện ích theo kho

Mở Tiện ích ở Hôm nay, trang môn hoặc Dữ liệu. Để tạo gói mới, vào Nhập và soạn gói, chỉnh mẫu và kiểm tra bản xem trước. Hợp đồng trong src/extensions/sdk.ts quy định manifest, view, quyền, cấu hình và giới hạn. Gói nhập là dữ liệu khai báo. Chỉ mã hiển thị được biên dịch sẵn trong ứng dụng mới chạy. Gói không được chạy JavaScript tùy ý, truy cập khóa, cơ sở dữ liệu hay mạng trực tiếp.

Duyệt từng quyền trước khi cài. Nếu gặp lỗi, bật chế độ an toàn, tắt gói hoặc quay về phiên bản trước. Lưu trữ cục bộ theo kho và tài khoản, không dùng làm nơi chứa bí mật. Kiểm tra bằng vitest run src/extensions/sdk.test.tsx. Các ca kiểm tra gồm dữ liệu sai, xung đột, cô lập quyền, khôi phục và hiển thị văn bản không thực thi.

28/12/2026 · Trên Desktop QA 19, mẫu IT007 Lập lịch CPU bị chặn cài khi thiếu quyền tài liệu. Sau khi duyệt đủ, bật chế độ an toàn làm ẩn tiện ích. Mở lại trình quản lý vẫn thấy chế độ này. Khi thoát chế độ an toàn, tiện ích hiện lại ở thanh bên và Hôm nay.

0.25.7 · tests/extension-acceptance.test.ts kiểm tra quyền riêng từng kho, gỡ, khôi phục và cài lại. Cả 31 ca SDK và trao đổi đều đạt.
