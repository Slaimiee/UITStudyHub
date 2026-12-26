# Phase 18 · Study Vault

[Phạm vi](../../PLAN.md#desktop) · [Lộ trình](../../ROADMAP.md)

## Chuyển kho an toàn

1. Trong Desktop vào **Dữ liệu → Chọn thư mục kho**. Chọn thư mục trống cho kho mới hoặc thư mục chứa `study.db` để mở kho đã có. Khi đổi thư mục, ứng dụng tải lại và giữ nguyên thư mục cũ.
2. Nếu đã dùng bản Desktop 17, chọn **Xem kho Desktop cũ** để kiểm tra số lượng trước khi nhập. Nếu chuyển từ web, xuất toàn bộ kèm tệp ở đúng trình duyệt, chọn `.uitpack` trong Desktop. Thao tác xác nhận thay toàn bộ kho đích. Nên chọn thư mục trống trước khi chuyển.
3. So số môn, bài, thẻ, mở thử tệp và tìm bài trong kho. Chỉ sau khi đối chiếu mới cân nhắc dọn bản cũ. Bản sao hiện chưa mã hóa, cần giữ riêng tư.
4. Khi chuyển máy, đóng ứng dụng trước khi sao chép **toàn bộ thư mục**, gồm cả Objects, Workspace và Backups. Có thể dùng `.uitpack` để chuyển nội dung đang học. Lịch sử phiên bản nội bộ nằm trong thư mục kho.

## Cấu trúc

- SQLite lưu sổ, phiên bản và chỉ mục FTS5. Mỗi lần lưu đối chiếu phiên bản để tránh ghi đè phiên khác. Mở kho sẽ kiểm tra tính toàn vẹn tệp.
- Objects lưu tệp một lần theo SHA-256. Workspace có thư mục từng học phần, bản Markdown và JSON để tra cứu. Sửa nội dung qua ứng dụng. Nếu phát hiện bản xuất đã được sửa thủ công, lưu riêng phần sửa để tránh ghi đè.
- Backups luân phiên năm bản dữ liệu trước. Cần giữ cả Objects để khôi phục tệp. Desktop bỏ hạn mức tổng 256 MiB, giữ giới hạn 64 MiB mỗi tệp và 5 MiB dữ liệu JSON trong gói. Web vẫn giữ hạn mức hiện có.

## Kết quả kiểm tra 26/12/2026

- 218 kiểm thử TypeScript, dựng web và giao diện Desktop đạt. Bản Windows mở không yêu cầu đăng nhập. Nhập IndexedDB thử được 2 môn, 6 bài và 10 câu. Gõ HAVING trong Dữ liệu trả về đúng một bài và mở đúng nội dung.
- 8 kiểm thử Rust đạt, gồm trường hợp tùy chọn đọc bản sao cục bộ qua biến `UITPACK_TEST`. Đối chiếu đủ 57 tệp và toàn bộ nội dung 17 bài sau khi đổi đường dẫn trong kho tạm. Không đưa bản sao vào Git.
- Sao chép thư mục thử sang hồ sơ ứng dụng và WebView2 thứ hai trên cùng Windows. Đã mở đủ hai môn, mỗi môn ba bài, lịch ôn mười mục. Chưa kiểm tra máy vật lý thứ hai.
- **Đã nghiệm thu trên máy Windows thứ hai do GitHub cấp** theo lựa chọn của Owner. [Nhật ký Windows 2025](https://github.com/Slaimiee/UITStudyHub/actions/runs/51921827440/job/160530649882) tại commit `2e26ccd` xác nhận `transfer::verify_transfer` đạt. Kho SQLite giả tạo trên máy phát triển, nén rồi giải nén trên máy đích. Kiểm tra toàn bộ dữ liệu, tệp đính kèm, tiến độ, FTS5, ghi phiên bản 3 và mở lại. Máy đích chạy kiểm thử lớp lưu trữ, giao diện Windows được kiểm tra trên máy phát triển.
