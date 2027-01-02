# Phase 19 · Agent Connect

[Hướng dẫn kết nối MCP](../AGENT.md) · [Lộ trình](../../ROADMAP.md)

## Đã kiểm tra

- `fcc0acb` hỗ trợ phân quyền theo kho đang mở, môn, chương, loại thao tác. Từ bản 488403a, phiên vẫn hoạt động khi chuyển trang trong Desktop. Chưa áp dụng cho tài khoản cloud.
- 226 kiểm thử JavaScript và 10 kiểm thử Rust đạt. Ba bài kiểm tra chuyển kho có điều kiện của Phase 18 không chạy trong lượt này.
- Máy khách SDK qua stdio gửi bài, tệp giả và thẻ đến Desktop Windows trong kho thử. Duyệt tăng từ 6 bài, 10 câu lên 7 bài, 11 câu. Thu hồi quyền và hoàn tác về số ban đầu. Bản biên dịch thường đã gỡ công cụ khởi chạy thử.

## Bản Windows dùng thử

Sau khi dựng bản phát triển, chạy [install-desktop.ps1](../../scripts/install-desktop.ps1) để cài theo tài khoản Windows. Đóng bản đã cài trước khi cập nhật. Shortcut **UITStudyHub** mở kho cá nhân, **UITStudyHub - QA 19** mở kho thử bằng cùng chương trình với tham số `--qa19`. Hai shortcut chạy trực tiếp, không cần CMD. Phiên bản cài trên máy chưa tự cập nhật khi đẩy mã lên GitHub. Cầu nối MCP vẫn dùng Node và đường dẫn dự án.

Bản bổ sung tự kết nối lại đã qua 232 kiểm thử JavaScript và 12 kiểm thử Rust. Ba kiểm thử chuyển kho có điều kiện không chạy. Kiểm tra cổng trong ứng dụng không xác nhận Instant có quyền sử dụng công cụ.

## Cấu hình MCP theo kho trên Windows

- Mở lại Desktop sẽ tự bật cấu hình đã chọn cho từng kho. Không sao chép khóa giữa QA và kho cá nhân. Xem [hướng dẫn bật, tắt và đổi khóa](../AGENT.md).
- Kiểm thử 232 bài JavaScript và 18 bài Rust đạt, 3 bài có điều kiện bỏ qua. Đã kiểm tra lưu bằng DPAPI, phục hồi cổng, từ chối cổng bận, dừng, bật, đổi khóa và thu hồi trên dữ liệu giả. Bản Windows đã tự mở cổng tại trang chủ sau khi khởi động lại QA. Đây chưa phải kết quả từ Instant.

## Quy trình kiểm tra Instant

Mở shortcut **UITStudyHub - QA 19** trên Desktop hoặc [instant-qa.cmd](../../scripts/instant-qa.cmd) nếu chạy từ thư mục dự án. Đóng cửa sổ thử cũ trước khi mở lại. Kiểm tra đường dẫn trong Dữ liệu kết thúc bằng `qa2\Study Vault`. Nếu kho trống, tạo hai môn mẫu. Chỉ dùng tệp thử và không nhập kho cá nhân.

Theo [hướng dẫn MCP của OpenAI](https://learn.chatgpt.com/docs/extend/mcp?surface=cli), ứng dụng Desktop có mục **Settings → MCP servers → Add server**. Làm theo [cấu hình stdio](../AGENT.md), lưu và chọn **Restart** cho máy chủ. Kiểm tra bằng `/mcp` trong phiên định thử. ChatGPT web sử dụng công cụ MCP từ xa qua plugin. Nếu phiên không có máy chủ cục bộ, dừng và ghi nhận giới hạn này. Không công khai cổng trên máy hoặc gửi khóa vào chat.

1. Dùng kho thử, bật quyền Quản lý tài liệu và Soạn bài và thẻ cho IT004. Tắt tự lưu. Kết nối theo hướng dẫn bên trên nếu ứng dụng khách hỗ trợ MCP cục bộ.
2. Đính kèm [tệp thử](../../tests/fixtures/instant19.txt) vào phiên Instant và gửi yêu cầu sau.

> Dùng công cụ MCP uitstudyhub. Gọi outline để xác định môn và chương. Nếu đúng IT004, hãy đọc tệp đính kèm, dùng submit gửi một đợt gồm một bài mới tên “Instant 19 · Lọc đơn hàng”, tệp gốc gắn vào bài và hai thẻ tự kiểm tra có đáp án dựa vào tệp. Dùng ref cho bài và tệp. Không sửa mã nguồn, không dùng terminal, không đụng môn khác. Dừng khi có trạng thái pending. Nếu không có công cụ hoặc không đọc được tệp, nói rõ bước bị chặn.

3. Kiểm tra bản xem trước. Chỉ duyệt khi đúng một bài, một tệp và hai thẻ. Ghi nhận kết quả, thu hồi quyền rồi thử hoàn tác từ nhật ký. Không chia sẻ khóa phiên.
4. Đối chiếu khả năng đọc tệp và gọi công cụ của phiên thực tế trước khi nghiệm thu. Không coi kết quả SDK là bằng chứng hỗ trợ Instant.

## Instant, Codex và nhập ngoại tuyến

- Đã gọi trực tiếp outline và contents qua Local MCP từ Codex trên kho thử. Bước này chỉ đọc. Phiên Instant từng báo không thấy máy chủ trong môi trường đã chọn. Phải thử riêng trong Instant trước khi nghiệm thu.
- Desktop có **Dữ liệu → Agent Connect → Nhập từ chat bằng tệp .uitagent**. Dùng mẫu yêu cầu trong ứng dụng, đính kèm tài liệu được phép chia sẻ vào chat rồi lưu JSON UTF-8 đuôi .uitagent. Mã môn phải khớp đúng một môn đang hoạt động. Tối đa 2 MiB và 200 thao tác thêm mới. Xem nội dung, xác nhận, hoàn tác qua nhật ký nếu vẫn là lần ghi cuối. Không hỗ trợ sửa, xóa hay nhúng tệp gốc.
- Local MCP vẫn là mặc định. Ngày 27/12/2026, Owner cho phép thử [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) trong 5 phút khi chi phí riêng chưa được xác nhận. Plugin cá nhân UITStudyHub QA 19 trên ChatGPT Work đã gọi thành công cả `outline` và `contents`. Tunnel ghi nhận hai lần gọi trả HTTP 200. Kết quả khớp kho thử IT004 với 1 chương, 3 bài, 0 tài liệu và 0 câu hỏi.
- Chế độ QA chỉ trả danh mục và số lượng. Không cấp quyền đọc nội dung bài, tải tệp hoặc ghi. Không mở cổng công khai. Chưa kiểm thử riêng chế độ Instant, chưa nghiệm thu luồng nhập và hoàn tác từ Instant.
- Trên máy thử, mở kho QA 19 và bật Agent IT004 trước. Trong menu Start, chọn **UITStudyHub - Tunnel QA 19 (5 min)**. Đợi thông báo **QA tunnel ready**, giữ cửa sổ mở và chọn **UITStudyHub QA 19** trong ChatGPT Personal. Phiên tự dừng sau 5 phút. Plugin vẫn được lưu nhưng cần phiên đang chạy để truy vấn.
- Chưa liên kết workspace Business. Trước khi mở rộng cần xác thực từng người dùng và xác minh phạm vi hiển thị, quyền của quản trị viên và chi phí. Giữ khóa trong kho bảo mật cục bộ.

### Khởi động Codex trước Desktop

Một số phiên giữ nguyên danh sách công cụ lúc khởi tạo, kể cả khi Desktop đã báo kết nối lại. Khi gặp lỗi tạm thời, MCP cục bộ 0.19.1 vẫn khai báo connection_status, outline và contents. Mỗi yêu cầu đọc kiểm tra danh sách quyền trực tiếp từ Desktop rồi mới chuyển tiếp. Không cấp thêm quyền tệp hoặc ghi. Tunnel QA vẫn giữ giới hạn riêng.

Đã tái hiện tình trạng danh sách cũ trong Codex. Sau sửa, 7/7 bài thử SDK qua stdio đạt, gồm trường hợp máy khách giữ nguyên danh sách lúc ngoại tuyến rồi đọc sau khi Desktop hoạt động và bị từ chối khi mất quyền. Để nạp thay đổi cho tiến trình cũ, mở Desktop QA 19 trước rồi khởi động lại MCP trong Codex. Chưa xác minh lại trên Instant.

### Nhập tệp nguồn do người dùng chọn · Windows 0.25.4

1. Mở **UITStudyHub - QA 19** đã cập nhật. Chỉ thử với kho QA có đúng một môn IT004 đang hoạt động.
2. Vào Dữ liệu → Agent Connect → Nhập từ chat bằng tệp .uitagent. Trong cùng hộp thoại, giữ Ctrl và chọn [gói mẫu](../../tests/fixtures/instant19.uitagent) và [bài đọc gốc](../../tests/fixtures/instant19.txt).
3. Kiểm tra một chương, một bài, một tệp, hai thẻ. Chọn Hủy để bỏ toàn bộ. Nếu xác nhận, kiểm tra bài trong sổ và tệp đính kèm, sau đó hoàn tác ở nhật ký trước khi ghi mới.
4. Với Instant, gửi tệp nguồn và mẫu cho phiên chat của bạn, yêu cầu tạo gói mới cho đúng mã môn. Chọn lại tệp gốc cùng kết quả tải về. Không cần gửi mã truy cập. Đây là nhập qua tệp, không chứng minh Instant được quyền ghi qua MCP.

Trường sources tùy chọn liệt kê tên tệp và mã tham chiếu. Chỉ sử dụng các tệp người dùng chủ động chọn. Gói không tự đọc đường dẫn. Tối đa 20 tệp nguồn, tổng 64 MiB mỗi đợt, tính cả nguồn trong 200 thao tác. Một bài trích nguồn thì tệp gắn vào bài đó. Nhiều bài dùng chung thì tệp ở cấp môn. Kiểm tra tên, định dạng và trùng nội dung không chứng minh nguồn chính xác. Cần đối chiếu trước khi duyệt.

Máy khách MCP SDK mới gọi thành công outline và contents với Desktop QA thật, đọc IT004 gồm một chương và ba bài. Kiểm thử giao diện tests/agent-import.html bằng bộ mẫu ở 1440 và 375 px đã kiểm tra từ chối thiếu nguồn, hủy không lưu và xác nhận một lần với bộ lưu giả lập. Tại thời điểm đó chưa xác nhận Instant và hoàn tác thật.

### Kiểm tra nhật ký trên Windows

Chạy ở thư mục dự án với Node, Cargo và các phụ thuộc đã cài.

```powershell
$env:UIT_NATIVE_IMPORT_TEST = '1'
try { npx --no-install vitest run tests/agent-vault.test.ts } finally { Remove-Item Env:UIT_NATIVE_IMPORT_TEST }
```

Đã thử bộ mẫu instant19 qua trình đọc .uitagent và desktopStore. Bài kiểm thử thu các lệnh tại ranh giới Tauri rồi chuyển đúng dữ liệu đó sang lớp lưu trữ Rust trong thư mục tạm. SQLite từ chối lưu khi thiếu tệp, không tạo nhật ký lỗi. Sau khi nhận tệp, kho ghi một đợt, mở lại đúng tệp, bài và hai thẻ, hoàn tác về dữ liệu cũ, từ chối ghi từ phiên bản cũ. Bản đã nhập vẫn có thể được phục hồi từ lịch sử. Bài này chạy riêng khi đặt biến trên, không tự thao tác cửa sổ Desktop hoặc Instant.

28/12/2026 · Nhập gói tạo từ cuộc trò chuyện ChatGPT Work cùng instant19.txt qua hộp chọn tệp Windows của QA 19. Đã duyệt ba thay đổi. MCP đọc 2 chương, 4 bài, 1 tài liệu sau khi nhập. Tắt Agent, hoàn tác phiên bản 5 rồi bật lại Agent đã lưu. MCP đọc lại 3 bài và 0 tài liệu. Đây là kiểm tra bằng tệp Work, chưa xác nhận mô hình Instant. Khi chạy kiểm thử gốc có thể đặt thêm UIT_QA_LESSON trỏ tới gói thử IT004 một bài không có thẻ, cùng tệp nguồn instant19.txt. Giữ gói riêng ngoài Git.

## Đối chiếu ngày 03/01/2027

- Hai phiên Codex đọc trực tiếp IT004 trong kho QA qua MCP tích hợp. Ban đầu cả hai chỉ thấy ba công cụ. Trong lượt mới khi Desktop đã mở, chat Codex CLI thấy cả `read_file` và `submit`. Chat đó đã gửi đúng một lần bốn thao tác gồm một bài, tệp instant19.txt và hai thẻ. Kết quả pending. Trước và sau khi gửi đều có ba bài, không có tài liệu hoặc câu hỏi. Đề xuất thử này không được duyệt.
- Cầu nối cục bộ 0.19.2 dùng cùng lược đồ thay đổi với Desktop. Khi khởi động trước Desktop, máy khách giữ danh sách dự phòng vẫn có thể gửi sau khi quyền thực sự được cấp. Đạt 8 kiểm thử stdio, gồm từ chối khi mất quyền, không xếp hàng lúc mất kết nối và chặn ghi qua Tunnel QA.
- Đã dùng SDK và WebView2 ẩn trong kho thử riêng. Bản xem trước chưa đổi dữ liệu. Sau duyệt có một bài, hai thẻ và một tệp gắn đúng bài, đọc lại khớp từng byte. Thu hồi chặn đọc, hoàn tác trả kho về trạng thái ban đầu. Đã sửa lỗi tệp MCP mới chỉ có một bài tham chiếu vẫn nằm ở cấp môn.
- Owner xác nhận cuộc trò chuyện đã thử là Instant và chấp nhận kết quả. Phase 19 đã nghiệm thu. Instant gửi tệp mẫu dạng base64 qua MCP đến bước chờ duyệt. Không kiểm tra riêng thao tác đính kèm trong giao diện chat. Bước duyệt, thu hồi và hoàn tác được kiểm tra riêng bằng SDK trên Desktop QA. Tunnel QA vẫn chỉ đọc.
