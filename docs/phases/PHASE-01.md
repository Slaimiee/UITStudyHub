# UITStudyHub · Mẫu thiết kế đầu tiên

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

17/12/2026 · Giai đoạn 1 đang diễn ra · Chờ đánh giá mẫu trước khi lập trình.

Mục tiêu là kiểm tra xem người học có thể trở về đúng bài, tự kiểm tra và luyện lại câu quên mà không cần tìm qua nhiều cấp hay không. Dùng hai bài tự soạn từ chủ đề đã khảo sát trong [báo cáo học liệu](PHASE-00.5.md). Phạm vi sản phẩm theo [kế hoạch chính](PHASE-00.md#mvp).

## Xem và thử

Mở tệp UITStudyHub.html cục bộ để thao tác. Bản mẫu không cần cài đặt hay kết nối mạng. ScreenBench có năm khung tĩnh trong dự án UITStudyHub để so sánh và ghi chú. Tệp mẫu và các khung hình được giữ ngoài Git theo quy ước bản nháp riêng.

1. **Từ bài học đến sổ sai**. Hôm nay có một câu IT007 cần ôn. Chọn Học tiếp → WHERE và HAVING → Tự kiểm tra → Xem đáp án → Chưa nhớ. Kiểm tra sổ sai có thêm đúng một câu IT004.
2. **Từ sổ sai đến khi ôn xong**. Chọn Luyện lại ở IT004 → Xem đáp án → Đã nhớ. Quay về sổ sai, thử tiếp IT007 và đánh dấu đã nhớ. Hôm nay phải báo đã ôn xong.
3. **So trang đọc**. Mở cùng bài, đổi giữa kiểu A và B. Đọc đoạn giải thích rồi tìm câu lệnh lọc nhóm. Kiểu B mô phỏng giấy màu ấm. Đổi lại A để thử giao diện tối. Trên màn hình hẹp, nút tự chấm xếp dọc theo hướng F.
4. **Kiểm tra tình huống ít gặp**. Trong menu góc trên phải chọn Xem trạng thái đặc biệt. Năm mẫu thông báo mô tả sổ trống, bài lưu trữ, lỗi lưu nháp, lỗi nhập tệp và ôn xong. Đây là nội dung minh họa. Menu cũng cho đặt lại dữ liệu mẫu.

## Quy tắc thiết kế

Thành phần | Quy ước | Lý do
---|---|---
Màu | Sáng dùng nền #F6F7FA, chữ #192334, nhấn #2455BC. Tối dùng #141922, #E5EBF4, #92B6FF | Giữ trang đọc phẳng và dùng màu nhấn cho hành động chính
Chữ | Be Vietnam Pro nếu máy có, dự phòng Segoe UI và sans-serif. Tiêu đề 26–36 px, bài 16–17 px, giãn dòng 1,8. Mã dùng chữ đơn cách | Phân biệt truy vấn với lời giải, giữ dấu tiếng Việt
Bố cục | Thanh bên 232 px khi rộng trên 1060 px, thanh dưới ở màn hình nhỏ hơn. Dưới hoặc bằng 740 px dùng một cột | Đưa Học tiếp lên đầu, giữ chỗ cho bài dài
Khoảng cách | Đệm màn hình nhỏ 16 px, khoảng giữa khối 18 px, nút bo 10 px, thẻ bo 16 px | Gom nhóm theo nhiệm vụ
Tương tác | Vùng nhấn cao ít nhất 44 px, viền tiêu điểm 3 px, chuyển trạng thái 140 ms, tắt chuyển động theo hệ thống | Hỗ trợ phím và chạm
Lưu bài tương lai | Đang lưu → Đã lưu trên máy hoặc Chưa lưu được. Giữ nội dung, cho sao chép và thử lại | Không báo thành công trước khi ghi xong

## Kiểm tra bản mẫu ngày 17/12/2026

Đã nạp trực tiếp nội dung tệp HTML vào Playwright vì máy chủ thử cục bộ không phản hồi. Với chiều rộng 360, 390, 768 và 1280 px, đã đổi kiểu đọc, mở đáp án, thêm câu vào sổ sai, thử lại cả hai môn và xác nhận hàng đợi trống. Không ghi nhận lỗi console hay tràn ngang trong các bước đó. Đã thử Enter để mở đáp án, Esc đóng hộp thoại và kiểm tra tiêu điểm quay lại nút mở. Đã chỉnh hình minh họa để không sát chữ trên màn hình nhỏ.

Đây là kiểm tra trên trình duyệt mô phỏng kích thước màn hình. Chưa xác minh trên điện thoại thật, với trình đọc màn hình hoặc toàn bộ tiêu chí WCAG. Năm khung ScreenBench dùng để xem bố cục, kiểm thử tương tác áp dụng cho tệp HTML riêng.

## Phạm vi phản hồi

Ưu tiên quan sát người học tìm bài nào trước, có nhầm Chưa nhớ với bỏ qua hay không và có nhận ra câu đã rời sổ sai không. Ghi lại số lần đi nhầm và kiểu đọc dễ theo dõi hơn. Chưa có kết quả thử với sinh viên. Chưa xây trình soạn thảo, nhập tệp, lưu bền, xác thực hay tích hợp video. Tải lại trang sẽ đặt lại phiên.
