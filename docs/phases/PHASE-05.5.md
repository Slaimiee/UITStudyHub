# Phase 5.5 · Tài khoản và đồng bộ

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Đã tích hợp hồ sơ và Google OAuth. Đồng bộ riêng tiếp tục tại [Phase 11](PHASE-11.md).

## Kiểm tra khi thay đổi

- [x] Thử khôi phục mật khẩu qua hai tab với Supabase giả lập. Kiểm tra PKCE và lưu mật khẩu thử. Đăng ký công khai vẫn đóng trên giao diện.
- [x] Ngày 20/12/2026, tải bản sao mẫu lên R2 Standard riêng tư qua Dashboard rồi tải xuống. SHA-256 trùng bản gốc. Cả hai bản build trong [Phase 9](PHASE-09.md) đã nhập lại 2 môn, 6 bài, 0 tệp đính kèm. Đã dọn đối tượng thử, giữ Public Access tắt.
- [x] Thử Worker với PostgreSQL cục bộ, Auth và R2 giả lập trong `src/worker.test.ts`. Đã kiểm tra chặn người ngoài, xung đột phiên ghi và thử lại khi lưu thất bại.
- [x] Ngày 20/12/2026, gửi yêu cầu khôi phục từ bản build tại `http://localhost:5173/` đã nằm trong danh sách URL chuyển hướng của UITStudy. Ứng dụng nhận phản hồi thành công. Phản hồi này chưa xác nhận thư đến hộp thư.
- [x] Ngày 20/12/2026, Owner xác nhận đã nhận thư và mở được trang đặt lại mật khẩu. Chưa đổi mật khẩu thật. Luồng lưu mật khẩu đã thử với Auth giả lập.
- [x] Đã mở biểu mẫu Quên mật khẩu trên Render sau khi tự triển khai `530ea94`. Không gửi thêm thư.
- [x] Ngày 22/12/2026, đã kiểm tra đồng bộ và cách ly qua Worker QA với hai tài khoản Supabase Auth thật, chỉ dùng dữ liệu mẫu.

Ngày 20/12/2026, Render có `VITE_R2_WORKER_URL`, còn ứng dụng đọc `VITE_SYNC_URL`. Khi thử OPTIONS cho `/state` từ origin Render, Worker hiện có chỉ cho phép header Content-Type. Ứng dụng cần cả Authorization. Kiểm tra Worker theo `cloud/worker.ts` trên môi trường thử trước khi kết nối. Chỉ đổi tên biến sẽ không giải quyết được lỗi này.

[Commit tham chiếu](https://github.com/Slaimiee/UITStudyHub/commit/0053951)

### Kiểm tra Worker thử riêng

Ngày 20/12/2026, đã triển khai Worker QA tách biệt, chưa cấp quyền người dùng và chưa gắn khóa quản trị. Cả runtime cục bộ và Worker QA trên Cloudflare đều cho kết quả dưới đây với `/state` và `/files/<sha256>`.

| Phép thử | Kết quả |
|---|---|
| OPTIONS từ origin được phép để gửi PUT | 204, cho phép Authorization và Content-Type |
| OPTIONS từ origin khác | 403, không cấp quyền CORS |
| GET không có phiên | 401 |

Ngày 22/12/2026, sau khi chuyển hai yêu cầu máy chủ sang xử lý chuyển hướng thủ công trong [fe51979](https://github.com/Slaimiee/UITStudyHub/commit/fe51979), Worker QA vượt qua các kiểm tra sau.

- Từ Node, tài khoản A gửi PDF mẫu 25.712 byte vào R2 và lưu sổ IT004 qua RPC Supabase. Phiên đăng nhập mới đọc lại đúng nội dung, phiên bản và từng byte của PDF.
- Worker từ chối ghi phiên bản cũ với HTTP 409. Tài khoản B nhận HTTP 403 khi đọc hoặc ghi cả sổ và tệp.
- Đã gỡ khóa tạm khỏi Worker và xác nhận danh sách secret rỗng. Hạ tầng QA tách khỏi website Render. Bật đồng bộ cho Owner trên website thật thuộc Phase 11.

## Kế hoạch xác thực gốc

Các mốc dưới đây ghi lại phân công ban đầu. Xem [lịch sử cập nhật](../../CHANGELOG.md) và [hướng dẫn hiện hành](../../CLOUD.md).

<a id="auth-plan"></a>

### Phase 5.5 · Đăng nhập và đăng ký trên website

**Quyết định 18/12/2026.** Đã có biểu mẫu đăng nhập email trong mục Dữ liệu. Lên kế hoạch cho giao diện riêng ngay bây giờ, hoãn tạo tài khoản và thử xác thực thật. Người học không cần vào dashboard Supabase.

| Mốc | Người phụ trách | Công việc và tiêu chí nghiệm thu |
|---|---|---|
| AUTH-001 · Giao diện | Codex | Thiết kế hai màn hình Đăng nhập và Đăng ký theo Modern Academic Workspace. Có email, mật khẩu, hiện/ẩn mật khẩu, xác nhận mật khẩu khi đăng ký, quên mật khẩu, tiếp tục với Google và dùng ngoại tuyến. Kiểm tra bàn phím, sáng/tối và bố cục 360, 768, 1440 px. |
| AUTH-002 · Cấu hình | Chủ dự án | Triển khai Render, cung cấp URL ứng dụng và cấu hình Google OAuth cho đúng dự án UITStudy. Đối chiếu địa chỉ callback của nhà cung cấp và địa chỉ quay về ứng dụng cho môi trường thử và thật. Giữ Client Secret ngoài frontend, Git và chat. |
| AUTH-003 · Tích hợp sau | Codex | Gọi Supabase Auth từ website cho đăng ký, đăng nhập, xác minh email, đặt lại mật khẩu, Google OAuth và đăng xuất. Xử lý tải, lỗi, hủy OAuth và phiên hết hạn. Khi chưa cấu hình, giải thích trạng thái và cho dùng cục bộ, không giả lập đăng nhập thành công trên bản phát hành. |
| AUTH-004 · Kiểm thử sau | Codex và chủ dự án | Thử tài khoản mới và cũ, đổi tài khoản, kiểm tra cách ly dữ liệu, chặn truy cập chéo và yêu cầu xác nhận trước khi đồng bộ sổ cục bộ. Chỉ gắn quyền chủ kho R2 sau khi xác minh danh tính. |

AUTH-001 có thể làm độc lập bằng dữ liệu thử. AUTH-003 và AUTH-004 chờ cấu hình và quyết định mở đăng ký. Không tự cấp quyền quản trị hoặc quyền chủ kho cho người đăng ký đầu tiên.
