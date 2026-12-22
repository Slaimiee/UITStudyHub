# Phase 14 · Học và luyện bằng AI

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Phase 13](PHASE-13.md) · [Yêu cầu sản phẩm](../../PLAN.md#learning-ai)

## Kết quả cần có

Trích đề, thống kê dạng, tạo câu biến thể, chấm, kiểm chứng, AI Library, điều chỉnh lộ trình

## Công việc

- [x] Tách câu gốc, biến thể và câu mới. Thống kê dạng đề theo nguồn.
- [x] Thêm nháp, gợi ý nhiều cấp, thi hỗn hợp và chấm theo tiêu chí.
- [x] Kiểm chứng đáp án, lưu nhận xét, điều chỉnh lộ trình và thử lại khi mất AI.

## Nghiệm thu

- [x] Đi từ tệp đến lượt thi mà không nhập câu hỏi thủ công. Thử đáp án sai, mâu thuẫn và thiếu nguồn. Tắt AI và làm lại bộ đã lưu với chi phí gọi AI bằng 0

[Kiến trúc AI](../architecture/AI.md#knowledge)

## Đã nghiệm thu ngày 23/12/2026

- Mã nguồn 5fb987f và ca1186a. Worker đã cập nhật mô hình lưu. 169 kiểm thử và build đạt. Không lặp lại nghiệm thu khi chuyển Phase 15.
- Trong môn, chọn Kho đề và AI, trích câu từ tệp đánh số rồi lưu vào môn. Chỉ chọn nguồn Đáp án sau khi đã xác nhận đúng đề. Tần suất đếm nguồn Đề thi có câu đọc được, nhóm theo kỳ và loại, loại trùng và không tính câu do ứng dụng tạo.
- Playwright trên bản xem thử với dữ liệu tự soạn, khôi phục câu trả lời 7 sau tải lại, nộp 2 × 3 được 0/10, làm lại ngoại tuyến với 6 được 10/10 và gỡ khỏi sổ sai. Thử ở chiều rộng 375 px. Nguồn đáp án 9 gây mâu thuẫn, câu không có căn cứ chờ đối chiếu.
- Ollama thực tạo biến thể trắc nghiệm. Mô hình từng chọn 10 cho 4 × 5 dù giải ra 20. Kiểm thử phát lại đầu ra đó qua trình duyệt đã đánh dấu mâu thuẫn, lưu đề, tải lại và mở được câu thứ hai ngoại tuyến, không thêm lượt gọi AI. Đã dừng máy chủ thử. Góp ý AI kiểm thử bằng mô phỏng, điểm đề xuất không tự thay điểm xác nhận.
- Giới hạn hiện tại gồm nhận diện câu theo số, phân loại theo từ khóa, kiểm tra phép tính đơn giản với hai số nguyên và chấm theo khóa rõ ràng. Tự luận và thực hành cần người học đối chiếu tiêu chí. Viết tay dùng bản chép lại. Sơ đồ và âm thanh đã có được lưu dưới dạng tài liệu. Xem [trợ lý tại máy](../architecture/LOCAL-AI.md).
