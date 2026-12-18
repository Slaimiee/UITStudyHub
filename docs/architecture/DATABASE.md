# Công nghệ, kiến trúc và dữ liệu

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Hồ sơ nghiên cứu ban đầu. Các số mục gốc được giữ để tra cứu. Xem [quyết định hiện hành](../../PLAN.md) trước khi áp dụng. Lưu trữ chi tiết nằm trong [STORAGE.md](STORAGE.md).

## 11. Công nghệ

Web mở bằng trình duyệt. Ứng dụng máy tính cần cài theo hệ điều hành. Ứng dụng lai đóng gói giao diện web trong vỏ bản địa. PWA bổ sung khả năng cài và ngoại tuyến cho web. Backend phục vụ dữ liệu, không thay thế giao diện.

Điểm tư vấn = 30% độ phủ thiết bị + 25% tốc độ làm một mình cùng Codex + 20% bảo trì và mở rộng + 15% đọc và ngoại tuyến + 10% chi phí đầu kỳ. Năm điểm thành phần theo thứ tự này. Web nhắm trình duyệt Windows, Android, iOS. Đánh giá RAM/CPU tương đối cho cùng nội dung, chưa đo thực tế. Mọi phương án gọi AI qua máy chủ khi cần, cùng chi phí dữ liệu nếu dùng chung dịch vụ.

Phương án|Điểm thành phần|/10|Đánh đổi
---|---|---|---
[React](https://react.dev/) + TypeScript + Vite|10/9/9/9/10|9,4|Web tĩnh miễn phí, UI linh hoạt, tải vừa, cần tự chọn quy ước điều hướng và lưu trữ
[Next.js](https://nextjs.org/docs/app/guides/static-exports)|10/8/9/8/9|8,9|Tốt khi có trang công khai, xuất tĩnh được, tính năng máy chủ tăng công vận hành
[Vue + Nuxt](https://nuxt.com/)|10/8/9/8/9|8,9|Mẫu giao diện dễ đọc, tải vừa, cân nhắc nếu quen Vue, cần quản lý ranh giới máy khách
[SvelteKit](https://svelte.dev/)|10/8/8/9/10|8,95|Giao diện nhẹ, nên thử tích hợp trình soạn thảo trước khi chọn
[ASP.NET Core](https://dotnet.microsoft.com/en-us/apps/aspnet) + web|10/6/9/8/6|8,1|API mạnh, thêm tiến trình máy chủ và hai bộ công cụ, đáng chọn khi cần nghiệp vụ C# riêng
[Blazor](https://dotnet.microsoft.com/en-us/apps/aspnet/web-apps/blazor)|10/7/8/6/7|7,95|Dùng chung C#, WebAssembly tăng tải đầu, chế độ máy chủ phụ thuộc kết nối
[WPF + .NET](https://learn.microsoft.com/en-us/dotnet/desktop/wpf/overview/)|2/6/7/10/10|6,0|Chỉ Windows, UI bản địa và tệp cục bộ thuận lợi, không cung cấp website
[Tauri](https://tauri.app/)|7/6/7/10/8|7,3|Windows và di động qua WebView, cần kiểm thử từng nền tảng, thêm Rust và đóng gói
[Electron](https://www.electronjs.org/)|4/8/7/10/8|6,9|Desktop, Chromium và Node đi kèm, thường nặng RAM hơn, không giải quyết di động
[PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps) trên web đã chọn|10/8/8/9/10|8,95|Cài tùy trình duyệt, cache cần quản lý phiên bản, phải thử trên iOS

Chọn React + TypeScript + Vite vì thao tác đọc, sửa, tự ôn đều chạy được tại máy và chưa cần lập chỉ mục web công khai. Nếu ưu tiên C# cho portfolio, giữ giao diện web và xem lại ASP.NET Core khi xuất hiện nhu cầu API riêng. Trước khi chốt, so cùng một bài dài và PDF trên điện thoại yếu.

## 14. Kiến trúc đề xuất

Một ứng dụng chia theo mô-đun môn học, bài viết, luyện tập, dữ liệu. Các khối sau đường đồng bộ chỉ xuất hiện khi cần tài khoản.

```mermaid
flowchart TD
 U[Web React] --> M[Môn, bài, ôn tập]
 M --> L[IndexedDB và tìm theo tiêu đề]
 L --> X[Xuất và nhập bản sao]
 M -. Giai đoạn 4 .-> S[Đồng bộ có xác nhận]
 S --> A[Supabase Auth và API]
 A --> P[PostgreSQL với quyền từng dòng]
 A --> F[Hàm máy chủ kiểm tra quyền]
 F --> R[Kho tệp riêng R2]
 F --> J[Hàng đợi tác vụ]
 J --> T[Trích chữ và chỉ mục]
 T --> P
 F -. Giai đoạn 6 .-> I[AI có hạn mức]
 P --> B[Bản sao riêng]
 R --> B
```

- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) lưu dữ liệu theo trình duyệt. Lưu cục bộ trước, xuất tệp độc lập. Khi có PWA dùng Cache Storage cho vỏ ứng dụng theo phiên bản, dọn khi đăng xuất. SQLite phù hợp ứng dụng cài máy hoặc khi thực sự cần truy vấn phức tạp. Tránh hai kho chính trong bản đầu.
- [Supabase](https://supabase.com/docs) ghép PostgreSQL, xác thực và API. Quan hệ câu–chủ đề–lượt làm phù hợp bảng liên kết. [Firebase Firestore](https://firebase.google.com/docs/firestore) đáng cân nhắc nếu ưu tiên đồng bộ tài liệu ngoại tuyến, đổi lại phải thiết kế lại báo cáo liên bảng. Tự vận hành PostgreSQL cho quyền kiểm soát cao nhưng cần người vá lỗi và phục hồi.
- Cloudflare Pages phục vụ tĩnh. [Vercel](https://vercel.com/pricing) là lựa chọn khi chuyển sang Next.js, cần xem điều kiện gói trước phát hành. Khi duyệt cloud, dùng PostgreSQL cho dữ liệu có cấu trúc và R2 riêng cho tệp ngay từ đầu. Xem [kiến trúc lưu trữ](STORAGE.md#hybrid-storage).
- Tìm tiêu đề chuẩn hóa dấu, ưu tiên khớp nguyên văn và mã môn. Khi lớn dùng chỉ mục PostgreSQL theo quyền và trang, chỉ thêm tìm ngữ nghĩa khi đo thấy bỏ sót. Phân trang bằng khóa, danh sách ảo, tải ảnh thu nhỏ, chỉ vẽ vài trang PDF gần vùng nhìn. Tách xử lý nặng sang luồng nền, tác vụ có mã chống lặp, giới hạn thử lại. Chưa cần Redis.
- Khi chuyển lên đám mây, xuất bản sao trước, xác nhận tài khoản và số mục, nhập theo mã ổn định rồi đối chiếu. Phiên bản máy chủ khác bản nền thì giữ hai bản, cho so và chọn. Lượt làm chỉ nối thêm và loại trùng theo mã. Không tự đẩy ghi chú riêng lên kho nhóm.
- Codex hỗ trợ phát triển. AI trong sản phẩm là dịch vụ độc lập, mặc định tắt. Khi bật, lọc quyền trước truy xuất, lấy đoạn kèm trang, yêu cầu trích dẫn khớp và trả “chưa đủ căn cứ” khi thiếu. Duyệt thủ công trước khi đưa vào ngân hàng. Chỉ trừu tượng hóa nhà cung cấp ở một điểm.
- Git theo thay đổi nhỏ, kiểm thử tự động trước hợp nhất, môi trường thử dữ liệu giả tách khỏi thật. Nhật ký chỉ gồm mã yêu cầu, lỗi, thời gian và lượng dùng. Theo dõi lỗi lưu, hàng đợi và ngân sách. Phát hành theo nhóm nhỏ, giữ bản trước để quay lui.

## 15. Mô hình dữ liệu sơ bộ

Quan hệ|Quy tắc
---|---
Trường 1–n Môn, Người dùng 1–n Kỳ, Kỳ và Môn 1–n Lần học|Mã môn duy nhất trong trường, học lại tạo lần mới
Lần học 1–n Sổ 1–n Chương 1–n Bài 1–n Khối|Bài có phiên bản, liên kết bài–bài lưu mã ổn định
Tài liệu 1–n Phiên bản tệp 1–n Trang|Neo trích dẫn nối khối hoặc câu với phiên bản và trang
Đề n–n Phiên bản câu, Câu n–n Chủ đề|Bảng nối giữ thứ tự và điểm, đáp án có nguồn và trạng thái
Người 1–n Lượt làm 1–n Trả lời|Ghi cách chấm, thời gian, độ chắc và phiên bản câu
Người n–n Câu qua Trạng thái ôn|Một hàng mỗi cặp, sổ sai là truy vấn, không sao câu
Không gian n–n Người qua Thành viên|Vai trò và ngày hết hạn, lịch sử quyền tách khỏi nội dung

MVP chỉ cần hồ sơ cục bộ, kỳ, môn, lần học, chương, bài, khối tự hỏi và lượt tự chấm. Dùng mã duy nhất, thời gian cập nhật, phiên bản định dạng xuất. Sau này lập chỉ mục chủ sở hữu + kỳ, chương + thứ tự, người + ngày ôn, câu + lượt làm. Thử xóa bài có lịch sử, chuyển kỳ và thay đáp án cũ.
