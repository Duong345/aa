# Dr.Ceutics — Website Digital Marketing (demo học phần)

Website tĩnh nhiều trang cho chiến dịch **Wash Away, Shine On**. Big Idea là **Wash Away the Day, Keep Your Glow**.

## Chạy dự án

```bash
npm install
npm run dev
```

Build bản deploy:

```bash
npm run build
npm run preview
```

## Quy ước

- HTML nhiều trang nằm ở thư mục gốc.
- CSS dùng token chung trong `css/style.css` và breakpoint trong `css/responsive.css`.
- JavaScript dùng ES modules trong `js/`.
- Dữ liệu demo nằm trong `data/`; không thay claim/giá demo bằng dữ liệu thật nếu chưa được nhóm xác minh.
- Trạng thái trình duyệt dùng namespace `drceutics:v1:`.
- Asset tạm được đánh dấu trong `assets/README.md`; thay tại cùng đường dẫn để không phải sửa giao diện.

### Quy ước tư vấn da

- Bộ Quiz mới lưu theo phiên bản. Hồ sơ từ bộ câu hỏi cũ cần làm lại để có đủ thông tin.
- Điểm được tính theo trọng số 30/30/20/10/10 và xếp theo nhóm chức năng. Loại da chưa đủ dữ liệu nhận điểm trung tính 50 ở bước cơ bản. Khi chọn “Da không có vấn đề cụ thể”, điểm nhu cầu dùng để ưu tiên các bước cơ bản. Đồng điểm thì ưu tiên giá thấp hơn, sau đó theo mã SKU.
- Khi dựng routine, ngân sách cho mỗi lựa chọn là số tiền mua mới còn lại sau khi dành chỗ cho các bước thiết yếu phù hợp. Bước chuyên biệt chỉ được chọn tự động với SKU có cờ `compatibilityVerified` do nhóm xác nhận. Sản phẩm đang có mà chưa biết SKU được để trống giá.

## Video, liên kết chiến dịch và GA4

Dùng `.env.example` làm mẫu cho `.env.local` hoặc đặt các biến tương ứng trong môi trường build:

- `VITE_CAMPAIGN_VIDEO_URL`, `VITE_CAMPAIGN_POSTER_URL`, `VITE_CAMPAIGN_CAPTIONS_URL` trỏ đến video, poster và phụ đề WebVTT của nhóm. Nếu lưu vào `public/campaign/`, dùng đường dẫn ví dụ `/campaign/video.mp4`. Video chỉ tải nội dung khi người xem yêu cầu phát.
- `VITE_PUBLIC_CAMPAIGN_URL` là URL HTTPS của trang chiến dịch đã deploy. Bản production dùng URL công khai trong `.env.production` để bật tải QR và link có UTM. Khi chuyển domain, cập nhật URL ở đó hoặc ghi đè trong Environment Variables trên Vercel.
- `VITE_CAMPAIGN_FACEBOOK_URL`, `VITE_CAMPAIGN_TIKTOK_URL` và `VITE_OFFICIAL_STORE_URL` chỉ nhập sau khi nhóm xác nhận đúng đích.
- `VITE_GA4_ID` là Measurement ID của thuộc tính GA4 của nhóm. Dùng `VITE_ANALYTICS_DEBUG=true` để xem sự kiện demo trong console mà không cần ID. Dữ liệu gửi theo sự kiện dùng các trường đã chọn, loại truy vấn tìm kiếm và thông tin từ biểu mẫu đặt hàng.

### Kiểm tra giai đoạn 6–7

- Mở trang chiến dịch, phát video, bật phụ đề và thử phát lại. Mỗi lượt mở trang chỉ ghi `video_play` khi video thực sự phát lần đầu. Với tài nguyên đặt ngoài website, hãy dùng máy chủ cho phép truy cập phụ đề hoặc đặt file WebVTT cùng website.
- Khi đặt URL HTTPS công khai, dùng mục **Link theo kênh truyền thông** để lấy link Facebook hoặc TikTok. QR poster dùng nguồn `poster`, kênh `qr`. Tất cả dùng chiến dịch UTM `wash_away_shine_on`. Kiểm URL đích trên điện thoại trước khi in.
- Khi đã cấu hình GA4, bật debug và đối chiếu sự kiện với [GA4 DebugView](https://developers.google.com/analytics/devguides/collection/ga4/troubleshoot). Trong bản dùng thử, ưu tiên console và tắt debug khi phát hành.
- Đo theo cùng kỳ báo cáo và từng nguồn/kênh chiến dịch. Theo dõi số phiên vào landing page, tỷ lệ hoàn thành Quiz (`quiz_complete` / `quiz_start`), tỷ lệ hoàn tất đơn demo (`demo_order_complete` / `begin_checkout`) và số lượt `official_store_click`. Đếm theo người dùng hoặc phiên nhất quán khi dựng phễu. Lượt mua demo và lượt bấm gian hàng không dùng để tính doanh thu thật.
# aa
