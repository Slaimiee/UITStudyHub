# Phase 16 · Tái sử dụng

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Phase 15](PHASE-15.md) · [Yêu cầu sản phẩm](../../PLAN.md#course-workspace)

## Kết quả cần có

Tách mẫu và công cụ từng môn, triển khai lần lượt IT001, IT002, IT003, IT007 rồi các môn tiếp theo

## Công việc

- [ ] Tách cấu hình môn, dữ liệu mẫu và công cụ khỏi luồng học chung.
- [ ] Áp dụng lần lượt cho IT001, IT002, IT003 và IT007.
- [ ] Kiểm tra chuyển mẫu, giữ lịch sử và cách ly dữ liệu giữa các môn.

## Nghiệm thu

- [ ] Tạo môn từ mẫu mà không sửa luồng chung. Thay công cụ, giữ bài làm cũ và kiểm tra dữ liệu không lẫn môn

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
