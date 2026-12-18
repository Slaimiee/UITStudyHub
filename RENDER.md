# UITStudyHub trên Render Static Site

Đây là hướng dẫn cho chủ dự án. Bản cấu hình chỉ xuất bản ứng dụng web ở đường dẫn gốc. Không tạo cơ sở dữ liệu, Worker hay bucket. Dịch vụ hiện tại là [uitstudyhub](https://uitstudyhub.onrender.com). Trang web sau khi xuất bản có thể truy cập công khai dù kho Git riêng tư.

## Trước khi triển khai

Chạy `npm run preview` sau khi dựng. Preview dùng quy tắc header từ `render.yaml` cho trang gốc và tài nguyên. Tải một PDF thử có ít nhất hai trang, ghim trang 2, ngắt mạng, tải lại và mở lại PDF từ Thư viện. Kiểm tra trang 2 còn được chọn và bảng điều khiển không báo lỗi CSP. Thử trong hồ sơ mới để tránh bản lưu trước. Preview không kiểm tra được TLS, CDN, giới hạn hoặc cách Render áp dụng header thực tế.

1. Ở **Dữ liệu**, xuất bản sao đầy đủ và thử khôi phục trên hồ sơ trình duyệt khác. Mỗi địa chỉ có IndexedDB riêng. Bản trên Render sẽ không tự thấy dữ liệu tại localhost. Giữ tệp sao lưu ngoài Git và ngoài thư mục xuất bản.
2. Kiểm tra nhánh `main` và ghi lại mã commit sẽ phát hành. Trong thư mục gốc, dùng Node.js 26.13.1 để chạy `npm ci`, `npm test`, `npm run build`. Chỉ tiếp tục nếu các bước đạt. Rà `dist/` để chắc chắn không có dữ liệu cá nhân, đề thi, bản sao, URL riêng tư hoặc khóa bí mật.
3. Đối chiếu hạn mức build, băng thông và phương thức thanh toán trên tài khoản thực tế. Dừng nếu thấy phát sinh chi phí chưa phê duyệt.

## Tạo lần đầu

Trong Dashboard chọn **New → Blueprint**, kết nối riêng kho UITStudyHub, chọn `main` và tệp `render.yaml` ở gốc. Kiểm tra bản xem trước chỉ có một Static Site rồi mới áp dụng. Lần áp dụng đầu có thể xuất bản ngay. `autoDeployTrigger: commit` bật tự động triển khai khi push hoặc merge vào nhánh `main`. Kiểm tra riêng cài đặt đồng bộ Blueprint vì thay đổi cấu hình vẫn có thể được áp dụng. Xem [hướng dẫn Blueprint](https://render.com/docs/infrastructure-as-code) và [tham chiếu YAML](https://render.com/docs/blueprint-spec).

Nếu tạo thủ công, chọn [New → Static Site](https://render.com/docs/static-sites) thay cho Blueprint. Để trống Root Directory, chọn nhánh `main`, đặt Build Command là `npm ci && npm run build`, Publish Directory là `dist`, chọn Auto-Deploy **On Commit** và khai báo [NODE_VERSION](https://render.com/docs/node-version) như trong YAML. Sao chép đủ [quy tắc header](https://render.com/docs/static-site-headers). Không đồng thời tạo cả hai dịch vụ. Không cần chuyển mọi đường dẫn về HTML vì điều hướng hiện hoạt động từ gốc.

## Biến môi trường và quyền

- Để trống ba biến trong `.env.example` cho chế độ cục bộ. Nội dung biến `VITE_*` có thể được đọc trong mã trình duyệt. Tuyệt đối không điền service role, khóa R2, mật khẩu, Google client secret hay token vào Render Static Site.
- Chỉ khi đồng bộ đã được phê duyệt và cấu hình riêng, điền URL Supabase, khóa publishable và URL Worker theo đúng ba tên trong `.env.example`, sau đó dựng lại. Phía Worker cần `APP_ORIGIN` đúng giao thức và tên miền của trang, không có dấu gạch chéo cuối. Nếu dùng OAuth, kiểm tra cả URL chuyển hướng được phép ở Supabase và callback của nhà cung cấp.
- Chính sách CSP trong YAML dùng các miền chuẩn Supabase và Workers. Khi có địa chỉ thật, thu hẹp `connect-src` về đúng máy chủ. Với tên miền tùy chỉnh phải thêm đúng nguồn trước khi dựng lại. PDF.js chạy trên worker của trang, ảnh và media cục bộ dùng Blob. Video chỉ nhúng từ YouTube. Không nới CSP toàn cục khi gặp lỗi một miền.

## Nghiệm thu và quay lui

1. Mở URL HTTPS bằng hồ sơ thử. Kiểm tra trang chủ, tạo bài, tải lại, nhập PDF mẫu, xem ảnh, phát âm thanh và thử xuất nhập. Kiểm tra bàn phím, màn hình nhỏ và nhật ký trình duyệt. Chỉ thử tính năng trực tuyến có sẵn và được phép.
2. Kiểm tra Network tại `/`, `/index.html`, `/sw.js` và `/registerSW.js` có `Cache-Control: no-store`. Kiểm tra HTML có CSP, JS và tệp worker PDF có MIME phù hợp. Nếu bị lặp header, kiểm tra các quy tắc cũ trong Dashboard trước khi thêm quy tắc mới.
3. Sau lần tải thành công, kiểm tra service worker đã kích hoạt. Đóng và mở lại ứng dụng, chuyển sang ngoại tuyến rồi thử đọc bài. Cache ngoại tuyến do ứng dụng quản lý tách biệt với cache HTTP. Không xóa dữ liệu trang để cập nhật.
4. Kiểm thử trước khi push vào `main`. Trong Deploys, đối chiếu mã commit với GitHub và kiểm tra trạng thái Live. Nếu có lỗi, tạm dừng phát hành và quay về bản triển khai đã xác minh ở Dashboard. Đóng hết tab cũ rồi kiểm tra lại khi có mạng. Quay lui giao diện không đảo ngược phiên bản IndexedDB. Nếu định dạng dữ liệu đã đổi, giữ nguyên hồ sơ đang dùng và thử bản sao tương thích ở hồ sơ khác trước.
