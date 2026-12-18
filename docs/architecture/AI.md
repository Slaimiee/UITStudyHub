# AI và truy xuất kiến thức

[Kế hoạch](../../PLAN.md) · [Lộ trình](../../ROADMAP.md) · [Lịch sử](../../CHANGELOG.md)

[Yêu cầu học tập](../../PLAN.md#learning-ai) · [Nhập tài liệu](../phases/PHASE-13.md) · [Chấm và luyện](../phases/PHASE-14.md)

Hồ sơ nghiên cứu ban đầu. Các số mục gốc được giữ để tra cứu. Xem [quyết định hiện hành](../../PLAN.md) trước khi áp dụng.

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
- Chi phí RAG gồm lưu trữ và sao lưu ở [mục 16](STORAGE.md#cost), tạo vector cho đoạn thay đổi, truy vấn, token vào và ra, OCR và tổng hợp giọng nói nếu chọn. [Giá Gemini](https://ai.google.dev/gemini-api/docs/pricing) và [hạn mức](https://ai.google.dev/gemini-api/docs/rate-limits) phụ thuộc mô hình, dự án và cấp sử dụng. Chưa chọn mô hình đủ điều kiện nên ngân sách API hiện tại bằng 0 và tính năng tắt. Không dùng mức giá GPT ở [mục 16](STORAGE.md#cost) để dự toán Gemini. Ví dụ 10.000 vector 768 chiều với 4 byte mỗi chiều cần khoảng 30,7 MB trước chỉ mục, văn bản và bản sao.

#### Kiến trúc và điều kiện chuyển bước

1. **Giai đoạn 2–3**. Kho cục bộ có phiên bản, xuất nhập và kiểm tra lỗi. Không cần khóa AI, SDK Google hay tài khoản dịch vụ. Chỉ cân nhắc liên kết tự nguyện cho tài khoản có quyền. Không đồng bộ tự động.
2. **Giai đoạn 4**. Sau khi duyệt đám mây, dùng Supabase Auth, PostgreSQL và kho tệp riêng. Mỗi người chỉ thấy liên kết của mình. Dùng mã lần học thay vì tên môn để tránh trộn học kỳ. Bản sửa có mã phiên bản và dấu kiểm nội dung. Thay đổi nguồn hiện cảnh báo cần kiểm tra lại Notebook. Xóa nguồn trong web không bảo đảm xóa bản sao ở Google.
3. **Giai đoạn 5**. Thống kê dạng câu và tỷ lệ đúng bằng truy vấn dữ liệu thường. Ví dụ đếm số đề có HAVING trên tổng số đề đã kiểm duyệt, không đếm số lần lặp trong một đề. Tách khóa chính thức, lời giải tham khảo và nội dung chưa duyệt. Không cho AI thay khóa hoặc ghi đè lịch sử.
4. **Giai đoạn 6**. Nếu có dịch vụ phù hợp với người học và quyền tài liệu, thử [tìm kiếm ngữ nghĩa Supabase](https://supabase.com/docs/guides/functions/examples/semantic-search). Lưu đoạn kèm mã phiên bản, trang PDF, nhãn trang in nếu có, slide hoặc giây video. Lọc quyền bằng [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) trước truy xuất. Ghép tìm từ khóa với kết quả vector, mở đúng đoạn gốc và từ chối trả lời khi không đủ bằng chứng. Không có trang thì hiện mục hoặc thời điểm thật. Khi thu hồi quyền, chặn kết quả ngay, dọn chỉ mục và bộ nhớ đệm sau.
5. **Giai đoạn 7–10**. Chỉ xét API doanh nghiệp khi trường cấp quyền, duyệt ngân sách và xác nhận đúng chức năng. Nếu có, đồng bộ một chiều theo yêu cầu, đối chiếu mã nguồn từ xa và phiên bản để tránh tạo trùng. Khi lỗi quyền thì dừng, khi quá hạn mức thì hoãn có giới hạn. Không chặn thao tác học để đợi đồng bộ.

**Kiểm thử trước khi mở tính năng**. Ngắt AI, giả lập lỗi 429, nguồn bị xóa và người học khác lớp. Web vẫn cho tìm từ khóa và ôn bài, không trả đoạn trái quyền, không tạo bản sao trùng khi thử lại. Bộ 50 câu ở [mục 19](../../ROADMAP.md#roadmap) phải có câu thiếu căn cứ, đề có hai lời giải mâu thuẫn và PDF lệch số trang. Không xuất bản tự động. Phần này mở rộng DOC-003, DOC-010, AI-001, AI-002 và AI-009, giữ nguyên 12 mã MVP.
