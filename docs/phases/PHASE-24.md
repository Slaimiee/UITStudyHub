# Phase 24 · Kho tiện ích

Trong Hôm nay → Tiện ích → Kho tiện ích, tìm mẫu theo tên. Chọn Xem và cài để kiểm tra tác giả, phiên bản, cấu hình và quyền. Mục Đã cài → Nguồn và quyền cho phép xuất gói .uitext. Gói gồm cấu hình mặc định và tài nguyên, không gửi trạng thái học riêng. Không có máy chủ đăng công khai.

Người nhận mở Nhập và soạn gói, chọn tệp hoặc thư mục hợp lệ. So sánh SHA-256 với giá trị nhận qua kênh tin cậy. Mã trùng khớp xác nhận nội dung giống nhau, danh tính tác giả vẫn do người dùng kiểm tra. Duyệt từng quyền khi cài, cập nhật hoặc quay lui. Gỡ sẽ xóa dữ liệu riêng của tiện ích sau khi xác nhận.

Kiểm tra trình duyệt với Lịch tuần 1.0.0 ở 1440 và 375 px. Đã cài, tải lại, mở, xuất gói, gỡ, nhập bản JSON mẫu cùng mã SHA-256 và thấy hộp duyệt quyền mới. Tệp tạm mất đuôi khi tự động hóa bị từ chối. Kiểm tra các trường hợp lỗi và tương thích ở src/extensions/sdk.test.tsx.

Ngày 28/12/2026, kiểm thử SDK dùng cùng hàm xuất với giao diện, tạo File .uitext từ nội dung đã xuất và nhập vào kho thứ hai trong bộ nhớ. SHA-256 khớp. Kho nhận từ chối cài khi chưa duyệt quyền, mở lại được sau khi duyệt và không có câu trả lời riêng. Chưa kiểm tra hộp chọn tệp Windows trong bước này.

0.25.7 · Đã thử xuất và nhập .uitext qua tệp trên đĩa giữa hai kho trong bộ nhớ. Quyền và dữ liệu riêng tách biệt. Chưa thao tác hộp chọn tệp Windows hoặc trao đổi trên hai máy thật.
