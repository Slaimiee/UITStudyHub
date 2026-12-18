# Phase 0 · Nghiên cứu và phạm vi MVP

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

Hồ sơ nghiên cứu ban đầu. Các số mục gốc được giữ để tra cứu. Xem [quyết định hiện hành](../../PLAN.md) trước khi áp dụng.

[Danh mục tính năng](#backlog) · [Thiết kế](#concepts) · [Nghiệm thu](#mvp) · [Quyết định](#decisions)

## 1. Tóm tắt điều hành

**Mở sổ hôm nay, biết nên ôn gì và quay lại đúng chỗ đã vướng.** Hoàn thiện IT004 trước, sau đó tái sử dụng mẫu cho các môn khác. Các ước tính sau thuộc MVP ban đầu. Web cá nhân lưu tại máy, 12 tính năng bắt buộc, dự toán 0 USD dịch vụ mỗi tháng. Từ khi bắt đầu thiết kế đến bản dùng thử cần khoảng 10–16 ngày công, trong đó 8–13 ngày dành cho xây dựng và kiểm thử sau khi duyệt mẫu. Chưa có dữ liệu từ thử nghiệm với sinh viên. Điểm đánh giá, ngưỡng nghiệm thu và thời gian phát triển đều là đề xuất.

**Ưu tiên hiện tại** là triển khai [lộ trình cá nhân và IT004](../../ROADMAP.md#next-phases). Có thể xem lại [10 mẫu học liệu và 3 video](PHASE-00.5.md) để hiểu vì sao cần hỗ trợ nhiều loại nguồn. Thử nghiệm đầu chỉ dùng trích đoạn được phép hoặc nội dung tự soạn. Không cần nhập cả kho để kiểm chứng luồng học.

<a id="it004"></a>

## 2. Phân tích [sổ tay IT004](https://it004-so-tay-on-tap-uit.jerome-2112.chatgpt.site/)

**Đã quan sát bằng Playwright** trên trang đầu. Có liên kết bỏ qua điều hướng, nhãn IT004, mục lục bên chia nhóm Vào học, Lý thuyết, Thực hành & thi thử. Liên kết dùng neo như #diagnosis, #sql, #constraints, #dependencies và #exams. Nút Tìm bài ghi Ctrl K. Vùng chính có tiêu đề Cơ sở dữ liệu, Lộ trình làm bài, Ôn theo dạng. Các mục “Chưa bán trong năm”, “Đủ hàng Singapore” và “Thi từ file SQL trống” dùng tình huống cụ thể thay tên chương chung chung.

**Hai lối vào đáng giữ**. Người chưa biết bắt đầu ở đâu có thể chọn Chẩn đoán 25 phút. Người đã biết điểm yếu có thể vào Luyện SQL, phụ thuộc hàm hoặc ERD và đại số. Cách nhóm này giảm số quyết định trước khi học. Khi thêm nhiều môn, sao toàn bộ mục lục vào thanh chung sẽ làm lẫn điều hướng trường, kỳ và bài. Giữ cây riêng trong từng môn, đưa chuyển môn và học tiếp lên cấp trên. Gắn mỗi dạng bài với nguồn, câu tự kiểm và lịch sử sai.

**Đã thử trực tiếp ngày 17/12/2026**. Trang dùng nền ngà #F7F6F1 và phông hệ thống, thanh bên hiển thị tiến độ trên thiết bị theo số bài SQL đã làm trên tổng 21 bài. Ctrl K đưa tiêu điểm vào ô tìm có gợi ý số câu và thuật ngữ. Sau khi đóng bằng Esc, mở Luyện SQL thấy danh sách bài, ô từ khóa và bộ lọc theo dạng truy vấn. Mã câu giúp tra bài trên lớp, nhưng cùng mã có thể xuất hiện ở nhiều môn. Kết quả tìm của UITStudyHub nên hiện môn, kỳ, tên dạng và số câu cùng nhau.

**Giới hạn**. Chưa thử nộp bài, lưu tiến độ, hiển thị di động hay chấm SQL. Chưa thấy bộ chuyển kỳ, kho riêng và luồng biên soạn đa môn ở trang đầu. Chưa thể kết luận các chức năng này vắng mặt trên toàn trang.

## 3. Tầm nhìn và định vị

Sổ cá nhân xuyên học kỳ, trong đó mỗi lỗi dẫn về đúng bài, mỗi bài có cách kiểm tra lại. Mã môn thuộc trường, lần học thuộc kỳ, tiến độ thuộc người học. Đo giá trị bằng số câu từng quên được trả lời lại thành công sau ít nhất một ngày, kèm tổng số câu đã thử lại. Tự chấm và chấm theo khóa phải tách riêng.

## 4. Người dùng và kiểm chứng

Nhóm giả định|Việc cần làm|Bài thử quan sát
---|---|---
Sinh viên mới|Gom bài rải rác|Tạo hai môn, tìm lại bài sau khi đổi kỳ
Sinh viên sát kỳ thi|Dùng 15 phút còn trống|Từ màn hình đầu luyện lại ba câu quên
Người học lại|Giữ kiến thức cũ|Tạo kỳ mới mà không mang điểm cũ
Người biên soạn nhóm|Sửa lời giải thiếu căn cứ|Đính nguồn, đề nghị sửa, kiểm tra quyền

Mời 5 sinh viên UIT sau duyệt, dùng tài liệu được phép. Ghi thời gian, chỗ ngập ngừng và lỗi mất dữ liệu. Mục tiêu 4/5 tự hoàn thành hai luồng đầu. Sau 7 ngày hỏi họ có quay lại sổ sai và vì sao. Mẫu này chỉ dùng tìm vấn đề sử dụng.

## 5. Đối chiếu sản phẩm

Đây là phân tích hướng học hỏi theo brief, chưa kiểm thử đối thủ trực tiếp.

Nguồn cảm hứng|Giữ|Giới hạn
---|---|---
Notion và Obsidian|Trang tài liệu và liên kết ngược|Cho đọc theo chương trước khi mở đồ thị
Quizlet và Anki|Thẻ ngắn và lịch ôn|Một hàng đợi chung, cho sửa lịch
Drive và Classroom|Kho nguồn và ngữ cảnh lớp|Không xây hệ giao bài của trường
NotebookLM|Đọc câu trả lời cạnh nguồn|Bắt buộc kiểm tra đoạn gốc
Duolingo và LeetCode|Phiên ngắn và lịch sử luyện|Bỏ xếp hạng, cho nghỉ
GitHub|Đề nghị thay đổi và duyệt|Chỉ hiện khác biệt nội dung cho sinh viên

## 6. Danh mục ý tưởng

130 ý tưởng thuộc 13 nhóm ở mục 8. Có thể chọn theo nhu cầu thay vì triển khai cả nhóm.

- Trước giờ học chọn DASH, NOTE và UI để chuyển môn và đọc tiếp.
- Trong giờ học dùng EDIT và DOC để biến nguồn thành câu hỏi.
- Trước thi dùng EXAM, DRILL, LEARN và STAT để đo và sửa lỗi.
- Khi mở rộng dùng DATA, TEAM và AI để giữ quyền sở hữu, hợp tác và kiểm chứng.

## 7. Ý tưởng tạo khác biệt

1. **Đúng do đoán**. Kết hợp DRILL-008 với STAT-008 để ôn lại cả câu đúng nhưng thiếu chắc chắn. Không tự trừ điểm.
2. **Lời giải vừa thay đổi**. EXAM-010 và TEAM-010 giữ nguyên điểm lịch sử, nhắc người từng học mở phần đã sửa.
3. **Cứu buổi ôn 12 phút**. LEARN-003 và STAT-004 chọn ít câu vừa giờ, dự phòng thời gian xem lời giải. Khi thiếu dữ liệu cho chọn số câu.
4. **Kiểm tra sổ trước kỳ thi**. DATA-009 và EXAM-006 lập danh sách dẫn trang hỏng và câu chưa có khóa. Ưu tiên sửa nội dung được dùng nhiều.
5. **Học lại không mất dấu**. NOTE-006 sao cấu trúc và liên kết nguồn, giữ lịch sử học cũ ở kỳ gốc.

<a id="backlog"></a>

## 8. Danh mục tính năng chọn theo mã

| Mức MoSCoW | Số lượng | Cách chọn |
|---|---:|---|
| M · Bắt buộc | 12 | Phạm vi chuẩn ở mục 18 |
| S · Nên có | 59 | Xét sau khi vòng tự ôn hoạt động ổn định |
| C · Có thể thêm | 52 | Chọn theo nhu cầu đã quan sát |
| W · Chưa làm | 7 | Chỉ xem xét lại khi có căn cứ mới |

Ví dụ chọn “Giữ M, thêm DOC-001 và DOC-002, hoãn AI”. Khi đổi phạm vi, kiểm tra các mã phụ thuộc, tác động tới ngày công và chi phí trước khi đưa vào bản phát hành. Mức S trong một mô-đun tùy chọn chỉ có hiệu lực khi chọn mô-đun đó.

M bắt buộc, S nên có, C có thể thêm, W chưa làm. Ngay thuộc bản đầu. Sau là đề xuất tiếp theo, Tùy là tùy chọn, Bỏ là không khuyến nghị, Nghiên cứu cần thử trước. Giai đoạn là mốc sớm nhất, W chưa cam kết. T/V/C tương ứng thấp/vừa/cao. Độ khó phản ánh công kỹ thuật tương đối, chi phí phản ánh vận hành khi có nhiều người dùng.

**Phụ thuộc**. DATA-002 → NOTE-001 → NOTE-002 → NOTE-003 → EDIT-001 → DRILL-001 → DRILL-002 → LEARN-002. Gộp lưu nháp và khôi phục vị trí trong cùng lần mở bài. DOC-010 và DATA-004 đi trước kho trực tuyến. DOC-001 → DOC-002 → DOC-003 → AI-002. Chỉ mở AI-001 cùng AI-002 và AI-009. EXAM-002 + EXAM-004 + EXAM-010 trước DRILL-003. TEAM-002 và TEAM-005 trước chia sẻ rộng. Dùng một kho câu cho thẻ, đề và sổ sai. Tránh làm đồng thời đồng bộ hai chiều, đồng soạn trực tiếp và trình soạn thảo hai định dạng vì xung đột phiên bản.

### Hôm nay

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
DASH-001|Học tiếp|Khôi phục đúng bài và vị trí đọc|Đỡ tìm lại|T|T|M|3|Ngay
DASH-002|Ghim môn|Đưa môn ưu tiên lên đầu|Đổi môn nhanh|T|T|S|3|Sau
DASH-003|Lịch thi|Xếp theo thời gian còn lại|Chọn môn cần ôn|T|T|S|3|Sau
DASH-004|Việc đến hạn|Gộp câu sai và nhiệm vụ|Giảm bỏ sót|T|T|S|5|Sau
DASH-005|Mục tiêu tuần|So số buổi dự kiến với thực tế|Điều chỉnh tải|T|T|C|5|Tùy
DASH-006|Bản đồ hoạt động|Hiện ngày học theo môn|Nhận ra gián đoạn|T|T|C|5|Tùy
DASH-007|Tìm toàn cục|Tìm tiêu đề không dấu, mã câu và dạng bài theo môn, kỳ|Tra đúng bài khi trùng số câu|V|T|S|4|Sau
DASH-008|Chia quỹ giờ|Phân giờ theo hạn và mức yếu|Tránh dồn một môn|T|T|C|5|Tùy
DASH-009|Bắt đầu nhanh|Tạo môn từ màn hình trống|Giảm bối rối|T|T|S|3|Sau
DASH-010|Tuần cao điểm|Báo các kỳ thi sát nhau|Chuẩn bị sớm|T|T|C|5|Tùy

### Sổ tay

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
NOTE-001|Sổ theo kỳ|Tạo sửa lưu trữ môn theo năm và kỳ|Tách lần học lại|V|T|M|3|Ngay
NOTE-002|Cây bài|Tổ chức chương và bài có thứ tự|Dễ định hướng|V|T|M|3|Ngay
NOTE-003|Ghi chú|Soạn Markdown và xem trước an toàn|Viết nhanh|V|T|M|3|Ngay
NOTE-004|Lưu nháp|Tự lưu và báo lỗi ghi|Tránh mất bài|V|T|M|3|Ngay
NOTE-005|Mốc đọc|Ghim đoạn kèm lý do|Quay lại đúng chỗ|V|T|S|3|Sau
NOTE-006|Mẫu môn|Sao cấu trúc bỏ lịch sử cá nhân|Dùng lại học kỳ sau|V|T|S|4|Sau
NOTE-007|Liên kết hai chiều|Hiện bài nào đang dẫn tới khái niệm|Nối kiến thức|V|T|S|4|Sau
NOTE-008|Phiên bản|So sánh và khôi phục bản cũ|Sửa nhầm an toàn|V|T|S|4|Sau
NOTE-009|Thùng rác|Khôi phục cả chương|Giảm mất dữ liệu|V|T|S|3|Sau
NOTE-010|Nhãn chéo|Lọc dạng bài qua nhiều môn|Gom chủ đề|V|T|C|4|Tùy

### Khối học

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
EDIT-001|Tự hỏi|Ẩn lời giải đến khi tự trả lời|Tập nhớ|V|T|M|3|Ngay
EDIT-002|Công thức|Hiển thị LaTeX kèm bản chữ|Đọc toán|V|T|S|4|Sau
EDIT-003|Mã nguồn|Tô cú pháp và sao chép sạch|Học lập trình|V|T|S|4|Sau
EDIT-004|Sơ đồ|Vẽ Mermaid giới hạn cú pháp|Hiểu quan hệ|V|T|C|4|Tùy
EDIT-005|Bảng so sánh|Đặt hai phương pháp cạnh nhau|Phân biệt khái niệm|V|T|C|4|Tùy
EDIT-006|Ví dụ từng bước|Mở từng bước giải có giải thích|Hiểu lập luận|V|T|S|4|Sau
EDIT-007|Mô phỏng thuật toán|Đi từng bước với dữ liệu mẫu|Theo dõi trạng thái|C|T|C|5|Tùy
EDIT-008|Cornell|Che cột ghi chú theo gợi ý|Tự kiểm|V|T|C|4|Tùy
EDIT-009|Soạn trực quan|Chuyển đổi khối và Markdown hai chiều|Dễ tiếp cận|C|T|W|10|Nghiên cứu
EDIT-010|Trình chiếu|Biến đề mục thành trang thuyết trình|Học nhóm|V|T|C|4|Tùy

### Tài liệu

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
DOC-001|Kho PDF|Nhập tệp riêng có hạn mức|Tập trung nguồn|V|V|S|4|Sau
DOC-002|Đọc tại chỗ|Tải trang quanh vùng nhìn|Giảm RAM|V|V|S|4|Sau
DOC-003|Dẫn nguồn|Gắn nội dung với trang PDF, slide, đề mục hoặc đoạn video|Kiểm chứng nhanh|V|V|S|4|Sau
DOC-004|Chống trùng|So dấu vân tay trong kho riêng|Tiết kiệm chỗ|V|V|S|4|Sau
DOC-005|Tra nội dung|Lập chỉ mục văn bản theo trang|Tìm dẫn chứng|V|V|S|4|Sau
DOC-006|OCR chọn vùng|Nhận chữ trang quét có sửa tay|Dùng bản scan|C|V|C|4|Tùy
DOC-007|Bút đánh dấu|Lưu chú thích theo tọa độ trang|Đọc chủ động|V|V|C|4|Tùy
DOC-008|Nhập Office|Giữ bản gốc và bản đọc chuyển đổi|Bớt đổi ứng dụng|C|V|C|4|Tùy
DOC-009|Quản lý dung lượng|Xếp tệp lớn kèm bài đang dùng|Dọn an toàn|V|V|S|4|Sau
DOC-010|Nguồn và quyền|Lưu xuất xứ và phạm vi sử dụng|Hạn chế chia sẻ sai|V|V|S|4|Sau
DOC-011|Mốc video|Lưu liên kết, giây bắt đầu và kết thúc|Mở lại đúng đoạn|T|T|S|4|Sau
DOC-012|Đối chiếu phụ đề|So ghi chú với lời giảng theo mốc, đánh dấu từ nghi ngờ|Giảm lỗi thuật ngữ|V|V|C|6|Tùy

### Học qua video

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
VIDEO-001|Xem trong bài|Nhúng khi được phép, dự phòng mở YouTube|Giữ ngữ cảnh|V|T|S|4|Sau
VIDEO-002|Ghi chú khi xem|Chèn thời điểm hiện tại vào ghi chú bằng một thao tác|Đỡ tua tìm|V|T|S|4|Sau
VIDEO-003|Mục lục tự động|Đề xuất các đoạn theo chủ đề để người học duyệt|Đi nhanh đến phần cần học|C|V|C|6|Nghiên cứu
VIDEO-004|Xem tiếp|Lưu vị trí riêng cho từng người và video|Học nhiều buổi|V|T|S|4|Sau
VIDEO-005|Tìm trong bài giảng|Tìm trên phụ đề được phép dùng và nhảy đến đoạn khớp|Tra thuật ngữ|V|V|C|6|Tùy
VIDEO-006|Soạn bài từ phụ đề|Tạo dàn bài nháp kèm mốc dẫn chứng|Giảm chép tay|C|C|C|6|Tùy
VIDEO-007|Tự kiểm theo đoạn|Dùng AI-004 và AI-005 với đoạn đã xác minh|Ôn lại đúng phần sai|V|C|C|6|Tùy
VIDEO-008|Học lý thuyết cùng lab|Hiện slide và bước thực hành liên quan cạnh đoạn giảng|Nối lý thuyết với thực hành|V|T|S|4|Sau

**Cách triển khai chung**. DOC-003 và DOC-011 lưu nguồn một lần cho VIDEO-001, 002 và 008. VIDEO-004 lưu tiến độ độc lập để xem tiếp không làm đổi mốc ghi chú. Chỉ thử VIDEO-003, 005, 006 và 007 khi có phụ đề được phép xử lý. DOC-012 cần DOC-011 và bước duyệt thuật ngữ trước khi tạo thẻ. Việc đọc được phụ đề trong trình duyệt chưa xác nhận khả năng lấy tự động.

**Kiểm thử theo [học liệu mẫu](PHASE-00.5.md)**. Với IT003, DOC-006 cần nhận ra trang chỉ có ký tự trắng và cho đối chiếu công thức với bản gốc. Với IT005, DOC-004 báo hai bản Lab 4 trùng mà không xóa tệp. Với IT007, thử mở V03 tại 05:07, lưu vị trí xem khác rồi quay lại ghi chú. Khi video mất quyền truy cập vẫn đọc được ghi chú. Giữ liên kết không công khai ngoài Git.

### Ngân hàng

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
EXAM-001|Hồ sơ đề|Phân loại kỳ năm lớp loại thi|Tra đúng đề|V|T|S|4|Sau
EXAM-002|Kho câu|Tái dùng câu ở nhiều đề|Giảm nhập lại|V|T|S|4|Sau
EXAM-003|Bản đồ chương|Gắn câu với nhiều mục tiêu|Ôn có trọng tâm|V|T|S|4|Sau
EXAM-004|Nhãn đáp án|Tách chính thức tham khảo chưa rõ|Tránh học sai|V|T|S|4|Sau
EXAM-005|Lời giải|Giải thích cả phương án nhiễu|Hiểu lỗi|V|T|S|4|Sau
EXAM-006|Hàng chờ|Lọc câu thiếu đáp án|Bổ sung có thứ tự|V|T|S|4|Sau
EXAM-007|So trùng|Đề xuất cặp câu gần giống|Giữ kho sạch|V|T|C|4|Tùy
EXAM-008|Nhập hàng loạt|Xem lỗi từng hàng trước khi nhận|Tiết kiệm thời gian|V|T|C|4|Tùy
EXAM-009|Ma trận đề|Đặt tỷ lệ chương và độ khó|Cân đối đề|V|T|C|5|Tùy
EXAM-010|Đóng băng đề|Lưu phiên bản câu khi phát đề|Bảo toàn kết quả|V|T|S|4|Sau

### Luyện tập

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
DRILL-001|Tự chấm|Đánh dấu nhớ hoặc quên sau khi mở|Phản hồi tức thì|V|T|M|3|Ngay
DRILL-002|Sổ sai|Gom câu quên theo bài và luyện lại|Khép vòng ôn|V|T|M|3|Ngay
DRILL-003|Trắc nghiệm|Chấm câu có khóa xác thực|Biết kết quả nhanh|V|T|S|5|Sau
DRILL-004|Thi thử|Hẹn giờ và tự nộp khi hết giờ|Tập phân bổ giờ|V|T|S|5|Sau
DRILL-005|Tạm dừng|Khôi phục bài luyện bị ngắt|Học ngắn|V|T|S|5|Sau
DRILL-006|Xem lại|Đối chiếu lựa chọn với lời giải|Tự sửa|V|T|S|5|Sau
DRILL-007|Gắn nguyên nhân|Tách quên kiến thức và đọc nhầm|Chọn cách sửa|V|T|S|5|Sau
DRILL-008|Độ chắc chắn|Hỏi mức tin trước khi mở đáp án|Tìm ngộ nhận|V|T|C|5|Tùy
DRILL-009|Tự luận|Chấm theo tiêu chí có điểm thành phần|Tự đánh giá|V|T|C|5|Tùy
DRILL-010|Chẩn đoán|Lấy mẫu mỗi chương trước khi ôn|Chọn điểm bắt đầu|V|T|C|5|Tùy

### Phương pháp

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
LEARN-001|Thẻ nhớ|Tạo thẻ từ đoạn đã chọn|Giảm nhập đôi|V|T|S|5|Sau
LEARN-002|Ôn cách quãng|Đặt hạn theo lượt nhớ và quên|Duy trì trí nhớ|V|T|S|5|Sau
LEARN-003|Phiên ngắn|Lấy số câu vừa quỹ phút|Tận dụng giờ trống|V|T|S|5|Sau
LEARN-004|Feynman|Viết lại cho người mới rồi so nguồn|Tìm chỗ hiểu mơ hồ|V|T|C|5|Tùy
LEARN-005|Trang trắng|Viết từ trí nhớ rồi hiện ý thiếu|Đo khả năng nhớ|V|T|C|5|Tùy
LEARN-006|Tập trung|Chia phiên học nghỉ tùy chỉnh|Kiểm soát thời gian|V|T|C|5|Tùy
LEARN-007|Xen kẽ|Trộn dạng dễ nhầm|Tập chọn phương pháp|V|T|C|5|Tùy
LEARN-008|Tờ ôn|Gom mục đã ghim thành bản in|Ôn cuối ngày|V|T|C|5|Tùy
LEARN-009|Học bù|Giãn hàng đợi khi lỡ lịch|Giảm quá tải|V|T|C|5|Tùy
LEARN-010|Tiên quyết|Chỉ bài nền khi sai lặp lại|Sửa từ gốc|V|T|C|5|Tùy

### Phân tích

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
STAT-001|Tiến độ|Tách bài đã đọc và câu đã nhớ|Tránh ảo tưởng|V|T|S|5|Sau
STAT-002|Tỷ lệ đúng|Hiện đúng trên tổng theo chương|Thấy mẫu nhỏ|V|T|S|5|Sau
STAT-003|So lượt|Đối chiếu cùng bộ câu qua thời gian|Đo cải thiện|V|T|S|5|Sau
STAT-004|Thời gian câu|Loại khoảng mở tab nền|Tìm câu tốn giờ|V|T|C|5|Tùy
STAT-005|Tần suất đề|Đếm theo số đề đã nhập|Hiểu độ phủ|V|T|C|5|Tùy
STAT-006|Điểm mục tiêu|Nhập trọng số và tính phần còn thiếu|Lập kế hoạch|V|T|C|5|Tùy
STAT-007|GPA|Cho phép cấu hình thang điểm và tín chỉ|Theo dõi học kỳ|V|T|C|5|Tùy
STAT-008|Quên lại|Đếm câu sai sau lần đã nhớ|Ưu tiên ôn bền|V|T|C|5|Tùy
STAT-009|Dự báo điểm|Ước lượng từ lịch sử có kiểm định|Tham khảo trước thi|C|T|W|10|Bỏ
STAT-010|Báo cáo tuần|Tóm tắt tiến bộ và một việc tiếp|Giảm nhiễu|V|T|C|5|Tùy

### Trợ giảng

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
AI-001|Hỏi theo nguồn|Trả lời trong bộ tài liệu chọn|Tra cứu có căn cứ|C|C|S|6|Sau
AI-002|Đối chứng|Mở đoạn trích cạnh từng nhận định|Kiểm tra câu trả lời|C|C|S|6|Sau
AI-003|Tóm tắt|Rút ý từng chương có liên kết|Đọc sơ bộ|C|C|C|6|Tùy
AI-004|Thẻ nháp|Duyệt từng thẻ sinh tự động|Soạn nhanh|C|C|C|6|Tùy
AI-005|Câu biến thể|Đổi ngữ cảnh giữ kỹ năng|Thử khả năng vận dụng|C|C|C|6|Tùy
AI-006|So tài liệu|Đặt hai đoạn mâu thuẫn cạnh nhau|Nhận ra khác biệt|C|C|C|6|Tùy
AI-007|Gợi ý tầng|Chỉ mở gợi ý kế khi yêu cầu|Giữ tự lực|C|C|C|6|Tùy
AI-008|Chấm tự luận AI|Đề nghị phản hồi theo tiêu chí|Có thêm góc nhìn|C|C|W|10|Nghiên cứu
AI-009|Ngân sách|Chặn khi hết hạn mức cá nhân|Tránh vượt phí|C|C|S|6|Sau
AI-010|Mô hình tại máy|Đánh giá chất lượng trên máy yếu|Tăng riêng tư|C|C|W|10|Nghiên cứu

### Cộng tác

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
TEAM-001|Mời đọc|Cấp quyền có hạn và thu hồi|Chia sẻ kiểm soát|C|V|S|7|Sau
TEAM-002|Vai trò|Tách chủ biên người sửa người đọc|Giảm sửa nhầm|C|V|S|7|Sau
TEAM-003|Thảo luận|Gắn câu hỏi với đoạn cụ thể|Giữ ngữ cảnh|C|V|C|7|Tùy
TEAM-004|Đề xuất sửa|Xem khác biệt trước khi duyệt|Giữ chất lượng|C|V|S|7|Sau
TEAM-005|Báo vi phạm|Ẩn chờ duyệt và lưu lý do|Xử lý tranh chấp|C|V|S|7|Sau
TEAM-006|Nhóm ôn|Chia bộ câu giữ điểm cá nhân riêng|Học cùng bạn|C|V|C|7|Tùy
TEAM-007|Tách bản|Sao tài liệu được phép kèm ghi công|Cá nhân hóa|C|V|C|7|Tùy
TEAM-008|Đồng soạn trực tiếp|Hợp nhất thay đổi đồng thời|Làm việc nhóm|C|V|W|10|Nghiên cứu
TEAM-009|Kho công khai|Duyệt quyền trước khi xuất bản|Mở rộng học liệu|C|V|W|10|Nghiên cứu
TEAM-010|Theo dõi sửa đổi|Báo khi đáp án đã học thay đổi|Sửa kiến thức cũ|C|V|C|7|Tùy

### Trải nghiệm

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
UI-001|Đọc thích ứng|Đổi cỡ chữ và co cột trên điện thoại|Đọc lâu|T|T|M|3|Ngay
UI-002|Bàn phím|Di chuyển bằng Tab và hiện tiêu điểm|Giảm phụ thuộc chuột|T|T|M|3|Ngay
UI-003|Giao diện hệ thống|Sáng tối theo máy và ghi đè|Đọc nhiều môi trường|T|T|S|3|Sau
UI-004|Bảng lệnh|Tìm và thực hiện thao tác từ phím tắt|Thao tác nhanh|T|T|S|4|Sau
UI-005|Tập trung đọc|Thu hai thanh bên|Tăng diện tích|T|T|S|3|Sau
UI-006|Giảm chuyển động|Tôn trọng cài đặt thiết bị|Giảm khó chịu|T|T|S|3|Sau
UI-007|Chuỗi linh hoạt|Cho ngày nghỉ và ẩn thành tích|Tránh áp lực|T|T|C|5|Tùy
UI-008|Huy hiệu|Ghi nhận sửa lỗi sau nhiều ngày|Khuyến khích bền bỉ|T|T|C|5|Tùy
UI-009|Đọc song song|Ghép PDF và ghi chú có neo|Đỡ đổi tab|T|T|C|4|Tùy
UI-010|Thông báo gộp|Chọn giờ yên lặng và bản tin|Giảm gián đoạn|T|T|C|5|Tùy

### Dữ liệu

ID|Tên|Mô tả|Giá trị|Độ khó|Chi phí|Ưu tiên|Giai đoạn|Đề xuất
---|---|---|---|---|---|---|---|---
DATA-001|Mang dữ liệu đi|Xuất nhập bản đầy đủ có kiểm tra phiên bản|Khôi phục được|V|T|M|3|Ngay
DATA-002|Kho cục bộ|Giữ bài và lượt ôn trong trình duyệt|Dùng riêng tư|V|T|M|3|Ngay
DATA-003|Mở ngoại tuyến|Lưu giao diện và bài đã chọn|Học mất mạng|V|T|S|4|Sau
DATA-004|Tài khoản|Liên kết kho cá nhân sau xác nhận|Đổi thiết bị|V|V|S|4|Sau
DATA-005|Sao lưu|Kiểm tra phục hồi cả tệp và dữ liệu|Giảm thiệt hại|V|V|S|4|Sau
DATA-006|Nhật ký|Ghi thay đổi quyền và xóa|Truy vết|V|V|S|4|Sau
DATA-007|Xử lý xung đột|Giữ hai bản khi cùng sửa|Không ghi đè|C|V|C|7|Tùy
DATA-008|Xóa tài khoản|Hiện phạm vi và lịch xóa|Kiểm soát riêng tư|V|V|S|4|Sau
DATA-009|Kiểm tra liên kết|Tìm neo hỏng sau đổi PDF|Bảo trì sổ|V|V|C|4|Tùy
DATA-010|Đồng bộ ngang hàng|Trao đổi trực tiếp giữa thiết bị|Giảm phụ thuộc máy chủ|C|V|W|10|Bỏ

## 9. Sơ đồ trang

- Hôm nay → Học tiếp, Việc đến hạn, Tìm kiếm.
- Môn học → Năm → Kỳ → Lần học → Tổng quan, Sổ tay, Tài liệu, Đề, Luyện, Kết quả. Cho nhảy thẳng tới môn gần đây.
- Sổ sai → Bộ lọc môn → Phiên luyện → Bài nguồn.
- Thư viện → Tệp → Trang → Các bài dẫn tới trang.
- Cài đặt → Đọc, Dữ liệu, Quyền, Hạn mức. Nhóm học chỉ hiện khi đã tham gia.

## 10. Luồng người dùng

1. Lần đầu → Tạo môn và kỳ → Viết bài → Tạo câu tự hỏi → Lưu → Tải lại để kiểm tra. Nếu ghi lỗi, giữ văn bản và cho tải bản nháp ngay.
2. Quay lại → Học tiếp → Tự trả lời → Mở lời giải → Nhớ hoặc Quên → Quên vào sổ sai → Luyện lại → Nhớ thì rời hàng đợi, giữ lịch sử. Hàng đợi trống dẫn về bài cuối.
3. Sau MVP → Nhập PDF → Kiểm tra quyền → Chọn trang → Tạo câu → Gắn nguồn → Đưa vào đề. Thiếu khóa thì chỉ tự đánh giá.
4. Đổi máy → Xuất → Kiểm tra phiên bản và số bản ghi → Xem trước xung đột → Nhập bản sao → Kiểm tra câu sai. Hủy phải giữ nguyên kho cũ.

**Tài liệu kỹ thuật đã tách** · [Công nghệ và dữ liệu](../architecture/DATABASE.md) · [AI](../architecture/AI.md) · [Lưu trữ và chi phí](../architecture/STORAGE.md) · [Rủi ro](../architecture/SECURITY.md)

## 12. Phong cách và quy tắc giao diện

[Lucian UX/UI Prompt](https://lucianlabs.dev/uxui-prompt/) giới thiệu 480 mẫu. Dùng để so trạng thái thành phần ở giai đoạn thiết kế. Theo cập nhật của bạn, lấy Modern Academic Workspace làm chuẩn. Chưa định danh Astryx nên không gán đặc điểm cho tên này.

Hướng|Áp dụng|Giới hạn
---|---|---
Notion, tối giản, Obsidian|Trang đọc một cột, liên kết ngược cuối bài|Không để đồ thị che nội dung
Linear, Windows 11, Fluent|Thanh bên thu gọn, menu ngữ cảnh, chuyển động định hướng|Luôn có nút thay thao tác chuột phải
Bento, bảng điều khiển SaaS|Ô Học tiếp lớn, hàng đợi, danh sách môn|Không chia đoạn văn thành thẻ
Neumorphism|Bóng nhẹ khi nút nổi và nhấn|Viền và chữ tự đủ tương phản, không dùng bóng làm dấu hiệu duy nhất
Glassmorphism, Liquid Glass, cảm hứng Apple|Bảng lệnh và lớp nổi nhỏ|Nền đặc dự phòng, không làm mờ PDF khi cuộn
Material 3|Vùng chạm rộng, thanh dưới di động|Giữ một bộ màu và biểu tượng xuyên suốt

**Quy ước thành phần**

- Thanh trên chứa đường dẫn và tìm kiếm. Thanh bên 240 px thu gọn, máy tính bảng dùng ngăn kéo, điện thoại dùng Hôm nay, Môn, Ôn. Thẻ có tiêu đề rõ, tab giữ vị trí đọc. Cột bài 65–75 ký tự, cỡ 17–18 px, giãn dòng 1,65.
- Nút có trạng thái thường, trỏ, nhấn, chờ, khóa, tiêu điểm. Công tắc cho thay đổi tức thì, danh sách thả xuống cho lựa chọn đơn. Ô nhập có nhãn cố định và lỗi ngay cạnh. Tìm kiếm lọc dữ liệu, Ctrl/Cmd K mở bảng lệnh. Hộp thoại trả tiêu điểm khi đóng, Esc hủy. Chú giải mở cả khi dùng phím.
- Thanh tiến độ ghi số lượng. Biểu đồ có bảng thay thế. Lịch có dạng danh sách. Trình duyệt tệp hỗ trợ chọn nhiều, menu ngữ cảnh có nút tương đương. Kéo thả luôn kèm lệnh di chuyển bằng phím.
- Thông báo lưu lỗi tồn tại đến khi xử lý. Khung chờ giữ kích thước. Phản hồi nút 100–150 ms, chuyển trang tối đa 200 ms, không hoạt họa từng đoạn khi cuộn. Tắt chuyển động theo hệ thống.
- Mục tiêu [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/), chữ thường 4,5:1, chữ lớn và thành phần cần phân biệt 3:1, vùng chạm ưu tiên 44 px. Thử dấu tiếng Việt, phóng to 200%, bàn phím và trình đọc màn hình. Chưa kiểm định các bảng màu.

<a id="concepts"></a>

## 13. Sáu hướng thiết kế

Màu lần lượt là nền, chữ, nhấn. Điểm đề xuất ưu tiên đọc lâu 40%, tìm đường 25%, hiệu năng 20%, bản sắc 15%. Chưa dựng mẫu.

Hướng|Sáng|Tối|Chữ và biểu tượng|Bo, bóng, nút và chuyển động
---|---|---|---|---
A · Modern Academic Workspace|#F6F7FA #192334 #2455BC|#141922 #E5EBF4 #92B6FF|Be Vietnam Pro, Lucide|10 px, bóng đôi nhẹ, nút đặc nổi, trượt 140 ms
B · Trang sách|#FAF7EE #30291F #84501D|#211F1A #F8EFD9 #F3BE79|Noto Serif và Noto Sans, Phosphor|4 px, không bóng, nút viền, mờ 100 ms
C · Bàn thực hành|#F3F7F7 #132729 #00675D|#101C20 #DDF5F1 #61DFCC|IBM Plex Sans và Mono, Tabler|6 px, viền mảnh, nút vuông, đổi màu 100 ms
D · Lịch học|#F7F6FC #282039 #6340B0|#1C1828 #F3EDFF #CFADFF|Be Vietnam Pro, Material Symbols|16 px, bóng thấp, nút viên, trượt 180 ms
E · Mạng tri thức|#F4F8F3 #183324 #22663C|#101F18 #E0F2E5 #89DDA6|Noto Sans, Lucide|8 px, bóng lớp nổi, nút chữ, sáng liên kết 120 ms
F · Ôn một tay|#FFF7F4 #332523 #A63624|#251B1A #FFECE7 #FFA999|Be Vietnam Pro, Phosphor|20 px, bóng chân, nút lớn, phản hồi nhấn 120 ms

Hướng|Bố cục và trang đầu|Sổ tay|Ưu và nhược|Khó, tải, dùng lâu|Điểm
---|---|---|---|---|---
A|Thanh bên Linear, Bento ưu tiên Học tiếp|Trang Notion và liên kết ngược, kính ở bảng lệnh|Cân bằng đọc và quản lý, dễ thừa ô|Vừa, nhẹ, tốt|9,4
B|Một cột, mục lục theo kỳ|Bài dài, chú thích lề|Đọc êm, tra nhiều môn chậm|Thấp, nhẹ, rất tốt|9,0
C|Hai vùng, danh sách bài tập và lỗi|Mã cạnh kết quả|Hợp SQL, chật trên mobile|Vừa, vừa, tốt với môn kỹ thuật|8,6
D|Lưới tuần và hạn nộp|Bài gắn buổi học|Dễ lên lịch, lịch trống ít ích lợi|Vừa, vừa, khá|8,2
E|Ba cột, nhóm chủ đề liên quan|Liên kết cạnh bài và đồ thị theo yêu cầu|Khám phá tốt, nhiều nhiễu|Cao, nặng khi mở đồ thị, khá|8,0
F|Thanh dưới và một nhiệm vụ chính|Từng đoạn tự hỏi|Thao tác nhanh, khó đọc đối chiếu|Thấp, nhẹ, tốt cho phiên ngắn|8,5

Đề nghị dùng A cho bốn màn hình chính, so riêng trang đọc với B trên cùng một bài IT004 và thử cách F xử lý phiên tự hỏi trên điện thoại. Sau khi chọn mới dựng ScreenBench trong không gian riêng, giữ bản nháp cục bộ.

**Bàn giao thiết kế** gồm mẫu sáng và tối, quy tắc màu, chữ, khoảng cách, tiêu điểm và trạng thái lưu. Dùng chung một bộ dữ liệu để so cách tìm bài và quay lại câu sai. Kiểm tra thêm sổ trống, bài đã lưu trữ, ghi nháp thất bại, không còn câu sai và nhập tệp lỗi. Chọn phương án theo số người hoàn thành luồng, số lần đi nhầm và mức dễ đọc do người thử tự đánh giá. Khi kết quả tương đương, ưu tiên phương án ít thành phần cần bảo trì hơn.

<a id="mvp"></a>

## 18. MVP đề xuất

**12 mã M** gồm DASH-001, NOTE-001–004, EDIT-001, DRILL-001–002, UI-001–002, DATA-001–002. Bốn màn hình gồm danh sách môn, trang bài, phiên tự hỏi và sổ sai. Xuất nhập nằm trong cài đặt. Chưa có đăng nhập, PDF, AI, chia sẻ, đồng bộ hay bảo đảm mở lại khi mất mạng.

**Bản dùng sớm nhất** khoảng 5–8 ngày công sau duyệt nếu dùng danh sách bài phẳng, nhập văn bản thuần và mở bài thủ công. Hoãn NOTE-002, DASH-001 và phần xem trước Markdown. Vẫn giữ xuất nhập, tự lưu, bàn phím và sổ sai. Đây là phương án thu hẹp riêng, không cộng dồn vào bản 12 mã.

Nghiệm thu bằng hai môn, mỗi môn ba bài và năm câu. Đổi môn không lẫn dữ liệu, đánh dấu quên rồi tải lại vẫn thấy, trả lời lại được, xuất và nhập ở hồ sơ mới cho đúng số bài, câu, trạng thái. Tệp lỗi không được phá dữ liệu hiện có.

### Kiểm tra trước khi bàn giao bản dùng thử

Các phép thử dưới đây dành cho giai đoạn 2–3. Chỉ ghi đạt sau khi chạy trên bản thực tế.

Mã | Thao tác thử | Điều kiện đạt
---|---|---
NOTE-001, NOTE-002 | Tạo hai lần học cùng mã ở hai kỳ, đổi thứ tự bài và lưu trữ một lần học | Mở lại đúng cây bài, nội dung và tiến độ của kỳ kia giữ nguyên
NOTE-003, NOTE-004 | Soạn tiếng Việt, khối mã và HTML chứa lệnh, mô phỏng hết dung lượng | Dấu và mã hiển thị đúng, lệnh không chạy, không báo đã lưu khi ghi lỗi, cho lấy lại bản nháp
DATA-002, DASH-001 | Lưu bài dài, đóng tab rồi mở lại cùng hồ sơ trình duyệt | Học tiếp mở đúng môn, bài và đoạn đọc. Khi bài đã lưu trữ, có đường về danh sách môn
EDIT-001, DRILL-001 | Thử một câu chưa mở lời giải, sau đó mở và chọn Quên | Lời giải ẩn ban đầu, chỉ cho tự chấm sau khi mở, một thao tác tạo đúng một lượt
DRILL-002 | Đánh dấu Quên hai lần, tải lại, luyện lại rồi chọn Nhớ | Hàng đợi chỉ có một mục trước khi nhớ, sau đó bỏ mục và vẫn giữ ba lượt
DATA-001 | Nhập bản xuất ở hồ sơ mới, thử lại với tệp hỏng, phiên bản lạ và mã trùng | Bản hợp lệ khớp số lượng và nội dung, tệp lỗi bị từ chối, hủy nhập không ghi đè
UI-001, UI-002 | Thử ở chiều rộng 360, 768 và 1440 px, tăng cỡ chữ, dùng bàn phím hoàn thành phiên | Văn bản chính không cuộn ngang, khối mã cuộn riêng, không kẹt phím, luôn thấy tiêu điểm

**Điều kiện chuyển bước**. Tất cả phép thử trên đạt, không còn lỗi mất dữ liệu hoặc lỗi chưa xử lý trong bảng điều khiển ở luồng chính. Nếu dưới 4/5 người thử tự hoàn thành hai luồng đầu mục 4, sửa điều hướng và thử lại trước khi mở rộng kho tài liệu. Ghi kết quả ngay trong biên bản thử để phân biệt lỗi phần mềm với khó khăn khi sử dụng.

[Mục 19 · Lộ trình ban đầu](../../ROADMAP.md#roadmap)

<a id="decisions"></a>

## 20. Quyết định ở giai đoạn MVP

**Đã duyệt Phase 4 cục bộ.** Thử với sinh viên theo mục 4 vẫn là việc cần làm trước khi mở rộng cho nhiều người. Chưa cấp quyền gửi lời mời, triển khai đám mây hay chuyển học liệu ra ngoài.

Ghi đề xuất mới vào mục 8, ưu tiên mở rộng mã hiện có nếu cùng mục đích. Giữ 12 mã bắt buộc ở mục 18 cho đến khi duyệt thay đổi phạm vi.

**Trước khi dựng mẫu**

- [x] Dùng bản chuẩn 12 mã M.
- [x] Dùng A làm hướng chính, B để so trang đọc và F để so phiên ôn trên điện thoại.
- [x] Lưu trên trình duyệt trước, Supabase làm nguồn chuẩn khi có đồng bộ.

**Sau khi xem mẫu**

- [x] Dùng mẫu A, React + TypeScript + Vite.
- [x] Duyệt viết mã cho giai đoạn 2. Dịch vụ trả phí, chia sẻ học liệu và phát hành công khai cần quyết định riêng khi phát sinh.

## 21. Khuyến nghị MVP và lịch sử triển khai

Chọn 12 mã M, hướng A, đối chiếu B khi đọc bài dài, lưu cục bộ và ngân sách dịch vụ 0 USD. Nếu phải học luân phiên điện thoại và máy tính hằng ngày, ưu tiên đồng bộ trước PDF và AI. Sau một tuần dùng thử, xem người học có tự quay lại câu sai và tìm được bài nguồn hay không trước khi tăng số mô-đun.
