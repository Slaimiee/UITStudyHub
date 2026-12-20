# Phase 5 · Luyện và đo

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Thi trắc nghiệm, ôn cách quãng, sổ sai và báo cáo.

## Kiểm tra khi thay đổi

- [x] Đối chiếu điểm với khóa mẫu và kiểm tra hết giờ sau khi tải lại.

`mock.test.ts` đã kiểm tra khôi phục bài đang làm, khóa chính thức, nộp sớm, mốc hết giờ và từ chối đáp án trễ.

[Commit tham chiếu](https://github.com/Slaimiee/UITStudyHub/commit/eecf658)

### Phase 5 · Luyện và đo trên thiết bị (0.5.0)

Đã triển khai DASH-004, DRILL-003 đến 007, LEARN-001 đến 003 và STAT-001 đến 003. Thêm STAT-005 theo đề đã chốt. Mỗi lượt gắn với bản đề cố định. Câu chưa có khóa chính thức kèm nguồn không dùng chấm tự động. Điểm thang 10 bằng 10 × số câu đúng / tổng số câu. Tách lịch sử thi và tự đánh giá. Lịch ôn dùng khoảng cố định, có thể điều chỉnh sau thử nghiệm với sinh viên.

Kiểm tra ngày 17/12/2026 gồm build, 27 kiểm thử tự động, chuyển dữ liệu v4, khôi phục .uitpack, đồng hồ giả lập và khóa mẫu. Playwright kiểm tra tạm dừng qua tải lại, nộp tay 0/1, tự nộp 1/1, đối chiếu 1/2 theo chương, tạo thẻ từ đoạn chọn và báo cáo ở 360, 768, 1440 px. Kiểm tra mở ngoại tuyến ba màn hình mới sau lần tải đầu. Chưa thử trên thiết bị vật lý. Các mục Tùy khác vẫn trong danh sách đề xuất. Chưa bật cloud hoặc AI.
