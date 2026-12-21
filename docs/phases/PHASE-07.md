# Phase 7 · Nhóm học tập

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Chia sẻ bản sao, lời mời có hạn và kiểm soát thành viên.

## Kiểm tra khi thay đổi

- [x] Chạy migration trên PostgreSQL cục bộ với danh tính thử riêng biệt. Sau khi thu hồi quyền, bản sửa chờ duyệt bị hủy, bài khác vẫn nguyên vẹn. Người tham gia lại với quyền xem không thể sửa hay duyệt bài. Xem `src/groups.test.ts`.
- [x] Ngày 22/12/2026, đã thử RPC nhóm với hai phiên Supabase Auth thật. B không đọc được bài mẫu của A trước khi nhận lời mời. Sau khi tham gia, B chỉ đọc được bài, không xem được danh sách quyền, không thể dùng lại mã mời hoặc đề xuất sửa. Sau khi A thu hồi quyền, B bị từ chối đọc. Đã xóa bài mẫu.

[Commit tham chiếu](https://github.com/Slaimiee/UITStudyHub/commit/fa7c1f9)
