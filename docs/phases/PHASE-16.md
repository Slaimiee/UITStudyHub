# Phase 16 · Tái sử dụng

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Phase 15](PHASE-15.md) · [Yêu cầu sản phẩm](../../PLAN.md#course-workspace)

## Kết quả cần có

Tách mẫu và công cụ từng môn, triển khai lần lượt IT001, IT002, IT003, IT007 rồi các môn tiếp theo

## Công việc

- [x] Tách cấu hình môn, dữ liệu mẫu và công cụ khỏi luồng học chung.
- [x] Áp dụng lần lượt cho IT001, IT002, IT003 và IT007.
- [x] Kiểm tra chuyển mẫu, giữ lịch sử và cách ly dữ liệu giữa các môn.

## Nghiệm thu

- [x] Tạo môn từ mẫu mà không sửa luồng chung. Thay công cụ, giữ bài làm cũ và kiểm tra dữ liệu không lẫn môn

### 24.2. Môi trường theo môn

| Mẫu môn | Công cụ dự kiến |
|---|---|
| IT001 | C/C++, tệp khởi đầu, biên dịch, so đầu vào/đầu ra, mô phỏng vòng lặp |
| IT002 | C++, UML, lớp, kế thừa, đa hình và kiểm thử phương thức |
| IT003 | Trực quan hóa thuật toán, cây, đồ thị, độ phức tạp và bộ dữ liệu thử |
| IT004 | T-SQL, SQL Server 2022, SSMS, ERD, phụ thuộc hàm và so bảng |
| IT005 và IT006 | Mạng, IPv4, subnet, giao thức hoặc hệ cơ số, thanh ghi và biểu diễn dữ liệu tùy môn |
| IT007 | Video, lập lịch CPU, biểu đồ Gantt, quản lý bộ nhớ và deadlock |
| Lập trình trực quan | C#, WPF, XAML, dự án mẫu và hướng dẫn chạy bằng công cụ Windows |
| Môn khác | Toán có LaTeX và đồ thị, ngoại ngữ có từ vựng và luyện nghe, lý thuyết có bảng so sánh và tự luận, mẫu tùy chỉnh |

Mỗi công cụ phải ghi rõ chạy trên web, mô phỏng hay cần phần mềm ngoài. Giữ quy trình tải tài nguyên, nhập kết quả, nhận phản hồi và lưu bài ngay cả khi chưa tích hợp môi trường chạy trực tiếp.

## Đã nghiệm thu · 14e7231

- Mẫu, chương và lựa chọn công cụ nằm trong `src/subjects.ts`. Tạo môn từ mẫu, đổi công cụ trong Sửa môn và quay lại để tiếp tục. Bản nháp và lịch sử theo từng lớp, công cụ và bài.
- IT001 và IT002 có bài C/C++, IT003 có sắp xếp, cây và đồ thị, IT007 có ba liên kết video, lập lịch, bộ nhớ và deadlock. Các mẫu bổ sung theo bảng trên. So đầu ra dùng dữ liệu mẫu cố định. Bài mở tự đánh giá theo tiêu chí.
- 214 kiểm thử đạt, build thành công. Kiểm thử hai lớp cùng mã và khôi phục lịch sử qua bản sao. Playwright trên bản xem trước tạo IT001, kiểm tra kết quả, tải lại và đổi qua 11 công cụ ở 1280 và 375 px. Không thấy lỗi console hoặc tràn ngang ở 375 px. Worker đồng bộ đã cập nhật định dạng (143d90a9).
- Biên dịch ngoài web bằng MSVC và .NET 10. Đã kiểm tra đầu ra C/C++ mẫu, WPF mới kiểm tra biên dịch. Đồ thị hỗ trợ hàm bậc hai với hệ số nguyên từ −99 tới 99. Luyện nghe cần giọng đọc tiếng Anh trên thiết bị. Chưa thử điện thoại thật.
