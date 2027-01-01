# Kết nối cá nhân · Phase 5.5

Mặc định chỉ dùng IndexedDB trong origin của trang. Cổng, tên miền và hồ sơ khác có kho riêng. Sao lưu .uitpack từ Dữ liệu trước khi đổi origin. Không cấu hình tài khoản thuộc dự án khác. Chỉ tiếp tục nếu giá bằng 0 và nhà cung cấp không yêu cầu phương thức thanh toán.

1. Tổ chức riêng UITStudyHub đã có dự án UITStudy và hai migration ban đầu. Không chạy lại chúng trên dự án này. Xem [hồ sơ xác thực](docs/phases/PHASE-05.5.md#auth-plan). Render và Google OAuth đã được cấu hình. Cần xác nhận UUID chủ kho và thử đồng bộ thật.
2. Dùng R2 riêng tư, không bật r2.dev hoặc tên miền công khai. Tạo bucket trống riêng. Sao chép wrangler.example.jsonc thành wrangler.jsonc, đặt APP_ORIGIN chính xác gồm giao thức và cổng, SUPABASE_URL, ALLOWED_USER_ID và tên bucket. Đặt SUPABASE_SERVICE_ROLE_KEY dưới dạng secret của Worker, tuyệt đối không đặt trong frontend, commit hoặc chat. Triển khai Worker qua Wrangler từ thư mục gốc sau khi kiểm tra tài khoản. Chặn lưu lượng không mong muốn bằng giới hạn tốc độ của nhà cung cấp trước khi mở cho người khác.
3. Sao chép .env.example thành .env.local. Điền URL Supabase, khóa công khai sb_publishable_ và URL Worker HTTPS không có dấu / cuối. Khởi động lại Vite hoặc dựng lại bản phát hành. Không đưa khóa quản trị vào biến VITE_. Chưa cấu hình thì màn Dữ liệu chỉ báo lưu cục bộ.
4. Đăng nhập từ Tài khoản bằng tài khoản thử được phép, sau đó mở Dữ liệu. Phiên được giữ theo tab. Dùng dữ liệu giả để thử Gửi lên, Tải về ở hồ sơ thứ hai và xung đột khi hai máy cùng sửa. Mỗi lần gửi thay bản trực tuyến, mỗi lần tải thay bản trên máy sau xác nhận. Không tự gộp. Khác phiên bản thì xuất .uitpack trước, tải bản chuẩn và đối chiếu thủ công. Đăng xuất không xóa bản trên máy.
5. Worker kiểm tra danh tính và truyền tệp riêng theo SHA-256. PostgreSQL giữ JSONB có cấu trúc và phiên bản, không giữ byte tệp. Kho cá nhân giới hạn 256 MiB và 64 MiB mỗi tệp, tính cả tệp bỏ dở. Xóa tham chiếu không tự xóa đối tượng. Nếu Worker dừng khi ghi, chỉ quản trị viên gỡ khóa .upload-lock sau khi xác minh không còn lượt tải đang chạy. Chưa có cam kết giới hạn hóa đơn do số yêu cầu hoặc bảo đảm sao lưu từ nhà cung cấp.
6. Khi lỗi, tắt Worker, bỏ cấu hình frontend, dựng lại bản cục bộ. Giữ nguyên bảng và bucket để đối soát. Khôi phục từ .uitpack vào hồ sơ trống trước khi thay dữ liệu. Thu hồi phiên và xoay secret nếu lộ. Không xóa tài nguyên để xử lý lỗi kết nối.

## Email xác minh khi đổi mật khẩu

Trong dự án UITStudy, vào Authentication → Emails → SMTP Settings. Nếu muốn hiển thị UITStudyHub ở dòng người gửi, cấu hình SMTP riêng với địa chỉ đã được nhà cung cấp xác minh và đặt Sender name thành UITStudyHub. Nhập thông tin đăng nhập SMTP trực tiếp trong Dashboard. Không đưa vào Git, Render Static Site hoặc chat. Dừng nếu nhà cung cấp yêu cầu thẻ hoặc phát sinh phí.

Mẫu mặc định Magic link or OTP gửi liên kết Sign in. Mở trong cùng trình duyệt và cùng hồ sơ trên đúng tên miền đã gửi yêu cầu trong vòng 15 phút. Sau khi xác minh, lưu mật khẩu trong tab mới trong vòng 5 phút. Việc tải lại sẽ kết thúc quyền đổi mật khẩu từ liên kết. Kiểm tra Site URL và Redirect URLs trỏ về https://uitstudyhub.onrender.com/ trước khi thử.

Nếu muốn chuyển sang mã số sau khi có SMTP riêng, mở Templates → Magic link or OTP, đặt tiêu đề “Mã xác minh UITStudyHub” và dùng [mẫu mã số](supabase/templates/magic-link.html). Kiểm tra bằng tài khoản thử. Cả mã và liên kết đều có thể cấp quyền đăng nhập, không chia sẻ chúng. Ứng dụng kiểm tra xác minh trước khi gửi mật khẩu. Chính sách bảo mật cho yêu cầu Auth trực tiếp do Supabase kiểm soát riêng.

## Infisical và biến môi trường công khai

Quét tại máy bằng [Infisical CLI](https://github.com/Infisical/cli/releases) với lệnh dưới đây. Đã thử CLI 0.46.5 trên Windows. Khi dùng bản ZIP, thêm thư mục chứa infisical.exe vào PATH của phiên hiện tại. Không cần đăng nhập hay tạo kho bí mật để quét.

- Sau khi chọn tệp bằng git add, chạy `npm run secrets:staged` trước khi commit.
- Chạy `npm run secrets:history` để quét lịch sử các ref Git có trên máy. Lệnh này không bao gồm tệp chưa commit. Cả hai lệnh che giá trị và tắt telemetry. Không lưu báo cáo vào Git.
- Nếu phát hiện khóa thật đã lộ, thu hồi hoặc thay khóa tại nhà cung cấp, cập nhật đúng dịch vụ rồi kiểm tra lại. Chỉ xóa dòng chứa khóa không làm mất hiệu lực khóa cũ.

Web chỉ nhận bốn biến VITE_ sau. Mọi giá trị này đều có thể xuất hiện trong mã tải về trình duyệt. Có thể bỏ trống khi dùng ngoại tuyến.

| Tên | Giá trị |
| --- | --- |
| VITE_SUPABASE_URL | Origin HTTPS của UITStudy |
| VITE_SUPABASE_PUBLISHABLE_KEY | Khóa công khai bắt đầu bằng sb_publishable_ |
| VITE_SYNC_URL | Origin HTTPS của Worker, không kèm đường dẫn, tên đăng nhập hay query |
| VITE_PRIVATE_MODE | true hoặc false |

Nếu đã có dự án Infisical và CLI đăng nhập, có thể chạy `infisical run --env dev --path /web-public -- npm run dev` từ dự án đã liên kết. Chỉ cấp quyền đọc thư mục chứa biến công khai. Không đưa token quản trị, khóa ký, mật khẩu hoặc khóa Worker vào đây. Bản Desktop tiếp tục tách khỏi cấu hình web. Khi dùng Ollama với đường dẫn hoặc GPU tùy chỉnh, xem danh sách biến được chuyển tiếp trong scripts/ollama-env.mjs.

Khóa SUPABASE_SERVICE_ROLE_KEY tiếp tục nằm trong Cloudflare Worker Secrets. Token Agent và Tunnel giữ ở kho cục bộ hiện hành. Không cần di chuyển khóa, đồng bộ với Infisical Cloud hay chạy máy chủ Infisical để dùng UITStudyHub.
