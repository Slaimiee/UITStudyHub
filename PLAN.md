# UITStudyHub · Kế hoạch sản phẩm

26/12/2026 · Bản 1.6 · [Desktop và Phase 17–25](#desktop) · [Lộ trình và trạng thái](ROADMAP.md) · [Lịch sử](CHANGELOG.md) · [Nghiên cứu ban đầu](docs/phases/PHASE-00.md)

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

<a id="desktop"></a>

## Định hướng đã chốt sau Phase 16 · Desktop, dữ liệu cá nhân và AI Agent

**Đã nghiệm thu 17–18. Các bước 19–25 đang được kiểm chứng theo [lộ trình](ROADMAP.md).** Desktop là sản phẩm chính. Người học có thể yêu cầu Agent quản lý học liệu hoặc tạo tiện ích riêng mà không cần nhà phát triển sửa lõi, đưa lên GitHub hay triển khai lại Render. Duy trì bản web hiện có để học trên điện thoại và máy khác. Giữ nguyên lịch sử nghiệm thu Phase 0–16 và danh sách khắc phục README.

### Ba chế độ sử dụng

| Chế độ | Tài khoản và lưu trữ | Trải nghiệm |
|---|---|---|
| Local | Không cần đăng nhập. Kho trên máy là nguồn dữ liệu chính | Học ngoại tuyến, dùng AI cục bộ, Agent và tiện ích cá nhân. Chuyển máy bằng bản sao riêng |
| Hybrid · khuyến nghị | Đăng nhập để đồng bộ phần đã chọn. Tiếp tục lưu và làm việc trên máy khi mất mạng | Đầy đủ tính năng Desktop, sao lưu và tiếp tục học trên nhiều thiết bị |
| Web | Đăng nhập để truy cập dữ liệu đã đồng bộ | Duy trì học ngoại tuyến một phần. Agent, tiện ích và AI cục bộ tùy khả năng của trình duyệt và kết nối |

Ưu tiên Windows, chuẩn bị cho macOS và Linux. Tái sử dụng React, TypeScript và các mô-đun học tập hiện tại. Dự kiến dùng Tauri 2 với Rust, SQLite và FTS5. Kiểm chứng khả năng tương thích trước khi cố định lựa chọn kỹ thuật.

### Study Vault và đồng bộ

- Người dùng chọn thư mục lưu kho. Mỗi môn có tài liệu, bài học, câu hỏi, đề thi, bài thực hành và cấu hình riêng. Tách thư mục tiện ích, giao diện, AI, bản sao và cài đặt. Dùng SQLite cho dữ liệu có cấu trúc, Markdown và JSON cho nội dung có thể di chuyển. Quản lý dung lượng theo ổ đĩa, bỏ giới hạn 256 MiB của web trên Desktop.
- Hỗ trợ nhập kho cũ từ IndexedDB qua bản sao kèm tệp, xuất và khôi phục `.uitpack`, chuyển thư mục sang máy khác. Kiểm tra tính toàn vẹn, số lượng, tiến độ và liên kết tài liệu trước khi chuyển sang kho mới. Giữ bản cũ để quay lui. Người dùng vẫn học và xuất dữ liệu được khi máy chủ ngừng hoạt động.
- Supabase Auth quản lý tài khoản. PostgreSQL lưu quyền, thiết bị, thông tin phiên bản, danh mục bản sao, bài học, câu hỏi, đề thi, tiến độ và cài đặt được chọn. R2 riêng tư lưu tệp gốc, bản nén toàn kho, các phiên bản và gói tiện ích được phép đồng bộ. Mỗi bản sao gắn với đúng tài khoản, kiểm tra quyền phía máy chủ.
- Chỉ đồng bộ sau khi người dùng cho phép. Chọn từng môn và loại dữ liệu, chỉ truyền phần thay đổi. Nén toàn kho khi sao lưu định kỳ hoặc xuất thủ công. Phát hiện xung đột giữa thiết bị, cho xem khác biệt và giữ cả hai bản khi chưa quyết định. Theo dõi dung lượng thực, hạn mức, lần đồng bộ và cho thu hồi thiết bị.
- Mã hóa bản sao, thiết kế tùy chọn mã hóa đầu cuối kèm khôi phục khóa. Kiểm thử khôi phục trên máy mới. Tiện ích tải về phải được kiểm tra tương thích và cấp quyền lại trước khi chạy.

### Agent Connect và quyền cá nhân

- Cung cấp MCP Server và API quản lý nội dung. Local cấp quyền theo kho, Hybrid và Web gắn thêm tài khoản. Giới hạn từng Agent theo môn, thư mục và thao tác. Cho xem lịch sử và thu hồi quyền. Kiểm tra quyền tại dịch vụ xử lý từng yêu cầu.
- Luồng nhập từ chat gồm nhận tệp được phép đọc, đối chiếu môn, phát hiện trùng, nhập tài liệu, tạo chương, lộ trình, thẻ, bài tập và đề, liên kết nguồn, kiểm tra kết quả đã lưu và báo cáo. Nếu sai môn, đề xuất chuyển hoặc tạo môn. Thử thực tế việc đọc tệp đính kèm và gọi công cụ với ChatGPT, Codex và chế độ Instant trước khi công bố hỗ trợ. Đánh giá Claude, Gemini và Agent cục bộ tương thích.
- **Assist** cho xem trước và duyệt theo đợt. **Autopilot** tự làm trong quyền đã cấp. Xác nhận trước khi xóa hàng loạt, ghi đè nội dung quan trọng hoặc phát sinh chi phí. Lưu phiên bản trước thay đổi lớn, nhật ký từng đợt, hoàn tác, thùng rác và phát hiện xung đột với chỉnh sửa thủ công hoặc Agent khác.
- Agent thao tác qua giao diện được cấp quyền, không đọc khóa hệ thống, truy cập tài khoản khác, sửa lõi, thay cấu trúc cơ sở dữ liệu, quyền quản trị hoặc cấu hình cloud.

### Tiện ích và giao diện học tập

- Tách lõi, kho học tập và tiện ích. Cung cấp SDK để Agent tạo thư mục tiện ích gồm khai báo phiên bản và quyền, mã giao diện, kiểu hiển thị, cài đặt và tài nguyên. Chạy cách ly sau kiểm tra, biên dịch và cấp quyền. Hỗ trợ cài, bật, tắt, gỡ, cập nhật, quay lui và khởi động an toàn khi tiện ích lỗi.
- Tình huống nghiệm thu đầu tiên là người học yêu cầu Agent tạo thời khóa biểu tuần với lịch học, lịch thi, lịch ôn và nhắc hạn. Tiện ích xuất hiện ở thanh bên và Dashboard, lưu riêng trên máy, không cần Owner hệ thống phê duyệt. Các ví dụ tiếp theo gồm Pomodoro, tính GPA, đếm ngược ngày thi và phòng thực hành chuyên ngành.
- Agent ghép các khối Markdown, LaTeX, mã nguồn, SQL, thẻ nhớ, trắc nghiệm, sơ đồ tư duy, lưu đồ, dòng thời gian, PDF, video, biểu đồ tương tác, mô phỏng, thi thử và gợi ý từng bước. Ví dụ IT007 có bảng tiến trình, biểu đồ Gantt, điều chỉnh Quantum và bài tự giải. Khi thiếu khối, Agent có thể đề xuất tiện ích mới.
- Giữ phong cách Modern Academic Workspace. Cho kéo thả widget, tùy chỉnh thanh bên, Dashboard, trang cá nhân, màu, phông chữ, chủ đề và nhiều bố cục riêng theo môn. Thay đổi chỉ áp dụng cho người dùng tương ứng.

### AI và quyền lợi dài hạn

Hỗ trợ Agent bên ngoài, AI tích hợp qua API và AI trên máy qua Ollama. Cho đổi mô hình, theo dõi chi phí và ưu tiên hạn mức miễn phí hợp lệ. Không bắt buộc mua API. Giữ nguyên quy tắc trích nguồn, nhãn xác minh đáp án, AI Library và học ngoại tuyến với kết quả đã lưu. Không mặc định thuê bao chat bao gồm chi phí API.

Member, VIP và Owner đều có Desktop, kho Local, AI cục bộ, Agent và tiện ích cá nhân. Dự kiến phân biệt dung lượng cloud và AI Credits. Chỉ Owner quản trị hệ thống. Tiếp tục ưu tiên cá nhân, hoãn thanh toán và thương mại hóa.

### Lộ trình Phase 17–25

| Phase | Phạm vi | Mốc nghiệm thu |
|---|---|---|
| 17 | Nền tảng Desktop | Chạy ứng dụng Windows với giao diện hiện có, không làm gián đoạn web |
| 18 | Study Vault, SQLite và chuyển dữ liệu | Mở kho không cần tài khoản, học ngoại tuyến, tìm kiếm và khôi phục đủ dữ liệu trên máy khác |
| 19 | Agent Connect, MCP, API và phân quyền | Thử nhập từ chat, kiểm tra cách ly tài khoản, thu hồi quyền, duyệt và hoàn tác theo đợt |
| 20 | Hệ thống tiện ích và SDK | Kiểm tra cách ly, vòng đời tiện ích, quyền truy cập và chế độ an toàn |
| 21 | Agent tạo tiện ích và khối học tương tác | Tạo lịch tuần và bài mô phỏng IT007 mà không sửa lõi |
| 22 | Dashboard, widget và giao diện | Lưu, đổi và khôi phục bố cục riêng theo người dùng và môn |
| 23 | Đồng bộ Hybrid và quản lý thiết bị | Thử hai máy sửa ngoại tuyến, xử lý xung đột, khôi phục bản mã hóa và kiểm tra dung lượng |
| 24 | Kho chia sẻ tiện ích · trao đổi tệp riêng | Kiểm tra nguồn, phiên bản, quyền và khả năng gỡ tiện ích chia sẻ |
| 25 | Đóng gói, tự cập nhật và phát hành | Thử cài mới, nâng cấp và quay lui trên Windows mà vẫn giữ kho học tập |

Ưu tiên cao nhất cho Phase 17–21, tiếp theo là 22–23. Xác nhận lại thời điểm thực hiện Phase 24 khi ứng dụng ổn định. Nghiệm thu và ghi kết quả từng phase trước khi chuyển tiếp. Commit và push từng bước hoàn chỉnh, giữ học liệu riêng và bí mật ngoài Git, không phát sinh chi phí khi chưa được phép.

## Tra cứu hồ sơ gốc

[Thư viện và ngân hàng đề](README.md#thư-viện-và-đề-thi) · [Học liệu](docs/phases/PHASE-00.5.md) · [Mẫu thiết kế](docs/phases/PHASE-01.md) · [Danh mục tính năng](docs/phases/PHASE-00.md#backlog) · [MVP](docs/phases/PHASE-00.md#mvp)

## Tài liệu kỹ thuật

[AI](docs/architecture/AI.md) · [Dữ liệu](docs/architecture/DATABASE.md) · [Lưu trữ](docs/architecture/STORAGE.md) · [Bảo mật](docs/architecture/SECURITY.md)
