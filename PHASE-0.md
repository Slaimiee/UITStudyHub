# UITStudyHub · Kế hoạch sản phẩm

19/12/2026 · Bản 1.5 · Đã triển khai [thư viện và ngân hàng đề cục bộ](README.md#thư-viện-và-đề-thi). Xem [lưu trữ kết hợp](#hybrid-storage), [mẫu thiết kế](PHASE-1.md) và [quyết định NotebookLM](#knowledge).

[Định hướng Personal-first](#personal-first) · [Không gian môn](#course-workspace) · [AI học tập](#learning-ai) · [Phase 11–16](#next-phases)

[Chọn tính năng](#backlog) · [Sáu hướng thiết kế](#concepts) · [Dự toán](#cost) · [Nghiệm thu MVP](#mvp) · [Lộ trình](#roadmap) · [Quyết định](#decisions)

## 1. Tóm tắt điều hành

**Mở sổ hôm nay, biết nên ôn gì và quay lại đúng chỗ đã vướng.** Hoàn thiện IT004 trước, sau đó tái sử dụng mẫu cho các môn khác. Các ước tính sau thuộc MVP ban đầu. Web cá nhân lưu tại máy, 12 tính năng bắt buộc, dự toán 0 USD dịch vụ mỗi tháng. Từ khi bắt đầu thiết kế đến bản dùng thử cần khoảng 10–16 ngày công, trong đó 8–13 ngày dành cho xây dựng và kiểm thử sau khi duyệt mẫu. Chưa có dữ liệu từ thử nghiệm với sinh viên. Điểm đánh giá, ngưỡng nghiệm thu và thời gian phát triển đều là đề xuất.

**Ưu tiên hiện tại** là triển khai [lộ trình cá nhân và IT004](#next-phases). Có thể xem lại [10 mẫu học liệu và 3 video](PHASE-0.5.md) để hiểu vì sao cần hỗ trợ nhiều loại nguồn. Thử nghiệm đầu chỉ dùng trích đoạn được phép hoặc nội dung tự soạn. Không cần nhập cả kho để kiểm chứng luồng học.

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

**Kiểm thử theo [học liệu mẫu](PHASE-0.5.md)**. Với IT003, DOC-006 cần nhận ra trang chỉ có ký tự trắng và cho đối chiếu công thức với bản gốc. Với IT005, DOC-004 báo hai bản Lab 4 trùng mà không xóa tệp. Với IT007, thử mở V03 tại 05:07, lưu vị trí xem khác rồi quay lại ghi chú. Khi video mất quyền truy cập vẫn đọc được ghi chú. Giữ liên kết không công khai ngoài Git.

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

## 11. Công nghệ

Web mở bằng trình duyệt. Ứng dụng máy tính cần cài theo hệ điều hành. Ứng dụng lai đóng gói giao diện web trong vỏ bản địa. PWA bổ sung khả năng cài và ngoại tuyến cho web. Backend phục vụ dữ liệu, không thay thế giao diện.

Điểm tư vấn = 30% độ phủ thiết bị + 25% tốc độ làm một mình cùng Codex + 20% bảo trì và mở rộng + 15% đọc và ngoại tuyến + 10% chi phí đầu kỳ. Năm điểm thành phần theo thứ tự này. Web nhắm trình duyệt Windows, Android, iOS. Đánh giá RAM/CPU tương đối cho cùng nội dung, chưa đo thực tế. Mọi phương án gọi AI qua máy chủ khi cần, cùng chi phí dữ liệu nếu dùng chung dịch vụ.

Phương án|Điểm thành phần|/10|Đánh đổi
---|---|---|---
[React](https://react.dev/) + TypeScript + Vite|10/9/9/9/10|9,4|Web tĩnh miễn phí, UI linh hoạt, tải vừa, cần tự chọn quy ước điều hướng và lưu trữ
[Next.js](https://nextjs.org/docs/app/guides/static-exports)|10/8/9/8/9|8,9|Tốt khi có trang công khai, xuất tĩnh được, tính năng máy chủ tăng công vận hành
[Vue + Nuxt](https://nuxt.com/)|10/8/9/8/9|8,9|Mẫu giao diện dễ đọc, tải vừa, cân nhắc nếu quen Vue, cần quản lý ranh giới máy khách
[SvelteKit](https://svelte.dev/)|10/8/8/9/10|8,95|Giao diện nhẹ, nên thử tích hợp trình soạn thảo trước khi chọn
[ASP.NET Core](https://dotnet.microsoft.com/en-us/apps/aspnet) + web|10/6/9/8/6|8,1|API mạnh, thêm tiến trình máy chủ và hai bộ công cụ, đáng chọn khi cần nghiệp vụ C# riêng
[Blazor](https://dotnet.microsoft.com/en-us/apps/aspnet/web-apps/blazor)|10/7/8/6/7|7,95|Dùng chung C#, WebAssembly tăng tải đầu, chế độ máy chủ phụ thuộc kết nối
[WPF + .NET](https://learn.microsoft.com/en-us/dotnet/desktop/wpf/overview/)|2/6/7/10/10|6,0|Chỉ Windows, UI bản địa và tệp cục bộ thuận lợi, không cung cấp website
[Tauri](https://tauri.app/)|7/6/7/10/8|7,3|Windows và di động qua WebView, cần kiểm thử từng nền tảng, thêm Rust và đóng gói
[Electron](https://www.electronjs.org/)|4/8/7/10/8|6,9|Desktop, Chromium và Node đi kèm, thường nặng RAM hơn, không giải quyết di động
[PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps) trên web đã chọn|10/8/8/9/10|8,95|Cài tùy trình duyệt, cache cần quản lý phiên bản, phải thử trên iOS

Chọn React + TypeScript + Vite vì thao tác đọc, sửa, tự ôn đều chạy được tại máy và chưa cần lập chỉ mục web công khai. Nếu ưu tiên C# cho portfolio, giữ giao diện web và xem lại ASP.NET Core khi xuất hiện nhu cầu API riêng. Trước khi chốt, so cùng một bài dài và PDF trên điện thoại yếu.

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

## 14. Kiến trúc đề xuất

Một ứng dụng chia theo mô-đun môn học, bài viết, luyện tập, dữ liệu. Các khối sau đường đồng bộ chỉ xuất hiện khi cần tài khoản.

```mermaid
flowchart TD
 U[Web React] --> M[Môn, bài, ôn tập]
 M --> L[IndexedDB và tìm theo tiêu đề]
 L --> X[Xuất và nhập bản sao]
 M -. Giai đoạn 4 .-> S[Đồng bộ có xác nhận]
 S --> A[Supabase Auth và API]
 A --> P[PostgreSQL với quyền từng dòng]
 A --> F[Hàm máy chủ kiểm tra quyền]
 F --> R[Kho tệp riêng R2]
 F --> J[Hàng đợi tác vụ]
 J --> T[Trích chữ và chỉ mục]
 T --> P
 F -. Giai đoạn 6 .-> I[AI có hạn mức]
 P --> B[Bản sao riêng]
 R --> B
```

- [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) lưu dữ liệu theo trình duyệt. Lưu cục bộ trước, xuất tệp độc lập. Khi có PWA dùng Cache Storage cho vỏ ứng dụng theo phiên bản, dọn khi đăng xuất. SQLite phù hợp ứng dụng cài máy hoặc khi thực sự cần truy vấn phức tạp. Tránh hai kho chính trong bản đầu.
- [Supabase](https://supabase.com/docs) ghép PostgreSQL, xác thực và API. Quan hệ câu–chủ đề–lượt làm phù hợp bảng liên kết. [Firebase Firestore](https://firebase.google.com/docs/firestore) đáng cân nhắc nếu ưu tiên đồng bộ tài liệu ngoại tuyến, đổi lại phải thiết kế lại báo cáo liên bảng. Tự vận hành PostgreSQL cho quyền kiểm soát cao nhưng cần người vá lỗi và phục hồi.
- Cloudflare Pages phục vụ tĩnh. [Vercel](https://vercel.com/pricing) là lựa chọn khi chuyển sang Next.js, cần xem điều kiện gói trước phát hành. Khi duyệt cloud, dùng PostgreSQL cho dữ liệu có cấu trúc và R2 riêng cho tệp ngay từ đầu. Xem [kiến trúc lưu trữ](#hybrid-storage).
- Tìm tiêu đề chuẩn hóa dấu, ưu tiên khớp nguyên văn và mã môn. Khi lớn dùng chỉ mục PostgreSQL theo quyền và trang, chỉ thêm tìm ngữ nghĩa khi đo thấy bỏ sót. Phân trang bằng khóa, danh sách ảo, tải ảnh thu nhỏ, chỉ vẽ vài trang PDF gần vùng nhìn. Tách xử lý nặng sang luồng nền, tác vụ có mã chống lặp, giới hạn thử lại. Chưa cần Redis.
- Khi chuyển lên đám mây, xuất bản sao trước, xác nhận tài khoản và số mục, nhập theo mã ổn định rồi đối chiếu. Phiên bản máy chủ khác bản nền thì giữ hai bản, cho so và chọn. Lượt làm chỉ nối thêm và loại trùng theo mã. Không tự đẩy ghi chú riêng lên kho nhóm.
- Codex hỗ trợ phát triển. AI trong sản phẩm là dịch vụ độc lập, mặc định tắt. Khi bật, lọc quyền trước truy xuất, lấy đoạn kèm trang, yêu cầu trích dẫn khớp và trả “chưa đủ căn cứ” khi thiếu. Duyệt thủ công trước khi đưa vào ngân hàng. Chỉ trừu tượng hóa nhà cung cấp ở một điểm.
- Git theo thay đổi nhỏ, kiểm thử tự động trước hợp nhất, môi trường thử dữ liệu giả tách khỏi thật. Nhật ký chỉ gồm mã yêu cầu, lỗi, thời gian và lượng dùng. Theo dõi lỗi lưu, hàng đợi và ngân sách. Phát hành theo nhóm nhỏ, giữ bản trước để quay lui.

<a id="knowledge"></a>

### 14.1. Google NotebookLM và kho tri thức AI

**Quyết định ngày 17/12/2026.** Chọn mô hình kết hợp theo từng bước. Supabase là nguồn dữ liệu chuẩn khi có đồng bộ. Notebook chỉ là công cụ học bổ trợ do người dùng chọn. Người không có tài khoản Google vẫn đọc bài, tìm từ khóa, tự chấm và khôi phục dữ liệu. Giai đoạn 2–3 chỉ có bản lưu trên thiết bị, chưa tạo dịch vụ đám mây hay chuyển tài liệu ra ngoài.

#### Năm lựa chọn

Phương án | Đồng bộ và tìm kiếm | Kết quả học tập | Chi phí, quy mô và phụ thuộc
---|---|---|---
1. Mỗi môn một notebook | Người dùng quản lý nguồn theo môn, tìm và hỏi bằng ngôn ngữ tự nhiên trong Notebook | Trích đoạn, âm thanh, sơ đồ, thẻ và quiz trong giao diện Google | Có thể không mất thêm phí nếu tài khoản được cấp quyền. Ít công xây dựng, tốn công duy trì hai kho, phụ thuộc cao
2. Mở từ bảng điều khiển | Lưu liên kết riêng theo người và lần học. Không cấp quyền, chuyển tệp hay lấy kết quả qua URL | Mở đúng notebook để dùng tính năng của phương án 1, quay về bài trong web | Không có phí API cho liên kết. Dễ mở rộng, cần xử lý link hỏng và sai tài khoản
3. API Google chính thức | Bản doanh nghiệp có API tạo và quản lý notebook, thêm và quản lý nguồn. Cần tự theo dõi thay đổi | Đã xác nhận API Audio Overview. Chưa xác nhận API hội thoại trả trích dẫn, tạo sơ đồ, flashcard hay quiz cho tài khoản phổ thông | Mua giấy phép theo tổ chức, quản lý IAM và hạn mức. Phụ thuộc cao vào API thử nghiệm
4. RAG do ứng dụng quản lý | PostgreSQL và pgvector tìm đoạn cùng nghĩa theo quyền, phối hợp tìm từ khóa. Cập nhật theo phiên bản tài liệu | Có thể xây hỏi đáp kèm đoạn, trang và phân tích đề. Phải tự xây tóm tắt âm thanh, sơ đồ, thẻ, quiz và quy trình duyệt | Tốn lưu trữ, lập chỉ mục, sinh câu trả lời và kiểm thử. Dễ đổi mô hình sinh hơn, có thể phải tạo lại vector khi đổi mô hình nhúng. Gemini chỉ là phương án đánh giá có điều kiện
5. Kết hợp, đề xuất | Nguồn chuẩn trong Supabase, liên kết Notebook tùy chọn, tìm kiếm riêng khi nhu cầu tăng | Dùng Notebook để khám phá. Chỉ lưu kết quả đã kiểm tra vào sổ, điểm và lịch sử thuộc ứng dụng | Bắt đầu không tốn phí AI, có thể bỏ từng nhà cung cấp. Cần hiển thị rõ bản nguồn nào đã thay đổi

#### Những gì đã xác minh

- Google dùng tên Gemini Notebook trong [trợ giúp tài khoản trường học và cơ quan](https://support.google.com/gemininotebook/answer/16337734?hl=en). Quyền thực tế phụ thuộc tài khoản, quản trị viên và gói của trường. Mức Standard được liệt kê gồm 100 notebook/người, 50 nguồn/notebook, 50 lượt chat và 3 bản âm thanh/ngày, mỗi loại sơ đồ tư duy, thẻ và quiz có 10 lượt/ngày. Đây là giới hạn giao diện, không cấp khóa API. Chưa xác minh quyền của tài khoản UIT cụ thể.
- [Nguồn từ Drive](https://support.google.com/gemininotebook/answer/16215270?hl=en) được Google mô tả có cơ chế tự cập nhật khi mở notebook. Không suy rộng sang tệp tải từ Supabase. [Trích dẫn trong trò chuyện](https://support.google.com/gemininotebook/answer/16179559) cho xem nội dung dẫn chứng. Không cam kết số trang in cho mọi định dạng.
- [API notebook](https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/api-notebooks) đang Preview, cần thiết lập Google Cloud cho tổ chức, người dùng được cấp giấy phép và vai trò Cloud NotebookLM User. Chỉ dùng phương thức xác thực chính thức. Xem thêm [API nguồn](https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/api-notebooks-sources) và [API âm thanh](https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/api-audio-overview). Chưa tìm thấy API phổ thông miễn phí tương đương. Không sử dụng cookie phiên, tự động hóa đăng nhập hay API không công bố.
- [Giá doanh nghiệp độc lập](https://cloud.google.com/gemini-enterprise/gemini-notebook) nêu dùng thử 30 ngày rồi 9 USD/giấy phép/tháng, tối thiểu 15 giấy phép, tức **135 USD/tháng** trước thuế. Không phải báo giá theo từng lệnh REST. [Hạn mức doanh nghiệp](https://docs.cloud.google.com/gemini/enterprise/notebooklm-enterprise/docs/overview) gồm 500 notebook/người, 300 nguồn/notebook, 500 MB hoặc 500.000 từ/nguồn, 500 truy vấn và 20 bản âm thanh/người/ngày. Không quy đổi thành số yêu cầu REST/phút. Chưa xác nhận hạn mức REST của dự án cụ thể.
- [Điều khoản Gemini Developer API](https://ai.google.dev/gemini-api/terms) yêu cầu người dùng API từ 18 tuổi, đồng thời loại trừ ứng dụng hướng tới hoặc có khả năng được người dưới 18 tuổi truy cập. **Không tích hợp Gemini Developer API vào phạm vi người dùng hiện tại.** Gói miễn phí cũng không giải quyết điều kiện này. Dịch vụ không trả phí có điều khoản sử dụng nội dung để cải thiện sản phẩm. Không gửi học liệu riêng. Quyền sử dụng Notebook của trường cần đánh giá riêng.
- Chi phí RAG gồm lưu trữ và sao lưu ở mục 16, tạo vector cho đoạn thay đổi, truy vấn, token vào và ra, OCR và tổng hợp giọng nói nếu chọn. [Giá Gemini](https://ai.google.dev/gemini-api/docs/pricing) và [hạn mức](https://ai.google.dev/gemini-api/docs/rate-limits) phụ thuộc mô hình, dự án và cấp sử dụng. Chưa chọn mô hình đủ điều kiện nên ngân sách API hiện tại bằng 0 và tính năng tắt. Không dùng mức giá GPT ở mục 16 để dự toán Gemini. Ví dụ 10.000 vector 768 chiều với 4 byte mỗi chiều cần khoảng 30,7 MB trước chỉ mục, văn bản và bản sao.

#### Kiến trúc và điều kiện chuyển bước

1. **Giai đoạn 2–3**. Kho cục bộ có phiên bản, xuất nhập và kiểm tra lỗi. Không cần khóa AI, SDK Google hay tài khoản dịch vụ. Chỉ cân nhắc liên kết tự nguyện cho tài khoản có quyền. Không đồng bộ tự động.
2. **Giai đoạn 4**. Sau khi duyệt đám mây, dùng Supabase Auth, PostgreSQL và kho tệp riêng. Mỗi người chỉ thấy liên kết của mình. Dùng mã lần học thay vì tên môn để tránh trộn học kỳ. Bản sửa có mã phiên bản và dấu kiểm nội dung. Thay đổi nguồn hiện cảnh báo cần kiểm tra lại Notebook. Xóa nguồn trong web không bảo đảm xóa bản sao ở Google.
3. **Giai đoạn 5**. Thống kê dạng câu và tỷ lệ đúng bằng truy vấn dữ liệu thường. Ví dụ đếm số đề có HAVING trên tổng số đề đã kiểm duyệt, không đếm số lần lặp trong một đề. Tách khóa chính thức, lời giải tham khảo và nội dung chưa duyệt. Không cho AI thay khóa hoặc ghi đè lịch sử.
4. **Giai đoạn 6**. Nếu có dịch vụ phù hợp với người học và quyền tài liệu, thử [tìm kiếm ngữ nghĩa Supabase](https://supabase.com/docs/guides/functions/examples/semantic-search). Lưu đoạn kèm mã phiên bản, trang PDF, nhãn trang in nếu có, slide hoặc giây video. Lọc quyền bằng [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) trước truy xuất. Ghép tìm từ khóa với kết quả vector, mở đúng đoạn gốc và từ chối trả lời khi không đủ bằng chứng. Không có trang thì hiện mục hoặc thời điểm thật. Khi thu hồi quyền, chặn kết quả ngay, dọn chỉ mục và bộ nhớ đệm sau.
5. **Giai đoạn 7–10**. Chỉ xét API doanh nghiệp khi trường cấp quyền, duyệt ngân sách và xác nhận đúng chức năng. Nếu có, đồng bộ một chiều theo yêu cầu, đối chiếu mã nguồn từ xa và phiên bản để tránh tạo trùng. Khi lỗi quyền thì dừng, khi quá hạn mức thì hoãn có giới hạn. Không chặn thao tác học để đợi đồng bộ.

**Kiểm thử trước khi mở tính năng**. Ngắt AI, giả lập lỗi 429, nguồn bị xóa và người học khác lớp. Web vẫn cho tìm từ khóa và ôn bài, không trả đoạn trái quyền, không tạo bản sao trùng khi thử lại. Bộ 50 câu ở mục 19 phải có câu thiếu căn cứ, đề có hai lời giải mâu thuẫn và PDF lệch số trang. Không xuất bản tự động. Phần này mở rộng DOC-003, DOC-010, AI-001, AI-002 và AI-009, giữ nguyên 12 mã MVP.

<a id="hybrid-storage"></a>

### 14.2. Kho tài liệu nhiều năm · Hybrid Storage

**Quyết định 17/12/2026.** Ngân sách tự động bằng 0 USD. Bắt đầu bằng IndexedDB và liên kết HTTPS. Không đăng ký, thêm thẻ, tạo bucket, tạo dự án hay cấp khóa. Khi được duyệt riêng, Supabase PostgreSQL là nguồn chuẩn cho người dùng, môn và kỳ, bài, câu hỏi, đề, lời giải, lượt làm, quyền, hạn mức và tham chiếu. Cloudflare R2 Standard là kho chính cho PDF, Word, PowerPoint, ảnh, audio và tệp lớn. Không lưu base64, bản trích xuất đầy đủ hoặc URL ký trong bảng nghiệp vụ.

| Lớp | Trách nhiệm và điều kiện thay thế |
|---|---|
| Tài liệu | Mỗi tham chiếu gắn chủ sở hữu, lần học, bài hoặc đề, tên gốc, xuất xứ, quyền dùng, mốc trang/giây. Một tệp có nhiều tham chiếu. Liên kết Google Drive, OneDrive, NotebookLM và web khác chỉ lưu địa chỉ, không tự sao chép, tải thử, chia sẻ hay cấp quyền. Mở ở tab riêng. Không đưa liên kết riêng vào log |
| StorageProvider | Tách định danh logic khỏi khóa nhà cung cấp. Hợp đồng đọc, ghi, liệt kê, xóa và khả năng đọc khoảng byte. Bản local dùng Blob IndexedDB. Khi chuyển R2, thêm adapter máy chủ và bảng ánh xạ mã đối tượng, phiên bản, dung lượng, SHA-256, trạng thái. Giao diện không giữ bí mật hay phụ thuộc tên bucket |
| Khử trùng | Kiểm tra nội dung trước khi lưu. Phía cloud chỉ so trong phạm vi chủ sở hữu sau xác thực, khóa duy nhất theo cặp chủ sở hữu và hash. Máy chủ kiểm tra lại byte và hash trước khi chốt. Khóa vật lý ngẫu nhiên, không tiết lộ sự tồn tại qua kết quả, thời gian hay phí của tài khoản khác. Dùng RLS cho mọi quan hệ. Trên máy chỉ có một hồ sơ cục bộ, dùng hồ sơ trình duyệt riêng trên máy dùng chung |
| Đọc và ghi | Tệp riêng trong bucket không công khai. Kiểm tra quyền với từng đối tượng trước khi phát [URL ký](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) theo thao tác, ví dụ 60 giây. Ai giữ URL có thể dùng đến hạn. Khi cần thu hồi tức thời dùng cổng kiểm tra từng lần đọc. Không ghi URL vào cache hay nhật ký. Chặn HTML, mã thực thi, loại tệp và chữ ký sai. Cách ly và quét trước chia sẻ |
| Hiệu năng | Xem trước ảnh thu nhỏ khi vào vùng nhìn, nén WebP cho bản xem, giữ bản gốc. PDF đọc trang cần thiết, dùng HTTP Range và 206 khi ở xa. Cache riêng theo người và phiên bản, giới hạn LRU, xóa khi đăng xuất. Bản offline lưu giao diện và tệp được chọn. Tệp lớn dùng [multipart](https://developers.cloudflare.com/r2/objects/multipart-objects/) phần 8 MiB, lưu upload ID và ETag từng phần, tiếp tục phần thiếu sau khi kiểm quyền, hủy phiên bỏ dở. Mỗi phần tính thao tác |
| OCR và RAG | Trích chữ từng trang theo nhu cầu. Bản OCR nén, ảnh xem trước và văn bản theo trang lưu ở kho đối tượng, tái tạo theo hash + phiên bản bộ trích. SQL chỉ lưu mục lục và trạng thái. Không tạo embedding mặc định. Khi cần, chỉ nhúng phần đã chọn, loại trùng trong từng chủ, tách chỉ mục vector khỏi CSDL nghiệp vụ nếu có nguy cơ vượt ngân sách. Kiểm quyền trước truy xuất và xóa chỉ mục khi thu hồi nguồn |

**Quản lý hạn mức**. Tách dung lượng vật lý duy nhất khỏi dung lượng tham chiếu theo môn. Hiển thị theo chủ, loại tệp, tệp lớn, số bản dùng chung và tệp không còn tham chiếu. Tổng theo môn có thể lớn hơn tổng vật lý. Theo tháng ghi riêng byte truyền, lượt đọc B, lượt ghi/liệt kê A, dung lượng còn lại và dự toán. Dữ liệu local chỉ là số đo tại ứng dụng, không đại diện hóa đơn cloud. Khi triển khai cloud, lấy số liệu nhà cung cấp cho toàn tài khoản, kể cả bản sao và thao tác nền.

- Cảnh báo riêng cho từng tài nguyên ở 50% (thông tin), 75% (ưu tiên liên kết), 90% (ngừng tạo bản phụ và đồng bộ nền) và 100% (chặn tác vụ làm tăng phí). Dự trữ dung lượng và số thao tác nguyên tử trước khi ký, kiểm tra độ dài thực và giải phóng khi hết hạn. Tính cả phần đang tải, giới hạn tần suất và số phiên đồng thời. Khi số liệu thiếu hoặc trễ, từ chối phát sinh thêm chi phí. Vẫn cho xuất dữ liệu có sẵn trên máy.
- Hạn mức miễn phí dùng chung, không nhân theo số người. Đặt trần nội bộ thấp hơn giới hạn nhà cung cấp và không tự nâng gói. Cảnh báo thanh toán không phải cơ chế chặn cứng. Chỉ lưu local và liên kết ngoài khi không chấp nhận bất kỳ rủi ro hóa đơn nào.
- Sao lưu bằng danh mục có phiên bản và tệp duy nhất theo hash. Khi chuyển nhà cung cấp, sao chép theo lô, kiểm tra số lượng, kích thước, checksum và quyền, thử khôi phục vào kho trống rồi đổi ánh xạ. Giữ bản cũ chỉ đọc để quay lui. Tệp mất tham chiếu cần rà soát lại sau thời gian chờ và kiểm tra bản sao trước khi xóa. Lưu bản sao mã hóa ngoài tài khoản chính. Trước khi mở cloud, thử hai người có cùng tệp, đọc chéo bị từ chối, chữ ký hết hạn, tải gián đoạn và hai phiên cùng chạm trần.

## 15. Mô hình dữ liệu sơ bộ

Quan hệ|Quy tắc
---|---
Trường 1–n Môn, Người dùng 1–n Kỳ, Kỳ và Môn 1–n Lần học|Mã môn duy nhất trong trường, học lại tạo lần mới
Lần học 1–n Sổ 1–n Chương 1–n Bài 1–n Khối|Bài có phiên bản, liên kết bài–bài lưu mã ổn định
Tài liệu 1–n Phiên bản tệp 1–n Trang|Neo trích dẫn nối khối hoặc câu với phiên bản và trang
Đề n–n Phiên bản câu, Câu n–n Chủ đề|Bảng nối giữ thứ tự và điểm, đáp án có nguồn và trạng thái
Người 1–n Lượt làm 1–n Trả lời|Ghi cách chấm, thời gian, độ chắc và phiên bản câu
Người n–n Câu qua Trạng thái ôn|Một hàng mỗi cặp, sổ sai là truy vấn, không sao câu
Không gian n–n Người qua Thành viên|Vai trò và ngày hết hạn, lịch sử quyền tách khỏi nội dung

MVP chỉ cần hồ sơ cục bộ, kỳ, môn, lần học, chương, bài, khối tự hỏi và lượt tự chấm. Dùng mã duy nhất, thời gian cập nhật, phiên bản định dạng xuất. Sau này lập chỉ mục chủ sở hữu + kỳ, chương + thứ tự, người + ngày ôn, câu + lượt làm. Thử xóa bài có lịch sử, chuyển kỳ và thay đáp án cũ.

<a id="cost"></a>

## 16. Chi phí và hiệu năng

**Tra cứu 17/12/2026**, USD/tháng, chưa thuế. Đây là mô hình dự toán theo dung lượng, chưa phải báo giá chịu tải.

- [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) Free 500 lượt dựng/tháng. Dùng tên miền phụ sẵn có, không mua tên miền. [Supabase](https://supabase.com/pricing) Free 500 MB CSDL, 1 GB tệp, 5 GB truyền ra không cache. Pro từ 25 USD, 8 GB đĩa, 250 GB truyền ra. [Sao lưu](https://supabase.com/docs/guides/platform/backups) Pro 7 ngày, không gồm nội dung tệp.
- [R2 Standard](https://developers.cloudflare.com/r2/pricing/) miễn phí 10 GB-tháng, 1 triệu thao tác A và 10 triệu B, miễn phí truyền ra trực tiếp. Dùng giá 0,015 USD/GB-tháng tại ngày lập kế hoạch. Với đăng ký mới từ 01/01/2027 dự trù 0,0185 theo thông báo, kiểm tra lại trước khi mở.
- [Resend](https://resend.com/pricing) 3.000 thư/tháng và 100/ngày, gói Pro từ 20 USD. Mô hình giả định có sẵn miền gửi đã xác minh khi bật email. Nếu chưa có, cần dự toán tên miền riêng hoặc bỏ gửi thư trong thử nghiệm.
- [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) 0,75 USD đầu vào và 4,50 USD đầu ra mỗi triệu token. Giả định 10 lượt/người/tháng, mỗi lượt 2.000 token vào và 500 ra tính phí, thành 0,0375 USD/người. Không giả định API miễn phí. Chưa tính xử lý ảnh, công cụ, vector hay thử lại.

**Giả định**. Mỗi người hoạt động giữ 0,1 GB tệp, 0,5 MB dữ liệu gồm chỉ mục, 10 MB truyền ra từ CSDL, 20 ghi và 200 đọc tệp/tháng, 2 thư/tháng phân bố đều. Sao một bản tệp cùng dung lượng sang kho R2 riêng, tính chung hạn mức. Sao CSDL tải về thiết bị sẵn có. Chọn Pro từ 1.000 người để tránh sát hạn mức. OCR tại máy theo yêu cầu. Hosting tĩnh, miền phụ, băng thông trong định mức và OCR đều 0 USD ở từng hàng.

**Cách tính lại**. Với N người, tổng dung lượng hai bản tệp là 0,2 × N GB. Trừ 10 GB miễn phí một lần cho cả hai bản, nhân phần vượt với 0,015 USD. Chi phí AI bằng N × 10 × (2.000 × 0,75 + 500 × 4,50) / 1.000.000. Làm tròn đến cent sau khi tính tổng. Ví dụ 100 người dùng hết 10 GB cho bản chính nên toàn bộ 10 GB bản sao tính phí. Nếu lưu hoàn toàn tại máy như MVP thì không phát sinh các khoản đám mây này.

Người|CSDL|Tệp chính|Sao tệp tăng thêm|Email|Cơ bản|AI thêm|Có AI
---|---|---|---|---|---|---|---
1|0|0|0|0|0|0,04|0,04
10|0|0|0|0|0|0,38|0,38
100|0|0|0,15|0|0,15|3,75|3,90
1.000|25|1,35|1,50|0|27,85|37,50|65,35
10.000|25|14,85|15|20|74,85|375|449,85

Ở 10.000 người, giá R2 mới làm tổng tăng khoảng 6,97 USD. Nếu mỗi người lưu 1 GB thay vì 0,1 GB, riêng hai bản tệp tăng 270 USD theo giá cũ. Nếu lượt hỏi tăng gấp năm, AI lên 1.875 USD. Chưa tính máy xử lý nền, nâng CPU, giám sát trả phí, bản sao nhiều thế hệ hay nhân sự. Cần đo tải trước mốc 1.000 và 10.000. Một bản cùng nhà cung cấp chưa đủ cho sự cố mất tài khoản.

**Kiểm soát**. Giới hạn byte theo người và tệp, hạn mức token và số lượt theo ngày, đặt trước chi phí trước khi gọi, ngắt ở trần, báo 50/75/90/100%. Không tự nâng gói. Đo thời gian tìm với 10.000 câu, 1.000 tệp và PDF 200 trang trên thiết bị đã ghi cấu hình. Mục tiêu tìm tiêu đề p95 dưới 300 ms khi đã lập chỉ mục, không tải toàn kho lúc mở.

### 16.1. Chi phí riêng cho tệp · kiểm tra ngày 17/12/2026

[Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/) tính trung bình đỉnh dung lượng mỗi ngày trong 30 ngày, làm tròn lên theo đơn vị tính phí. Miễn 10 GB-tháng, 1 triệu A và 10 triệu B mỗi tháng. Phần vượt tính 4,50 USD/triệu A và 0,36 USD/triệu B, làm tròn lên từng triệu. Ví dụ 1.000.001 lượt A có thể tốn thêm 4,50 USD. Truyền ra trực tiếp miễn phí, không bao gồm dịch vụ trung gian. Không áp ưu đãi này cho Infrequent Access.

USD/tháng, 1 TB = 1.000 GB, giữ ổn định cả tháng, miễn phí chưa dùng nơi khác, thao tác dưới ngưỡng, chưa thuế, chưa gồm xử lý hay máy chủ. Với N bản cùng tài khoản, lấy số lớn hơn giữa 0 và (GB × N − 10) nhân đơn giá. Giữ bốn chữ số khi cần để thấy phép tính.

Dung lượng | Local hoặc chỉ liên kết¹ | R2 0,015 | R2 0,0185 | R2 0,0185 gồm một bản sao
---|---:|---:|---:|---:
1 GB|0|0|0|0
10 GB|0|0|0|0,185
50 GB|0|0,60|0,74|1,665
100 GB|0|1,35|1,665|3,515
500 GB|0|7,35|9,065|18,315
1 TB|0|14,85|18,315|36,815

¹ Chi phí bổ sung của website nếu đã có đủ dung lượng, không hứa trình duyệt lưu được 1 TB hoặc Drive miễn phí ở mọi quy mô. Khi giữ hai bản cùng tài khoản, chỉ 5 GB dữ liệu gốc đã dùng hết 10 GB miễn phí. Theo thông báo trên trang giá, thuê bao mới hoặc đăng ký lại từ 01/01/2027 dùng mức mới ngay. Thuê bao trước mốc này giữ mức cũ đến 15/03/2027 rồi chuyển mức mới.

**Điều kiện đăng ký.** [Cloudflare](https://developers.cloudflare.com/r2/get-started/) yêu cầu tài khoản, đăng ký R2 và hoàn thành checkout. [Chính sách thanh toán](https://developers.cloudflare.com/billing/understand/billing-policy/) cho phép kiểm tra trước phương thức thanh toán và tạm dừng khi xác minh thất bại. Dự kiến cần phương thức hợp lệ ngay cả khi dùng dưới mức miễn phí, không cam kết có thể mở không thẻ. [Supabase Free](https://supabase.com/pricing) có 500 MB CSDL mỗi dự án, 1 GB File Storage, 5 GB truyền ra và 5 GB truyền ra qua cache, dừng sau một tuần không hoạt động. [Điều kiện tổ chức](https://supabase.com/docs/guides/platform/billing-on-supabase) giới hạn hai dự án miễn phí hoạt động tính theo quyền Owner/Admin. Không thấy tài liệu này yêu cầu thẻ cho Free. Chưa kiểm tra checkout từng tài khoản. Không dùng 1 GB Supabase Storage làm kho song song với R2.

## 17. Rủi ro và biện pháp

Rủi ro|Biện pháp và phép thử bắt buộc
---|---
Xóa bộ nhớ trình duyệt|Nhắc xuất khi dữ liệu thay đổi, thử nhập trên hồ sơ mới. Khi trực tuyến sao hằng ngày và diễn tập phục hồi hằng tháng, mục tiêu mất tối đa 24 giờ và khôi phục trong 4 giờ
Lộ sổ riêng|Mặc định riêng, xác thực nhiều yếu tố cho quản trị, thu hồi phiên, [quyền từng dòng](https://supabase.com/docs/guides/database/postgres/row-level-security), kiểm thử hai tài khoản chéo cả API và tệp
Tệp độc hại và nội dung nhúng|[Kiểm soát tải lên](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), giới hạn loại, chữ ký, kích thước, cách ly và quét trước chia sẻ. Chặn HTML chủ động, không chạy mã trong ghi chú
Lộ khóa và dữ liệu cá nhân|Khóa đặc quyền chỉ ở máy chủ, xoay khóa, hạn tốc độ, không ghi nội dung vào log, cho xuất và xóa, xin phép trước khi gửi đoạn tài liệu cho AI
Tài liệu điều khiển AI|[Cô lập dữ liệu không tin cậy](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html), không cấp quyền ghi hay gọi công cụ từ tài liệu, thử đoạn đánh lừa và nguồn trái quyền
Đáp án sai hoặc đề rò rỉ|Chỉ nhận nguồn được phép, đề đã công bố, cách ly khi bị báo cáo, lưu bằng chứng quyền, duyệt sửa, không gắn nhãn chính thức cho AI
Mất tập trung và đội chi phí|Phát hành theo vòng học, tắt tính năng ít dùng, kiểm thử chạm hạn mức và khi nhà cung cấp lỗi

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

**Quy trình sau duyệt**. Dùng kế hoạch này làm đầu vào PRD ngắn, giữ một danh mục mã. Chỉ viết đặc tả riêng cho chấm điểm, quyền hoặc đồng bộ khi cần. Ghi quyết định kiến trúc lớn và xin duyệt trước thay đổi. Mỗi thay đổi nhỏ có kiểm thử hồi quy, rà mã, bàn phím, hiệu năng và quyền liên quan. Dùng HANDOFF.md cho tiến độ, CHANGELOG.md khi có bản phát hành. Nếu tách ROADMAP.md thì chuyển mục 19 sang đó để tránh hai bản.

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

### Phase 5 · Luyện và đo trên thiết bị (0.5.0)

Đã triển khai DASH-004, DRILL-003 đến 007, LEARN-001 đến 003 và STAT-001 đến 003. Thêm STAT-005 theo đề đã chốt. Mỗi lượt gắn với bản đề cố định. Câu chưa có khóa chính thức kèm nguồn không dùng chấm tự động. Điểm thang 10 bằng 10 × số câu đúng / tổng số câu. Tách lịch sử thi và tự đánh giá. Lịch ôn dùng khoảng cố định, có thể điều chỉnh sau thử nghiệm với sinh viên.

Kiểm tra ngày 17/12/2026 gồm build, 27 kiểm thử tự động, chuyển dữ liệu v4, khôi phục .uitpack, đồng hồ giả lập và khóa mẫu. Playwright kiểm tra tạm dừng qua tải lại, nộp tay 0/1, tự nộp 1/1, đối chiếu 1/2 theo chương, tạo thẻ từ đoạn chọn và báo cáo ở 360, 768, 1440 px. Kiểm tra mở ngoại tuyến ba màn hình mới sau lần tải đầu. Chưa thử trên thiết bị vật lý. Các mục Tùy khác vẫn trong danh sách đề xuất. Chưa bật cloud hoặc AI.

### Lộ trình mở rộng sau 5.0

5.5 tách Supabase sang tổ chức riêng, dùng một Worker với R2 riêng tư và đăng nhập tự nguyện. Không dùng tổ chức của ứng dụng khác. Dừng khi cần thẻ hoặc phát sinh phí. Kiểm tra xung đột phiên bản trước khi gửi. Tiếp theo là tra cứu theo nguồn (6), nhóm (7), củng cố (8), hoàn thiện trải nghiệm (8.5), thử kín và phát hành (9), bản cài PWA (10). Dữ liệu cá nhân chỉ rời máy sau xác nhận.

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

### Kiểm tra bản thử nghiệm 0.10.0-rc.1

- **5.5 và 7** · Đã áp dụng hai migration trên UITStudy, xác minh 5 bảng có RLS. AUTH-001 đã triển khai trong Dữ liệu. Kiểm thử quyền nhóm bằng PostgreSQL cục bộ. Chờ tài khoản thật, cấu hình Worker cho bucket riêng và kiểm tra chéo hai tài khoản.
- **6** · Tìm đoạn có nguồn và trang, mở liên kết NotebookLM, tùy chọn xếp hạng ngay trên máy. Đã thử 50 trường hợp có nguồn, thiếu nguồn và chỉ dẫn độc hại. Mô hình chỉ được kiểm thử bằng giả lập. Chưa bật Gemini hoặc đồng bộ notebook.
- **8 và 8.5** · Xem [số liệu tải](LOAD.md). Đã thử tìm nhanh, giao diện sáng tối và xác nhận mật khẩu ở 360, 768 và 1440 px. Chưa đo thiết bị thật.
- **9** · Đã chuẩn bị [cấu hình Render](RENDER.md) và diễn tập quay lui cục bộ. Chủ dự án phụ trách xuất bản Render và Google OAuth. Chờ URL thật để kiểm tra HTTPS, header và các luồng sau triển khai.
- **10** · Chọn hướng PWA. Đã thử ngắt mạng, tải lại và tra cứu HAVING sau khi service worker tiếp quản trang. Chưa thử cài đặt trên điện thoại thật.

<a id="personal-first"></a>

## 22. Định hướng đã chốt · Personal-first

**Ngày 19/12/2026 · Một người học, một Owner.** UITStudyHub quản lý việc học xuyên suốt các học kỳ tại UIT. Mỗi môn là một không gian độc lập để học, thực hành và thi thử. Người học có thể bắt đầu bằng cách đưa tài liệu vào môn, không cần tự soạn từng bài hoặc câu hỏi. Hệ thống đề xuất nội dung và cho người học kiểm tra, sửa, lưu hoặc tạo lại.

Mục 22–24 là cơ sở ưu tiên cho các đợt phát triển tiếp theo. Khi có khác biệt, các mục này thay thế thứ tự ưu tiên, giả định mở đăng ký và phạm vi phát hành trong kế hoạch cũ. Giữ lịch sử Phase 0–10 để đối chiếu. Các tiêu chí bên dưới là **yêu cầu cần triển khai và kiểm thử**.

**Mốc hiện tại.** [Bản Render](https://uitstudyhub.onrender.com) có URL công khai. Đã có đăng nhập Google, hồ sơ, sổ tay, kho câu hỏi, thi trắc nghiệm, tra cứu theo nguồn và PWA. Kho tài liệu hiện dùng IndexedDB với giới hạn 256 MiB tổng và 64 MiB mỗi tệp. Đã có mã Worker, chưa nghiệm thu đồng bộ R2 thực tế. Đăng nhập thành công chưa chứng minh chế độ Private đã được áp dụng. Chưa nghiệm thu hệ thống AI tạo học phần tự động.

| Ưu tiên | Phạm vi |
|---|---|
| Cao nhất | Không gian từng môn, AI đọc và phân tích nguồn, tạo bài học, lộ trình, bài tập, đề thi và chấm bài |
| Cao | Công cụ thực hành theo môn, Supabase và R2, thư viện nội dung AI đã lưu |
| Nghiên cứu sớm | Khả năng chạy AI cục bộ trên CPU/GPU hiện có, độ chính xác tiếng Việt, tốc độ và RAM |
| Chuẩn bị | Phân quyền phía máy chủ, thống kê AI Credits, trang quản trị tối giản cho Owner |
| Để sau | Mở rộng nhóm học tập, mời thành viên, đăng ký công khai, bán VIP, thanh toán, marketing và SEO |

### 22.1. Quyền truy cập và ngân sách

- **Private** là chế độ mục tiêu đầu tiên. Chỉ Owner vào không gian cá nhân và sử dụng AI. Gắn quyền với định danh Supabase đã xác nhận. Tắt đăng ký công khai, chặn tạo tài khoản ngoài danh sách cho phép qua cả email lẫn OAuth. Kiểm tra quyền tại máy chủ, RLS, Worker và dịch vụ AI. Nếu giao diện tĩnh trên Render vẫn tải được, màn hình trước đăng nhập chỉ hiển thị cổng truy cập. Tách dữ liệu, bản nháp và bộ nhớ ngoại tuyến theo tài khoản. Sao lưu trước khi gán kho cũ cho Owner.
- **Invite Only** chỉ mở khi Owner quyết định thử với người được mời. Lời mời có hạn, thu hồi được. **Public** mở đăng ký sau quyết định riêng của Owner. Không tự chuyển chế độ theo ngày, số người dùng hay phiên bản. Nhóm hiện có tạm dừng mở rộng.
- Supabase riêng của UITStudyHub là nguồn dữ liệu chuẩn khi đồng bộ. Tách khỏi Cinema Center. R2 giữ tệp gốc riêng tư, không bật URL công khai. IndexedDB giữ bản chưa đồng bộ và bản đã chọn để đọc ngoại tuyến. Cache Storage phục vụ giao diện PWA. Chỉ dọn bản sao có bản gốc đã xác minh. Khi xung đột phiên bản, giữ dữ liệu hai phía để người học xử lý.
- Dành phần lớn hạn mức miễn phí cho Owner. Mục tiêu chi phí dịch vụ **0 USD**, dừng trước khi cần thẻ hoặc phát sinh phí chưa duyệt. Theo dõi cả dung lượng, thao tác lưu trữ và chi phí AI. Mức 8 GB trên mây, 256 MiB bộ nhớ đệm và 500 MB mỗi tệp từng được đề xuất chỉ là phương án thử. Đo tải theo phần, bộ nhớ, khả năng tiếp tục khi gián đoạn và chi phí trước khi tăng giới hạn ở cả web lẫn Worker.

<a id="course-workspace"></a>

### 22.2. Hai cấp điều hướng và mẫu môn học

Giữ phong cách Modern Academic Workspace. Cấp toàn hệ thống quản lý Hôm nay, danh sách môn, lịch, ôn tập, thư viện, ngân hàng đề, tra cứu, dữ liệu và tài khoản. Chọn một môn sẽ đổi thanh bên, tiêu đề, kết quả tìm và tiến độ theo **môn + lớp học phần + học kỳ**. Có lối quay về tất cả môn, chuyển môn và tiếp tục đúng bài đang học.

Khi tạo môn, chọn mẫu có sẵn hoặc tùy chỉnh, bật/tắt các công cụ phù hợp. Tạo cấu trúc trống ngay cả khi chưa có AI. Cho phép đổi mẫu sau này mà không mất dữ liệu. Các nhóm bên dưới có thể thu gọn, ẩn mục chưa dùng và điều hướng được trên điện thoại.

| Mục trong môn | Nội dung và thao tác |
|---|---|
| Dashboard | Mục tiêu, ví dụ mở đầu, tiếp tục học, chẩn đoán, bài ưu tiên, tiến độ bài đã làm/tổng, điểm gần đây, điểm yếu, tài liệu gần đây, lịch thi và lối vào thi thử |
| Thông tin học phần | Mã môn, tên, số tín chỉ, giảng viên, lớp, năm học, học kỳ, đề cương, thành phần điểm, trọng số và công thức tính điểm |
| Phạm vi thi | Tách giữa kỳ, cuối kỳ, thực hành. Ghi hình thức, lịch, thời lượng, tài liệu cho phép, phần mềm, cách nộp, thông báo, nguồn xác nhận và ngày cập nhật. Tách dữ liệu đề cũ khỏi quy định hiện hành |
| Học tập | Lộ trình, chương, mục, bài, ghi chú, công thức, thuật ngữ, sơ đồ liên kết kiến thức, thư viện và video theo mốc thời gian |
| Luyện tập | Ngân hàng bài theo dạng, phòng thực hành, flashcard, quiz, sổ sai và lịch ôn cách quãng |
| Thi cử | Đề các năm, đề biến thể, đề tự tạo, thi thử, lịch sử từng lượt, phân tích kết quả và ước tính điểm theo công thức học phần |
| Trợ lý và nguồn | Hỏi đáp có dẫn chứng, AI Library, liên kết NotebookLM từng môn, mindmap, nội dung cần kiểm chứng |

Tìm nhanh bằng Ctrl K theo mã câu, từ khóa hoặc dạng bài. Kết quả hiển thị môn, kỳ, nguồn và số câu để tránh trùng mã. Có đường dẫn đến từng bài, bài liên quan và bài kế tiếp. Phân biệt đã đọc, đã thử, đã làm đúng và mức ghi nhớ.

### 22.3. Chẩn đoán và cá nhân hóa

1. Mỗi môn có bài chẩn đoán riêng, lấy mẫu các nhóm kiến thức, có thời gian gợi ý từng câu, đồng hồ, nháp tự lưu và đối chiếu lời giải. Mỗi lỗi dẫn về đúng bài cần ôn.
2. Báo cáo theo kỹ năng trong môn, kèm số câu đã thử, độ khó, lỗi lặp lại và bằng chứng. Chưa đủ dữ liệu thì ghi rõ, tránh coi chủ đề chưa thử là điểm 0. Giữ lịch sử để so trước và sau khi ôn.
3. Dùng kết quả, lịch thi, kiến thức tiên quyết và tài liệu giảng viên để xếp thứ tự học, mức giải thích, bài luyện và lần chẩn đoán tiếp theo. Người học được điều chỉnh. Liên kết kiến thức giữa các môn và học kỳ nhưng không gộp điểm năng lực của các môn.

<a id="learning-ai"></a>

## 23. AI xây dựng học phần từ tài liệu

### 23.1. Nhập và nhận diện tài liệu

- Cho phép thả một tệp, nhiều tệp hoặc thư mục vào môn, Thư viện hoặc trực tiếp vào **Ngân hàng câu hỏi**. Hỗ trợ PDF văn bản và bản quét cần OCR, Word, PowerPoint, ảnh, mã nguồn, website và YouTube có transcript hợp lệ. Nếu không đọc được, nêu lý do và đề nghị bản khác, transcript hoặc phần trích được phép dùng.
- Smart Import nhận diện môn, chương, giảng viên, kỳ, loại tài liệu, nguồn trùng và mức phù hợp. Phân biệt đề cương, slide, bài tập, đề thi, đáp án và dữ liệu thực hành. Hiển thị bản xem trước, lý do phân loại và chỗ chưa chắc chắn.
- Nếu tài liệu lệch môn, cho phép giữ nguyên, thay tài liệu, chuyển sang môn đã có hoặc tạo môn mới. Xác nhận trước khi tạo hoặc chuyển, kể cả nhập hàng loạt. Cho phép nhiều môn tham chiếu một bản tệp với quyền độc lập.
- Lưu nguồn gốc, phiên bản và vị trí theo trang, slide, mục web hoặc mốc video khi xác định được. Khi nguồn đổi, chỉ xử lý lại phần liên quan và đánh dấu kết quả cũ cần xem xét. Chỉ gửi dữ liệu ra dịch vụ bên ngoài khi được phép.

### 23.2. Tạo bài học và ngân hàng câu hỏi

1. AI đối chiếu nhiều nguồn, đề xuất mục tiêu, thứ tự chương, mục, bài, kiến thức tiên quyết, trọng tâm và lộ trình. Soạn bài theo khối có thể kéo thả, gồm khái niệm, công thức, ví dụ, bảng so sánh, phương pháp giải, lỗi hay gặp, mẫu viết khi thi, tự kiểm và tài liệu tham khảo.
2. Trích đề và bài tập có sẵn, giữ mã câu và liên kết đến bản gốc. Người học chỉ cần cung cấp nguồn và có thể chọn dạng, độ khó, số lượng. Hỗ trợ trắc nghiệm, tự luận, bài tính, mã nguồn và thực hành. Sinh thêm nhiều câu cùng dạng với dữ kiện mới ngoài tài liệu, ghi rõ nội dung được tạo.
3. Phân tích đề thật và đề thử qua nhiều năm. Gộp bản trùng, tách theo học kỳ và loại đề, thống kê số đề có dạng bài trên tổng số đề hợp lệ, dẫn đến các câu minh chứng. Không dùng câu AI sinh để nâng tần suất. Tần suất quá khứ không xác nhận phạm vi thi tương lai.
4. Gắn hai nhóm nhãn độc lập. **Câu hỏi** gồm trích nguyên bản, AI biến thể, AI tự tạo. **Đáp án** gồm chính thức có nguồn, đã kiểm chứng kèm phương pháp, AI đã đối chiếu tài liệu, AI chưa kiểm chứng hoặc có mâu thuẫn. Giữ nhãn khi lưu, xuất và tạo đề.
5. Với dữ kiện thiếu hoặc nguồn mâu thuẫn, chỉ rõ điểm vướng và yêu cầu bổ sung. Cho phép sửa, xác nhận, báo sai, tạo lại từng phần và khôi phục phiên bản. Không tự nâng phản hồi hay lời giải AI thành đáp án chính thức. Mọi nội dung trích xuất phải truy được nguồn, không bịa số trang hay mốc thời gian.

### 23.3. Giải bài, kiểm chứng và thi thử

- Luồng mặc định đi từ đề, câu hỏi định hướng, tự làm, gợi ý 1 về cách hiểu, gợi ý 2 về cách triển khai, kết quả kỳ vọng, lời giải khi thi, cách khác và lỗi dễ mất điểm. Người học chủ động mở từng phần. Chế độ thi có thể ẩn gợi ý đến khi nộp.
- Dùng chung nháp tự lưu giữa chế độ viết tay và làm trên máy. Giữ từng lần giải, khôi phục sau tải lại, sao chép và tải bài làm ra tệp. Có dữ liệu tham chiếu bên cạnh và đường dẫn quay lại lý thuyết.
- Đề có thể kết hợp trắc nghiệm, tự luận và thực hành. Tách đề gốc, tự biên và biến thể. Có PDF gốc, công cụ, tệp khởi đầu, thời gian từng phần, trọng số, tiêu chí chấm, nháp từng câu hoặc toàn đề. Đồng hồ có bắt đầu, tạm dừng và đặt lại khi luyện. Giữ lịch sử lần thi đã nộp.
- Nhận đáp án người học, chấm theo khóa, phép tính, bộ kiểm thử hoặc tiêu chí từng phần. GenAI giải thích điểm đã đạt, bước sai, cách sửa và đề xuất bài tương tự. Cho phép tự chấm, điều chỉnh điểm theo tiêu chí và phân biệt điểm AI đề xuất với điểm đã xác nhận. Không tự trừ điểm khi thiếu căn cứ. Đưa lỗi vào sổ sai và cập nhật lộ trình riêng của môn.
- Kiểm chứng bằng công cụ khi khả thi. Ví dụ chạy truy vấn trên dữ liệu mẫu trong môi trường cách ly, đối chiếu với kết quả độc lập gồm trường hợp NULL và dòng trùng. Với lập trình, chạy bộ kiểm thử có giới hạn tài nguyên. Với bài tính, tính lại bằng quy tắc. Với lý thuyết, đối chiếu nguồn. Lưu phiên bản công cụ, dữ liệu, số ca đạt và ca chưa thử. Vượt qua bộ kiểm thử không bảo đảm đúng tuyệt đối.

### 23.4. AI Library và khả năng hoạt động khi mất dịch vụ

- Nút **Lưu vào môn** giữ nội dung, nguồn, phiên bản, đáp án, gợi ý, tiêu chí chấm và tệp liên quan. Có chỉnh sửa, tạo lại, xuất và hủy. Lưu được chương, bài, lộ trình, bộ câu hỏi, flashcard, quiz, đề thi, lịch sử nhận xét, mindmap và audio đã tạo.
- Khi AI ngừng hoạt động, vẫn đọc và làm lại nội dung đã lưu, thi thử và chấm theo đáp án hoặc quy tắc có sẵn. Không trừ AI Credits khi dùng lại. Tác vụ cần suy luận mới phải báo tạm ngừng, giữ bài làm và cho thử lại. Khi mất Internet, dùng các bản đã tải về thiết bị.
- Tiếp nối [nghiên cứu NotebookLM](#knowledge). Supabase PostgreSQL quản lý cấu trúc, lịch sử, chỉ mục và quyền. RAG tìm đoạn theo nguồn và ngữ nghĩa bằng pgvector khi phù hợp. R2 lưu tệp lớn. NotebookLM là công cụ bổ trợ theo môn, chỉ dùng tích hợp chính thức đủ điều kiện.
- Điều phối theo tác vụ, ưu tiên quy tắc, xử lý cục bộ rồi mới đến API được Owner cho phép. Thử Local AI sớm. Có thể thay nhà cung cấp mà giữ kho kiến thức. Không tự chuyển dữ liệu sang dịch vụ khác khi lỗi. Theo dõi phiên bản mô hình, chỉ dẫn, chất lượng trích dẫn, chi phí và lỗi. Kiểm thử hồi quy trước cập nhật, có thể quay lui. Phản hồi cần kiểm duyệt trước khi dùng cải thiện hệ thống.

<a id="next-phases"></a>

## 24. Lộ trình tiếp theo và nghiệm thu

Thứ tự dưới đây là đề xuất triển khai theo phụ thuộc kỹ thuật. Mỗi phase cần có bản dùng thử và kết quả kiểm tra. Chỉ Owner quyết định khi nào chuyển sang nhiều người dùng.

| Phase | Kết quả cần có | Cách kiểm tra |
|---|---|---|
| 11 · Riêng tư và dữ liệu | Private, phân quyền, sao lưu và đồng bộ Supabase/R2. Khảo sát Local AI song song | Khách và tài khoản khác không đọc được dữ liệu, tệp hay gọi AI. Thử đổi máy, xung đột, mất mạng, khôi phục và dọn bản sao an toàn |
| 12 · Không gian môn | Hai cấp điều hướng, mẫu môn, Dashboard, thông tin học phần, chẩn đoán ban đầu | Tạo IT004 và một môn đối chứng. Cùng mã câu nhưng tìm kiếm, tiến độ, nguồn và kết quả chẩn đoán tách biệt |
| 13 · Nhập nguồn và tạo học phần | Smart Import, truy xuất có nguồn, tạo chương, mục, bài học và lộ trình có thể duyệt | Nhập bộ IT004 có bản trùng, tệp sai môn và nguồn thiếu. Chọn chuyển hoặc tạo môn, sửa một mục và mở đúng trang gốc |
| 14 · Học và luyện bằng AI | Trích đề, thống kê dạng, tạo câu biến thể, chấm, kiểm chứng, AI Library, điều chỉnh lộ trình | Đi từ tệp đến lượt thi mà không nhập câu hỏi thủ công. Thử đáp án sai, mâu thuẫn và thiếu nguồn. Tắt AI và làm lại bộ đã lưu với chi phí gọi AI bằng 0 |
| 15 · Hoàn thiện IT004 | Phòng thực hành SQL, chuyên đề lý thuyết, đề theo cấu trúc UIT, báo cáo năng lực | Hoàn thành kịch bản IT004 bên dưới bằng học liệu thật và ca kiểm thử độc lập |
| 16 · Tái sử dụng | Tách mẫu và công cụ từng môn, triển khai lần lượt IT001, IT002, IT003, IT007 rồi các môn tiếp theo | Tạo môn từ mẫu mà không sửa luồng chung. Thay công cụ, giữ bài làm cũ và kiểm tra dữ liệu không lẫn môn |
| Sau khi Owner duyệt | Invite Only, thử kín, đánh giá chi phí, rồi mới cân nhắc Public và kinh doanh | Kiểm tra cách ly tài khoản, thu hồi quyền, hạn mức và khôi phục trước mỗi lần mở rộng |

### 24.1. IT004 là môn chuẩn đầu tiên

Dùng học liệu, bài tập và đề mẫu trong thư mục IT004 dưới `D:/Downloads/` trên máy Owner. Lập danh mục tệp và quyền sử dụng trước khi thử. Giữ nguyên bản gốc, không đưa học liệu cá nhân vào Git. Tham khảo [sổ tay IT004](https://it004-so-tay-on-tap-uit.jerome-2112.chatgpt.site/#home) và phân tích ở mục 2. Các con số dưới đây là mốc thử từ website mẫu, cần đối chiếu tài liệu thực tế từng lớp.

- **Đầu vào và Dashboard.** Từ trang môn mở chẩn đoán 25 phút, bốn bài về sắp xếp, truy vấn phủ định, CHECK/TRIGGER và tìm khóa. Mỗi lỗi dẫn đến chuyên đề, lộ trình thay đổi sau lần làm lại.
- **Luyện SQL.** Dùng 21 bài tham chiếu để kiểm tra khả năng tổ chức theo mã và bốn nhóm gồm JOIN/lọc/sắp xếp, gom nhóm, điều kiện tồn tại và phép chia, cực trị và đồng hạng. Thử chuỗi III.17–19 trên cùng dữ liệu để phân biệt phạm vi năm, phủ định và mua đủ. Xem lược đồ, khóa và từng bảng ngay trong bài.
- **Lý thuyết.** Có mẫu giải ràng buộc toàn vẹn, bảng ảnh hưởng INSERT/UPDATE/DELETE, phân biệt CHECK và TRIGGER, bao đóng, khóa ứng viên, 2NF/3NF/BCNF, ERD và đại số quan hệ. Gắn nhãn trọng tâm, bổ sung hoặc chờ xác nhận theo nguồn. Công cụ tính bao đóng, phủ tối thiểu, chuẩn hóa và vẽ ERD là hướng mở rộng.
- **Lab.** Hỗ trợ SQL Server 2022 và SSMS. Tách hướng dẫn môi trường sạch, tệp SQL trống, schema, dữ liệu, kiểm thử và đáp án. Ban đầu thực thi trong SSMS, dán TSV kèm tiêu đề vào web. Kiểm tra tên và thứ tự cột, số dòng, giá trị, số lần lặp và thứ tự nếu đề yêu cầu. Chỉ rõ sai khác. Thử dữ liệu rỗng, NULL, đồng hạng và thao tác nhiều dòng. Chỉ gọi là chạy SQL trực tiếp khi đã có môi trường thực thi riêng.
- **Thi thử.** Kiểm tra bốn đề khác nhau gồm lý thuyết 90 phút, hỗn hợp 30 phút, thực hành 302 và đề biến thể 75 phút. Tránh thẻ trùng. Đề 302 thử phân bổ 15/15/35/10 phút và thang 3 điểm tạo bảng, 2 điểm ràng buộc, 5 điểm truy vấn. Hỗ trợ bước 0,25 điểm và tính tổng trên 10. So sánh kết quả với đáp án có nguồn, lưu được bài làm và lịch sử sai.

### 24.2. Môi trường theo môn

| Mẫu môn | Công cụ dự kiến |
|---|---|
| IT001 | C/C++, tệp khởi đầu, biên dịch, so đầu vào/đầu ra, mô phỏng vòng lặp |
| IT002 | C++, UML, lớp, kế thừa, đa hình và kiểm thử phương thức |
| IT003 | Trực quan hóa thuật toán, cây, đồ thị, độ phức tạp và bộ dữ liệu thử |
| IT004 | T-SQL, SQL Server 2022, SSMS, ERD, phụ thuộc hàm và so bảng |
| IT005 và IT006 | Mạng, IPv4, subnet, giao thức hoặc hệ cơ số, thanh ghi và biểu diễn dữ liệu tùy môn |
| IT007 | Video, lập lịch CPU, biểu đồ Gantt, quản lý bộ nhớ và deadlock |
| Lập trình trực quan | C#, WPF, XAML, dự án mẫu và hướng dẫn chạy bằng công cụ Windows |
| Môn khác | Toán có LaTeX và đồ thị, ngoại ngữ có từ vựng và luyện nghe, lý thuyết có bảng so sánh và tự luận, mẫu tùy chỉnh |

Mỗi công cụ phải ghi rõ chạy trên web, mô phỏng hay cần phần mềm ngoài. Giữ quy trình tải tài nguyên, nhập kết quả, nhận phản hồi và lưu bài ngay cả khi chưa tích hợp môi trường chạy trực tiếp.

### 24.3. Vận hành và quyền lợi dài hạn

- **Hiện tại.** Owner dùng trang quản trị tối giản để xem trạng thái AI, lỗi, số lượt, token, AI Credits ước tính, dung lượng và trần chi phí. Tách chi phí thật khỏi điểm quy ước. Không áp hạn mức VIP cho Owner. Dừng tác vụ trước khi vượt ngân sách, kể cả khi thử lại. Không ghi khóa bí mật hoặc nguyên văn học liệu vào nhật ký vận hành.
- **Kiến trúc.** Tách vai trò quản trị khỏi gói quyền lợi. Guest, Member, VIP và Owner là các nhóm sử dụng dự kiến. Quyền quản trị không mặc định cho phép đọc học liệu riêng tư. Chuẩn bị kiểm soát phía máy chủ cho từng tác vụ, hạn mức và dung lượng. Chưa mở tài khoản khách trong Private.
- **Khi mở rộng.** Cân nhắc Member cơ bản và VIP có thêm AI, xử lý hàng loạt, audio và dung lượng. Owner cấp hoặc thu hồi VIP thủ công trước khi có thanh toán. Khi hết VIP, giữ sản phẩm đã lưu, lịch sử, quyền học lại và xuất dữ liệu. Nếu vượt hạn mức mới, tạm dừng tải thêm, không tự xóa tệp.
- **Chưa chốt.** Giá, số Credits, dung lượng từng gói, thương hiệu trợ lý, nhà cung cấp và mô hình kinh doanh chỉ quyết định sau khi đo chi phí thực tế. Các phương án thuê bao, mua thêm lượt, dùng khóa riêng hoặc tự vận hành mô hình ở giai đoạn nghiên cứu. Chưa triển khai thanh toán, chiến dịch quảng bá hoặc SEO.
