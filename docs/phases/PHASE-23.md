# Phase 23 · Đồng bộ Hybrid và quản lý thiết bị

Trạng thái đang kiểm thử. Mặc định mọi thay đổi chỉ lưu trên máy. Trang Dữ liệu cho phép xuất và khôi phục bản mã hóa khi ngoại tuyến. Bản .uitpack và JSON thông thường vẫn là bản rõ.

## Cách dùng

1. Chọn mật khẩu riêng ít nhất 12 ký tự. Nếu cần mã dự phòng, tạo và cất mã ở nơi khác trước lần xuất hoặc gửi đầu tiên. Mất cả hai sẽ không giải mã được.
2. Xuất .uitsecure để sao lưu sổ và các tệp gốc. Có thể chọn kèm bố cục và gói tiện ích. Quyền, dữ liệu riêng của tiện ích, cấu hình Agent và thông tin đăng nhập không nằm trong gói tùy chỉnh.
3. Đăng nhập Hybrid, đặt tên thiết bị, đăng ký và kiểm tra mức sử dụng. Trên web sử dụng phiên chủ kho. Trên Desktop dùng email và mật khẩu tài khoản riêng với mật khẩu mã hóa.
4. Mở khóa và chọn môn cùng loại dữ liệu. Thông tin môn và chương luôn đi kèm. So sánh rồi duyệt. Khi có hai thay đổi độc lập cùng nhóm, chọn bản giữ lại hoặc dừng để bảo toàn hai bản. Chọn thêm nhóm liên quan nếu dữ liệu tham chiếu bị thiếu.
5. Sao lưu toàn sổ lên cloud cần xác nhận riêng, bao gồm cả các môn chưa chọn. Mở bản sao để xem số liệu trước khi thay sổ. Xuất bản hiện tại trước khi thay thế. Bố cục chỉ nhập vào chỗ trống của môn có sẵn. Để nhập bố cục cho môn mới, mở lại bản sao sau khi khôi phục sổ. Dùng trình quản lý tiện ích để xem và cấp lại quyền cho từng .uitext đã kiểm tra.
6. Xem phiên bản, thời điểm gửi, lần thiết bị liên lạc gần nhất và thu hồi thiết bị khác. Thu hồi chặn truy cập Hybrid của các phiên gắn với thiết bị đó. Dữ liệu đã tải xuống vẫn còn trên máy đó.

## Triển khai và giới hạn

- Trước triển khai cần sao lưu, xác minh dự án UITStudy và áp dụng `supabase/migrations/20261227000100_hybrid.sql` sau các migration quyền chủ kho. Cấu hình Worker hiện có với `SUPABASE_PUBLISHABLE_KEY` của cùng dự án để bật đăng nhập Desktop. Giữ khóa quản trị ở Worker và bucket riêng tư. Không đổi cấu hình dự án khác.
- PostgreSQL lưu thiết bị, liên kết phiên và con trỏ phiên bản. R2 lưu đối tượng mã hóa dưới thư mục hybrid của từng chủ kho. Sổ được chia theo môn và nhóm dữ liệu. Chỉ gửi nhóm có thay đổi cùng tệp chưa có. Mỗi lần xuất toàn sổ là một bản nén độc lập. Mã hóa AES-GCM với khóa ngẫu nhiên, mật khẩu và mã dự phòng bọc khóa riêng bằng PBKDF2. Máy chủ vẫn thấy kích thước, thiết bị và lịch sử phiên bản.
- Dung lượng dựa trên danh sách đối tượng của tài khoản, gồm cả bản cũ và các phần đã gửi nhưng chưa công bố. Đây là hạn mức ứng dụng. Chưa tự dọn phiên bản hoặc mảnh tải dở. Bản sao toàn sổ được tạo thủ công, chưa có lịch nền. Máy phải có đủ bộ nhớ để xử lý bản sao.
- Dữ liệu chọn lọc được kiểm tra trước khi áp dụng. Khi hai máy cùng công bố, bản cũ bị từ chối. Nếu ghi cục bộ lỗi sau khi cloud đã công bố, mở lại danh mục và so sánh trước khi gửi tiếp.

## Kiểm thử và điều kiện nghiệm thu

`npx vitest run src/hybrid` kiểm tra mã sai, hỏng hoặc cắt tệp, khôi phục bằng mã dự phòng, gói tiện ích không tự cài, hai máy mô phỏng sửa ngoại tuyến, từ chối ghi đè bản mới, truyền phần thay đổi, giới hạn môn, quyền và dung lượng. Thử Worker qua PGlite với Auth và R2 giả lập.

Còn cần thử Worker đã triển khai cùng hai thiết bị Windows độc lập trên kho thử, đối chiếu số byte R2, tải lại bằng mã khôi phục, kiểm tra thu hồi thiết bị và xác nhận hoạt động ngoại tuyến khi mất mạng. Chưa dùng dữ liệu Owner hay triển khai cloud trong bước này.
Kiểm thử lỗi R2 khi thống kê dung lượng cho đăng ký thiết bị, gửi phiên bản và thu hồi quyền. Lỗi không làm thay đổi trạng thái máy chủ. Thử lại với cùng phiên bản vẫn thành công.
Trong Dữ liệu → Sao lưu định kỳ trên máy, chọn 15, 30 hoặc 60 phút sau khi nhập mật khẩu riêng. Bản đầu tạo ngay. Khi sổ thay đổi, bản mới thay bản gần nhất trong IndexedDB của ứng dụng. Khóa chỉ tồn tại trong phiên. Tải lại hoặc đổi kho sẽ dừng lịch. Đã mô phỏng 30 phút và mở lại bản mã hóa sau khi thêm hai môn, sáu bài.
Kiểm thử tích hợp cục bộ qua Worker và PGlite, giả lập Auth và R2. Máy A mã hóa hai môn mẫu. Máy B dùng mã khôi phục để đọc lại đủ nội dung, gồm 10 thẻ. Dung lượng đã dùng khớp tổng kích thước đối tượng giả lập. Đã thử xung đột phiên bản và thu hồi thiết bị. Vẫn cần kiểm tra dịch vụ thật.
