# Phase 21 · Tiện ích do Agent tạo

## Tạo một tiện ích cá nhân

1. Mở Kho tiện ích, chọn **Dùng làm mẫu** hoặc sao chép một thư mục bên dưới. Mỗi thư mục có một tệp `extension.json`.
2. Yêu cầu Agent tạo bản riêng. Ví dụ “Dùng mẫu Lịch tuần, đổi mã thành lich-hk1, thêm buổi ôn IT007 ngày 2027-01-04 từ 09:00 đến 10:30 và nhắc trước một giờ. Chỉ tạo extension.json, giữ nguyên quyền hiện có.”
3. Kiểm tra tên, mã, tác giả, quyền và nội dung. Với bản mới, đặt `manifest.id` riêng. Khi cập nhật cùng mã, tăng phiên bản. Chọn đúng thư mục hoặc nhập gói `.uitext`, duyệt quyền và cài.
4. Mở tiện ích từ thanh bên, kiểm tra bản tóm tắt trên Hôm nay rồi mở lại cùng kho để đối chiếu dữ liệu đã lưu.

Agent thay đổi dữ liệu khai báo trong `view.config` bằng các kiểu giao diện đã được ứng dụng hỗ trợ. Người học tự cài đặt trên máy. Không cần sửa lõi hoặc triển khai web để thêm lịch hay bài học mới theo các mẫu này. Một kiểu khối hoàn toàn mới cần bổ sung bộ hiển thị đáng tin cậy vào SDK. MCP nội dung chưa tự cài tiện ích.

## Ba gói mẫu

- [Lịch tuần](../../examples/weekly-planner/extension.json) cho phép thêm, sửa, đánh dấu hoàn tất và xóa lịch học, thi, ôn tập, hạn nộp. Lịch bắt đầu từ thứ Hai, có cảnh báo trùng giờ. Khi tạo mới có thể lặp tối đa 20 tuần, mỗi lần là một mục riêng. Hỗ trợ tới 360 mục trong giới hạn lưu của SDK. Nhắc trong ứng dụng khi xem lịch hoặc widget. Đóng ứng dụng sẽ ngừng nhắc.
- [IT007 · Round Robin](../../examples/it007-round-robin/extension.json) cho phép thay Quantum, thời điểm đến và thời lượng CPU. Nhấn **Lưu bảng** để dùng lại. Thử tính thời gian chờ rồi mở biểu đồ Gantt, xem hàng đợi từng bước. Tiến trình đến đúng cuối lượt được xếp trước tiến trình vừa hết lượt. Với mẫu Quantum 2, thời gian chờ lần lượt là 4, 4, 2 và trung bình 3,33.
- [IT007 · Lập lịch CPU](../../examples/it007-learning-blocks/extension.json) gồm Markdown, LaTeX, mã nguồn, SQL, thẻ nhớ, câu trắc nghiệm, sơ đồ tư duy, lưu đồ, dòng thời gian, PDF, video, biểu đồ tương tác, mô phỏng, thi thử và gợi ý từng bước. PDF và video cần người học liên kết với tài liệu có sẵn sau khi cấp quyền. Mã nguồn và SQL chỉ để đọc. Chỉ hiện lời giải bài thi sau khi nộp. Đáp án vẫn nằm trong gói tự học.

Ví dụ `view.config` cho lịch cá nhân, dùng giờ địa phương. Đặt `reminder` thành `null` cho mục không cần nhắc.

```json
{
  "reminder": 60,
  "events": [
    {
      "id": "on-it007",
      "title": "Ôn Round Robin",
      "course": "IT007",
      "kind": "Ôn tập",
      "day": "2027-01-04",
      "time": "09:00",
      "end": "10:30",
      "reminder": 60,
      "done": false
    }
  ]
}
```

## Kiểm chứng

`npx vitest run src/extensions/examples` đạt 13/13 ca. Kiểm tra biên dịch và hiển thị hai chế độ của ba gói, 15 loại khối, ẩn lời giải, chặn nội dung không hợp lệ, lịch và lời nhắc, mô phỏng với Quantum 1–30, nhập hai gói tùy chỉnh qua SDK, lưu và mở lại với hai phạm vi kho tách biệt. Kiểm thử này dùng bộ nhớ mô phỏng. Cần đối chiếu thêm trên giao diện đã tích hợp, gồm mở PDF và video thực tế khi được cấp quyền.

28/12/2026 · Đã mở mô phỏng, câu hỏi và hai mục tài liệu trên Desktop QA 19. Kho chưa có PDF và video phù hợp. Đã sửa thông báo và kiểm thử hiển thị riêng khi thiếu quyền, khi thư viện trống và khi có hai tệp mẫu. Vẫn cần mở tệp thật từ tiện ích.

28/12/2026 · Bản QA Windows dựng từ 1947401 mở lại đúng tiện ích IT007 đã cài, 15 khối và kết nối MCP. Công cụ không lấy được tiêu điểm Windows để thao tác tiếp. Trên trình duyệt thử riêng, đã nhập QA21.pdf và QA21.mp4 vào Thư viện IT007, chọn cả hai trong khối 14 và 15. Mở PDF hiển thị trang 1 trên canvas. Tải lại ứng dụng, mở Video từ liên kết đã lưu, kiểm tra video 3 giây chạy qua 0,3 giây rồi tạm dừng. Tắt tiện ích và tải lại, cả hai nút mở đều biến mất. Chưa xác nhận phát tệp trên WebView2 hoặc thu hồi riêng quyền tài liệu.

0.25.7 · Đã cài mẫu IT007 Lập lịch CPU trong bản QA WebView2 ẩn với kho Rust riêng. Mở PDF có canvas, phát MP4 vượt 0,3 giây. Đã bổ sung font-src cho phông PDF nhúng và chạy lại không có lỗi console. scripts/qa-workspace.mjs tái hiện trên Chrome với IPC giả lập.
