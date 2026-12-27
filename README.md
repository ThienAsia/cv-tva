# Website CV Phong Cách Loki TVA — Nguyễn Lê Thiên Á

Website CV tương tác bằng tiếng Việt lấy cảm hứng từ **Time Variance Authority (TVA)** trong series *Loki*, tích hợp ảnh thẻ Variant biến tấu từ ảnh cá nhân và chế độ **Xem Bản In / Xuất PDF 1 trang A4** cho nhà tuyển dụng.

## Cách mở xem ngay trên máy
Mở trực tiếp tệp `index.html` bằng trình duyệt bất kỳ (Chrome, Edge, Safari) — không cần cài Node.js hay chạy server.

## Cách tự chỉnh sửa thông tin CV
Mở tệp `data.js` bằng Notepad / VS Code và sửa nội dung trong `window.CV_DATA`:
- `profile`: Họ tên, ngày sinh, trường học, tóm tắt bản thân, đường dẫn ảnh.
- `timeline`: Các mốc kinh nghiệm (`Azumi Cosplay Nha Trang`, `03 Show Guitar Điện`, `Đại học Khánh Hòa`).
- `skills`: Danh sách kỹ năng và nhóm phân loại.
- `contacts`: Email, SĐT, link Facebook.

## Cách đưa lên GitHub Pages miễn phí
1. Tạo repository mới trên GitHub (ví dụ `cv-tva`).
2. Tải toàn bộ thư mục này (`index.html`, `styles.css`, `data.js`, `app.js`, `assets/`) lên nhánh `main`.
3. Vào **Settings → Pages → Branch: `main` (`/root`) → Save**. Sau 1–2 phút bạn sẽ có link web công khai.
