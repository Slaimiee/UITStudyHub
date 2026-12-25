# Phase 15 · Hoàn thiện IT004

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Phase 14](PHASE-14.md) · [Yêu cầu sản phẩm](../../PLAN.md#learning-ai)

## Kết quả cần có

Phòng thực hành SQL, chuyên đề lý thuyết, đề theo cấu trúc UIT, báo cáo năng lực

## Công việc

- [x] Lập danh mục học liệu được phép dùng trong thư mục IT004.
- [x] Hoàn thiện chuyên đề, lộ trình SQL, lab và bốn đề tham chiếu.
- [x] Đối chiếu với SSMS và nghiệm thu các kịch bản bên dưới.

## Nghiệm thu

- [x] Hoàn thành kịch bản IT004 bên dưới bằng học liệu thật và ca kiểm thử độc lập

### 24.1. IT004 là môn chuẩn đầu tiên

Dùng học liệu, bài tập và đề mẫu trong thư mục IT004 dưới `D:/Downloads/` trên máy Owner. Lập danh mục tệp và quyền sử dụng trước khi thử. Giữ nguyên bản gốc, không đưa học liệu cá nhân vào Git. Tham khảo [sổ tay IT004](https://it004-so-tay-on-tap-uit.jerome-2112.chatgpt.site/#home) và [phân tích ở mục 2](PHASE-00.md#it004). Các con số dưới đây là mốc thử từ website mẫu, cần đối chiếu tài liệu thực tế từng lớp.

- **Đầu vào và Dashboard.** Từ trang môn mở chẩn đoán 25 phút, bốn bài về sắp xếp, truy vấn phủ định, CHECK/TRIGGER và tìm khóa. Mỗi lỗi dẫn đến chuyên đề, lộ trình thay đổi sau lần làm lại.
- **Luyện SQL.** Dùng 21 bài tham chiếu để kiểm tra khả năng tổ chức theo mã và bốn nhóm gồm JOIN/lọc/sắp xếp, gom nhóm, điều kiện tồn tại và phép chia, cực trị và đồng hạng. Thử chuỗi III.17–19 trên cùng dữ liệu để phân biệt phạm vi năm, phủ định và mua đủ. Xem lược đồ, khóa và từng bảng ngay trong bài.
- **Lý thuyết.** Có mẫu giải ràng buộc toàn vẹn, bảng ảnh hưởng INSERT/UPDATE/DELETE, phân biệt CHECK và TRIGGER, bao đóng, khóa ứng viên, 2NF/3NF/BCNF, ERD và đại số quan hệ. Gắn nhãn trọng tâm, bổ sung hoặc chờ xác nhận theo nguồn. Công cụ tính bao đóng, phủ tối thiểu, chuẩn hóa và vẽ ERD là hướng mở rộng.
- **Lab.** Hỗ trợ SQL Server 2022 và SSMS. Tách hướng dẫn môi trường sạch, tệp SQL trống, schema, dữ liệu, kiểm thử và đáp án. Ban đầu thực thi trong SSMS, dán TSV kèm tiêu đề vào web. Kiểm tra tên và thứ tự cột, số dòng, giá trị, số lần lặp và thứ tự nếu đề yêu cầu. Chỉ rõ sai khác. Thử dữ liệu rỗng, NULL, đồng hạng và thao tác nhiều dòng. Chỉ gọi là chạy SQL trực tiếp khi đã có môi trường thực thi riêng.
- **Thi thử.** Kiểm tra bốn đề khác nhau gồm lý thuyết 90 phút, hỗn hợp 30 phút, thực hành 302 và đề biến thể 75 phút. Tránh thẻ trùng. Đề 302 thử phân bổ 15/15/35/10 phút và thang 3 điểm tạo bảng, 2 điểm ràng buộc, 5 điểm truy vấn. Hỗ trợ bước 0,25 điểm và tính tổng trên 10. So sánh kết quả với đáp án có nguồn, lưu được bài làm và lịch sử sai.

## Đã nghiệm thu ngày 23/12/2026

- Mã d32efff. Kiểm kê cục bộ 30 PDF và 12 tệp SQL. Theo lựa chọn Owner, gói IT004.study.json lưu riêng ngoài Git. Đã nạp 21 bài, 8 chuyên đề và 4 đề vào sổ Owner trên trình duyệt tích hợp tại Render. Tải lại vẫn có đủ 4 đề. Không gửi đè bản trực tuyến v2 đang khác phiên bản.
- Chẩn đoán 25 phút, thử hai lượt 0/4 rồi 4/4. Kiểm tra giao diện 375 px, nhập bảng sai rồi đúng, đề 302 chấm theo bước 0,25 ra 9,25/10.
- Kiểm tra độc lập 21/21 truy vấn qua sqlcmd trên SQL Server 2025 LocalDB ở mức tương thích 160. Đối chiếu III.17–19 trực tiếp trên SSMS 22 đạt. Chưa chạy trên máy chủ SQL Server 2022 nguyên bản. Web so bảng TSV, không chạy SQL.
