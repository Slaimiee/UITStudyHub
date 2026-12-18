# Học liệu thử nghiệm UITStudyHub · 17/12/2026

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Đã chọn 10 mẫu từ 8 môn tại máy. Bảng là danh mục tham chiếu để tìm lại bản gốc theo môn và tên rút gọn. Chỉ kiểm tra trích đoạn và khả năng đọc, chưa duyệt tính chính xác của toàn bộ bài. Không đưa bản gốc, thông tin người nộp hay đường dẫn cá nhân vào Git.

## Mẫu và cách chuyển thành bài học

Mã | Nguồn | Quan sát | Đề xuất cho sổ tay
---|---|---|---
01 · IT001 | PDF chương 3.1 bản 2024 | Cấu trúc chương trình, từ khóa, kiểu dữ liệu C++ | Khái niệm → đoạn mã → tự dự đoán kết quả
02 · IT002 | PDF Ôn tập OOP | Lớp, đối tượng, kế thừa, đa hình | Bảng phân biệt và câu tự giải thích
03 · IT003 | PDF 01-1 chương 1 Phân tích thuật toán | Công cụ chỉ trả dấu phân trang cho 25 trang | Giữ trang gốc, thử nhận dạng một trang và kiểm tra công thức trước khi lập chỉ mục
04 · IT004 | PDF thực hành tuần 1 | Bài tập có lược đồ quản lý trung tâm thể thao và bảng thuộc tính | Ghim lược đồ bên câu hỏi, tách bài làm khỏi đề, không chạy SQL nhập vào
05 · IT005 | PDF chương 1 | Trích được chữ nhưng một số từ bị ngắt giữa ký tự | Tìm trên bản chuẩn hóa khoảng trắng, luôn mở lại đúng trang
06 · IT005 | PDF Lab 4 RJ45 | Hai tên tệp có cùng SHA-256 | Hiện một tài liệu và hai vị trí nguồn, không tự xóa bản nào
07 · IT007 | DOCX Ôn GK OS | Tổng quan vai trò hệ điều hành giữa ứng dụng, người dùng và phần cứng | Mỗi khái niệm có câu tự hỏi và liên kết đến đoạn video khi xác minh được
08 · IT007 | PDF Lab 1 v2023 | Hướng dẫn Ubuntu và lệnh shell | Mục tiêu → bước thực hành → kết quả quan sát → tự kiểm. Báo cáo cá nhân nằm riêng
09 · IT008 | PDF 01-LTTQ-02 Tổng quan Windows | GUI, đa nhiệm, kiến trúc hướng sự kiện | Sơ đồ sự kiện → xử lý → thay đổi giao diện. Chỉ chọn tài liệu, bỏ qua thư mục đầu ra biên dịch
10 · IT012 | PPTX Chapter1 | Slide 2–3 có đề cương, học liệu và cấu trúc lý thuyết, thực hành | Mục lục theo số slide, tách thông tin khóa học khỏi khái niệm cần nhớ

## IT007 · Học từ video

Ngày 17/12/2026, đã mở ba video do người học cung cấp trên kênh Trường Đại học Công nghệ Thông tin - UIT. Cả ba đều không công khai. Giữ URL ngoài Git. Đã kiểm tra tiêu đề, thời lượng và đọc từng đoạn bản chép lời tiếng Việt, chưa xem trọn bài. Mốc dưới đây là điểm nghe lại, không phải ranh giới chương chính thức.

Mẫu | Bài giảng | Mốc nghe lại | Câu tự kiểm và gợi ý do người biên soạn đề xuất
---|---|---|---
V01 | 1.1 Tổng quan về hệ điều hành · 11:05 | 07:43 quản lý tài nguyên, 09:18 tương tác giữa chương trình và phần cứng | Vì sao hai ứng dụng có thể dùng chung một máy? Hệ điều hành phân bổ tài nguyên và điều phối hoạt động của các chương trình.
V02 | 2.1.1 Quản lý tiến trình · 11:49 | 07:49 tệp thực thi, 09:23 tài nguyên ứng dụng, 10:32 tệp và thiết bị vào ra | Tệp chương trình khác tiến trình thế nào? Tệp chứa mã lưu trên đĩa. Tiến trình là một lần thực thi có trạng thái và tài nguyên riêng.
V03 | 3.4.1 Định thời tiến trình, phần 1/3 · 06:32 | 01:06 cảm giác chạy đồng thời, 05:07 hàng đợi sẵn sàng, 05:24 chờ vào ra | A đang chờ đọc đĩa, B chỉ thiếu CPU. Tiến trình nào có thể được chọn ngay? B ở trạng thái Ready. A ở trạng thái Waiting cho đến khi thao tác vào ra hoàn tất.

**Đối chiếu mẫu 07.** Gắn V01 vào tổng quan, V02 vào phần tiến trình. Chưa tìm thấy nguyên văn “định thời”, “Ready” hoặc “Waiting” khi dò văn bản DOCX, nên để V03 làm bài bổ sung chờ đối chiếu thủ công. Không kết luận tài liệu thiếu kiến thức này chỉ từ tìm kiếm chữ.

**Thử nghiệm đọc phụ đề.** Ở 06:12 của V03, bản chép lời ghi “PCP” khi mô tả khối lưu thông tin tiến trình. Cần đối chiếu slide hoặc âm thanh trước khi chuẩn hóa thành PCB. Với DOC-012, đánh dấu thuật ngữ nghi ngờ và yêu cầu duyệt trước khi sinh thẻ. Thử liên kết theo giây của DOC-011 trước, chưa có căn cứ kết luận ứng dụng tự lấy được phụ đề qua API.

Ví dụ bài đầu từ mẫu 07. Câu hỏi “Khi một ứng dụng cần đọc tệp, hệ điều hành đóng vai trò gì?” Gợi ý tự chấm do người biên soạn đề xuất “Ứng dụng yêu cầu dịch vụ của hệ điều hành. Hệ điều hành kiểm tra quyền và phối hợp việc truy cập thiết bị lưu trữ.” Liên hệ mẫu 08 bằng cách ghi lại kết quả khi xem danh sách tệp trong Ubuntu. Chưa gán mốc video cho bài này.

Khi có playlist, thử một video trước. Kiểm tra khả năng mở, tiêu đề, thứ tự và phụ đề. Nếu đọc được nội dung, đối chiếu thuật ngữ và mốc thời gian với bài giảng trước khi ghi chú. Nếu chỉ mở được liên kết, giữ trạng thái chưa kiểm chứng và cho nhập mốc thủ công. Không suy nội dung từ tiêu đề. Không cần tải lại video lên kho học liệu.

## Thay đổi đề xuất cho danh mục Phase 0

- Ưu tiên DOC-004 khi nhập theo thư mục. Kiểm tra bằng mẫu 06. Hai tệp trùng phải giữ nguyên trên đĩa.
- Thử DOC-006 sớm trên mẫu 03, chỉ xử lý trang thiếu chữ. Kiểm tra lại ký hiệu toán và tiếng Việt. Không đánh dấu đã tìm kiếm được khi chỉ có ký tự trắng.
- Mở rộng DOC-003 thành dẫn nguồn theo trang PDF, slide, đề mục hoặc đoạn video. Mỗi nguồn có loại, tên, vị trí, quyền sử dụng và trạng thái xác minh. Một bài có thể nối nhiều nguồn. Vị trí xem gần nhất thuộc từng người.
- DOC-011 · Lưu liên kết video và mốc bắt đầu, kết thúc · Nên có ở giai đoạn 4 · Độ khó thấp với liên kết thủ công. Kiểm tra mở đúng giây, xử lý video riêng tư và giữ ghi chú khi nguồn biến mất.
- DOC-012 · Đối chiếu ghi chú với phụ đề có thời gian · Tùy chọn giai đoạn 6 · Phụ thuộc DOC-011 và quyền truy cập nội dung. Không tự xuất bản bản chép lời.

Giữ nguyên MVP 12 mã. Khi thử DOC-011, mở V03 ở giây 307, kiểm tra chuyển đến đoạn hàng đợi sẵn sàng và lưu vị trí xem riêng với mốc ghi chú. Nếu không nhúng được, cho mở trên YouTube.
