# Phase 13 · Nhập nguồn và tạo học phần

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

**Đầu vào** · [Phase 12](PHASE-12.md) · [Yêu cầu sản phẩm](../../PLAN.md#learning-ai)

## Kết quả cần có

Smart Import, truy xuất có nguồn, tạo chương, mục, bài học và lộ trình có thể duyệt

## Công việc

- [x] Nhận tệp, thư mục, website và video có nguồn hợp lệ.
- [x] Cho duyệt phân loại, xử lý tệp trùng, sai môn và thiếu dữ kiện.
- [x] Lập chỉ mục, giữ vị trí trích dẫn, sinh và chỉnh sửa cấu trúc học phần.

## Nghiệm thu

- [x] Nhập bộ IT004 có bản trùng, tệp sai môn và nguồn thiếu. Chọn chuyển hoặc tạo môn, sửa một mục và mở đúng trang gốc

[Kiến trúc AI](../architecture/AI.md#knowledge)

## Đã nghiệm thu ngày 23/12/2026

- Mã nguồn b01af3d và 0c7744e. Worker đồng bộ đã nhận cấu trúc chỉ mục mới. Không cần duyệt lại khi bắt đầu Phase 14.
- 152 kiểm thử qua, build thành công. Playwright trên bản xem thử chặn kết nối ngoài, nhập hai bản cùng PDF IT004 bốn trang, nhận diện trùng, chuyển tệp mẫu IT007 sang môn tương ứng, giữ video thiếu lời thoại ngoài đợt lưu, đổi tên bài rồi mở đúng trang 2. Giao diện nhập ở 375 px không tràn ngang. Không đưa học liệu vào Git.
- Đã chạy Ollama thật với ví dụ SQL tự soạn, nhận bản nháp mục tiêu, tiên quyết, trọng tâm, nội dung và tự kiểm. Đã dừng máy chủ sau thử nghiệm. Xem [cách mở trợ lý](../architecture/LOCAL-AI.md). Chất lượng nội dung cần người học kiểm tra.
- Website và YouTube cần đoạn trích hoặc transcript hợp lệ do người học cung cấp. Với bản quét và ảnh, dùng OCR trên máy rồi nhập lại hoặc dán văn bản kèm [Trang 2], [Slide 3] hay mốc 01:20. Không tự lấy nội dung có giới hạn truy cập. Chỉ mục tính vào giới hạn 5 MiB của sổ. Khi thay nguồn, bản cũ vẫn mở được nhưng được đánh dấu và không dùng cho tra cứu mới.
