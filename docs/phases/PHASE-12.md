# Phase 12 · Không gian môn

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Phase 11](PHASE-11.md) · [Yêu cầu sản phẩm](../../PLAN.md#course-workspace)

## Kết quả cần có

Hai cấp điều hướng, mẫu môn, Dashboard, thông tin học phần, chẩn đoán ban đầu

## Công việc

- [x] Tạo mẫu môn tùy chỉnh và điều hướng hai cấp.
- [x] Dựng Dashboard, thông tin học phần, phạm vi thi và liên kết sâu.
- [x] Tách chẩn đoán, tiến độ, tìm kiếm và gợi ý học theo môn và kỳ.

## Nghiệm thu

- [x] Tạo IT004 và một môn đối chứng. Cùng mã câu nhưng tìm kiếm, tiến độ, nguồn và kết quả chẩn đoán tách biệt

### Đã nghiệm thu · 22/12/2026

- Hai commit 64d341b và 6241477. Build thành công, 144 kiểm thử đạt. Worker đã cập nhật bộ đọc dữ liệu học phần.
- Kiểm thử tách hai lớp IT004 khác kỳ với cùng mã câu SQL-01, nguồn khác nhau, tiến độ và lịch sử riêng. Chẩn đoán không tính câu bỏ trống là sai. Câu tự luận dùng tự đối chiếu trước khi lưu.
- Playwright trên bản build cục bộ đã tạo mẫu IT004 bốn chương, lưu thông tin và tải lại. Đã kiểm tra nháp chẩn đoán, lưu kết quả, chuyển sang IT007, tìm kiếm trong môn và mở lại liên kết bài học. IT004 hiện 1/3 bài đã đọc, IT007 vẫn 0/3. Tám màn hình ở 375 px không tràn ngang, không ghi nhận lỗi console.
- Không nhập học liệu cá nhân lên cloud để kiểm tra giao diện. Kết quả trên dùng dữ liệu mẫu.
