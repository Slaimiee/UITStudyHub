# UITStudyHub

Giai đoạn 3 · Sổ tay cá nhân theo môn và học kỳ, soạn Markdown, tự hỏi và ôn lại câu sai. Ứng dụng dùng React, TypeScript, Vite và IndexedDB, không gửi ghi chú đến dịch vụ AI.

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
- Chọn **Dữ liệu → Xuất bản sao** trước khi đổi máy, xóa dữ liệu trình duyệt hoặc khôi phục. Tệp JSON không mã hóa, giới hạn kho bản thử 5 MiB. Không đưa bản sao vào Git.
- Nhập tệp chỉ hiện xem trước. **Xác nhận thay thế** sẽ thay toàn bộ kho hiện tại. Có thể hủy trước khi xác nhận. Dữ liệu v1 và v2 được đưa vào kỳ “Chưa xếp kỳ” theo tên môn cũ. Bản v3 chứa chương, vị trí đọc, câu hỏi, lượt chấm và môn lưu trữ. Nếu một tab khác đã lưu, tải bản nháp trước khi tải lại tab cũ.
- Không cần khóa, tài khoản AI hay Supabase để chạy. Chưa có đồng bộ, dịch vụ AI, bộ nhớ ngoại tuyến cho giao diện hoặc triển khai công khai. Supabase được chọn làm nguồn chuẩn khi bắt đầu đồng bộ.

## Kiểm chứng giai đoạn 3

Các bài thử tự động nằm trong src/study.test.ts và src/storage.test.ts. Đối chiếu [tiêu chí nghiệm thu](PHASE-0.md#mvp) với các kiểm tra Playwright ngày 17/12/2026 trên hồ sơ tách biệt.

| Nhóm | Kết quả quan sát |
|---|---|
| NOTE-001–002 | Hai kỳ IT004 độc lập, đổi thứ tự chương và bài, lưu trữ kỳ 2 rồi tải lại vẫn tìm được bài kỳ 1 |
| NOTE-003–004 | Tiếng Việt và khối SQL hiển thị, script không chạy. Khi giả lập hết dung lượng, nội dung vẫn có trong tệp nháp, không báo lưu thành công |
| DASH-001, DATA-002 | Đóng tab rồi mở lại cùng kích thước, Học tiếp khôi phục đúng vị trí 780 px |
| EDIT-001, DRILL-001–002 | Chưa mở lời giải thì không có nút tự chấm. Quên hai lần rồi nhớ một lần cho số mục lần lượt 1, 1, 0 và giữ 3 lượt |
| DATA-001 | Bản xuất 6 bài, 10 câu phục hồi sang hồ sơ mới có nội dung khớp. Bản sai phiên bản, trùng mã hoặc hủy nhập không ghi đè |
| UI-001–002 | Thử đổi cỡ chữ, kiểm tra chiều rộng và đi hết phiên tự chấm bằng Tab, Enter ở 360, 768, 1440 px |

Chưa thử trên điện thoại thật hoặc với 5 sinh viên. Trước khi mở rộng kho tài liệu, cần đánh giá khả năng tự hoàn thành hai luồng ở mục 4 của kế hoạch. Không dùng kết quả tự động để suy ra tỷ lệ người dùng thành công.

[Kế hoạch](PHASE-0.md) · [NotebookLM và kho tri thức](PHASE-0.md#knowledge) · [Học liệu](PHASE-0.5.md) · [Thiết kế](PHASE-1.md)
