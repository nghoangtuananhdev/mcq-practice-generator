# Dữ liệu và tiến độ

Khóa chính: `mcq-practice.v1`. Theme: `mcq-practice.theme`. Bản sao trước lần ghi cập nhật đầu tiên: `mcq-practice.v1.backup-before-option-shuffle`.

Backup trong `app/backups/` chỉ chứa mã và bộ câu hỏi mặc định, không chứa `localStorage` trong hồ sơ trình duyệt của bạn. Không mở các bản backup HTML để tiếp tục học; chúng có thể được trình duyệt xem là một trang khác.

## Sao lưu

Dùng **Sao lưu toàn bộ tiến độ** trong app và giữ file tải về ở nơi riêng. File chứa toàn bộ bộ câu hỏi và trạng thái cá nhân. Không đưa bản sao tiến độ vào repository công khai. Nếu app phát hiện dữ liệu đã lưu không hợp lệ, app không ghi đè khóa cũ; nút sao lưu sẽ tải nguyên dữ liệu cũ để phục hồi.

Backup tự động chỉ được tạo một lần và không bị thay thế ở các lần mở sau. Nếu không còn đủ dung lượng để tạo bản sao, lần ghi đó bị hủy; app cảnh báo và vẫn cho phép tải tiến độ hiện tại xuống file.

## Khôi phục thủ công / chuyển trình duyệt

Phiên bản này chưa có giao diện nhập bản sao tiến độ. Nút nhập bộ câu hỏi chỉ nhận quiz JSON, không khôi phục phiên học.

Trước khi khôi phục, tải bản sao tiến độ hiện tại. Mở đúng trang app cần khôi phục, mở Developer Tools → Console và chạy:

```javascript
// Chọn file được tải bằng nút “Sao lưu toàn bộ tiến độ”.
const input = document.createElement('input');
input.type = 'file';
input.accept = '.json';
input.onchange = async () => {
  const text = await input.files[0].text();
  const data = JSON.parse(text);
  if (data.version !== 1 || !Array.isArray(data.books) || !data.books.length) {
    throw new Error('Đây không phải bản sao tiến độ Recall');
  }
  const previous = localStorage.getItem('mcq-practice.v1');
  if (previous !== null) localStorage.setItem('mcq-practice.v1.manual-backup.' + Date.now(), previous);
  localStorage.setItem('mcq-practice.v1', text);
  location.reload();
};
input.click();
```

Muốn khôi phục bản tự động, tải bản sao hiện tại trước rồi đọc khóa backup bằng Developer Tools. Chỉ thay khóa chính sau khi xác nhận bản backup đúng thời điểm cần phục hồi. Không chạy `localStorage.clear()`.

Tiến độ phụ thuộc vào trình duyệt, hồ sơ người dùng và nguồn trang. Đổi đường dẫn file, cổng localhost, domain hoặc xóa dữ liệu trình duyệt có thể làm app không thấy phiên cũ. Khi chuyển sang hosting, cần xuất rồi khôi phục tiến độ vào nguồn trang mới.

## Cập nhật câu hỏi ngày 15/11/2026

Khóa `mcq-practice.v1.backup-before-zip-index-20261115` giữ bản sao nguyên dữ liệu trước lần ghi đầu tiên của bản bổ sung zip-index. Dữ liệu được nhận diện bằng đủ nội dung 86 câu gốc; một câu mới `q_418` được nối vào cuối `quiz.questions` và `session.queue`. Không đổi thứ tự câu đang chờ, câu cần ôn lại, các câu đã thuộc, bộ đang mở, số lượt, bộ đếm, lựa chọn, phản hồi hoặc thứ tự đáp án đang hiển thị. Phiên đã thuộc đủ bộ cũ sẽ nhận một câu mới để học, giữ nguyên tất cả câu đã thuộc. Cập nhật có tính lặp an toàn, không thêm lại câu đã có.

## Bộ Lịch sử ngày 10/12/2026

Bộ **Lịch sử 6 — Ôn tập cuối học kì I** (`lich_su_6_on_tap_cuoi_hki`) được đóng gói từ `json/lich_su_6_on_tap_cuoi_hki.json`, gồm 13 câu chọn một đáp án và 21 nhận định Đúng/Sai trong hai ảnh người dùng cung cấp. Mỗi nhận định là một câu riêng với hai lựa chọn “Đúng” và “Sai”; phần tự luận không được nhập. Đáp án được chép theo dấu khoanh và ghi chú viết tay, chưa kiểm chứng độc lập; nguồn không có lời giải nên `explanation` là `null`.

Bộ này xuất hiện sẵn trong thư viện mới và được thêm một lần vào thư viện đã lưu khi mở app. Giữ nguyên bộ đang mở, nội dung và tiến độ các bộ hiện có. Nếu đã có bộ cùng `quiz_id`, app giữ nguyên nội dung và phiên học của bộ đó. Tiến độ Lịch sử được lưu riêng theo cơ chế hiện có.

## Bộ KHTN ngày 18/12/2026

Bộ **KHTN 6 — Ôn tập cuối học kì I** (`khtn_6_on_tap_cuoi_hki`) gồm đủ 60 câu trắc nghiệm từ bốn ảnh đề năm học 2026–2027. Đáp án được xác định độc lập với các dấu khoanh trong ảnh; mỗi câu có lời giải tiếng Việt. Giữ thứ tự câu và lựa chọn gốc trong JSON, kể cả các câu gần trùng. Câu 52 nêu giả định muối/đường tan hết, câu 57 lưu ý mức độ ăn mòn tùy kim loại, câu 60 giải thích rằng không phải mọi tế bào thực vật đều có lục lạp. Nguồn tham khảo bổ sung nằm trong metadata của JSON.

Bộ tự xuất hiện trong thư viện mới và được thêm một lần vào thư viện đã lưu. Giữ nguyên bộ đang mở và tiến độ cũ; nếu đã có cùng quiz ID, không thay thế bộ đó. Tải lại trang app sau khi cập nhật mã/bản build để nhận môn mới.

## Bộ Tin học 6 ngày 20/12/2026

Bộ **Tin học 6 — Ôn tập cuối học kì I** (`tin_hoc_6_on_tap_cuoi_hki`) gồm 40 câu chọn một đáp án và 16 nhận định Đúng/Sai (từ 2 câu Đúng/Sai, mỗi câu 8 ý a–h) chép từ `ON_TAP_CUOI_KI_I_MON_TIN_HOC_6_CO_DAP_AN.pdf`. Đáp án theo bảng đáp án cuối tệp PDF; giữ nguyên chú thích đáp án ngắn ở ý 1c, 1e, 2g; phần tự luận không được nhập.

Bộ tự xuất hiện trong thư viện mới và được thêm một lần vào thư viện đã lưu, giữ nguyên bộ đang mở và tiến độ hiện có.

## Bộ Tiếng Anh 6 ngày 22/12/2026

Bộ **Tiếng Anh 6 — Ôn tập cuối học kì I** (`tieng_anh_6_on_tap_cuoi_hki`) gồm 36 câu chọn một đáp án (Phát âm, Trọng âm, Hoàn thành hội thoại, Biển báo/Thông báo) và 21 câu điền vào chỗ trống (`fill_in_blank`: 12 câu Word Formation và 9 câu Dictionary Entry) từ 6 ảnh đề cương Global Success 6 năm học 2026–2027. Đáp án được kiểm chứng độc lập, bỏ qua dấu khoanh và chữ viết tay trong ảnh; câu 56 chấp nhận cả `visits relatives` và `visit relatives`.

Bộ tự xuất hiện trong thư viện mới và được thêm một lần vào thư viện đã lưu, giữ nguyên bộ đang mở và tiến độ hiện có. Tiến độ của câu `fill_in_blank` dùng cùng khóa `mcq-practice.v1` và phiên bản 1.
