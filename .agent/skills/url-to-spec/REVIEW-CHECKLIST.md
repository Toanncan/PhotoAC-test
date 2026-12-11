# Checklist Nghiệm Thu Spec (`Draft` ➔ `Reviewed`) — Dành Cho QA Reviewer

> Dùng khi QA Reviewer kiểm tra file Spec `v2.1` / `v2.2` do AI Agent hoặc QA khảo sát xuất ra trước khi chuyển trạng thái từ `Draft` sang `Reviewed` (và QA Lead duyệt `Approved-Baseline`).

---

## 1. Quy Trình Verify Mù Phân Tầng (Stratified Blind Verification — Bắt Buộc)
1. **Độc lập Review & Đối chiếu PR:**
   - **QA Reviewer bắt buộc phải là người độc lập** với người chạy agent / người khảo sát Spec.
   - Đọc khối **`Coverage Summary`** được dán trên mô tả PR để nắm rõ những `FLD`/`MSG` nào agent đã tương tác và thành phần nào bị bỏ qua kèm lý do.
2. **Chạy Linter tự động trước khi đọc sâu:**
   ```bash
   node scripts/lint-specs.mjs <path-to-spec> --strict
   ```
   Bắt buộc đạt **0 Error** (và xử lý hết các Warning hợp lệ) trước khi tiếp tục review nghiệp vụ.
3. **Kiểm chứng mù lấy mẫu phân tầng trực tiếp trên trình duyệt:**
   - Mở URL tham chiếu ở `§1` trên đúng môi trường & Role ghi ở `§0`/`§1`.
   - **Ngưỡng lấy mẫu bắt buộc:** Kiểm tra **100% các field/MSG rủi ro cao** (validation phức tạp, tính toán, phân quyền, nút submit/xóa, conditional field) + chọn ngẫu nhiên phần còn lại sao cho đạt **≥ 20% và tối thiểu ≥ 3 field** *(hoặc kiểm tra **100%** nếu Spec có `≤ 10` field)*:
     - Label UI gốc, placeholder, options và text thông báo nguyên văn khớp **100%** (đặc biệt ký tự Kanji/Katakana tiếng Nhật).
     - `Bắt buộc = Y` khớp hành vi chặn thực tế (không tin mù dấu `*`).
     - Cột `Nguồn (Client/Server)` ở `§6` khớp quan sát tab Network.
   - Rà nhanh toàn bộ vùng UI và đối chiếu với `Coverage Summary` trên PR xem có **field/nút/link lõi nào bị bỏ sót** không.

---

## 2. Checklist Rà Soát Nghiệp Vụ
- [ ] **Phạm vi, Ranh giới Route & Thông tin `§0`/`§1`:** Đủ 14 dòng `§0`, đúng môi trường/host/viewport; **đúng `1 URL Route = 1 Screen Spec`** (không nhồi nhiều URL khác route vào 1 file); `§1` có đủ `Page Title / H1 & Header State` và `Survey Context` (Feature flags/Campaign/Data shape lúc khảo sát); `Ngoài phạm vi` và `Chưa khảo sát được` rõ ràng; không lẫn PII/credential người dùng thật (thông tin pháp nhân công khai cố định trên giao diện/hóa đơn được phép giữ nguyên).
- [ ] **Phân quyền `§1.1`, Liên kết `§1.2` & Query/Mode `§1.3`:** Đủ mọi Role (và Sub-state nếu hành vi khác biệt); Role chưa kiểm chứng ghi rõ `(AS-xx)`; mọi màn đích có đủ `Cách mở`, `Data truyền`, `Back/Cancel`; nếu có Query Params hoặc Multi-Mode trên 1 URL phải có `§1.3` ghi kết quả **đã probe thực tế** (chưa thử ghi `AS-xx`, cấm viết mơ hồ `hoặc ...`).
- [ ] **An toàn dữ liệu & Testability `§2`:** Ghi đủ tài khoản, trạng thái dữ liệu, danh sách tài sản/file test cần chuẩn bị, dữ liệu cần dọn, tác dụng phụ (email/webhook), Legacy Data (nếu có) và dòng **`Testability & Blockers`** (AdBlocker, Mock API, CAPTCHA, Native Dialog, Iframe, `serial`).
- [ ] **Chống Spec Drift (SSOT) & Element Accounting:** Đối chiếu `Coverage Summary` trên PR xác nhận đã thực hiện **Element Accounting** (không bỏ sót control ở nửa dưới trang); `§3` chỉ tóm tắt 2–4 bước; validation/boundary cấp field nằm ở `§4.1` và `§6`, không viết lặp lại vào `§7` (`AC`); `§E` không lặp bảng chuyển tiếp trạng thái của `§C`.
- [ ] **Độ chính xác `§4.1`/`§4.2`, Timing/Order, Option Lists & `§C`:** Label gốc giữ nguyên 100% trong backtick (có thể kèm nghĩa tiếng Việt ngắn trong ngoặc nghiêng); Hybrid DSL ghi đủ `on:*`/`recover:*` (chỉ khẳng định sau khi probe thật); option list `> 10` mục được liệt kê đủ 100% `Label (value)` (cấm cắt `...`); form có ≥ 2 lớp kiểm tra có `BR-xx` về Validation Order & Error Presentation ở `§5`; màn ≥ 12 `FLD` có **UI Region Map** và tách `4.1.x` kèm mô tả vị trí; `FLD-xx` liên tục toàn file; đủ `Hành vi danh sách` (nếu có Table/List); Phụ lục `C` cột 4 mô tả đúng **hành động cho phép tại trạng thái đích**.
- [ ] **Phân loại đúng 3 nhãn `§8` & Nhãn `[DOM-only]` (Chống khóa bug & Dead JS Code):**
  - Hành vi cũ ổn định lâu năm ➔ `OBS-Legacy` (được giữ làm Baseline).
  - Nghi bug / HTTP 5xx / UI lệch Server Code / dấu `*` lệch chặn thực tế / dead JS handler không chạy trên UI ➔ `OBS-Anomaly` (gắn `[OBS-xx]` inline).
  - Logic ẩn không quan sát được qua UI ➔ `AS`.
  - Nhánh/message chỉ đọc được từ DOM ẩn hoặc JS tĩnh chưa kích hoạt runtime ➔ bắt buộc gắn **`[DOM-only]`** + `AS-xx` (để `spec-to-testcase` khóa `Auto: Blocked`, không biến thành `Auto: Yes`).
- [ ] **Không block oan Automation:** Kiểm tra cột `Ảnh hưởng tới` ở `§8` và `Ref` ở `§7` — đảm bảo `AS-xx` không trỏ nhầm vào `AC-xx` đã kiểm chứng độc lập (VD: `AS` về email hoặc Role khác không được dính vào `AC` Happy Path UI chính).
- [ ] **Chống Hallucination & Hedging:** Không có từ khóa đoán mò (`hoặc`, `có thể`, `TBD`, `v.v.`, `...` cắt options); không có rule backend, giới hạn ký tự hay hành vi phân quyền nào được khẳng định mà không có bằng chứng quan sát UI hoặc nguồn White-box (`§B.2`).
- [ ] **Đủ cho Manual QA & Automation QA:** `§1.1` đủ các Role & Sub-state áp dụng; mọi modal/banner có đủ trigger, 4 cơ chế đóng (`×`/Cancel/backdrop/`ESC`), giữ/reset form & cơ chế nhớ trạng thái; `§4.3` ánh xạ 1-1 giá trị cụ thể tới `MSG`/`ST` cho mọi FLD có ràng buộc; `§A` đủ 5 cột có tác động dữ liệu; **`§B.1` đủ 5 cột** (Semantic Locator ưu tiên + CSS fallback + Interaction Trap + Wait Signal) phủ interactive `FLD`, `ST` và `MSG` container; có `§D`/`§E`/`§F` khi áp dụng.
- [ ] **Tuân thủ môi trường & dữ liệu:** Host `§0` là Staging đúng site; thao tác Download chỉ trên tác phẩm của tác giả chỉ định trong `project_profile.md §8.1`; thao tác tạo/sửa/xóa chỉ trên tài khoản test theo phạm vi `project_profile.md §8.2`; không có credential/PII; không có tham chiếu PO.
- [ ] **Mục Core rỗng đúng chuẩn:** Nếu `§5`/`§6`/`§8` thực sự trống, ghi đúng `Không có (đã rà soát)` — không dùng `N/A`.
- [ ] **Cập nhật Changelog đúng quy tắc:** Khi duyệt xong, thêm dòng `[review]` vào bảng Changelog ở `§0`, **giữ nguyên `Spec version`**, điền `Review (Người, ngày)` và đổi `Trạng thái` thành `Reviewed` (sau đó QA Lead chốt `Approved-Baseline`).

---

## 3. Quy Ước Evidence (Ảnh Chụp Màn Hình)
- **KHÔNG commit ảnh screenshot vào Git repo** (tránh phình dung lượng kho mã nguồn).
- Khi phát hiện **`OBS-Anomaly`** (nghi bug, sai layout, lỗi console/HTTP), chụp ảnh màn hình đính kèm trực tiếp vào **PR review** hoặc **Jira ticket** để Dev đối chiếu. Spec không cần ảnh UI — thành viên tự truy cập Staging để xem.

---

## 4. Chỉ Số & Ngưỡng Nghiệm Thu Khi Chạy Pilot
Trong giai đoạn Pilot, QA Reviewer ghi nhận 4 chỉ số thực tế vào PR comment để đánh giá trước khi nhân rộng toàn team:
1. **Tỷ lệ `FLD`/`MSG` chính xác (%):** Ngưỡng đạt **`≥ 95%`**.
2. **Số lượng field lõi bị bỏ sót:** Ngưỡng đạt **`0`** field lõi bị bỏ sót.
3. **Số lượng rule nghiệp vụ bị suy diễn (hallucination):** Ngưỡng đạt **`0`** rule bịa đặt.
4. **Tổng thời gian review Spec:** Ghi nhận thực tế để so sánh với tự viết tay từ đầu (kỳ vọng rút ngắn rõ rệt).
