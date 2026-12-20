# Phase 9 · Phát hành Render

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

[Render](../../RENDER.md) phục vụ bản web tĩnh. Kiểm tra phiên bản trên Dashboard khi phát hành.

## Kiểm tra khi thay đổi

- [x] Kiểm tra HTTPS, CSP trên trang chủ và `Cache-Control: no-store` cho trang chủ và `sw.js`. Cả hai trả HTTP 200.
- [x] Dựng lại bản Render `a11d719` trên localhost và thử nhập bản sao lấy từ R2 trên cả bản cũ và bản có mã nguồn `0c64d3f`. Sau khi tải lại, cả hai vẫn đọc được IT004. Không quay lui production.
- [x] Ngày 20/12/2026 lúc 15 giờ 38, Render Events ghi nhận `New commit via Auto-Deploy` và `Deploy live` cho [530ea94](https://github.com/Slaimiee/UITStudyHub/commit/530ea94). Trên hồ sơ Chromium trống, trang tài khoản đã hiển thị biểu mẫu khôi phục. Trang chủ và service worker trả HTTP 200 với `no-store`.

[Commit tham chiếu](https://github.com/Slaimiee/UITStudyHub/commit/492fe3d)

### Chẩn đoán ngày 20/12/2026

Render dùng nhánh `main`, chọn On Commit, chưa thấy bộ lọc đường dẫn. Sau khi push `ca92445`, kiểm tra trên hồ sơ mới vẫn thấy bản chưa hỗ trợ khôi phục mật khẩu. GitHub của chủ repo không liệt kê Render trong Installed GitHub Apps. Đây là một nguyên nhân có thể xảy ra theo [hướng dẫn của Render](https://render.com/docs/github).

Sau khi Owner xác minh, GitHub đã liệt kê Render trong Installed GitHub Apps. Đã kiểm tra cấu hình Only select repositories, chỉ có `Slaimiee/UITStudyHub` trong danh sách. Khi kiểm tra triển khai, đối chiếu mã commit của lần push sau cài đặt với Events, rồi thử nút Quên mật khẩu trên hồ sơ sạch.
