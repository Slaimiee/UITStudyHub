# Phase 19 · Agent Connect

[Hướng dẫn kết nối MCP](../AGENT.md) · [Lộ trình](../../ROADMAP.md)

## Đã kiểm tra

- `fcc0acb` hỗ trợ phân quyền theo kho đang mở, môn, chương, loại thao tác. Phiên tạm chỉ hoạt động tại Dữ liệu. Chưa áp dụng cho tài khoản cloud.
- 226 kiểm thử JavaScript và 10 kiểm thử Rust đạt. Ba bài kiểm tra chuyển kho có điều kiện của Phase 18 không chạy trong lượt này.
- Máy khách SDK qua stdio gửi bài, tệp giả và thẻ đến Desktop Windows trong kho thử. Duyệt tăng từ 6 bài, 10 câu lên 7 bài, 11 câu. Thu hồi quyền và hoàn tác về số ban đầu. Bản biên dịch thường đã gỡ công cụ khởi chạy thử.

## Chờ Owner thử Instant

Trên Windows, sau khi dựng bản phát triển, mở [instant-qa.cmd](../../scripts/instant-qa.cmd). Kiểm tra đường dẫn trong Dữ liệu kết thúc bằng `qa2\Study Vault`. Nếu kho trống, tạo hai môn mẫu. Chỉ dùng tệp thử và không nhập kho cá nhân.

Theo [hướng dẫn MCP của OpenAI](https://learn.chatgpt.com/docs/extend/mcp?surface=cli), ứng dụng Desktop có mục **Settings → MCP servers → Add server**. Làm theo [cấu hình stdio](../AGENT.md), lưu và chọn **Restart** cho máy chủ. Kiểm tra bằng `/mcp` trong phiên định thử. ChatGPT web sử dụng công cụ MCP từ xa qua plugin. Nếu phiên không có máy chủ cục bộ, dừng và ghi nhận giới hạn này. Không công khai cổng trên máy hoặc gửi khóa vào chat.

1. Dùng kho thử, bật quyền Quản lý tài liệu và Soạn bài và thẻ cho IT004. Tắt tự lưu. Kết nối theo hướng dẫn bên trên nếu ứng dụng khách hỗ trợ MCP cục bộ.
2. Đính kèm [tệp thử](../../tests/fixtures/instant19.txt) vào phiên Instant và gửi yêu cầu sau.

> Dùng công cụ MCP uitstudyhub. Gọi outline để xác định môn và chương. Nếu đúng IT004, hãy đọc tệp đính kèm, dùng submit gửi một đợt gồm một bài mới tên “Instant 19 · Lọc đơn hàng”, tệp gốc gắn vào bài và hai thẻ tự kiểm tra có đáp án dựa vào tệp. Dùng ref cho bài và tệp. Không sửa mã nguồn, không dùng terminal, không đụng môn khác. Dừng khi có trạng thái pending. Nếu không có công cụ hoặc không đọc được tệp, nói rõ bước bị chặn.

3. Kiểm tra bản xem trước. Chỉ duyệt khi đúng một bài, một tệp và hai thẻ. Ghi nhận kết quả, thu hồi quyền rồi thử hoàn tác từ nhật ký. Không chia sẻ khóa phiên.
4. Đối chiếu khả năng đọc tệp và gọi công cụ của phiên thực tế trước khi nghiệm thu. Không coi kết quả SDK là bằng chứng hỗ trợ Instant.
