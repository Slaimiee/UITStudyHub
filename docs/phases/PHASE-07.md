# Phase 7 · Nhóm học tập

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Chia sẻ bản sao, lời mời có hạn và kiểm soát thành viên.

## Kiểm tra khi thay đổi

- [x] Chạy migration trên PostgreSQL cục bộ với danh tính thử riêng biệt. Sau khi thu hồi quyền, bản sửa chờ duyệt bị hủy, bài khác vẫn nguyên vẹn. Người tham gia lại với quyền xem không thể sửa hay duyệt bài. Xem `src/groups.test.ts`.
- [ ] Trước khi mời người khác, thử lại với hai phiên Supabase Auth thật trên dữ liệu thử riêng. Hiện chỉ sử dụng tài khoản Owner.

[Commit tham chiếu](https://github.com/Slaimiee/UITStudyHub/commit/fa7c1f9)
