# Phase 25 · Phát hành Windows x64

## Người học

1. Đóng UITStudyHub và xuất bản sao kho trước khi chuyển phiên bản. Giữ kho ở thư mục riêng, bên ngoài thư mục cài ứng dụng. Windows cần có WebView2 Runtime và .NET Framework 4.8.
2. Kiểm tra mã SHA-256 của ZIP từ nguồn phát hành tin cậy. Giải nén cả hai tệp vào cùng một thư mục. Mở `UITStudyHub-Setup.exe` để cài riêng cho tài khoản Windows hiện tại. Dùng lối tắt **UITStudyHub - Release** trên Desktop. Lối tắt thử nghiệm hiện có vẫn giữ nguyên.
3. Để cập nhật, chép **UITStudyHub.uitupdate** của bản mới vào `%LOCALAPPDATA%\Programs\UITStudyHub-Release\Updates`. Lần mở tiếp theo từ lối tắt, trình khởi chạy tự xác minh chữ ký, chuẩn bị bản mới và chuyển phiên bản. Có thể dùng thư mục này khi ngoại tuyến. Nếu gói lỗi, xem `update-error.txt` trong thư mục cài đặt và thay gói. Chưa có kênh tải bản phát hành qua Internet.
4. Để quay lui, đóng ứng dụng rồi mở `%LOCALAPPDATA%\Programs\UITStudyHub-Release\Rollback.lnk`. Sau đó mở lối tắt Desktop như thường lệ. Chạy Rollback thêm lần nữa để đổi lại. Sau khi quay lui, gói vừa bị bỏ qua sẽ không tự áp dụng lại. Chỉ bản cao hơn mốc đã nhận mới được tự cài.

## Đóng gói

Chạy từ thư mục gốc sau khi dựng bản phát hành. Phiên bản ba phần trong cấu hình Tauri phải trùng ProductVersion trên tệp exe.

```powershell
npm run desktop:ui
cargo build --release --locked --manifest-path src-tauri/Cargo.toml
powershell.exe -NoProfile -File scripts/release25.ps1 -Mode Package
```

Đầu ra nằm trong `private/phase25/UITStudyHub-<phiên bản>-win-x64.zip`. Không thêm vào Git. Lần đóng gói đầu tiên sử dụng kho khóa CSP của tài khoản Windows để tạo khóa RSA 3072 bit không cho xuất. Cần giữ nguyên tài khoản và máy ký cho cả dòng phát hành. Nếu mất khóa, chuyển sang bản cài mới qua một nguồn phân phối tin cậy. Khóa riêng không đi vào gói. Cần xác thực độc lập bản cài đầu tiên vì bộ cài chưa có chữ ký Authenticode.

Gói cập nhật mang chữ ký RSA/SHA-256 của toàn bộ tệp exe, gồm thông tin sản phẩm và phiên bản. Trình khởi chạy có khóa công khai cố định. Từng phiên bản có thư mục riêng, tệp trạng thái chứa phiên bản đang dùng, phiên bản trước và mốc cao nhất. Sau khi kiểm tra bản mới trên đĩa, trình khởi chạy thay tệp trạng thái nguyên tử. Nếu tệp exe bị hỏng, trình khởi chạy phục hồi từ bản có chữ ký hoặc quay về phiên bản trước còn hợp lệ. Bộ cập nhật không thay đổi kho, không chuyển đổi schema và không tự khôi phục dữ liệu đã được ứng dụng sửa. Mỗi thay đổi schema vẫn cần kiểm thử khả năng đọc bằng cả hai phiên bản.

## Kiểm thử

```powershell
powershell.exe -NoProfile -File scripts/release25.ps1 -Mode Test
# Nếu có hai bản thật và kho giả tạo từ Phase 18
powershell.exe -NoProfile -File scripts/release25.ps1 -Mode Test -Previous private/phase25/baseline.exe -FixtureVault private/fixture18
```

Đã chạy trên Windows với hai tệp thực thi mô phỏng 0.17.0 và 0.25.0 cùng bản sao 12 tệp thử, gồm SQLite. Đạt cài mới, xác minh lối tắt, từ chối gói sai chữ ký, tự nâng cấp, sửa exe lỗi, quay lui, chặn cài lại bản cũ và tự phục hồi sau khi gói đã cài bị hỏng. Sau mỗi bước so sánh đường dẫn và SHA-256 của toàn bộ tệp thử. Bản kiểm tra dùng khóa tạm, thư mục tạm và bỏ qua thao tác mở cửa sổ ứng dụng. Kiểm tra này chưa chứng minh ứng dụng mới và cũ cùng đọc được một kho sau khi sửa dữ liệu bằng giao diện.
Kiểm tra lại với hai tệp thực thi Windows thật 0.17.0 và 0.25.0 trên kho giả 12 tệp đã đạt các bước trên. ZIP cục bộ chỉ gồm bộ cài và gói cập nhật. Chưa ký Authenticode và chưa phát hành công khai.
Kiểm tra bổ sung với transfer::verify_transfer trên bản sao kho thử Phase 18 tại đường dẫn mới. Đạt đọc SQLite, tệp đính kèm, lịch sử ôn, tìm kiếm, sửa bài và mở lại phiên bản 3 bằng mã lưu trữ hiện tại. Đây là kiểm thử lớp lưu trữ.
Bản 0.25.1 đã thử nâng cấp từ 0.25.0, quay lui và kiểm tra toàn vẹn kho thử. ZIP cục bộ có SHA-256 073E6C45FFE6EE3DC7D974B1566F90B6FAE9B4C122F91E91F151ABBEDD69CA27.
0.25.2 · Thử nâng cấp và quay lui với 0.25.1 thành công. Kiểm thử trình duyệt độc lập ở 1440 và 375 px, chuyển tệp .uitsecure sau 30 phút mô phỏng, giải mã và khôi phục hai môn, sáu bài và mười thẻ ôn tập. ZIP SHA-256 77701E798DA89E8021AA4D1C2B06C72B0A8FC38FE2E74DAAC5C2829C0D48589E.

## Đối chiếu tệp ZIP thực tế

Dùng SHA-256 của bộ cài đã kiểm tra từ trước. Chạy trong thư mục dự án sau khi đóng gói. Lệnh sau kiểm tra bản 0.25.0 làm mốc và bản vừa dựng làm đích.

```powershell
powershell.exe -NoProfile -File scripts/release25-verify.ps1 -TrustedZip private/phase25/UITStudyHub-0.25.0-win-x64.zip -TrustedSHA256 32C152B346B7809156BEC2BB12ACB1D634A00A1B97A407ACAB0AE35CB0932DCE
```

Kiểm tra ngoại tuyến, không chạy tệp trong ZIP. Lấy khóa công khai trong trình khởi chạy cũ, xác minh chữ ký của hai gói cập nhật và đối chiếu từng byte của ứng dụng đích với bản dựng. Với bản cũ hơn dùng thêm -Candidate và -Binary trỏ tới ZIP và tệp thực thi tương ứng. Đã đạt với cả 0.25.1 và 0.25.2, từ chối mã băm mốc sai và tệp thực thi khác phiên bản. Cơ chế này không xác nhận danh tính nhà phát hành qua Authenticode. Luôn kiểm tra mã băm toàn bộ ZIP mới từ nguồn tin cậy trước khi chạy bộ cài.
0.25.4 · Đã kiểm tra nâng cấp, quay lui từ 0.25.3, giữ nguyên kho thử và đối chiếu chữ ký với 0.25.0. ZIP SHA-256 8E0D7E5FB9C14B564BEFDCCB27FFC113F0938F8FB4560F61F97EF73C668BD3CE.

0.25.5 · Làm mới phiên Desktop trước khi đồng bộ Hybrid. Đã kiểm tra chữ ký gói cập nhật theo mốc 0.25.0. Trình cài thử nâng cấp từ 0.25.4, quay lui và phục hồi sau khi gói hỏng, giữ nguyên 12 tệp kho mẫu. Kiểm thử này chưa thao tác giao diện học tập. ZIP SHA-256 1F571C403A7413F0BAE72D86F269711282D033C0BCF76DF5E9367EA1E6D29768.

0.25.6 · Sửa trạng thái tài liệu IT007 và cập nhật bố cục khi nhập hoặc lưu ở tab khác. Chữ ký cập nhật khớp mốc 0.25.0. Trình cài thử nâng cấp, quay lui từ 0.25.5, giữ 12 tệp mẫu. Đạt 285 kiểm thử Vitest và 18 kiểm thử Rust mặc định. Chạy riêng thành công hai kiểm thử chuyển kho trên cùng máy và nhập rồi hoàn tác qua lớp lưu trữ Desktop. Chưa chạy verify_local_pack trên bản sao người dùng. ZIP SHA-256 55DD26F29A87A769785415E8A1E2F77DCEFB9F36C168085C907CB01B33B18507.

0.25.7 · Đã kiểm tra chữ ký cập nhật theo mốc 0.25.0, nâng cấp từ 0.25.6, quay lui, sửa gói hỏng, từ chối chữ ký sai và bảo toàn 12 tệp mẫu. Vitest đạt 314/314. Rust mặc định đạt 18, bỏ qua 4. WebView2 dùng bản QA ẩn riêng. Chưa cài đè bản cá nhân. ZIP SHA-256 E4F93BA41D4F49B626191D1A4B09974C3FBC2C4EAC3C9D1986C3BD6F406AB667.

0.25.8 · Gắn tệp MCP mới vào bài học duy nhất tham chiếu tới tệp. Giữ nguyên liên kết chỉ định và nguồn chung. Dùng cầu nối cục bộ 0.19.2 từ repo. Đã kiểm tra chữ ký theo mốc 0.25.0, nâng cấp từ 0.25.7, quay lui, chống cài lại phiên bản cũ và giữ 12 tệp kho thử. ZIP SHA-256 F04DF47345A3226875C4A19861CD8FA1919C8543597FB6BB84A0084563859B70.
