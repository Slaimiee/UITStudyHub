# Phase 9 · Phát hành Render

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

[Render](../../RENDER.md) phục vụ bản web tĩnh. Kiểm tra phiên bản trên Dashboard khi phát hành.

## Kiểm tra khi thay đổi

- [x] Kiểm tra HTTPS, CSP trên trang chủ và `Cache-Control: no-store` cho trang chủ và `sw.js`. Cả hai trả HTTP 200.
- [x] Dựng lại bản Render `a11d719` trên localhost và thử nhập bản sao lấy từ R2 trên cả bản cũ và bản có mã nguồn `0c64d3f`. Sau khi tải lại, cả hai vẫn đọc được IT004. Không quay lui production.
- [ ] Xác nhận Render nhận commit mới. Ngày 20/12/2026, Events vẫn hiển thị `a11d719` và Quên mật khẩu vẫn báo chưa hỗ trợ sau khi GitHub đã nhận `34b91a5`. Kiểm tra lại sau triển khai. Deploy thủ công không chứng minh Auto-Deploy hoạt động.

[Commit tham chiếu](https://github.com/Slaimiee/UITStudyHub/commit/492fe3d)
