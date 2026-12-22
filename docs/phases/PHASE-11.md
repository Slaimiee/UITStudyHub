# Phase 11 · Riêng tư và dữ liệu

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Hiện trạng và chính sách riêng tư](../../PLAN.md#personal-first) · [Yêu cầu sản phẩm](../../PLAN.md#personal-first)

## Kết quả cần có

Private, phân quyền, sao lưu và đồng bộ Supabase/R2. Khảo sát Local AI song song

## Công việc

- [x] Xác nhận Owner, sao lưu phía máy chủ và giữ nguyên kho trình duyệt cũ theo yêu cầu. Chưa chuyển kho cũ.
- [x] Chặn đăng ký và kiểm tra quyền qua cả OAuth, RLS, Worker và AI.
- [x] Tách kho ngoại tuyến theo tài khoản. Thử mất mạng, gửi tệp, xung đột, khôi phục và dọn bộ nhớ.
- [x] Đo chi phí, giới hạn tải và khả năng chạy AI cục bộ.

## Nghiệm thu

### Đã kiểm tra cục bộ

- Worker nhận luồng 64 MiB với kích thước đã biết, đạt đúng 256 MiB khi cộng với 192 MiB đã có trong kho giả lập. Gửi lại cùng tệp thành công, thêm 1 byte mới trả về 413. Đây là giới hạn do ứng dụng đặt, chưa đo tốc độ đường truyền R2. Không phát sinh lượt ghi R2 từ phép thử này.

- Chủ sổ đã xác nhận tài khoản. Kho cũ vẫn nằm trên từng trình duyệt, chưa chuyển đổi. Khi bật Private, chủ sổ có thể xuất kho cũ kèm tệp từ trang cá nhân.
- Bản thử Private đã qua kiểm tra đăng nhập giả lập ở chiều rộng 375 px và trên máy tính. Tài khoản thiếu quyền bị chặn. Phiên đã xác minh tiếp tục đọc khi mất mạng và bị khóa khi kết nối lại nếu quyền bị thu hồi. Mở phiên mới cần có mạng.
- Đã thử phân quyền cơ sở dữ liệu, Worker, tách kho và dọn bản sao bằng dữ liệu kiểm thử. Xem [kết quả đo AI cục bộ](../architecture/LOCAL-AI.md).

### Đã nghiệm thu trên hệ thống thật · 22/12/2026

Đã sao lưu bảng sổ trong schema riêng và đối chiếu trước, sau khi áp dụng phân quyền. UITStudy có một Owner đã xác minh. Kiểm tra bằng hai định danh trong SQL cho kết quả đúng. API xác nhận đăng ký đã tắt, Google vẫn bật và khách gọi hàm kiểm tra quyền nhận HTTP 401.

Đã kiểm tra màn hình Private trên Render. Worker riêng dùng bucket riêng tư, từ chối khách đọc sổ và tệp (401), chặn nguồn khác (403) và cho phép kiểm tra trước yêu cầu từ Render (204). Bản Render dùng cố định Worker riêng, các bản khác cần cấu hình địa chỉ HTTPS.

Cloudflare xác nhận khóa riêng của Worker được mã hóa trong Production. Đã xác minh tên biến qua Wrangler và kiểm tra địa chỉ Worker trong mô-đun đồng bộ mà trình duyệt tải trực tiếp từ Render.

Đã xác minh phiên Owner liên kết Google trên Render và khôi phục phiên sau khi tải lại. Hai kho ban đầu trống. Gói thử QA11 gồm một môn và một PDF 612 byte được gửi lên phiên bản v1. Dọn bản ngoại tuyến đưa kho máy về 0 môn, 0 tệp và giữ nguyên v1. Tải về khôi phục đủ một môn, một tệp và mở được trang 1 của PDF.

Đã bổ sung khóa gửi sổ trống lên bản có dữ liệu và xóa mốc đồng bộ khi dọn kho. Đã kiểm tra lại trên Render. Sau khi dọn, chỉ Tải về khả dụng. Chrome độc lập khôi phục v1 và đọc được trang 1 của PDF 612 byte. Khi trình duyệt Codex gửi v2, Chrome đang giữ v1 bị chặn trước khi ghi. Kiểm tra lại hiện v2, nút Gửi lên bị khóa và bản máy còn nguyên. QA11 v2 là bộ thử tổng hợp, không chứa tài liệu cá nhân.

- [x] Khách và tài khoản khác không đọc được dữ liệu, tệp hay gọi AI. Thử đổi máy, xung đột, mất mạng, khôi phục và dọn bản sao an toàn

[Bảo mật](../architecture/SECURITY.md) · [Kho tệp](../architecture/STORAGE.md#hybrid-storage) · [Hướng dẫn kết nối](../../CLOUD.md)


Bản kiểm tra c4bad41 đạt 133 kiểm thử và build. PWA thử cục bộ nhận biết cả trường hợp không có bản mới và nâng cấp khi có bản chờ. Chưa mở API AI. Tra cứu nội bộ nằm sau màn hình Owner. Thử AI cục bộ có chi phí API ngoài 0 USD, chưa có đối soát hóa đơn hạ tầng. Không dùng khóa QA cho Production.
