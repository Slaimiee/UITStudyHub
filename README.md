# UITStudyHub

Giai đoạn 2 · Nền tảng sổ tay cá nhân bằng React, TypeScript và Vite. Có thể tạo bài, sửa ghi chú văn bản thuần, mở lại bài đã lưu, chuyển sáng tối và xuất nhập dữ liệu. IT004 và IT007 là hai bài mẫu tự soạn. Chỉ khi chọn **Lưu bài** thì bài mẫu mới vào kho cá nhân.

## Chạy trên máy

Đã kiểm tra với Node.js 26.13.1 và npm 12.2.2. Cài theo tệp khóa bằng `npm ci`, sau đó chạy `npm run dev`. Mở [UITStudyHub trên máy](http://127.0.0.1:5173/). Dùng `npm test` để kiểm thử kho và `npm run build` để kiểm tra TypeScript rồi xuất bản dựng vào dist.

## Giữ dữ liệu

- Nhấn **Lưu bài** và đợi thông báo đã lưu. Chưa tự lưu. Kho IndexedDB gắn với trình duyệt, hồ sơ và địa chỉ cụ thể. Đổi tên máy chủ hoặc cổng sẽ thấy kho khác.
- Chọn **Dữ liệu → Xuất bản sao** trước khi đổi máy, xóa dữ liệu trình duyệt hoặc khôi phục. Tệp JSON không mã hóa, giới hạn kho bản thử 5 MiB. Không đưa bản sao vào Git.
- Nhập tệp chỉ hiện xem trước. **Xác nhận thay thế** sẽ thay toàn bộ kho hiện tại. Có thể hủy trước khi xác nhận. Định dạng v1 có danh sách bài, v2 thêm mã bài hiện tại. Nếu một tab khác đã lưu, tải bản nháp trước khi tải lại tab cũ.
- Không cần khóa, tài khoản AI hay Supabase để chạy. Chưa có đồng bộ, dịch vụ AI, bộ nhớ ngoại tuyến cho giao diện hoặc triển khai công khai. Supabase được chọn làm nguồn chuẩn khi bắt đầu đồng bộ.

## Kiểm chứng giai đoạn 2

Đã kiểm thử nâng bản sao, xuất nhập, xung đột phiên và dữ liệu hỏng. Playwright kiểm tra lưu tiếng Việt qua tải lại, tải tệp, từ chối tệp lỗi, hủy, khôi phục v1, mô phỏng lỗi ghi và bố cục 360, 768, 1280 px. Chưa thử trên thiết bị thật. Bài tự hỏi và sổ sai thuộc giai đoạn 3, hiện chỉ có trong bản mẫu thiết kế.

[Kế hoạch](PHASE-0.md) · [NotebookLM và kho tri thức](PHASE-0.md#knowledge) · [Học liệu](PHASE-0.5.md) · [Thiết kế](PHASE-1.md)
