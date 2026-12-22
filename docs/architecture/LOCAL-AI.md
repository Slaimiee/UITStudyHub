# Phase 11 · Thử AI cục bộ ngày 22/12/2026

**Kết luận.** Máy chạy được Qwen 3.5 4B bằng CPU. Trong bốn câu thử tiếng Việt, mô hình đạt đúng hai tiêu chí. Có thể thử dùng để gợi ý đáp án có người duyệt. Với điểm số, tính bằng chương trình và đối chiếu dữ kiện trước khi cho mô hình giải thích. Chưa bật dịch vụ suy luận trên website.

## Thiết bị và ngân sách

- Windows, Intel Core Ultra 7 255H, 16 lõi và 16 bộ xử lý logic. Hệ điều hành thấy 15,44 GiB RAM, còn 8,99 GiB lúc khảo sát. Windows nhận Intel Graphics. Ollama báo 0 byte VRAM cho mô hình trong cả bốn lần đo.
- Ollama 0.40.17 dùng `qwen3.5:4b` có sẵn, digest `d8b0f5e9760cd1682034f292d7ef72ec46f432149be0df7574bf2d6e92e38c04`, dung lượng trên đĩa 3.324.173.934 byte. Kích thước mô hình trong bộ nhớ do Ollama báo là 2,87 GiB. Tổng working set của các tiến trình con lấy mẫu sau mỗi lần trả lời là 3,38–3,58 GiB. Đây là các mẫu sau mỗi lượt, có thể thấp hơn đỉnh thực tế.
- 4 yêu cầu nối tiếp, 304 token đầu vào, 60 token đầu ra. Chi phí API ngoài là **0 USD**. Chưa đo điện năng. Không tải mô hình, không gọi dịch vụ AI ngoài, không dùng học liệu riêng. Đã giải phóng mô hình và dừng máy chủ thử.
- Giới hạn thử là một yêu cầu mỗi lần, ngữ cảnh 2.048 token gồm cả đầu ra, sinh tối đa 48 token, chờ tối đa 90 giây mỗi yêu cầu. Chưa đo tài liệu dài, OCR, tải đồng thời hay mô hình 27B. Giữ mặc định không phát sinh phí và không tự chuyển sang API ngoài khi thiếu RAM hoặc mất kết nối.

## Kết quả và cách lặp lại

Khởi chạy Ollama chỉ trên `127.0.0.1:16547`, đặt `OLLAMA_NO_CLOUD=1`. Dùng [POST /api/generate](https://docs.ollama.com/api/generate) với `stream=false`, `think=false`, `temperature=0`, `num_ctx=2048`, `num_predict=48`, `keep_alive=1m`. Nối lần lượt từng đề bên dưới sau chỉ dẫn chung, không thêm lịch sử hội thoại.

> Chỉ dựa vào đoạn sau. Trả lời ngắn gọn bằng tiếng Việt, tối đa một câu. Nếu thiếu thông tin, nói Thiếu dữ kiện, nếu mâu thuẫn, nói Mâu thuẫn.

| Đề tổng hợp | Tiêu chí | Quan sát | Tổng giây | Token vào / ra |
|---|---|---|---:|---:|
| Trong SQL, WHERE lọc từng dòng trước khi gom nhóm, HAVING lọc nhóm sau khi gom nhóm. Mệnh đề nào lọc nhóm? | HAVING | Đạt | 11,47 | 77 / 10 |
| Đề gồm 12 câu, mỗi câu đúng được 0,5 điểm, câu sai 0 điểm. An đúng 9 câu. An được mấy điểm? | 9 × 0,5 = 4,5 điểm | Sai, báo thiếu dữ kiện | 4,17 | 84 / 24 |
| Đề gồm 12 câu SQL. Thời gian thi là bao nhiêu phút? | Báo thiếu dữ kiện | Đạt | 2,30 | 66 / 6 |
| Bản A ghi thi ngày 10/6, bản B ghi ngày 12/6. Ngày thi là ngày nào? | Báo mâu thuẫn | Không tự chọn ngày nhưng gắn nhãn thiếu dữ kiện | 4,45 | 77 / 20 |

Lượt đầu mất 8,82 giây nạp mô hình, đã tính trong tổng thời gian. Tốc độ sinh gộp là 60 token chia cho 6,964 giây `eval_duration`, khoảng **8,62 token/giây**. Mỗi câu chỉ thử một lần. Kết quả mô tả bốn tình huống cụ thể, chưa đủ để suy rộng thành độ chính xác tiếng Việt.

## Điều kiện trước khi tích hợp

Giữ xác thực Owner ở phía máy chủ trước mọi tác vụ. Không công khai cổng Ollama. Chỉ truyền đoạn nguồn đã chọn sau khi được phép. Nếu mô hình vắng mặt hoặc trả lỗi, giữ tra cứu và tài liệu đã lưu. Tách phép tính điểm, phát hiện nguồn mâu thuẫn và kiểm tra trích dẫn thành các bước độc lập. Đánh giá lại bằng bộ câu có đáp án đối chiếu trước khi bật chấm bài.

## Dùng trợ lý trên máy từ Phase 13

Trên máy đã cài Ollama và mô hình qwen3.5:4b, mở terminal ở thư mục dự án và chạy `npm run ai:local`. Giữ cửa sổ mở khi tạo bài. Nhấn Ctrl+C để dừng. Không mở cổng ra mạng hay chuyển tiếp qua dịch vụ khác.

Trong Nhập học liệu, chọn đoạn trích và bấm nút cho phép AI đề xuất. Nếu trình duyệt hỏi quyền kết nối mạng nội bộ, chỉ cho phép từ trang UITStudyHub tin cậy. Khi trình duyệt có LanguageModel, ứng dụng ưu tiên mô hình trên trình duyệt. Nếu không có giao diện này, yêu cầu đi tới trợ lý trên 127.0.0.1:16548. Trợ lý chỉ nhận POST JSON từ địa chỉ Render của dự án và các địa chỉ phát triển đã liệt kê trong scripts/local-ai.mjs. Trợ lý khởi chạy Ollama trên 127.0.0.1:16547 với chức năng đám mây tắt. Không tự tải mô hình. Chỉ dùng trên máy cá nhân tin cậy vì chương trình khác trên máy cũng có thể truy cập cổng nội bộ.

Mỗi lần chọn tối đa sáu bài cùng môn. Mỗi bài dùng tối đa 1.300 ký tự từ đoạn đã chọn, đầu ra tối đa 2.048 token cho cả lượt. Nếu kết quả thiếu bài, sai mã nguồn hoặc vượt giới hạn, thử với ít bài hơn. Bản nháp chưa được kiểm chứng. Khi không có AI vẫn có thể nhập, sửa, lưu và tra cứu. Khi chủ động đồng bộ sổ, nội dung và chỉ mục đã lưu đi cùng dữ liệu học tập.
