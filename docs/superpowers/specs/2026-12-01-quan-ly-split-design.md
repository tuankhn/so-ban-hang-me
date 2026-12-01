# Short Design: Tách Giao Diện Của Mẹ (`/`) & Trang Quản Lý Riêng (`/quan-ly`)

- **Intent & Why:** Mẹ không quen các thuật ngữ kỹ thuật (`Supabase`, `SQL`, `.json`, `Chờ tạo bảng`). Tách toàn bộ phần cấu hình cửa hàng, sao lưu và khôi phục dữ liệu sang đường dẫn riêng `/quan-ly` cho con trai quản lý giúp màn hình của mẹ tối giản, nhẹ nhàng và không thể bấm nhầm.
- **Approaches:**
  - *Đã chọn:* Tách route riêng `/quan-ly` trên cùng hệ thống lưu trữ kép (Supabase + IndexedDB), rút gọn trang chính `/` của mẹ còn đúng 3 tab lớn (`Tính tiền`, `Sản phẩm`, `Hoá đơn cũ`).
  - *Loại:* Giấu cài đặt sau nút nhỏ hoặc mật khẩu ngay trên trang chính — mẹ vẫn thấy nút lạ hoặc lỡ chạm vào gây bối rối.
- **Goals:**
  1. Trang `/` của mẹ chỉ còn 3 tab dưới đáy (`Tính tiền`, `Sản phẩm`, `Hoá đơn cũ`), bỏ huy hiệu kỹ thuật trên thanh tiêu đề và ẩn khu Thùng rác khỏi tab `Sản phẩm`/`Hoá đơn cũ` (vẫn giữ thông báo *Hoàn tác ngay* khi vừa bấm xoá).
  2. Trang `/quan-ly` đơn giản trên 1 cột rõ ràng: Thông tin tiệm in đầu phiếu, Thùng rác khôi phục (cả sản phẩm & hoá đơn đã ẩn), Sao lưu/Nạp tệp `.json`, và Đồng bộ Supabase (kèm mã SQL khởi tạo 1 lần).
