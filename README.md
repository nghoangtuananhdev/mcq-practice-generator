# Recall — MCQ Practice Generator

Mở **`index.html` tại thư mục này** bằng trình duyệt đang dùng trước đây để tiếp tục ôn tập. App chạy ngoại tuyến, không cần cài đặt, terminal, Node.js hay server. Giữ cả thư mục `app/dist/assets/` bên cạnh file mở app.

## Thư mục

```text
MCQ Practice Generator/
├── index.html                 # Điểm mở app hiện tại, giữ nguyên đường dẫn
├── README.md
├── json/                      # Tài liệu và bộ câu hỏi JSON
│   ├── mongodb_mcq_unique.json # Bộ tổng 418 câu
│   ├── mongodb_mcq_original.json # 86 câu gốc + câu zip-index mới (87 câu)
│   ├── default-quiz.json       # Bộ mặc định tách từ bản HTML cũ
│   └── *.bak                  # Bản sao JSON có sẵn trước cập nhật
└── app/                       # Dự án phát triển và bản chạy đã build
    ├── src/                   # React, logic ôn tập, lưu trữ, CSS
    ├── scripts/               # Build và server local tùy chọn
    ├── tests/                 # Kiểm thử logic và trình duyệt
    ├── docs/                  # Kiến trúc, dữ liệu, phát hành
    ├── backups/               # Bản HTML trước cập nhật, không chứa tiến độ trình duyệt
    ├── dist/                  # Bản chạy ngoại tuyến / triển khai hosting tĩnh
    ├── index.template.html    # Template HTML dùng khi build
    ├── package.json
    └── package-lock.json
```

## Đảo đáp án và giữ tiến độ

- Vị trí đáp án được xáo trộn khi câu xuất hiện, kể cả câu nhập mới và câu ôn lại. A/B/C/D được gán theo vị trí hiển thị mới. Các câu có nhiều hơn bốn phương án vẫn được hỗ trợ.
- Thứ tự giữ nguyên trong khi chọn, xem kết quả, đổi giao diện, chuyển môn hoặc tải lại trang. Khi câu trở lại trong lượt ôn mới, thứ tự được xáo trộn lại. Ngẫu nhiên có thể tình cờ tạo lại thứ tự cũ.
- Chấm đáp án bằng ID gốc; không thay đổi nội dung câu hỏi, lời giải, đáp án đúng hay file JSON. Lời giải nhắc ký hiệu gốc có mục đối chiếu với ký hiệu đang hiển thị.
- Giữ khóa `mcq-practice.v1`, phiên bản dữ liệu 1, hàng đợi câu hỏi, các câu đã thuộc/cần ôn, số lượt, số lần trả lời, lựa chọn và phản hồi hiện tại. Chỉ bổ sung thứ tự hiển thị đáp án vào từng phiên.
- Trước lần ghi cập nhật đầu tiên, app tự sao chép nguyên dữ liệu đã lưu vào khóa `mcq-practice.v1.backup-before-option-shuffle`. Nếu sao lưu thất bại, app không ghi đè dữ liệu cũ và hiển thị cảnh báo.
- Nút **Sao lưu toàn bộ tiến độ** tải JSON gồm tất cả môn và phiên ôn tập. Nút **Tải JSON bộ hiện tại** chỉ xuất bộ câu hỏi, không chứa tiến độ.

**Để tiếp tục đúng tiến độ:** mở file `index.html` ở đường dẫn cũ, bằng cùng trình duyệt và cùng hồ sơ người dùng. Không chuyển sang `app/index.html`, bản HTML backup hoặc localhost để tiếp tục phiên hiện tại: dữ liệu `localStorage` thuộc trình duyệt/nguồn trang; cách tách lưu trữ giữa các file còn tùy trình duyệt. Không xóa dữ liệu trang web của trình duyệt. Mã nguồn không chứa tiến độ cá nhân đã lưu trong trình duyệt.

Hướng dẫn phát triển: [app/README.md](app/README.md). Cách sao lưu/khôi phục: [app/docs/data-and-progress.md](app/docs/data-and-progress.md).

## Bổ sung câu zip-index — 15/11/2026

Đã thêm câu “Which of the following queries can use an index on the zip field?” với đáp án `db.addresses.find({ zip: 55555 })`. Nhóm gốc hiện có 87 câu; bộ tổng có 418 câu. Cả 417 câu trước đó được giữ nguyên.

Tải lại tab Recall hiện tại để nhận câu mới. Khi app nhận diện đủ 86 câu gốc trong bộ đã lưu, nó tự nối câu mới vào cuối hàng đợi, giữ tiến độ và lựa chọn hiện tại; không cần nhập lại JSON hay bắt đầu lại. Bản sao tiến độ trước cập nhật được lưu ở `mcq-practice.v1.backup-before-zip-index-20261115`. Các bộ không chứa đủ 86 câu gốc không bị cập nhật. Nếu bạn đã tùy chỉnh nội dung câu hỏi, hãy giữ bản sao tiến độ trước khi điều chỉnh bộ đó.

## Bổ sung KHTN 6 — 18/12/2026

Đã đóng gói **KHTN 6 — Ôn tập cuối học kì I** gồm 60 câu từ bốn ảnh đề cương, kèm đáp án xác định độc lập và lời giải tiếng Việt. Tải lại app để môn mới xuất hiện trong thư viện; tiến độ các môn hiện có được giữ nguyên. Dữ liệu: [json/khtn_6_on_tap_cuoi_hki.json](json/khtn_6_on_tap_cuoi_hki.json).

## Bổ sung Tin học 6 — 20/12/2026

Đã đóng gói **Tin học 6 — Ôn tập cuối học kì I** gồm 56 câu (40 câu trắc nghiệm + 16 nhận định Đúng/Sai) từ tệp PDF có đáp án. Tải lại app để môn mới xuất hiện trong thư viện; tiến độ các môn hiện có được giữ nguyên. Dữ liệu: [json/tin_hoc_6_on_tap_cuoi_hki.json](json/tin_hoc_6_on_tap_cuoi_hki.json).

## Bổ sung Tiếng Anh 6 và dạng điền vào chỗ trống — 22/12/2026

Đã hỗ trợ loại câu hỏi `fill_in_blank` (điền từ/cụm từ trực tiếp vào ô trống, không bắt buộc trắc nghiệm) và đóng gói **Tiếng Anh 6 — Ôn tập cuối học kì I** (Global Success 6) gồm 57 câu (36 câu trắc nghiệm Phát âm, Trọng âm, Giao tiếp, Biển báo + 21 câu điền từ Word Formation và Dictionary Entry), với đáp án được kiểm chứng độc lập. Tải lại app để môn mới xuất hiện trong thư viện; tiến độ các môn hiện có được giữ nguyên. Dữ liệu: [json/tieng_anh_6_on_tap_cuoi_hki.json](json/tieng_anh_6_on_tap_cuoi_hki.json).
