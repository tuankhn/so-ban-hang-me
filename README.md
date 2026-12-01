# Sổ Bán Hàng Của Mẹ — Tính Tiền & Xuất PDF Hóa Đơn Phân Thuốc

Web App (PWA) tối ưu riêng cho **iPhone (iOS Safari & Màn hình chính)** giúp mẹ lưu danh sách phân bón / thuốc sầu riêng kèm hình ảnh & giá bán, bấm chọn số lượng tính tiền nhanh và xuất file **PDF Hóa Đơn Bán Hàng** chuẩn mẫu giấy truyền thống (bắn thẳng qua Zalo, Lưu vào Tệp hoặc In máy in).

## Tính năng chính

1. **Tính tiền nhanh bằng hình ảnh (`Tính tiền`):**
   - Tìm kiếm tức thì có dấu hoặc không dấu (`dam dau trau`, `canxi bo`...), lọc theo nhóm (*Thuốc sầu riêng*, *Phân bón*, *Hàng khác*).
   - Bấm `+` / `-` để tăng giảm số lượng, hoặc chạm vào con số để nhập số lẻ (`0,5` kg) / số lượng lớn (`20` bao) và bớt giá tạm riêng cho đơn đang bán mà không làm lệch giá kho.
   - Tuyệt đối không có nút xoá sản phẩm khỏi kho ở màn hình tính tiền để mẹ không bao giờ bấm nhầm.
2. **Quản lý sản phẩm & Chụp ảnh trực tiếp (`Kho hàng`):**
   - Mở thẳng Camera iPhone chụp chai thuốc / bao phân hoặc chọn ảnh từ thư viện — tự động nén gọn (~50–80KB) ngay trên máy trước khi lưu.
   - Mẹo nhập giá nhanh bằng nút `+ .000 đ` (gõ `145` &rarr; bấm `+ .000 đ` thành `145.000 đ`).
   - **Chống xoá nhầm 2 lớp:** Mọi thao tác xoá chỉ chuyển vào **Thùng rác** (Xoá mềm) kèm nút *Hoàn tác ngay* và khôi phục 1 chạm bất cứ lúc nào.
3. **Xuất file PDF "HÓA ĐƠN BÁN HÀNG" chuẩn 100% mẫu giấy:**
   - Đầy đủ Tên cửa hàng, Địa chỉ, SĐT, Mặt hàng kinh doanh, thông tin khách hàng (tự in dòng chấm `......` nếu bỏ trống), bảng 5 cột kẻ khung tối thiểu 10 dòng + dòng **CỘNG**, tự động đọc **Thành tiền bằng chữ tiếng Việt**, ngày tháng năm và mục ký tên.
   - Trên iPhone bấm **Lưu đơn & Xuất PDF** sẽ mở thẳng menu chia sẻ của iOS để gửi qua **Zalo** chỉ với 1 chạm.
4. **Lưu trữ kép an toàn (Supabase Cloud + Bộ nhớ máy IndexedDB):**
   - Hoạt động mượt ngay cả khi mất mạng ngoài kho hoặc trước khi tạo bảng Supabase; hai mẹ con mở cùng đường link ở hai nơi đều đồng bộ chung dữ liệu.

## Chạy trên máy (Local)

```bash
npm install
npm run dev
```

Mở `http://localhost:3000` (hoặc cổng server đang chạy):
- **Trang của Mẹ (`/`):** Tối giản chỉ gồm 3 tab lớn (`Tính tiền`, `Sản phẩm`, `Hoá đơn cũ`) — không có bất kỳ thuật ngữ kỹ thuật nào.
- **Trang Quản Lý của Bro (`/quan-ly`):** Nơi cài đặt thông tin tiệm in đầu phiếu, khôi phục mục lỡ xoá trong Thùng rác, sao lưu tệp `.json` và đồng bộ Supabase.

## Khởi tạo bảng Supabase lần đầu (15 giây)

File `.env.local` đã được cấu hình sẵn `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` của bro.

1. Mở trang quản trị Supabase của project &rarr; mục **SQL Editor** &rarr; **New query**.
2. Copy toàn bộ nội dung file `supabase/schema.sql` (hoặc mở tab **Cửa hàng** ngay trên web app và bấm nút **Copy mã SQL khởi tạo bảng**).
3. Dán vào SQL Editor và bấm **Run**.

## Đưa lên mạng miễn phí cho iPhone của mẹ dùng (Vercel)

1. Đẩy thư mục này lên GitHub và import vào [Vercel](https://vercel.com) (hoặc chạy `npx vercel`).
2. Thêm 2 biến môi trường trong phần Settings &rarr; Environment Variables của Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. Gửi đường link `.vercel.app` qua Zalo cho mẹ &rarr; Mở bằng **Safari** trên iPhone &rarr; Bấm nút **Chia sẻ** &rarr; Chọn **Thêm vào MH chính (Add to Home Screen)**.
