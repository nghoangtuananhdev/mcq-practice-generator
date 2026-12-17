# Dự án Recall

Ứng dụng React chạy trong trình duyệt, ưu tiên dùng local và không phụ thuộc mạng khi ôn tập. Bản build đã được tạo sẵn; người dùng chỉ cần mở `../index.html`.

## Phát triển

Cần Node.js 22 trở lên. Chạy từ thư mục `app/`:

```bash
npm ci
npm test
npm run build
npm start
```

Server tùy chọn ở `http://localhost:4173`. `npm run dev` cũng khởi động server này; sau khi sửa mã nguồn cần chạy lại `npm run build` rồi tải lại trang. Đặt biến `PORT` nếu cần đổi cổng. Tiến độ trên localhost tách biệt với bản mở file trực tiếp.

```bash
npx playwright install chromium
npm run test:browser
```

Kiểm thử trình duyệt dùng hồ sơ tạm biệt lập, không đọc/sửa hồ sơ trình duyệt cá nhân. Ảnh kiểm tra lưu ở `test-results/`.

## Mã nguồn

- `src/main.js`: khởi tạo React.
- `src/components/`: giao diện ôn tập, nút dùng chung, giao diện dự phòng khi gặp lỗi.
- `src/domain/quiz.js`: kiểm tra JSON, đánh giá câu trả lời, luồng ôn tập và hoán vị đáp án; không phụ thuộc DOM/lưu trữ.
- `src/storage/database.js`: tương thích dữ liệu cũ, sao lưu và lưu localStorage.
- `src/styles/app.css`, `src/theme.js`: giao diện, responsive và khởi tạo theme.
- `index.template.html`: HTML nguồn.
- `scripts/build.mjs`: esbuild đóng gói React, biểu tượng, CSS và JSON mặc định, sinh ba điểm mở: `../index.html`, `app/index.html`, `dist/index.html`. Bản gốc giữ nguyên URL và dùng script thông thường để hỗ trợ `file://`.
- `scripts/serve.mjs`: server tĩnh local tùy chọn, chỉ lắng nghe trên máy hiện tại.
- `tests/`: kiểm thử hồi quy so với mã cũ và kiểm thử thao tác trình duyệt.

`dist/` được giữ cùng dự án để dùng ngay. Mỗi lần sửa nguồn, chạy build để cập nhật bản chạy; không sửa trực tiếp file trong `dist/` hay các HTML được sinh. `package-lock.json` cố định dependency cho lần cài sau.

Xem [kiến trúc](docs/architecture.md), [dữ liệu và tiến độ](docs/data-and-progress.md), [chuẩn bị phát hành](docs/release.md).
