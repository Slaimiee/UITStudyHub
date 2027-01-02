# UITStudyHub · Lộ trình

[Kế hoạch sản phẩm](PLAN.md) · [Lịch sử thay đổi](CHANGELOG.md)

**Đã nghiệm thu Phase 0–10 ngày 22/12/2026** theo phạm vi Owner duyệt. [Đồng bộ qua Worker QA](docs/phases/PHASE-05.5.md) và [phân quyền giữa hai tài khoản](docs/phases/PHASE-07.md) đã đạt. [Phase 10](docs/phases/PHASE-10.md) bỏ qua cài trên điện thoại thật theo yêu cầu. Phase 11 đã nghiệm thu ngày 22/12/2026. Render chỉ mở cho Owner. Đã kiểm tra khôi phục PDF qua Supabase và R2 giữa hai trình duyệt.

<a id="next-phases"></a>

## 24. Lộ trình tiếp theo và nghiệm thu

Thứ tự dưới đây là đề xuất triển khai theo phụ thuộc kỹ thuật. Mỗi phase cần có bản dùng thử và kết quả kiểm tra. Chỉ Owner quyết định khi nào chuyển sang nhiều người dùng.

| Phase | Trạng thái | Kết quả cần có |
|---|---|---|
| [11 · Riêng tư và dữ liệu](docs/phases/PHASE-11.md) | Đã nghiệm thu | Private, phân quyền, sao lưu và đồng bộ Supabase/R2. Khảo sát Local AI song song |
| [12 · Không gian môn](docs/phases/PHASE-12.md) | Đã nghiệm thu | Hai cấp điều hướng, mẫu môn, Dashboard, thông tin học phần, chẩn đoán ban đầu |
| [13 · Nhập nguồn và tạo học phần](docs/phases/PHASE-13.md) | Đã nghiệm thu | Smart Import, truy xuất có nguồn, tạo chương, mục, bài học và lộ trình có thể duyệt |
| [14 · Học và luyện bằng AI](docs/phases/PHASE-14.md) | Đã nghiệm thu | Trích đề, thống kê dạng, tạo câu biến thể, chấm, kiểm chứng, AI Library, điều chỉnh lộ trình |
| [15 · Hoàn thiện IT004](docs/phases/PHASE-15.md) | Đã nghiệm thu | Phòng thực hành SQL, chuyên đề lý thuyết, đề theo cấu trúc UIT, báo cáo năng lực |
| [16 · Tái sử dụng](docs/phases/PHASE-16.md) | Đã nghiệm thu | Tách mẫu và công cụ từng môn, triển khai lần lượt IT001, IT002, IT003, IT007 rồi các môn tiếp theo |
| [17 · Nền tảng Desktop](docs/phases/PHASE-17.md) | Đã nghiệm thu | Chạy giao diện hiện có trên Windows, giữ bản web độc lập |
| [18 · Study Vault](docs/phases/PHASE-18.md) | Đã nghiệm thu | SQLite, tìm kiếm, chuyển kho và khôi phục trên Windows độc lập |
| [19 · Agent Connect](docs/phases/PHASE-19.md) | Đã nghiệm thu với Instant và Desktop QA | MCP, quyền theo kho, nhập từ chat và hoàn tác |
| [20 · Tiện ích](docs/phases/PHASE-20.md) | Đạt 31 ca SDK và trao đổi | SDK, môi trường cách ly, vòng đời và phục hồi |
| [21 · Agent tạo tiện ích](docs/phases/PHASE-21.md) | Đã thử PDF và video trên Desktop QA | Lịch tuần, khối bài học và mô phỏng IT007 |
| [22 · Cá nhân hóa](docs/phases/PHASE-22.md) | Đã thử Chrome và WebView2 QA | Bố cục, widget và chủ đề riêng |
| [23 · Đồng bộ Hybrid](docs/phases/PHASE-23.md) | Đạt hai máy Windows CI và thử R2 riêng, chờ đăng nhập thật | Đồng bộ chọn lọc, mã hóa, thiết bị, xung đột |
| [24 · Kho tiện ích](docs/phases/PHASE-24.md) | Đã thử tệp .uitext qua hai kho cục bộ | Chia sẻ, kiểm tra nguồn và quyền, gỡ cài đặt |
| [25 · Phát hành](docs/phases/PHASE-25.md) | 0.25.8 đã thử nâng cấp và quay lui | Đóng gói Windows, cập nhật, quay lui và bảo toàn kho |
| Sau khi Owner duyệt | Hoãn | Invite Only, thử kín, đánh giá chi phí, rồi mới cân nhắc Public và kinh doanh. Kiểm tra cách ly tài khoản, thu hồi quyền, hạn mức và khôi phục trước mỗi lần mở rộng |

## Hồ sơ các phase trước

| Phase | Phạm vi | Trạng thái |
|---|---|---|
| [0](docs/phases/PHASE-00.md) | Nghiên cứu và phạm vi | Đã chốt MVP |
| [0.5](docs/phases/PHASE-00.5.md) | Học liệu mẫu | Đã khảo sát |
| [1](docs/phases/PHASE-01.md) | Thiết kế | Đã chọn hướng A |
| [2](docs/phases/PHASE-02.md) | Nền tảng | Đã có bản cục bộ |
| [3](docs/phases/PHASE-03.md) | Học cá nhân | Đã có bản cục bộ |
| [4](docs/phases/PHASE-04.md) | Thư viện và ngân hàng đề | Đã có bản cục bộ |
| [5](docs/phases/PHASE-05.md) | Luyện và đo | Đã có bản cục bộ |
| [5.5](docs/phases/PHASE-05.5.md) | Tài khoản và đồng bộ | Còn kiểm thử cloud |
| [6](docs/phases/PHASE-06.md) | Tra cứu theo nguồn | Có tìm kiếm cục bộ |
| [7](docs/phases/PHASE-07.md) | Nhóm học tập | Tạm hoãn mở rộng |
| [8](docs/phases/PHASE-08.md) | Củng cố và đo tải | Đã đo cục bộ |
| [8.5](docs/phases/PHASE-08.5.md) | Trải nghiệm học tập | Đã thử trên trình duyệt |
| [9](docs/phases/PHASE-09.md) | Phát hành Render | Đã có URL công khai |
| [10](docs/phases/PHASE-10.md) | PWA | Đã thử ngoại tuyến |

## Phụ lục · Dự toán gốc

Các mốc ngày công và lựa chọn trong phụ lục được giữ để đối chiếu với [hồ sơ Phase 0](docs/phases/PHASE-00.md).

<a id="roadmap"></a>

## 19. Lộ trình

Các phase 0–10 ghi lại kế hoạch ban đầu. Xem [lộ trình tiếp theo](#next-phases).

Ngày công một người có Codex hỗ trợ, chưa tính chờ phản hồi, nhập học liệu và thời gian phê duyệt. Mốc 1–3 cộng 10–16 ngày. Mức ưu tiên và độ khó ghi riêng trong cùng cột.

Giai đoạn và mục tiêu|Việc chính|Cần trước|Nghiệm thu và cách thử|Ưu tiên / khó|Rủi ro|Ngày
---|---|---|---|---|---|---
0 Chốt phạm vi|Nghiên cứu và chọn mã|Brief|Rà danh mục và duyệt hướng|M / vừa|Phạm vi lớn|1–2
1 Thiết kế|Mẫu đã chọn, màu, chữ, trạng thái|Duyệt 0|Đi thử hai luồng trên máy tính và điện thoại|M / vừa|Quá nhiều hiệu ứng|2–3
2 Nền tảng|Khung web, kho, kiểm thử|Duyệt mẫu và cho phép code|Thử lưu, lỗi ghi, nâng định dạng và khôi phục|M / vừa|Mất dữ liệu|2–3
3 Dùng cá nhân|Hoàn thiện 12 mã|2|Kịch bản mục 18, Playwright desktop/mobile và kiểm tra console|M / vừa|Khó nhập bài|6–10
4 Nguồn và đề|PDF, dẫn trang, câu, tài khoản nếu cần|3 và duyệt lưu trữ|Thử tệp lớn, quyền chéo, phục hồi nguồn|S / cao|Chi phí tệp|8–15
5 Luyện và đo|Thi thử, ôn cách quãng, báo cáo|Kho câu ổn định|So khóa mẫu, giả lập đồng hồ, đối chiếu điểm|S / cao|Đo sai|7–12
6 AI|Truy xuất, trích nguồn, trần phí|4 và duyệt ngân sách|Bộ 50 câu gồm câu thiếu nguồn, kiểm tra từng dẫn chứng và chặn vượt phí|C / cao|Bịa nguồn|6–12
7 Nhóm|Mời, duyệt, thu hồi|4 và xác thực|Thử ma trận quyền, xung đột và gỡ nội dung|C / cao|Lộ tài liệu|8–16
8 Củng cố|Đo tải, bảo mật, tiếp cận|Các mô-đun định phát hành|Đạt mục 16–17, không còn lỗi nghiêm trọng|M / cao|Máy yếu|4–8
9 Phát hành|Thử kín, hướng dẫn, theo dõi|8 và duyệt phát hành|Diễn tập quay lui và khôi phục|M / vừa|Sự cố thật|2–4
10 Mở rộng|Thử trường thứ hai hoặc bản cài|9 và bằng chứng nhu cầu|Đo lại luồng đa trường bằng dữ liệu mẫu|W / cao|Phân mảnh|3–5 khảo sát mỗi hướng

Có thể đi từ 3 sang 8 và 9 để phát hành bản cá nhân. Không bắt buộc qua AI hay cộng đồng. Bảo mật và kiểm thử bắt đầu từ 2.

**Quy trình sau duyệt**. Dùng kế hoạch này làm đầu vào PRD ngắn, giữ một danh mục mã. Chỉ viết đặc tả riêng cho chấm điểm, quyền hoặc đồng bộ khi cần. Ghi quyết định kiến trúc lớn và xin duyệt trước thay đổi. Mỗi thay đổi nhỏ có kiểm thử hồi quy, rà mã, bàn phím, hiệu năng và quyền liên quan. Dùng HANDOFF.md cho tiến độ, CHANGELOG.md khi có bản phát hành.

### Lộ trình mở rộng sau 5.0

5.5 tách Supabase sang tổ chức riêng, dùng một Worker với R2 riêng tư và đăng nhập tự nguyện. Không dùng tổ chức của ứng dụng khác. Dừng khi cần thẻ hoặc phát sinh phí. Kiểm tra xung đột phiên bản trước khi gửi. Tiếp theo là tra cứu theo nguồn (6), nhóm (7), củng cố (8), hoàn thiện trải nghiệm (8.5), thử kín và phát hành (9), bản cài PWA (10). Dữ liệu cá nhân chỉ rời máy sau xác nhận.
