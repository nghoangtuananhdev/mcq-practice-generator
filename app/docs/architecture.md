# Kiến trúc

Luồng: `main.js → App → domain/quiz.js` và `storage/database.js`.

Dữ liệu câu hỏi và trạng thái học được tách biệt. `quiz.options[].id` và `correct_answer` là định danh ổn định của tài liệu. UI gán ký hiệu A/B/C/... theo vị trí; selection và chấm điểm tiếp tục dùng ID nguồn.

Mỗi phiên có trường bổ sung `optionOrder = { questionId, round, ids }`. App tạo trường này khi nạp phiên cũ hoặc bắt đầu một lần xuất hiện câu hỏi mới. Chọn/kiểm tra đáp án không thay đổi thứ tự. Hoàn tất câu xóa permutation để câu tiếp theo được trộn, kể cả khi chỉ một câu được lặp lại ở lượt mới. Hoán vị dùng Fisher–Yates; một hoán vị ngẫu nhiên có thể giống lần trước. Không ghi thứ tự đã xáo trộn trở lại JSON nguồn.

Không đổi schema version hoặc fingerprint câu hỏi. Kiểm thử so sánh toàn bộ 417 câu và fingerprint với hàm gốc trong bản HTML backup để bảo vệ hành vi nhập lại bộ đang học.

`localStorage` là adapter lưu hiện tại. Nếu mở rộng sang IndexedDB hoặc API đồng bộ, thêm adapter và migration có kiểm thử, không dùng việc thay quiz ID hoặc xóa session làm cách nâng cấp. Đóng gói IIFE và JSON đi kèm để chạy bằng file; không dùng CDN hoặc service worker trong phiên bản này.
