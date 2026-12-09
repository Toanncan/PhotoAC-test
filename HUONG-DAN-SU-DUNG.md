# 📖 Hướng Dẫn Sử Dụng Test Automation Dành Cho Team

Dành cho Manual QA, PM, BA và các thành viên trong nhóm muốn chạy test automation cho **Photo-AC** và **Illust-AC** mà **không cần biết lập trình hay gõ lệnh**.

---

## 🚀 3 Bước Đơn Giản Để Sử Dụng

### 1️⃣ Bước 1: Chuẩn bị lần đầu tiên (Chỉ làm 1 lần duy nhất)
Sau khi tải thư mục hoặc giải nén mã nguồn về máy:
- **Trên Windows:** Click đúp vào file `Setup-Lan-Dau.bat`.
- **Trên Mac (iMac/MacBook):** Click đúp vào file `Setup-Lan-Dau.command`.
> *Script sẽ tự động cài đặt thư viện, trình duyệt kiểm thử (Chromium & Firefox) và kiểm tra Java cho Allure Report.*

---

### 2️⃣ Bước 2: Chạy Test hàng ngày
Bất cứ khi nào bạn muốn kiểm thử:
- **Trên Windows:** Click đúp vào file `Run-Test-App.bat`.
- **Trên Mac:** Click đúp vào file `Run-Test-App.command`.

Trình duyệt sẽ tự động mở trang **Test Portal** (`http://localhost:4000`):
1. **Chọn Dự Án:** Chọn **Photo-AC** hoặc **AC-Illust**.
2. *(Tùy chọn)* **Môi Trường & Acc:** Nếu muốn chạy trên URL staging khác hoặc đổi tài khoản test mà không sửa file `.env`, bấm nút **Môi Trường & Acc** ở góc phải bảng cấu hình để nhập trực tiếp.
3. **Chọn Thư mục / File kiểm thử:** Chọn toàn bộ hoặc tích chọn từng file spec cần chạy theo vai trò (`Guest`, `Free User`, `Premium User`, `Creator`).
4. **Chọn Trình duyệt & Vai trò:** Chọn **Chromium** và/hoặc **Firefox** cho các vai trò tương ứng.
5. **Chọn Chế độ chạy:**
   - `Mở Trình Duyệt`: Để xem trình duyệt tự động thao tác trực quan trên màn hình.
   - `Chạy Ngầm`: Để test chạy ẩn bên dưới, không làm phiền công việc khác.
6. **Bấm chạy Test:**
   - Theo dõi tiến trình trực tiếp: Test nào Pass (xanh), Test nào Fail (đỏ) kèm log realtime.
   - Khi chạy xong, hệ thống sẽ **tự động tạo Báo cáo Allure** chi tiết cho bạn!

---

### 3️⃣ Bước 3: Cập nhật khi có Testcase mới
Khi Automation Engineer thông báo có kịch bản test mới được thêm vào:
- **Trên Windows:** Click đúp vào file `Update-Tests.bat`.
- **Trên Mac:** Click đúp vào file `Update-Tests.command`.
> *Hệ thống sẽ tự động đồng bộ mã nguồn mới nhất về máy bạn và kiểm tra thư viện mới.*

---

## ❓ Câu Hỏi Thường Gặp (FAQ)

- **Q: Tôi có cần cài VS Code hay mở terminal không?**
  👉 *Không. Bạn chỉ cần thao tác bằng chuột trên giao diện web.*
- **Q: Báo cáo Allure có xem lại được không?**
  👉 *Có. Ngay góc trên bên phải màn hình có nút **"Allure Report"** để bạn mở lại bất cứ lúc nào.*
- **Q: Nếu test bị treo hoặc muốn dừng giữa chừng?**
  👉 *Bấm vào nút dừng màu đỏ trên màn hình Test Portal để dừng ngay tiến trình đang chạy.*
