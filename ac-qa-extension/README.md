# Premium Helper (Chrome Extension — Manifest V3)

Tiện ích Chrome nội bộ hỗ trợ team QA tự động hóa **1-click** các luồng kiểm thử gói Premium trên môi trường Staging.

> **An toàn Production:** Extension khóa cứng domain ở tầng `manifest.json` và runtime guard — hỗ trợ `https://test-*.ac-illust.com/*` và `https://test-*.photo-ac.com/*`, chặn hoàn toàn mọi domain Production (`www.ac-illust.com`, `www.photo-ac.com`...).

---

## 1. Cài đặt nhanh (30 giây — Không cần build)

1. Mở Chrome và truy cập: `chrome://extensions`
2. Bật công tắc **Developer mode** (Chế độ dành cho nhà phát triển) ở góc trên bên phải.
3. Bấm **Load unpacked** (Tải tiện ích đã giải nén) ➔ chọn thư mục `ac-qa-extension/` trong repository này.
4. Ghim (Pin) biểu tượng **Premium Helper** lên thanh công cụ Chrome.

---

## 2. Cách sử dụng

1. Mở trang Staging và **tự đăng nhập** tài khoản bạn muốn test.
2. Bấm biểu tượng **Premium Helper** trên thanh công cụ Chrome.
3. Chọn luồng cần chạy:
   - **Đăng ký Premium (All-Sites):**
     - **Kênh `Thông thường`:**
       - Chọn **Chu kỳ gói:** `1 tháng` / `1 năm` / `2 năm` / `3 năm`.
       - Chọn **Phương thức:** `Credit Card` / `Paid` *(Amazon Pay hiện đang tạm ngưng)*.
       - *Lưu ý:* Nếu chọn `1 tháng` + `Paid`, Extension sẽ báo cảnh báo để bạn tự chọn lại (không tự chuyển và không tự chạy).
     - **Kênh `First Download (-50%)`:**
       - Yêu cầu tài khoản Free User **chưa từng tải tác phẩm nào** (`初ダウンロード`).
       - Extension tự chuyển tới đúng tác phẩm ACworks (**Illust-AC**: `/main/detail.php?id=22663105`; **Photo-AC**: `/main/detail/1651238`), chờ đếm ngược `#timerModal`, tải bản miễn phí, bấm vào ưu đãi `#firstDownloadedModal` (`50% OFF`) sang trang `campaign` với `f_dl_coupon=...` (chỉ áp dụng gói **1 năm** `0000002`, hỗ trợ `Credit Card` và `Paid`).
     - Với **Credit Card**: Extension tự điền thẻ test Staging, submit mở modal reCAPTCHA và **tạm dừng** để bạn tick tay reCAPTCHA; ngay khi trang chuyển sang `confirm.php`, Extension **tự động chạy tiếp**, điền khảo sát, bấm xác nhận bước cuối và **tự chuyển về trang Profile**.
     - Với **Paid**: Chạy **tự động 100%** từ `campaign.php` ➔ `directdebit_confirm.php` ➔ `directdebit_complete.php` ➔ **tự chuyển về trang Profile**.
   - **Đăng ký Premium 1-Site (`イラストAC限定` hoặc `写真AC限定`):**
     - Tự động đăng ký gói tháng (nếu đang là `無料会員`) và chuyển sang gói 1-Site tương ứng, bấm xác nhận bước cuối rồi **tự chuyển về trang Profile**.
   - **Hủy Premium hoàn toàn (`解約`):** Tự vào trang hồ sơ ➔ `leave.php`, vượt qua các bước ưu đãi, điền đủ khảo sát, bấm xác nhận hủy và **tự chuyển về trang Profile**.
   - **Tạm nghỉ (`休会`):** Chọn `1–6 tháng` và bấm **Tạm nghỉ (休会)**; sau khi hoàn tất cũng **tự chuyển về trang Profile**.
4. Bấm nút **Dừng** trên Popup hoặc **Dừng ngay** trên thanh HUD nổi ở góc dưới bên phải màn hình bất kỳ lúc nào để hủy ngang luồng đang chạy.

---

## 3. Tùy chỉnh dữ liệu test (Tab "Data Test")

Extension đã cấu hình sẵn bộ dữ liệu test Staging mặc định (thẻ GMO Sandbox + thông tin công ty Paid mẫu `AC / Test Data / 5500001 / 大阪府 / 大阪市西区 / 土佐堀 / 12-1212-1212`) để **cài xong là chạy được ngay**.

Khi cần test với thẻ khác (vd: thẻ báo lỗi, thẻ hết hạn) hoặc thông tin công ty Paid khác:
1. Mở tab **Data Test** trong Popup.
2. Chỉnh sửa giá trị mong muốn ➔ bấm **Lưu cấu hình**.
3. Bấm **Khôi phục mặc định** để quay về bộ dữ liệu Staging ban đầu.
