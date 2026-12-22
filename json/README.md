# Tài liệu JSON

- `mongodb_mcq_unique.json`: bộ tổng 418 câu; giữ nguyên 417 câu trước đó và bổ sung câu zip-index theo yêu cầu ngày 15/11/2026.
- `default-quiz.json`: bộ tổng mặc định tương ứng, được đóng gói trong app để mở ngoại tuyến mà không cần `fetch` qua `file://`.
- `*.bak`: bản sao lưu có sẵn trước cập nhật, giữ nguyên.

Đặt bộ JSON mới tại đây để quản lý tài liệu, rồi dùng **Nhập bộ câu hỏi** trong app. App không tự nhập các file trong thư mục; tiến độ vẫn nằm trong trình duyệt.

Sửa `default-quiz.json` chỉ thay đổi mặc định cho người dùng mới sau khi build. App không tự thay thế các bộ đã lưu trong trình duyệt.

- `mongodb_mcq_original.json`: 86 câu gốc giữ nguyên + câu zip-index mới, tổng 87 câu. Giữ quiz ID gốc để xác định cùng nguồn; dùng cho lưu trữ/phân phối bộ gốc, không cần nhập lại để cập nhật phiên đang học.
- `question-updates.json`: câu mới và danh sách nhận diện nhóm 86 câu, dùng cho cập nhật nối tiếp không reset tiến độ.
- `mongodb-zip-index-20261115.png`: ảnh câu hỏi người dùng cung cấp.
- `*.before-zip-index-20261115.bak`: bản JSON trước khi bổ sung câu mới.

- `khtn_6_on_tap_cuoi_hki.json`: 60 câu trắc nghiệm KHTN 6 cuối học kì I, năm học 2026–2027, nhập từ bốn ảnh ngày 18/12/2026. Đáp án xác định độc lập, bỏ qua dấu khoanh; mỗi câu có lời giải và số câu/trang gốc. Câu 52, 57, 60 có lưu ý phạm vi diễn đạt. Bộ được đóng gói sẵn và tự thêm vào thư viện khi mở bản app mới.
- `tin_hoc_6_on_tap_cuoi_hki.json`: 56 câu Tin học 6 cuối học kì I (40 câu trắc nghiệm nhiều lựa chọn và 16 nhận định Đúng/Sai) nhập từ tệp PDF `ON_TAP_CUOI_KI_I_MON_TIN_HOC_6_CO_DAP_AN.pdf` ngày 20/12/2026. Phần tự luận không nhập. Bộ được đóng gói sẵn và tự thêm vào thư viện khi mở bản app mới.
- `tieng_anh_6_on_tap_cuoi_hki.json`: 57 câu Tiếng Anh 6 (Global Success 6) cuối học kì I, năm học 2026–2027, nhập từ 6 ảnh đề cương ngày 22/12/2026 (36 câu trắc nghiệm Phát âm, Trọng âm, Giao tiếp, Biển báo có hình SVG nhúng + 21 câu điền vào chỗ trống Word Formation và Dictionary Entry). Đáp án được xác định độc lập, khách quan, không theo dấu khoanh/chữ viết tay trong ảnh. Bộ được đóng gói sẵn và tự thêm vào thư viện khi mở bản app mới.
