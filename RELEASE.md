# Thử kín và quay lui

Bản dùng cá nhân chạy trên máy. Chưa công khai, chưa gửi lời mời. Chủ sản phẩm cần chọn nơi lưu trữ và đồng ý trước khi mở cho bên ngoài. Xem [cấu hình riêng](CLOUD.md) và [báo cáo tải](LOAD.md).

## Trước phát hành

1. Ghi mã commit và giữ bản build trước cùng tệp SHA-256. Chạy npm ci, npm test, npm run build. Chỉ phân phối nội dung dist qua HTTPS, hoặc dùng npm run preview trên localhost cho thử kín. Không phân phối .env, mã Worker hay bản sao sổ tay.
2. Dùng hồ sơ mới, tạo hai môn mẫu. Tạo và ôn thẻ bằng bàn phím, nhập PDF giả, mở trang 2 khi mất mạng, tra HAVING và đối chiếu nguồn. Kiểm tra quyền chéo của hai tài khoản thử, thu hồi lời mời và phiên đăng nhập trước khi bật dịch vụ thật. Không dùng tài liệu riêng để thử.
3. Vào Dữ liệu, xuất toàn bộ kèm tệp. Thử nhập ở hồ sơ trống và so số môn, bài, lịch sử và tệp mở được. Tệp sao lưu chưa mã hóa. Khi dùng thật lưu bản sao mỗi ngày và diễn tập khôi phục từng tháng.
4. Ghi phiên bản, trình duyệt, trạng thái mạng, số lỗi và bước tái hiện từ mục Trạng thái ứng dụng. Không thu tài liệu, nội dung câu hỏi, email, token hay mật khẩu. Không gửi nhật ký tự động. Dừng phát hành nếu lộ dữ liệu, sai điểm, mất bản lưu hoặc khôi phục lỗi.

## Quay lui

Đóng ghi mới và xuất bản sao. Giữ origin. Đưa nguyên bộ tệp của bản trước trở lại, gồm service worker và các tệp có mã băm. Giữ tài nguyên cũ đến khi tab cũ đóng. Đóng các tab và mở lại, kiểm tra phiên bản. Không xóa IndexedDB. Chỉ quay về bản đọc được định dạng hiện tại. Kho v5 yêu cầu ứng dụng từ 0.5.0. Dùng hồ sơ khác khi thử khôi phục, lưu cả hai bản nếu khác nhau. Mục tiêu khi có sao lưu hằng ngày là mất tối đa 24 giờ và khôi phục trong 4 giờ, chưa cam kết vận hành.
