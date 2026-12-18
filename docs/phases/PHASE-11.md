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

- [ ] Khách và tài khoản khác không đọc được dữ liệu, tệp hay gọi AI. Thử đổi máy, xung đột, mất mạng, khôi phục và dọn bản sao an toàn

[Bảo mật](../architecture/SECURITY.md) · [Kho tệp](../architecture/STORAGE.md#hybrid-storage) · [Hướng dẫn kết nối](../../CLOUD.md)
