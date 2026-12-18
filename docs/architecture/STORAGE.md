# Lưu trữ, chi phí và hiệu năng

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Hồ sơ nghiên cứu ban đầu. Các số mục gốc được giữ để tra cứu. Xem [quyết định hiện hành](../../PLAN.md) trước khi áp dụng. Mốc chi phí giữ theo ngày khảo sát. Xem [kết nối đám mây](../../CLOUD.md) và [nghiệm thu Phase 11](../phases/PHASE-11.md).

<a id="hybrid-storage"></a>

### 14.2. Kho tài liệu nhiều năm · Hybrid Storage

**Quyết định 17/12/2026.** Ngân sách tự động bằng 0 USD. Bắt đầu bằng IndexedDB và liên kết HTTPS. Không đăng ký, thêm thẻ, tạo bucket, tạo dự án hay cấp khóa. Khi được duyệt riêng, Supabase PostgreSQL là nguồn chuẩn cho người dùng, môn và kỳ, bài, câu hỏi, đề, lời giải, lượt làm, quyền, hạn mức và tham chiếu. Cloudflare R2 Standard là kho chính cho PDF, Word, PowerPoint, ảnh, audio và tệp lớn. Không lưu base64, bản trích xuất đầy đủ hoặc URL ký trong bảng nghiệp vụ.

| Lớp | Trách nhiệm và điều kiện thay thế |
|---|---|
| Tài liệu | Mỗi tham chiếu gắn chủ sở hữu, lần học, bài hoặc đề, tên gốc, xuất xứ, quyền dùng, mốc trang/giây. Một tệp có nhiều tham chiếu. Liên kết Google Drive, OneDrive, NotebookLM và web khác chỉ lưu địa chỉ, không tự sao chép, tải thử, chia sẻ hay cấp quyền. Mở ở tab riêng. Không đưa liên kết riêng vào log |
| StorageProvider | Tách định danh logic khỏi khóa nhà cung cấp. Hợp đồng đọc, ghi, liệt kê, xóa và khả năng đọc khoảng byte. Bản local dùng Blob IndexedDB. Khi chuyển R2, thêm adapter máy chủ và bảng ánh xạ mã đối tượng, phiên bản, dung lượng, SHA-256, trạng thái. Giao diện không giữ bí mật hay phụ thuộc tên bucket |
| Khử trùng | Kiểm tra nội dung trước khi lưu. Phía cloud chỉ so trong phạm vi chủ sở hữu sau xác thực, khóa duy nhất theo cặp chủ sở hữu và hash. Máy chủ kiểm tra lại byte và hash trước khi chốt. Khóa vật lý ngẫu nhiên, không tiết lộ sự tồn tại qua kết quả, thời gian hay phí của tài khoản khác. Dùng RLS cho mọi quan hệ. Trên máy chỉ có một hồ sơ cục bộ, dùng hồ sơ trình duyệt riêng trên máy dùng chung |
| Đọc và ghi | Tệp riêng trong bucket không công khai. Kiểm tra quyền với từng đối tượng trước khi phát [URL ký](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) theo thao tác, ví dụ 60 giây. Ai giữ URL có thể dùng đến hạn. Khi cần thu hồi tức thời dùng cổng kiểm tra từng lần đọc. Không ghi URL vào cache hay nhật ký. Chặn HTML, mã thực thi, loại tệp và chữ ký sai. Cách ly và quét trước chia sẻ |
| Hiệu năng | Xem trước ảnh thu nhỏ khi vào vùng nhìn, nén WebP cho bản xem, giữ bản gốc. PDF đọc trang cần thiết, dùng HTTP Range và 206 khi ở xa. Cache riêng theo người và phiên bản, giới hạn LRU, xóa khi đăng xuất. Bản offline lưu giao diện và tệp được chọn. Tệp lớn dùng [multipart](https://developers.cloudflare.com/r2/objects/multipart-objects/) phần 8 MiB, lưu upload ID và ETag từng phần, tiếp tục phần thiếu sau khi kiểm quyền, hủy phiên bỏ dở. Mỗi phần tính thao tác |
| OCR và RAG | Trích chữ từng trang theo nhu cầu. Bản OCR nén, ảnh xem trước và văn bản theo trang lưu ở kho đối tượng, tái tạo theo hash + phiên bản bộ trích. SQL chỉ lưu mục lục và trạng thái. Không tạo embedding mặc định. Khi cần, chỉ nhúng phần đã chọn, loại trùng trong từng chủ, tách chỉ mục vector khỏi CSDL nghiệp vụ nếu có nguy cơ vượt ngân sách. Kiểm quyền trước truy xuất và xóa chỉ mục khi thu hồi nguồn |

**Quản lý hạn mức**. Tách dung lượng vật lý duy nhất khỏi dung lượng tham chiếu theo môn. Hiển thị theo chủ, loại tệp, tệp lớn, số bản dùng chung và tệp không còn tham chiếu. Tổng theo môn có thể lớn hơn tổng vật lý. Theo tháng ghi riêng byte truyền, lượt đọc B, lượt ghi/liệt kê A, dung lượng còn lại và dự toán. Dữ liệu local chỉ là số đo tại ứng dụng, không đại diện hóa đơn cloud. Khi triển khai cloud, lấy số liệu nhà cung cấp cho toàn tài khoản, kể cả bản sao và thao tác nền.

- Cảnh báo riêng cho từng tài nguyên ở 50% (thông tin), 75% (ưu tiên liên kết), 90% (ngừng tạo bản phụ và đồng bộ nền) và 100% (chặn tác vụ làm tăng phí). Dự trữ dung lượng và số thao tác nguyên tử trước khi ký, kiểm tra độ dài thực và giải phóng khi hết hạn. Tính cả phần đang tải, giới hạn tần suất và số phiên đồng thời. Khi số liệu thiếu hoặc trễ, từ chối phát sinh thêm chi phí. Vẫn cho xuất dữ liệu có sẵn trên máy.
- Hạn mức miễn phí dùng chung, không nhân theo số người. Đặt trần nội bộ thấp hơn giới hạn nhà cung cấp và không tự nâng gói. Cảnh báo thanh toán không phải cơ chế chặn cứng. Chỉ lưu local và liên kết ngoài khi không chấp nhận bất kỳ rủi ro hóa đơn nào.
- Sao lưu bằng danh mục có phiên bản và tệp duy nhất theo hash. Khi chuyển nhà cung cấp, sao chép theo lô, kiểm tra số lượng, kích thước, checksum và quyền, thử khôi phục vào kho trống rồi đổi ánh xạ. Giữ bản cũ chỉ đọc để quay lui. Tệp mất tham chiếu cần rà soát lại sau thời gian chờ và kiểm tra bản sao trước khi xóa. Lưu bản sao mã hóa ngoài tài khoản chính. Trước khi mở cloud, thử hai người có cùng tệp, đọc chéo bị từ chối, chữ ký hết hạn, tải gián đoạn và hai phiên cùng chạm trần.

<a id="cost"></a>

## 16. Chi phí và hiệu năng

**Tra cứu 17/12/2026**, USD/tháng, chưa thuế. Đây là mô hình dự toán theo dung lượng, chưa phải báo giá chịu tải.

- [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) Free 500 lượt dựng/tháng. Dùng tên miền phụ sẵn có, không mua tên miền. [Supabase](https://supabase.com/pricing) Free 500 MB CSDL, 1 GB tệp, 5 GB truyền ra không cache. Pro từ 25 USD, 8 GB đĩa, 250 GB truyền ra. [Sao lưu](https://supabase.com/docs/guides/platform/backups) Pro 7 ngày, không gồm nội dung tệp.
- [R2 Standard](https://developers.cloudflare.com/r2/pricing/) miễn phí 10 GB-tháng, 1 triệu thao tác A và 10 triệu B, miễn phí truyền ra trực tiếp. Dùng giá 0,015 USD/GB-tháng tại ngày lập kế hoạch. Với đăng ký mới từ 01/01/2027 dự trù 0,0185 theo thông báo, kiểm tra lại trước khi mở.
- [Resend](https://resend.com/pricing) 3.000 thư/tháng và 100/ngày, gói Pro từ 20 USD. Mô hình giả định có sẵn miền gửi đã xác minh khi bật email. Nếu chưa có, cần dự toán tên miền riêng hoặc bỏ gửi thư trong thử nghiệm.
- [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) 0,75 USD đầu vào và 4,50 USD đầu ra mỗi triệu token. Giả định 10 lượt/người/tháng, mỗi lượt 2.000 token vào và 500 ra tính phí, thành 0,0375 USD/người. Không giả định API miễn phí. Chưa tính xử lý ảnh, công cụ, vector hay thử lại.

**Giả định**. Mỗi người hoạt động giữ 0,1 GB tệp, 0,5 MB dữ liệu gồm chỉ mục, 10 MB truyền ra từ CSDL, 20 ghi và 200 đọc tệp/tháng, 2 thư/tháng phân bố đều. Sao một bản tệp cùng dung lượng sang kho R2 riêng, tính chung hạn mức. Sao CSDL tải về thiết bị sẵn có. Chọn Pro từ 1.000 người để tránh sát hạn mức. OCR tại máy theo yêu cầu. Hosting tĩnh, miền phụ, băng thông trong định mức và OCR đều 0 USD ở từng hàng.

**Cách tính lại**. Với N người, tổng dung lượng hai bản tệp là 0,2 × N GB. Trừ 10 GB miễn phí một lần cho cả hai bản, nhân phần vượt với 0,015 USD. Chi phí AI bằng N × 10 × (2.000 × 0,75 + 500 × 4,50) / 1.000.000. Làm tròn đến cent sau khi tính tổng. Ví dụ 100 người dùng hết 10 GB cho bản chính nên toàn bộ 10 GB bản sao tính phí. Nếu lưu hoàn toàn tại máy như MVP thì không phát sinh các khoản đám mây này.

Người|CSDL|Tệp chính|Sao tệp tăng thêm|Email|Cơ bản|AI thêm|Có AI
---|---|---|---|---|---|---|---
1|0|0|0|0|0|0,04|0,04
10|0|0|0|0|0|0,38|0,38
100|0|0|0,15|0|0,15|3,75|3,90
1.000|25|1,35|1,50|0|27,85|37,50|65,35
10.000|25|14,85|15|20|74,85|375|449,85

Ở 10.000 người, giá R2 mới làm tổng tăng khoảng 6,97 USD. Nếu mỗi người lưu 1 GB thay vì 0,1 GB, riêng hai bản tệp tăng 270 USD theo giá cũ. Nếu lượt hỏi tăng gấp năm, AI lên 1.875 USD. Chưa tính máy xử lý nền, nâng CPU, giám sát trả phí, bản sao nhiều thế hệ hay nhân sự. Cần đo tải trước mốc 1.000 và 10.000. Một bản cùng nhà cung cấp chưa đủ cho sự cố mất tài khoản.

**Kiểm soát**. Giới hạn byte theo người và tệp, hạn mức token và số lượt theo ngày, đặt trước chi phí trước khi gọi, ngắt ở trần, báo 50/75/90/100%. Không tự nâng gói. Đo thời gian tìm với 10.000 câu, 1.000 tệp và PDF 200 trang trên thiết bị đã ghi cấu hình. Mục tiêu tìm tiêu đề p95 dưới 300 ms khi đã lập chỉ mục, không tải toàn kho lúc mở.

### 16.1. Chi phí riêng cho tệp · kiểm tra ngày 17/12/2026

[Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/) tính trung bình đỉnh dung lượng mỗi ngày trong 30 ngày, làm tròn lên theo đơn vị tính phí. Miễn 10 GB-tháng, 1 triệu A và 10 triệu B mỗi tháng. Phần vượt tính 4,50 USD/triệu A và 0,36 USD/triệu B, làm tròn lên từng triệu. Ví dụ 1.000.001 lượt A có thể tốn thêm 4,50 USD. Truyền ra trực tiếp miễn phí, không bao gồm dịch vụ trung gian. Không áp ưu đãi này cho Infrequent Access.

USD/tháng, 1 TB = 1.000 GB, giữ ổn định cả tháng, miễn phí chưa dùng nơi khác, thao tác dưới ngưỡng, chưa thuế, chưa gồm xử lý hay máy chủ. Với N bản cùng tài khoản, lấy số lớn hơn giữa 0 và (GB × N − 10) nhân đơn giá. Giữ bốn chữ số khi cần để thấy phép tính.

Dung lượng | Local hoặc chỉ liên kết¹ | R2 0,015 | R2 0,0185 | R2 0,0185 gồm một bản sao
---|---:|---:|---:|---:
1 GB|0|0|0|0
10 GB|0|0|0|0,185
50 GB|0|0,60|0,74|1,665
100 GB|0|1,35|1,665|3,515
500 GB|0|7,35|9,065|18,315
1 TB|0|14,85|18,315|36,815

¹ Chi phí bổ sung của website nếu đã có đủ dung lượng, không hứa trình duyệt lưu được 1 TB hoặc Drive miễn phí ở mọi quy mô. Khi giữ hai bản cùng tài khoản, chỉ 5 GB dữ liệu gốc đã dùng hết 10 GB miễn phí. Theo thông báo trên trang giá, thuê bao mới hoặc đăng ký lại từ 01/01/2027 dùng mức mới ngay. Thuê bao trước mốc này giữ mức cũ đến 15/03/2027 rồi chuyển mức mới.

**Điều kiện đăng ký.** [Cloudflare](https://developers.cloudflare.com/r2/get-started/) yêu cầu tài khoản, đăng ký R2 và hoàn thành checkout. [Chính sách thanh toán](https://developers.cloudflare.com/billing/understand/billing-policy/) cho phép kiểm tra trước phương thức thanh toán và tạm dừng khi xác minh thất bại. Dự kiến cần phương thức hợp lệ ngay cả khi dùng dưới mức miễn phí, không cam kết có thể mở không thẻ. [Supabase Free](https://supabase.com/pricing) có 500 MB CSDL mỗi dự án, 1 GB File Storage, 5 GB truyền ra và 5 GB truyền ra qua cache, dừng sau một tuần không hoạt động. [Điều kiện tổ chức](https://supabase.com/docs/guides/platform/billing-on-supabase) giới hạn hai dự án miễn phí hoạt động tính theo quyền Owner/Admin. Không thấy tài liệu này yêu cầu thẻ cho Free. Chưa kiểm tra checkout từng tài khoản. Không dùng 1 GB Supabase Storage làm kho song song với R2.
