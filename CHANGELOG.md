# UITStudyHub · Lịch sử thay đổi

[Kế hoạch](PLAN.md) · [Trạng thái các phase](ROADMAP.md)

## 19/12/2026 · Tài liệu

- Ghi nhận hướng Personal-first, lộ trình IT004 và các yêu cầu AI trong [kế hoạch 1.5](https://github.com/Slaimiee/UITStudyHub/commit/aecb910).
- Tách kế hoạch, lộ trình, hồ sơ từng phase và tài liệu kiến trúc.

## 18/12/2026 · Sau bản thử nghiệm

- Tích hợp đăng nhập Google và giữ phiên theo tab. Tách trang cá nhân, nhóm và đồng bộ. Thêm sửa tên, cắt ảnh đại diện trên thiết bị và xác minh email trước khi đổi mật khẩu. Xem [hướng dẫn tài khoản](CLOUD.md).
- Triển khai trang tĩnh Render và cập nhật cấu hình On Commit. Mỗi lần phát hành cần đối chiếu bản thực tế với GitHub.

## Hồ sơ kiểm thử lúc phát hành bản thử nghiệm

Các ghi chú dưới đây phản ánh thời điểm thử ban đầu. Trạng thái hiện tại nằm trong [roadmap](ROADMAP.md).

### Kiểm tra bản thử nghiệm 0.10.0-rc.1

- **5.5 và 7** · Đã áp dụng hai migration trên UITStudy, xác minh 5 bảng có RLS. AUTH-001 đã triển khai trong Dữ liệu. Kiểm thử quyền nhóm bằng PostgreSQL cục bộ. Chờ tài khoản thật, cấu hình Worker cho bucket riêng và kiểm tra chéo hai tài khoản.
- **6** · Tìm đoạn có nguồn và trang, mở liên kết NotebookLM, tùy chọn xếp hạng ngay trên máy. Đã thử 50 trường hợp có nguồn, thiếu nguồn và chỉ dẫn độc hại. Mô hình chỉ được kiểm thử bằng giả lập. Chưa bật Gemini hoặc đồng bộ notebook.
- **8 và 8.5** · Xem [số liệu tải](LOAD.md). Đã thử tìm nhanh, giao diện sáng tối và xác nhận mật khẩu ở 360, 768 và 1440 px. Chưa đo thiết bị thật.
- **9** · Đã chuẩn bị [cấu hình Render](RENDER.md) và diễn tập quay lui cục bộ. Chủ dự án phụ trách xuất bản Render và Google OAuth. Chờ URL thật để kiểm tra HTTPS, header và các luồng sau triển khai.
- **10** · Chọn hướng PWA. Đã thử ngắt mạng, tải lại và tra cứu HAVING sau khi service worker tiếp quản trang. Chưa thử cài đặt trên điện thoại thật.

## Các mốc trước

- 0.5.0 · [Thi, ôn tập và báo cáo](docs/phases/PHASE-05.md).
- MVP cục bộ · [Sổ tay](docs/phases/PHASE-03.md), [PDF và kho đề](docs/phases/PHASE-04.md).
