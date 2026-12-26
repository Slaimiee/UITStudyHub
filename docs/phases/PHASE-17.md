# Phase 17 · Nền tảng Desktop

[Phạm vi](../../PLAN.md#desktop) · [Trạng thái](../../ROADMAP.md)

## Dựng trên Windows

Cần Node và npm, Rust stable cho Windows MSVC, bộ công cụ C++ của Visual Studio, Windows SDK và WebView2. Từ thư mục gốc chạy `npm ci` rồi `npm run desktop:build`. Mở `src-tauri/target/debug/uitstudyhub.exe`. Đây là bản phát triển. Bộ cài và tự cập nhật thuộc Phase 25.

`npm run desktop:ui` dựng giao diện vào `dist-desktop`. Tauri nhúng tài nguyên vào ứng dụng. Lệnh `npm run build` của Render tiếp tục xuất `dist`. Giữ riêng kho của WebView2 và trình duyệt. Chưa chuyển dữ liệu Owner. Trước khi thử với dữ liệu cá nhân cần hoàn tất bước chuyển kho Phase 18.

## Cổng nghiệm thu

- [x] Rust 1.101 MSVC, Tauri 2.13.1. Biên dịch với Cargo.lock và mở ứng dụng Windows qua WebView2 ngày 26/12/2026.
- [x] Dùng hồ sơ thử riêng, thêm hai môn mẫu, đóng và khởi động lại. Cả hai môn vẫn có 3 bài mỗi môn và lịch ôn có 10 mục. Không yêu cầu đăng nhập.
- [x] 214 kiểm thử đạt. Playwright kiểm tra giao diện ở 1440, 768 và 375 px. Bản web riêng tư giữ đăng nhập và service worker. Bản Desktop không đăng ký service worker, không nhúng cấu hình cloud thử. Bài nháp IT007 còn sau tải lại.
