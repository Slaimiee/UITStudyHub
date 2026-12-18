# UITStudyHub

[Kế hoạch](PLAN.md) · [Lộ trình và từng phase](ROADMAP.md) · [Lịch sử](CHANGELOG.md) · [Kiến trúc](docs/architecture/DATABASE.md)

## Bản thử nghiệm 0.10.0-rc.1

Sổ tay lưu theo địa chỉ web và hồ sơ trình duyệt. Trước khi chuyển từ localhost sang Render, vào **Dữ liệu → Xuất toàn bộ kèm tệp** rồi thử khôi phục ở địa chỉ mới. Bản sao chứa dữ liệu riêng tư, chưa mã hóa.

- **Hôm nay → Tra cứu theo nguồn** tìm đoạn trong bài hoặc PDF có văn bản. Mô hình cục bộ chỉ xếp hạng nếu trình duyệt hỗ trợ và người dùng bật. Gắn URL NotebookLM trong Thư viện để mở notebook của môn.
- Mở **Tài khoản** để đăng nhập bằng email hoặc Google. Đồng bộ tệp trong **Dữ liệu** cần Worker và chủ kho đã xác minh.
- Chạy `npm ci`, `npm test`, `npm run build`, `npm run preview`. Mở bản preview khi có mạng để lưu ứng dụng ngoại tuyến. Xem **Dữ liệu → Trạng thái ứng dụng** để kiểm tra.

[Đưa lên Render](RENDER.md) · [Kết nối dịch vụ](CLOUD.md) · [Kiểm thử tải](LOAD.md) · [Phát hành và quay lui](RELEASE.md)

## Luyện và đo · 0.5.0

- **Đề thi** → Thêm câu hỏi → Trắc nghiệm một đáp án. Gắn tài liệu nguồn, nhập 2–6 lựa chọn khác nhau, chọn đáp án đúng và chỉ chọn Chính thức khi đã kiểm tra nguồn. Ứng dụng kiểm tra cấu trúc, người biên soạn chịu trách nhiệm đối chiếu nội dung. Tạo và chốt đề chỉ gồm các câu đủ điều kiện. Đề cũ chưa có lựa chọn cần soạn đề mới để thi.
- Chọn 1–180 phút. Chỉ nút Tạm dừng mới dừng đồng hồ. Nếu đóng trang, khi mở lại sau hạn, bài được chốt theo thời điểm hết giờ. Mở lại từ Đề thi. Mỗi câu có trọng số bằng nhau, bỏ trống tính sai. Sau khi nộp, xem lời giải, mở nguồn và ghi nguyên nhân sai.
- **Sổ tay** → mở bài → chọn một đoạn → Tạo thẻ từ đoạn đã chọn. Đoạn văn điền sẵn vào đáp án. Dùng Đánh dấu đã đọc để ghi tiến độ riêng.
- **Ôn tập** gộp thẻ, câu sai ở lượt thi gần nhất của mỗi đề và hạn việc. Phiên ngắn dự trù một phút mỗi thẻ, hai phút mỗi câu thi. Quên thì ôn lại sau 10 phút, nhớ liên tiếp thì hẹn sau 1, 3, 7, 14 và 30 ngày. Ôn lại giữ nguyên điểm thi.
- **Báo cáo** lọc theo môn và kỳ. Đọc bài, tự nhớ và điểm thi là ba chỉ số riêng. Mỗi chủ đề chỉ tính một lần trong mỗi đề đã chốt.
- Đọc được bản sao v1–4. Sao lưu trước khi đổi phiên bản. Bản cũ không đọc được dữ liệu v5. Chỉ dùng cho tự luyện, đồng hồ dựa trên thiết bị.

## Thư viện và đề thi

1. Mở **Thư viện → Thêm tài liệu** sau khi tạo môn. Chọn tệp hoặc liên kết HTTPS, ghi nguồn và quyền sử dụng. Gắn vào một bài nếu muốn quay lại từ sổ tay. Chỉ nhập học liệu được phép và đề đã công bố. Liên kết đến Drive, OneDrive, NotebookLM hoặc website khác giữ nguyên quyền của trang gốc, không tạo bản sao ngoại tuyến. Video YouTube chỉ kết nối khi chọn tải trình phát hoặc mở nguồn.
2. PDF được đọc theo khoảng byte trên máy, hiển thị từng trang và tìm trong lớp chữ của tài liệu đang mở. Chọn **Ghim trang** để lưu mốc. PDF quét chưa có OCR. Word, PowerPoint giữ tệp gốc để tải về, chưa chuyển đổi sang HTML. Ảnh có bản xem thu nhỏ tạm. Tệp media hỗ trợ tùy codec trình duyệt. Kiểm tra đầu tệp không thay thế quét mã độc.
3. Mở **Đề thi**, tạo câu hoặc lấy từ câu tự hỏi. Gắn chương, nguồn, trang, nhãn đáp án và lời giải. Có thể lọc câu đang thiếu đáp án. Tạo đề theo kỳ, lớp và loại thi, chọn câu từ kho. Khi chốt, đề giữ nguyên phiên bản câu và lời giải. Không thể gỡ tài liệu đang được dùng làm nguồn. Đề đủ điều kiện sẽ có nút Bắt đầu thi thử.
4. **Thư viện → Dung lượng** đếm tệp duy nhất theo SHA-256 trong hồ sơ trình duyệt. Tệp dùng ở hai môn được tính vào từng môn nhưng chỉ chiếm dung lượng một lần. Gỡ tham chiếu không xóa ngay tệp. Kiểm tra tệp không còn tham chiếu và sao lưu trước khi xác nhận xóa. Tệp đã gỡ hết tham chiếu không được đưa vào bản sao.
5. Đồng hồ dung lượng cục bộ dùng số thực. Phần R2 là mô phỏng theo đầu vào, không lấy số liệu từ tài khoản. Ngưỡng 50%, 75%, 90% và 100% áp dụng riêng cho từng đồng hồ. Chi phí thực của dịch vụ cloud do ứng dụng sử dụng hiện bằng 0 USD.

## Học thử

1. Tại **Hôm nay**, tạo môn với mã, tên, năm học và kỳ. Khi kho trống có thể chọn **Thêm bài mẫu** để lưu 6 bài, 10 câu tự soạn của IT004 và IT007. Nếu đã có dữ liệu, muốn thử bộ mẫu thì dùng hồ sơ trình duyệt riêng.
2. Mở môn, thêm chương và tạo bài. Dùng mũi tên để xếp chương hoặc bài trong từng chương. Từ **Sửa bài**, chọn **Chuyển chương** nếu cần di chuyển bài.
3. Gõ Markdown và xem trước bên cạnh hoặc bên dưới trên màn hình nhỏ. HTML thô bị vô hiệu hóa. Hình và liên kết ngoài không được tải từ nội dung ghi chú.
4. Tạo câu tự hỏi, điền lời giải, chọn **Đọc bài** rồi **Tự kiểm tra**. Sau khi mở đáp án, chọn **Chưa nhớ** để thêm vào sổ sai hoặc **Đã nhớ** để rời hàng đợi. Mở câu để xem lịch sử chấm.
5. **Học tiếp** mở lại bài và vị trí cuộn đã lưu. Đổi cỡ chữ bằng A− và A+. Vị trí có thể xê dịch khi đổi chiều rộng, cỡ chữ hoặc sửa nội dung.
6. **Lưu trữ môn** ẩn bài và câu sai của riêng kỳ đó. Mở biểu tượng các lớp ở góc trên bên phải để khôi phục.

## Chạy trên máy

Đã kiểm tra với Node.js 26.13.1 và npm 12.2.2. Cài theo tệp khóa bằng `npm ci`, sau đó chạy `npm run dev`. Mở [UITStudyHub trên máy](http://127.0.0.1:5173/). Dùng `npm test` để kiểm thử kho và `npm run build` để kiểm tra TypeScript rồi xuất bản dựng vào dist.

## Giữ dữ liệu

- Ghi chú tự lưu sau khoảng 450 ms ngừng gõ. Đợi **Đã lưu trên máy** trước khi đóng. Nếu lỗi ghi, giữ trang mở và tải bản nháp. Kho IndexedDB gắn với trình duyệt, hồ sơ và địa chỉ cụ thể. Đổi tên máy chủ hoặc cổng sẽ thấy kho khác.
- Chọn **Dữ liệu → Xuất toàn bộ kèm tệp** trước khi đổi máy, xóa dữ liệu trình duyệt hoặc khôi phục. Bản .uitpack v5 gồm danh mục và một bản mỗi tệp đang được tham chiếu. Khi nhập sẽ kiểm tra SHA-256, quan hệ môn và nguồn rồi chờ xác nhận. JSON chỉ chứa dữ liệu cấu trúc và cần tệp đã có tại đích. Cả hai định dạng đều không mã hóa. Không đưa bản sao vào Git.
- Giới hạn bản cục bộ là 5 MiB cho dữ liệu cấu trúc, 64 MiB mỗi tệp và 256 MiB cho tổng tệp gồm cả tệp không còn tham chiếu. Đây là trần thử nghiệm, trình duyệt có thể cấp ít hơn. Bản mới không tự xóa tệp cũ để nhường chỗ. Hãy dùng hồ sơ riêng trên máy dùng chung.
- Nhập tệp chỉ hiện xem trước. **Xác nhận thay thế** sẽ thay toàn bộ kho hiện tại. Có thể hủy trước khi xác nhận. Dữ liệu v1 và v2 được đưa vào kỳ “Chưa xếp kỳ” theo tên môn cũ. Bản v3 chứa chương, vị trí đọc, câu hỏi, lượt chấm và môn lưu trữ. Nếu một tab khác đã lưu, tải bản nháp trước khi tải lại tab cũ.
- Để dùng bản dựng có hỗ trợ ngoại tuyến, chạy `npm run build` rồi `npm exec --offline -- vite preview --host 127.0.0.1 --port 4173 --strictPort`. Mở [bản dựng](http://127.0.0.1:4173/) khi máy chủ chạy, chờ bộ nhớ đệm hoàn tất rồi tải lại. Cổng 4173 có kho khác cổng 5173. Dùng .uitpack để chuyển. Chế độ phát triển không lưu ngoại tuyến giao diện.
- Supabase đã có dự án riêng. Kiểm tra đồng bộ R2 thực tế ở [Phase 11](docs/phases/PHASE-11.md). Xem [kiến trúc và chi phí](docs/architecture/STORAGE.md#hybrid-storage).

## Kiểm chứng giai đoạn 4

Ngày 17/12/2026, bản 0.4.0 qua kiểm tra TypeScript, dựng Vite và 16 bài thử tự động. Playwright dùng hồ sơ riêng và tài liệu tổng hợp trên bản dựng ở cổng 4173.

| Tình huống | Kết quả |
|---|---|
| PDF và không có mạng | Tìm HAVING ở trang 2, ghim, ngắt mạng, tải lại và mở đúng trang. Thử thêm PDF lớn hơn một phần đọc 128 KiB |
| Chống trùng và phục hồi | Hai tham chiếu dùng một tệp gốc. Xuất .uitpack rồi nhập ở hồ sơ trống, vẫn mở đúng trang đã ghim |
| Nguồn ngoài | Bốn liên kết Drive, OneDrive, NotebookLM và web khác không phát sinh yêu cầu tới trang đích khi lưu |
| Đề thi | Đổi câu trong kho không làm đổi đề đã chốt. Câu có nguồn dẫn tới đúng trang 2 và chặn gỡ nguồn đang dùng |
| Quản lý kho | Tệp mất tham chiếu được liệt kê và chỉ xóa sau xác nhận. Mô phỏng vượt hạn mức A hiển thị cảnh báo |
| Hồi quy | Thử lại luồng tự ôn, xuất nhập JSON không kèm tệp và dữ liệu sai phiên bản. Không có lỗi console trong các luồng kiểm tra |

Chưa kiểm thử tải nhiều năm, dịch vụ từ xa, thiết bị thật hoặc sự tương thích của mọi mã hóa âm thanh và video. Số liệu R2 là dự toán theo [bảng giá và giả định](docs/architecture/STORAGE.md#hybrid-storage).

## Kiểm chứng giai đoạn 3

Các bài thử tự động nằm trong src/study.test.ts và src/storage.test.ts. Đối chiếu [tiêu chí nghiệm thu](docs/phases/PHASE-00.md#mvp) với các kiểm tra Playwright ngày 17/12/2026 trên hồ sơ tách biệt.

| Nhóm | Kết quả quan sát |
|---|---|
| NOTE-001–002 | Hai kỳ IT004 độc lập, đổi thứ tự chương và bài, lưu trữ kỳ 2 rồi tải lại vẫn tìm được bài kỳ 1 |
| NOTE-003–004 | Tiếng Việt và khối SQL hiển thị, script không chạy. Khi giả lập hết dung lượng, nội dung vẫn có trong tệp nháp, không báo lưu thành công |
| DASH-001, DATA-002 | Đóng tab rồi mở lại cùng kích thước, Học tiếp khôi phục đúng vị trí 780 px |
| EDIT-001, DRILL-001–002 | Chưa mở lời giải thì không có nút tự chấm. Quên hai lần rồi nhớ một lần cho số mục lần lượt 1, 1, 0 và giữ 3 lượt |
| DATA-001 | Bản xuất 6 bài, 10 câu phục hồi sang hồ sơ mới có nội dung khớp. Bản sai phiên bản, trùng mã hoặc hủy nhập không ghi đè |
| UI-001–002 | Thử đổi cỡ chữ, kiểm tra chiều rộng và đi hết phiên tự chấm bằng Tab, Enter ở 360, 768, 1440 px |

Chưa thử trên điện thoại thật hoặc với 5 sinh viên. Trước khi mở rộng kho tài liệu, cần đánh giá khả năng tự hoàn thành hai luồng ở mục 4 của kế hoạch. Không dùng kết quả tự động để suy ra tỷ lệ người dùng thành công.

[Kế hoạch](PLAN.md) · [NotebookLM và kho tri thức](docs/architecture/AI.md#knowledge) · [Học liệu](docs/phases/PHASE-00.5.md) · [Thiết kế](docs/phases/PHASE-01.md)
