# Agent Connect trên Desktop

## Kết nối một ứng dụng MCP cục bộ

1. Chạy `npm ci` ở thư mục dự án để cài SDK từ tệp khóa. Mở UITStudyHub Desktop và chọn đúng kho.
2. Trong Desktop mở **Dữ liệu → Agent Connect**. Chọn môn, giới hạn theo chương nếu cần, chọn quyền rồi mở phiên. Chuyển trang trong Desktop vẫn giữ cổng, khóa và đề nghị chờ duyệt. Nhấn trạng thái MCP trên thanh trên cùng để quay lại. Khi tải lại hoặc mở lại ứng dụng, cấu hình đang bật tự mở lại trên đúng kho. Đóng ứng dụng sẽ dừng cổng trong thời gian ứng dụng đóng. Đề nghị chưa duyệt không được lưu qua lần khởi động lại.
3. Trong ứng dụng hỗ trợ máy chủ MCP qua **stdio**, thêm máy chủ tên `uitstudyhub`. Chọn lệnh `node` và truyền một đối số là đường dẫn tuyệt đối đến `scripts/agent.mjs`. Với đường dẫn có khoảng trắng, giữ nguyên cả đường dẫn trong một phần tử của mảng đối số.
4. Cấu hình hai biến môi trường riêng cho tiến trình MCP bằng thông tin từ Desktop. `UITSTUDY_PORT` là số cổng. `UITSTUDY_TOKEN` là khóa phiên. Ưu tiên kho bí mật của ứng dụng khách. Không ghi khóa vào mã nguồn, Git, lịch sử lệnh hoặc cuộc trò chuyện.
5. Khởi động kết nối và yêu cầu Agent liệt kê công cụ. Kiểm tra đúng phạm vi trước khi thử một thay đổi. Xem lại kết quả trong Desktop. Thu hồi quyền khi xong và đóng tiến trình MCP.

Máy chủ chuyển tiếp từng yêu cầu đến `127.0.0.1` trên cùng máy. Danh sách và lược đồ công cụ lấy từ Desktop. Không cần khóa Supabase hoặc R2. Khi đổi khóa hoặc tạo cấu hình mới, cập nhật cổng và khóa trong máy khách.

## Kiểm tra thủ công

Trong một tiến trình đã nhận hai biến môi trường, chạy `node scripts/agent.mjs --tools` để xem các công cụ hiện có. Chế độ `--call` nhận một đối tượng JSON UTF-8 trên đầu vào chuẩn. Ví dụ về cấu trúc yêu cầu, cần thay tên và các đối số theo lược đồ thực tế trước khi chạy.

```json
{"name":"ten_cong_cu","arguments":{}}
```

Chạy `node scripts/agent.mjs --call < request.json` bằng Command Prompt trong thư mục dự án. Không truyền khóa trong tệp JSON. Nếu kết nối bị ngắt hoặc hết thời gian chờ, kiểm tra lịch sử trong Desktop trước khi thử lại để tránh nhập trùng. Cầu nối không tự gửi lại yêu cầu. Mã HTTP 401 hoặc 403 cho biết cần kiểm tra khóa hoặc quyền.

## Công cụ và phê duyệt

- `outline` trả về môn, chương, chế độ và quyền. `contents` và `read_file` cần quyền đọc. Đọc tệp theo mã và vị trí, mỗi đoạn tối đa 192 KiB.
- `submit` gửi một mảng `actions`. Dùng `ref` bắt đầu bằng dấu $ để tham chiếu mục vừa tạo trong đợt. Đọc lược đồ công cụ trước khi gửi. Tệp được truyền dưới dạng base64, không đưa đường dẫn máy vào yêu cầu.
- Khi nhận `pending`, xem nội dung trên Desktop rồi duyệt hoặc từ chối. Chế độ tự lưu chỉ áp dụng với nội dung mới. Sửa và xóa phải duyệt. Nếu kho thay đổi trước lúc duyệt, từ chối và gửi lại sau khi đối chiếu.
- Để hoàn tác, thu hồi phiên rồi mở **Nhật ký thay đổi**. Chỉ có thể hoàn tác trực tiếp đợt ghi cuối. Giao diện lưu tối đa 100 dòng nhật ký gần nhất để tra cứu.

## Phạm vi kiểm chứng

Chạy `node --test scripts/agent.test.mjs` để thử SDK client và server thật qua stdio với dịch vụ Desktop giả lập. Kiểm thử gồm truyền tiếng Việt, thu hồi quyền, chặn chuyển hướng và từ chối cấu hình sai. Các kiểm thử này tách biệt với kiểm tra kho thật.

Ứng dụng khách phải hỗ trợ chạy tiến trình MCP cục bộ. Quyền đọc tệp đính kèm trong chat phụ thuộc ứng dụng khách và phiên hiện tại. Chưa xác nhận mọi chế độ ChatGPT, Codex hoặc Instant có thể sử dụng cầu nối hay chuyển tệp. Không mở cổng này ra Internet.

### Quản lý kết nối MCP

Chỉ tạo cấu hình uitstudyhub một lần. Khi tạo cấu hình lần đầu hoặc đổi khóa, dùng **Sao chép cổng** và **Sao chép token** để thay hai giá trị trong cấu hình cũ rồi khởi động lại MCP. Nếu bị chặn sao chép, chọn **Hiện token** và sao chép thủ công. Không gửi token vào chat.

Danh sách chỉ phản ánh các tiến trình stdio đã gửi tín hiệu trong phiên Desktop hiện tại. PID do tiến trình tự báo, chỉ để nhận diện. Sau khi khởi tạo, tiến trình tự báo kể cả khi đã lưu danh sách công cụ. Mỗi tiến trình báo lại sau 12 giây và bị ẩn sau khoảng 45 giây mất tín hiệu. Nhiều tiến trình có thể do mở nhiều cửa sổ. Kiểm tra danh sách máy chủ trong Codex trước khi xóa cấu hình trùng. **Thu hồi quyền** ngắt toàn bộ phiên dùng chung token.

Khóa đang hoạt động nghĩa là Desktop đang giữ phiên cấp quyền. Chưa kết nối nghĩa là chưa có yêu cầu xác thực thành công. Khi mất tín hiệu, thời gian liên lạc cuối vẫn hiển thị và khóa còn dùng được. Một lần gọi thử từ máy khách khác cũng cập nhật trạng thái này. Chỉ thử trực tiếp trong Instant mới xác nhận được quyền của Instant.

## Khôi phục kết nối

- Mở **Dữ liệu → Agent Connect → Kiểm tra cổng** để kiểm tra bộ lắng nghe của phiên. Cổng mở và tiến trình MCP đang chạy là hai trạng thái độc lập. Mở chi tiết để xem PID theo cổng.
- Khi tiến trình stdio còn chạy, lỗi tạm thời kích hoạt kiểm tra lại sau 2, 4, 8, 16 rồi tối đa 30 giây mỗi lần. Sau khi kết nối lại, máy chủ báo danh sách công cụ đã thay đổi. Cầu nối chỉ tự thử đọc danh sách công cụ, không gửi lại thao tác ghi.
- Nếu Codex đã đóng tiến trình, khởi động lại máy chủ trong Codex. Khi bị từ chối xác thực, kiểm tra cổng và token trước khi khởi động lại. Không tạo thêm cấu hình trùng.
- Nhật ký kết nối giữ tối đa 60 sự kiện gần nhất trong cấu hình đã mã hóa trên máy, kể cả sau khi mở lại. Lỗi chỉ phát sinh phía máy khách có thể không tới Desktop. Nhật ký thay đổi dữ liệu vẫn được lưu riêng trong kho.

## Quản lý Agent đã lưu trên Windows

- Từ phiên bản hỗ trợ lưu cấu hình, lần đầu mở phiên sẽ lưu thông tin Agent, môn, chương, quyền, chế độ phê duyệt, cổng và khóa theo từng đường dẫn kho. Phiên tạm của phiên bản cũ cần tạo lại một lần. Mỗi kho có tối đa 32 cấu hình, chỉ bật một cấu hình tại một thời điểm.
- Windows DPAPI bảo vệ bản lưu của UITStudyHub theo tài khoản Windows. Tệp lưu nằm ngoài kho học tập và không được đưa vào bản sao kho. Kho cá nhân và QA tách biệt. Máy khách như Codex tự quản lý bản sao token trong cấu hình của mình.
- **Tắt Agent** dừng cấp quyền nhưng giữ cấu hình. **Bật Agent** và **Kết nối lại** dùng lại cổng và khóa. Nếu cổng bận, đóng tiến trình chiếm cổng rồi thử lại. Nếu môn hoặc chương đã biến mất, ứng dụng không mở rộng phạm vi quyền.
- **Đổi khóa** bật Agent với thông tin mới và vô hiệu khóa cũ. **Thu hồi quyền** dừng và xóa cấu hình của Agent đó. Khi dùng máy chung, tắt hoặc thu hồi Agent trước khi rời máy.
- Chỉ cửa sổ đầu tiên của mỗi hồ sơ Windows được quản lý kết nối. Đóng cửa sổ đó rồi chọn **Tải lại cấu hình** ở cửa sổ còn lại. Không mở thêm phiên khi máy khách đã có cấu hình phù hợp.

## Khi Codex không thấy công cụ

- Kiểm tra trong chính cuộc trò chuyện cần dùng. Yêu cầu gọi trực tiếp `outline` và `contents` từ MCP tích hợp, không chạy lệnh trong terminal. Một phiên Codex dự án đọc được dữ liệu chưa chứng minh phiên ChatGPT Work khác đã được cấp công cụ.
- Nếu không có tên máy chủ, kiểm tra nơi đăng ký MCP và môi trường đang chọn. Khi chỉ cấu hình stdio cục bộ, dùng phiên Codex dự án trên máy Windows đã cấu hình. ChatGPT có luồng [thêm MCP riêng](https://developers.openai.com/api/docs/guides/custom-mcp-server). Đừng dán khóa vào chat hay mở cổng Desktop ra Internet.
- Cầu nối 0.19.2 dùng Node 24 hoặc mới hơn đã hỗ trợ chạy TypeScript trực tiếp. Nếu Codex giữ danh sách lúc Desktop tạm ngắt, danh sách dự phòng cục bộ có thêm `read_file` và `submit`. Tên công cụ không cấp quyền. Mỗi lần gọi đều đối chiếu quyền đang bật trên Desktop. Mở đúng kho, kiểm tra `outline` rồi mới gửi. Nếu phiên đã nạp mã cũ, chọn Restart cho máy chủ đã có. Không thêm máy chủ trùng. Tunnel QA chỉ đọc thông tin tóm tắt.
- `ETIMEDOUT` cho biết phiên gọi không nhận được phản hồi đúng hạn. Đối chiếu cổng và kiểm tra bằng công cụ tích hợp. Terminal giới hạn mạng có thể không truy cập được ngay cả khi Desktop đang mở. HTTP 401 hoặc 403 khi lấy danh sách sẽ dừng kết nối. Không tự gửi lại lệnh ghi.
