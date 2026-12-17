# Phase 8 · Kiểm tra tải cục bộ

**Kết quả**. Thời gian tìm kiếm p95 sau lập chỉ mục là 0,531 ms, đạt ngưỡng 300 ms ở mục 16 của kế hoạch. Tổ chức bên trong PDF ảnh hưởng lớn đến số byte cần đọc trước khi hiển thị trang đầu tiên.

## Cách đo

Chạy `npm test -- src/load.test.ts --reporter=verbose` trên máy đã cài phụ thuộc theo tệp khóa. Lượt đo riêng ngày 17/12/2026 dùng Windows x64, Intel Core Ultra 7 255H, 16 bộ xử lý logic theo Node, khoảng 15 GiB RAM khả dụng cho hệ điều hành, Node.js 26.13.1, Vitest 4.1.12 và PDF.js 6.5.438. Tệp và chuỗi thử được tạo trong bộ nhớ. Không sử dụng học liệu cá nhân hay mạng.

## Tìm kiếm

Chỉ mục chứa nội dung của 10.000 câu hỏi tiếng Việt và tiêu đề của 1.000 tài liệu giả lập. Thời gian lập chỉ mục là 230 ms. Mỗi truy vấn chọn danh sách ứng viên ngắn nhất theo cụm ba ký tự rồi kiểm tra chuỗi liên tiếp. Từ khóa dưới ba ký tự dùng văn bản đã chuẩn hóa. Các truy vấn không phân biệt dấu tiếng Việt và chữ hoa, giữ thứ tự đầu vào.

Đối chiếu 12 truy vấn với kết quả quét tuần tự trước khi đo. Có trường hợp mã môn, từ khóa phổ biến, nhãn tài liệu, một ký tự và không có kết quả. Lặp 30 vòng, lấy 360 mẫu bằng đồng hồ hiệu năng, trả đầy đủ kết quả. p95 là mẫu thứ 342 sau sắp xếp tăng dần.

| Chỉ số | Thời gian |
|---|---:|
| Trung vị | 0,093 ms |
| p95 | 0,531 ms |
| Lớn nhất | 1,724 ms |

Số đo chỉ bao gồm hàm tìm kiếm, chưa tính IndexedDB, tải kho, bộ nhớ đỉnh, kết xuất React hoặc độ trễ từ bàn phím tới màn hình. Chi phí lập chỉ mục lần đầu có thể làm khựng giao diện nếu lặp lại ở mỗi lần gõ. Chỉ tạo lại khi bộ dữ liệu đổi. Nếu gặp hiện tượng chậm trên máy yếu, đo lại trong trình duyệt và cân nhắc lập chỉ mục ở luồng nền.

## PDF 200 trang

Hai tệp 2.289.468 byte có cùng nội dung từng trang gồm tiêu đề, 44 dòng chữ và 512 cột đồ họa vector. Mỗi lần đọc yêu cầu từng vùng 128 KiB, tắt tải trước và truyền liên tục. Thử PDF.js bản legacy cho Node, kiểm tra nội dung đầu và cuối trên cả 200 trang và vẽ trang 1, 100, 200 lên canvas tỷ lệ 1 với kiểm tra điểm ảnh. Giải phóng trang sau khi xử lý.

| Cách tổ chức | Mô tả trang tập trung đầu tệp | Mô tả trang xen kẽ nội dung |
|---|---:|---:|
| Byte đã đọc đến khi trích chữ trang đầu | 192.316 | 2.289.468 |
| Mở tài liệu | 166 ms | 23 ms |
| Đọc và trích chữ trang đầu sau mở | 85,06 ms | 13,22 ms |
| p95 đọc và trích chữ mỗi trang | 6,984 ms | 6,020 ms |
| Vẽ trang 1 / 100 / 200 (ms) | 590 / 49 / 50 | 59 / 52 / 47 |
| Tổng mở, đọc, vẽ mẫu và kiểm tra | 1.919 ms | 1.094 ms |

Ở lượt đầu, PDF.js có thể phải khởi tạo thêm bộ dựng hình và phông chữ. Hai tệp chạy nối tiếp nên không dùng chênh lệch thời gian để kết luận cấu trúc nào vẽ nhanh hơn. Khi mô tả trang xen kẽ, thư viện đã yêu cầu toàn bộ tệp ngay khi đọc trang đầu. Cả hai trường hợp đều đọc hết tệp khi quét toàn văn. Đọc theo vùng không đảm bảo giới hạn byte cố định cho mọi PDF. Chưa đo PDF quét ảnh, thiết bị di động thật, độ trễ truy cập R2 hay tải đồng thời nhiều người.
