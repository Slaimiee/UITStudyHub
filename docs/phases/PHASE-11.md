# Phase 11 · Riêng tư và dữ liệu

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Hiện trạng và chính sách riêng tư](../../PLAN.md#personal-first) · [Yêu cầu sản phẩm](../../PLAN.md#personal-first)

## Kết quả cần có

Private, phân quyền, sao lưu và đồng bộ Supabase/R2. Khảo sát Local AI song song

## Công việc

- [ ] Xác nhận Owner và sao lưu kho hiện tại trước khi chuyển đổi.
- [ ] Chặn đăng ký và kiểm tra quyền qua cả OAuth, RLS, Worker và AI.
- [ ] Tách kho ngoại tuyến theo tài khoản. Thử mất mạng, gửi tệp, xung đột, khôi phục và dọn bộ nhớ.
- [ ] Đo chi phí, giới hạn tải và khả năng chạy AI cục bộ.

## Nghiệm thu

### Đã kiểm tra cục bộ

- Chủ sổ đã xác nhận tài khoản. Kho cũ vẫn nằm trên từng trình duyệt, chưa chuyển đổi. Khi bật Private, chủ sổ có thể xuất kho cũ kèm tệp từ trang cá nhân.
- Bản thử Private đã qua kiểm tra đăng nhập giả lập ở chiều rộng 375 px và trên máy tính. Tài khoản thiếu quyền bị chặn. Phiên đã xác minh tiếp tục đọc khi mất mạng và bị khóa khi kết nối lại nếu quyền bị thu hồi. Mở phiên mới cần có mạng.
- Đã thử phân quyền cơ sở dữ liệu, Worker, tách kho và dọn bản sao bằng dữ liệu kiểm thử. Xem [kết quả đo AI cục bộ](../architecture/LOCAL-AI.md).

### Còn phải xác nhận trên hệ thống thật

Đã sao lưu bảng sổ trong schema riêng và đối chiếu trước, sau khi áp dụng phân quyền. UITStudy có một Owner đã xác minh. Kiểm tra bằng hai định danh trong SQL cho kết quả đúng. API xác nhận đăng ký đã tắt, Google vẫn bật và khách gọi hàm kiểm tra quyền nhận HTTP 401.

Đã kiểm tra màn hình Private trên Render. Worker riêng dùng bucket riêng tư, từ chối khách đọc sổ và tệp (401), chặn nguồn khác (403) và cho phép kiểm tra trước yêu cầu từ Render (204). Bản Render dùng cố định Worker riêng, các bản khác cần cấu hình địa chỉ HTTPS.

Cloudflare xác nhận khóa riêng của Worker được mã hóa trong Production. Đã xác minh tên biến qua Wrangler và kiểm tra địa chỉ Worker trong mô-đun đồng bộ mà trình duyệt tải trực tiếp từ Render.

Còn xác thực Google của Owner, đồng bộ và khôi phục giữa hai trình duyệt. Giữ nguyên kho cũ và không dùng tài liệu cá nhân để thử xung đột.

- [ ] Khách và tài khoản khác không đọc được dữ liệu, tệp hay gọi AI. Thử đổi máy, xung đột, mất mạng, khôi phục và dọn bản sao an toàn

[Bảo mật](../architecture/SECURITY.md) · [Kho tệp](../architecture/STORAGE.md#hybrid-storage) · [Hướng dẫn kết nối](../../CLOUD.md)
