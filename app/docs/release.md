# Chuẩn bị phát hành

Đây là nền tảng frontend tĩnh có thể build và triển khai; hiện ưu tiên chạy local. Chưa có tài khoản, backend, đồng bộ đa thiết bị hay sao lưu trên máy chủ.

## Đóng gói hiện tại

1. `npm ci`, `npm test`, `npm run build`, `npm run test:browser`.
2. Local: giữ `index.html` gốc cùng `app/dist/assets/`. Không chuyển vị trí điểm mở của người đang học.
3. Hosting tĩnh: triển khai toàn bộ nội dung `app/dist/`, dùng HTTPS. Bản build đã đóng gói thư viện và JSON, không cần Node trên hosting.
4. Giữ nguồn, lockfile, dữ liệu JSON và bản build trong quản lý phiên bản; không đưa `node_modules`, test-results hay tiến độ cá nhân lên repository.

Trước khi phát hành rộng: bổ sung UI nhập/khôi phục bản sao tiến độ; xác định chính sách nâng cấp schema và di chuyển từ file local; kiểm tra các trình duyệt mục tiêu, khả năng truy cập và giới hạn lưu trữ; xác định quyền sử dụng/phân phối bộ câu hỏi. Nếu cần tài khoản và đồng bộ, thiết kế API, quyền truy cập, xử lý xung đột và sao lưu trước khi thay adapter lưu hiện tại.
