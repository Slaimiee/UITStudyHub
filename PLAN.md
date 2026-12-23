# UITStudyHub · Kế hoạch sản phẩm

19/12/2026 · Bản 1.5 · [Lộ trình và trạng thái](ROADMAP.md) · [Lịch sử](CHANGELOG.md) · [Nghiên cứu ban đầu](docs/phases/PHASE-00.md)

Ghi quyết định sản phẩm và đề xuất dài hạn tại đây. Khi duyệt, phân bổ vào [roadmap](ROADMAP.md#next-phases) và ghi công việc, tiêu chí thử trong hồ sơ phase tương ứng. Ghi thay đổi đã thực hiện vào CHANGELOG.md. HANDOFF.md chỉ dùng để bàn giao cục bộ. Số mục cũ được giữ để tra cứu.

[Không gian môn](#course-workspace) · [AI học tập](#learning-ai) · [Thử nghiệm IT004](docs/phases/PHASE-15.md) · [Môi trường theo môn](docs/phases/PHASE-16.md)

<a id="personal-first"></a>

## 22. Định hướng đã chốt · Personal-first

**Ngày 19/12/2026 · Một người học, một Owner.** UITStudyHub quản lý việc học xuyên suốt các học kỳ tại UIT. Mỗi môn là một không gian độc lập để học, thực hành và thi thử. Người học có thể bắt đầu bằng cách đưa tài liệu vào môn, không cần tự soạn từng bài hoặc câu hỏi. Hệ thống đề xuất nội dung và cho người học kiểm tra, sửa, lưu hoặc tạo lại.

Kế hoạch này và [lộ trình](ROADMAP.md#next-phases) là cơ sở ưu tiên cho các đợt phát triển tiếp theo. Khi có khác biệt, các mục này thay thế thứ tự ưu tiên, giả định mở đăng ký và phạm vi phát hành trong kế hoạch cũ. Giữ lịch sử Phase 0–10 để đối chiếu. Các tiêu chí bên dưới là **yêu cầu cần triển khai và kiểm thử**.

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
- Tiếp nối [nghiên cứu NotebookLM](docs/architecture/AI.md#knowledge). Supabase PostgreSQL quản lý cấu trúc, lịch sử, chỉ mục và quyền. RAG tìm đoạn theo nguồn và ngữ nghĩa bằng pgvector khi phù hợp. R2 lưu tệp lớn. NotebookLM là công cụ bổ trợ theo môn, chỉ dùng tích hợp chính thức đủ điều kiện.
- Điều phối theo tác vụ, ưu tiên quy tắc, xử lý cục bộ rồi mới đến API được Owner cho phép. Thử Local AI sớm. Có thể thay nhà cung cấp mà giữ kho kiến thức. Không tự chuyển dữ liệu sang dịch vụ khác khi lỗi. Theo dõi phiên bản mô hình, chỉ dẫn, chất lượng trích dẫn, chi phí và lỗi. Kiểm thử hồi quy trước cập nhật, có thể quay lui. Phản hồi cần kiểm duyệt trước khi dùng cải thiện hệ thống.

## Khắc phục các điểm còn mở trong README

Ghi nhận ngày 23/12/2026. Theo dõi riêng các phần còn thiếu, giữ nguyên kết quả nghiệm thu trước đây. Khi hoàn tất từng việc, cập nhật [README](README.md) bằng kết quả, môi trường và giới hạn đã kiểm tra.

### Ưu tiên 1 · Bảo vệ dữ liệu và chuyển địa chỉ

- [ ] Khi sổ trống, hiển thị địa chỉ hiện tại và giải thích kho riêng theo giao thức, tên máy, cổng và hồ sơ trình duyệt. Cho Owner kiểm tra phiên bản trực tuyến, chọn tải về hoặc nhập bản sao. Nếu hai bản khác nhau, so sánh phiên bản và số mục, yêu cầu sao lưu trước khi thay thế. Không tự gửi sổ trống hoặc ghi đè bản có dữ liệu.
- [ ] Thử chuyển giữa cổng 5173, 4173 và Render ở cả hai chiều. Đối chiếu số môn, bài, lịch sử, nội dung tệp và trang PDF đã ghim. Giữ nguyên kho cũ. Thử thêm trường hợp mất mạng, thiếu tệp và hai bản cùng thay đổi.
- [ ] Bổ sung xuất và nhập có mã hóa xác thực cho JSON và .uitpack v5 bằng thư viện chuẩn. Giữ khả năng đọc bản cũ, cảnh báo khi xuất không mã hóa và giải thích JSON không kèm tệp. Kiểm tra đúng mật khẩu, sai mật khẩu, bản bị sửa và khôi phục trên máy khác. Khi thất bại phải giữ nguyên kho đang dùng.

### Ưu tiên 2 · Môi trường và phát hành

- [ ] Máy hiện dùng Node.js 26.13.1 và npm 12.2.2. [Render](render.yaml) đã ghim Node 26.13.1. Ghi nhận phiên bản thực tế trong log build. Chạy cài sạch bằng `npm ci`, kiểm thử và build trên cấu hình hiện tại cùng các bản vá Node 22 và 24 LTS phù hợp với phụ thuộc. Chỉ khai báo phạm vi `engines` đã đạt. Đồng bộ phiên bản mặc định giữa máy, CI, Render và README.
- [ ] Đối chiếu lịch sử Git, CHANGELOG và bản triển khai để lập bảng phiên bản → commit → kết quả kiểm thử. Kiểm tra riêng 0.3.0, 0.4.0, 0.5.0 và 0.10.0-rc.1. Chỉ tạo tag có chú thích khi xác minh được commit gốc. Không gắn đồng loạt vào HEAD. Tạo GitHub Release cho mốc đã duyệt, đánh dấu RC là pre-release, không đính kèm dữ liệu riêng.
- [ ] Theo [hướng dẫn phát hành](RELEASE.md), thử quay lui từ tag trong môi trường riêng, kiểm tra tương thích dữ liệu và bộ nhớ đệm PWA trước khi áp dụng lên Render.

### Ưu tiên 3 · Kiểm thử và tính năng còn thiếu

- [ ] Bổ sung cho [đo tải cục bộ](LOAD.md) bằng kho giả lập nhiều năm và thử dịch vụ từ xa trong hạn mức miễn phí. Ghi quy mô, độ trễ, lỗi, bộ nhớ, khả năng phục hồi khi mất mạng. Tách kết quả đồng bộ chức năng đã đạt khỏi kết luận chịu tải.
- [ ] Trước thử nghiệm rộng, kiểm tra điện thoại thật, cài PWA, mở lại PDF ngoại tuyến và lập bảng trình duyệt, thiết bị, định dạng, codec âm thanh/video đã thử. Hiển thị cách tải bản gốc khi không phát được. Giữ việc thử với 5 sinh viên đến giai đoạn có lời mời, dùng dữ liệu mẫu tách khỏi Owner.
- [ ] Thêm OCR cục bộ cho PDF quét và ảnh, giữ số trang và cho sửa chữ nhận sai. Phân biệt trích chữ DOCX/PPTX đã có với xem trước HTML giữ bố cục. Thử bảng, ảnh, ký hiệu, thứ tự slide và tệp Office cũ. Vô hiệu hóa nội dung thực thi, luôn giữ bản gốc.
- [ ] Tách dự toán R2 khỏi số đo thật. Lấy số liệu bằng quyền đọc tối thiểu phía máy chủ trong phạm vi UITStudyHub. Hiển thị nguồn, kỳ đo, thời điểm cập nhật và phạm vi bucket hoặc tài khoản. Đối chiếu với Cloudflare, báo thiếu dữ liệu khi không truy cập được, không gán số 0 hay dùng dự toán thay thế.

## Vận hành và quyền lợi dài hạn

- **Hiện tại.** Owner dùng trang quản trị tối giản để xem trạng thái AI, lỗi, số lượt, token, AI Credits ước tính, dung lượng và trần chi phí. Tách chi phí thật khỏi điểm quy ước. Không áp hạn mức VIP cho Owner. Dừng tác vụ trước khi vượt ngân sách, kể cả khi thử lại. Không ghi khóa bí mật hoặc nguyên văn học liệu vào nhật ký vận hành.
- **Kiến trúc.** Tách vai trò quản trị khỏi gói quyền lợi. Guest, Member, VIP và Owner là các nhóm sử dụng dự kiến. Quyền quản trị không mặc định cho phép đọc học liệu riêng tư. Chuẩn bị kiểm soát phía máy chủ cho từng tác vụ, hạn mức và dung lượng. Chưa mở tài khoản khách trong Private.
- **Khi mở rộng.** Cân nhắc Member cơ bản và VIP có thêm AI, xử lý hàng loạt, audio và dung lượng. Owner cấp hoặc thu hồi VIP thủ công trước khi có thanh toán. Khi hết VIP, giữ sản phẩm đã lưu, lịch sử, quyền học lại và xuất dữ liệu. Nếu vượt hạn mức mới, tạm dừng tải thêm, không tự xóa tệp.
- **Chưa chốt.** Giá, số Credits, dung lượng từng gói, thương hiệu trợ lý, nhà cung cấp và mô hình kinh doanh chỉ quyết định sau khi đo chi phí thực tế. Các phương án thuê bao, mua thêm lượt, dùng khóa riêng hoặc tự vận hành mô hình ở giai đoạn nghiên cứu. Chưa triển khai thanh toán, chiến dịch quảng bá hoặc SEO.

## Tra cứu hồ sơ gốc

[Thư viện và ngân hàng đề](README.md#thư-viện-và-đề-thi) · [Học liệu](docs/phases/PHASE-00.5.md) · [Mẫu thiết kế](docs/phases/PHASE-01.md) · [Danh mục tính năng](docs/phases/PHASE-00.md#backlog) · [MVP](docs/phases/PHASE-00.md#mvp)

## Tài liệu kỹ thuật

[AI](docs/architecture/AI.md) · [Dữ liệu](docs/architecture/DATABASE.md) · [Lưu trữ](docs/architecture/STORAGE.md) · [Bảo mật](docs/architecture/SECURITY.md)
