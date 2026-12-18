# Checklist Nghiệm Thu Spec (`Draft` ➔ `Reviewed`) — Dành Cho QA Reviewer (`v2.4`)

> Dùng khi QA Reviewer kiểm tra file Spec `v2.4` (hoặc tương thích ngược `v2.1`–`v2.3`) cùng Technical & DOM Companion `_dom/<slug>-dom.md` trước khi chuyển trạng thái `Draft` ➔ `Reviewed` (và QA Lead duyệt `Approved-Baseline`).

---

## 1. Quy Trình Verify Mù Phân Tầng (Stratified Blind Verification — Bắt Buộc)
1. **Độc lập Review & Đối chiếu PR:**
   - **QA Reviewer bắt buộc là người độc lập** với người chạy agent / người khảo sát Spec.
   - Đọc khối **`Coverage & Run Summary`** trên mô tả PR để nắm Survey Context lúc khảo sát, dữ liệu đã tạo/khôi phục và tỷ lệ runtime vs `[DOM-only]`.
2. **Chạy Linter tự động trước khi đọc sâu:**
   ```bash
   node scripts/lint-specs.mjs <path-to-spec> --strict
   ```
   Bắt buộc đạt **0 Error, 0 Warning** *(tự động kiểm tra chéo cả `-spec.md` và `_dom/<slug>-dom.md`)*.
3. **Kiểm chứng mù lấy mẫu phân tầng trực tiếp trên trình duyệt:**
   - Mở URL tham chiếu ở `§1` trên đúng môi trường Staging & Role ghi ở `§0`/`§1`.
   - **Ngưỡng lấy mẫu:** Kiểm tra **100% thành phần rủi ro cao** (validation phức tạp, tính toán, phân quyền, nút submit/xóa, conditional field) + chọn ngẫu nhiên phần còn lại đạt **≥ 20% và tối thiểu ≥ 3 hạng mục**:
     - Label UI gốc, options, trường chỉ đọc (`§4.2`) và text `MSG-xx` nguyên văn khớp **100%** (đặc biệt Kanji/Katakana tiếng Nhật).
     - `Bắt buộc = Y` khớp hành vi chặn thực tế; `Nguồn (Client/Server)` ở `§6` khớp tab Network.

---

## 2. Checklist Rà Soát Nghiệp Vụ & Tính Dễ Dùng (`v2.4` Tester-First Lean)
- [ ] **Đọc hiểu trong 3–5 phút & Dual Size Budget (`1 Spec + 1 DOM`):** File Business Spec gọn mà đủ ý (`≤ 280 dòng` & `≤ 38 KB`, `≤ 28 nhóm FLD` ở `§4.1`, đã tính hệ số UTF-8 Việt–Nhật; không tách Feature Slice thừa trừ Mega-SPA); không Over-Grouping tạo ô bảng "bức tường chữ" (`> ~300` ký tự trừ danh sách option; không gom control khác bản chất như thống kê với tải file); Happy Path (`§3`) và `AC-xx` (`§7`) viết tự nhiên bằng tên UI gốc, không spam mã `FLD-xx` trong câu văn.
- [ ] **Sạch 100% khỏi kỹ thuật, không rơi nghiệp vụ sang `_dom/` & Kỷ luật ID:**
  - Không còn CSS selector, thuộc tính/ngưỡng pixel CSS (`> 24px`), micro-timing UI (`300ms`), tên hàm JS, raw HTTP endpoint (`§A`), `value` HTML nội bộ ở `§8`, cú pháp Hybrid DSL (`on:*`/`recover:*`/`trim:*`), thông số Automation (`httpCredentials`, `mode: 'serial'`, third-party noise), lỗi DOM ẩn (`duplicate id`, typo markup) hay nhật ký phiên khảo sát (`Survey Context`) trong Spec nghiệp vụ; không bỏ trống số thứ tự ID không giải thích.
  - Manual Tester đọc **chỉ Business Spec** nắm đủ nghiệp vụ (nội dung bên trong accordion/popover, ánh xạ query param `§1.3`, phạm vi tìm kiếm modal, định dạng file tải về & quy tắc quota), không phải mở `_dom/` để tìm quy tắc nghiệp vụ.
- [ ] **Chống lặp chéo (SSOT):** Không lặp danh sách nhãn options dài giữa `§1.3` và `§4.1`; không lặp tải file tại chỗ vào `§1.2`; không lặp State Preservation giữa `§1.3` và `§4.2`; không tạo `BR` tổng hợp giả gom rule đơn-field; không lặp `AS-xx` vào `§1` hay host Staging vào `§2`; không giữ `§C` nếu Decision Table ở `§5` đã phủ đủ; không để mục rỗng ghi `N/A`.
- [ ] **Đầy đủ nghiệp vụ cho Manual QA (`§1`–`§7`):**
  - `§1.1` phủ đủ Role/Sub-state; `§1.2` gọn 4 cột chỉ chứa điều hướng màn/link khác; `§1.3` tách mỗi query param 1 dòng riêng, giữ mã giá trị khớp thứ tự `FLD-xx` và quy tắc ghép chiều ngắn gọn (không nhét `mode=` redirect nội bộ).
  - `§2` nêu rõ tài khoản, dữ liệu cần chuẩn bị và cảnh báo thao tác không hoàn tác (tránh Tester làm hỏng data Staging).
  - `§4.1` nhóm control cùng hành động/bản chất, ghi tiếng Việt rõ ràng (cơ chế liên field chỉ dẫn `BR-xx`); không khẳng định *"không giới hạn độ dài"* chỉ vì thiếu HTML `maxlength`; `§4.2` đủ nhãn tiếng Nhật gốc của các trường chỉ đọc cần đối chiếu (bao gồm cấu trúc bên trong các accordion/popover hiển thị dữ liệu).
  - `§5` có **Decision Table mini** khi quy tắc phụ thuộc ≥ 2 biến; `§6` giữ nguyên 100% text UI gốc.
  - `§7` gọn (**6–12 `AC-xx`** cốt lõi), mỗi `AC-xx` tập trung **1 mục tiêu rõ ràng** (không nhồi nhiều kịch bản vào 1 dòng, không lặp bảng `§1.2`/micro-UI đóng modal) và **0 hành vi `OBS-Anomaly`** trong cột Kịch bản/`Then`.
- [ ] **Chuẩn `§8` (`1 OBS = 1 vấn đề`, Tester-facing & `Scoped Impact`) và `[DOM-only]`:**
  - `§8` chỉ chứa **Bug UI người dùng nhìn thấy (`OBS-Anomaly`/`OBS-Legacy`)** và **Giả định nghiệp vụ (`AS`)**, viết ngắn `Thực tế vs Kỳ vọng`, điền `Severity` & `Scoped Impact` (`ID` vs `ID (nhánh ...)`), gắn inline `[OBS-xx]` đúng vị trí phát sinh (không spam sang `FLD` UI vô tội), và `1 AS = 1 chủ đề` (không ghi generic `session timeout`/`double-submit`).
  - Mọi nhánh DOM/JS tĩnh chưa chạy runtime gắn `[DOM-only]` + `AS-xx` (hoặc `OBS-Anomaly` nếu dead handler).
- [ ] **Technical & DOM Companion (`_dom/<slug>-dom.md` cho Tier 1 / Automation):**
  - Đủ 4 mục: (1) `SCOPE-xx` (`LIST-ITEM`/Modal), (2) 100% atomic DOM Hooks (kể cả sub-controls đã nhóm ở Spec + 100% radio `id`/`value` + Read-Only `§4.2` + `ST`/`MSG`), (3) `API/Network & Mutation Repeatability` (`Read-Only`/`Reversible`/`Self-Seeded`/`Irreversible-Depleting`), (4) `Automation Testability, DOM Hygiene (TECH-xx) & Dev Bug Notes` ánh xạ 1-1 tới `OBS-xx`.
- [ ] **Tuân thủ môi trường, Data Preservation & Changelog:** Host Staging đúng site, không PII/credential, không tham chiếu PO; xác nhận không đẩy tổng bản ghi Staging xuống sát/dưới ngưỡng phân trang và đã khôi phục trạng thái đảo ngược được; khi duyệt thêm dòng `[review]` vào Changelog (`§0`, giữ nguyên `Spec version`) và đổi `Trạng thái` sang `Reviewed` ➔ `Approved-Baseline`.

---

## 3. Quy Ước Evidence & Đóng Vòng Lặp `§8` (`Resolution Loop`)
- **KHÔNG commit ảnh screenshot vào Git repo** — đính kèm ảnh chụp `OBS-Anomaly` trực tiếp vào PR review hoặc Jira ticket.
- **Triage `OBS-Anomaly` (3 nhánh — QA Lead + Dev):**
  1. *BUG sẽ sửa:* Log Jira vào `Mức độ / Ticket`, giữ `Auto: Blocked`; sửa & re-verify xong ➔ cập nhật Spec + `Resolved` (`[resolve]`) ➔ mở `Auto: Yes`.
  2. *Chủ ý nghiệp vụ cũ:* Đổi sang `OBS-Legacy` (`[dev-confirm]`/`[resolve]`) ➔ mở `Auto: Yes (Baseline)`.
  3. *`Won't Fix`:* Đổi `Trạng thái` sang `Won't Fix`, giữ `OBS-Anomaly` ➔ giữ `Auto: Blocked`.
- **Đóng vòng lặp `AS-xx`:** Khi Dev xác nhận ➔ thêm dòng `[dev-confirm]` (người & ngày) vào Changelog (`§0`), cập nhật Spec sang `Resolved` và nâng `Trạng thái` lên `Approved-Confirmed`.
