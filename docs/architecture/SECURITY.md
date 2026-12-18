# Quyền truy cập và rủi ro

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

[Chính sách Owner và ngân sách](../../PLAN.md#personal-first) · [Xác thực](../phases/PHASE-05.5.md) · [Kiểm thử Private](../phases/PHASE-11.md)

URL Render hiện công khai. Trước khi xác nhận Private, kiểm tra riêng cổng truy cập, RLS, Worker, quyền gọi AI và bản sao ngoại tuyến. Không đưa khóa quản trị vào web hoặc Git.

## 17. Rủi ro và biện pháp

Rủi ro|Biện pháp và phép thử bắt buộc
---|---
Xóa bộ nhớ trình duyệt|Nhắc xuất khi dữ liệu thay đổi, thử nhập trên hồ sơ mới. Khi trực tuyến sao hằng ngày và diễn tập phục hồi hằng tháng, mục tiêu mất tối đa 24 giờ và khôi phục trong 4 giờ
Lộ sổ riêng|Mặc định riêng, xác thực nhiều yếu tố cho quản trị, thu hồi phiên, [quyền từng dòng](https://supabase.com/docs/guides/database/postgres/row-level-security), kiểm thử hai tài khoản chéo cả API và tệp
Tệp độc hại và nội dung nhúng|[Kiểm soát tải lên](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), giới hạn loại, chữ ký, kích thước, cách ly và quét trước chia sẻ. Chặn HTML chủ động, không chạy mã trong ghi chú
Lộ khóa và dữ liệu cá nhân|Khóa đặc quyền chỉ ở máy chủ, xoay khóa, hạn tốc độ, không ghi nội dung vào log, cho xuất và xóa, xin phép trước khi gửi đoạn tài liệu cho AI
Tài liệu điều khiển AI|[Cô lập dữ liệu không tin cậy](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html), không cấp quyền ghi hay gọi công cụ từ tài liệu, thử đoạn đánh lừa và nguồn trái quyền
Đáp án sai hoặc đề rò rỉ|Chỉ nhận nguồn được phép, đề đã công bố, cách ly khi bị báo cáo, lưu bằng chứng quyền, duyệt sửa, không gắn nhãn chính thức cho AI
Mất tập trung và đội chi phí|Phát hành theo vòng học, tắt tính năng ít dùng, kiểm thử chạm hạn mức và khi nhà cung cấp lỗi
