# Checklist Nghiệm Thu Spec (`Draft` ➔ `Reviewed`) — Dành Cho QA Reviewer (`v1.0`)

> Dùng khi QA Reviewer kiểm tra file Spec `v1.0` cùng Technical & DOM Companion `_dom/<slug>-dom.md` trước khi chuyển trạng thái `Draft` ➔ `Reviewed` (và QA Lead duyệt `Approved-Baseline`).

---

## 1. Quy Trình Verify Mù Phân Tầng (Stratified Blind Verification — Bắt Buộc)
1. **Độc lập Review & Đối chiếu PR:**
   - **QA Reviewer bắt buộc là người độc lập** với người chạy agent / người khảo sát Spec.
   - Đọc khối **`Coverage & Run Summary`** trên mô tả PR để nắm Survey Context lúc khảo sát, dữ liệu đã tạo/khôi phục và tỷ lệ runtime vs `[DOM-only]`.
2. **Chạy Linter tự động trước khi đọc sâu *(nếu dự án có `scripts/lint-specs.mjs`; ngược lại rà soát thủ công trực tiếp Mục 2)*:**
   ```bash
   node scripts/lint-specs.mjs <path-to-spec> --strict
   ```
   Bắt buộc đạt **0 Error, 0 Warning** *(tự động kiểm tra chéo cả `-spec.md` và `_dom/<slug>-dom.md`)*.
3. **Kiểm chứng mù lấy mẫu phân tầng trực tiếp trên trình duyệt:**
   - Mở URL tham chiếu ở `§1` trên đúng môi trường Staging & Role ghi ở `§0`/`§1` *(với `Feature Slice`, lấy URL tham chiếu từ `Hub Spec cha` liên kết ở `§1`)*.
   - **Ngưỡng lấy mẫu:** Kiểm tra **100% thành phần rủi ro cao** (validation phức tạp, tính toán, phân quyền, nút submit/xóa, conditional field) + chọn ngẫu nhiên phần còn lại đạt **≥ 20% và tối thiểu ≥ 3 hạng mục**:
     - Label UI gốc, options, trường chỉ đọc (`§4.2`) và text `MSG-xx` nguyên văn khớp **100%** (đặc biệt Kanji/Katakana tiếng Nhật).
     - `Bắt buộc = Y` khớp hành vi chặn thực tế; `Nguồn (Client/Server)` ở `§6` khớp tab Network.

---

## 2. Checklist Rà Soát Nghiệp Vụ & Tính Dễ Dùng (`v1.0` — đối chiếu SSOT tại [vocabulary.md](./references/vocabulary.md))
- [ ] **Đọc hiểu trong 3–5 phút & Dual Size Budget (`1 Spec + 1 DOM`):** Đạt `≤ 280 dòng`, `≤ 38 KB`, `≤ 28 nhóm FLD` ở `§4.1` (chỉ tách Slice với Mega-SPA); 0 ô "bức tường chữ" (`> ~300` ký tự trừ danh sách option bắt buộc) và không Over-Grouping gộp control khác bản chất (như thống kê chỉ đọc chung với tải file); `§3` và `§7` viết tự nhiên bằng tên UI gốc, không spam `FLD-xx` trong câu văn.
- [ ] **Sạch 100% tầng nghiệp vụ & Không rơi thông tin sang `_dom/`:** 0 chi tiết kỹ thuật trong Spec chính theo luật `Clean Business Layer` (`vocabulary.md §3`); 0 lỗ hổng số thứ tự ID không giải thích; mọi quy tắc ảnh hưởng tới Manual QA (nội dung accordion/popover, ánh xạ query param `§1.3`, phạm vi tìm kiếm, tên file tải & quota) nằm đầy đủ trong Business Spec.
- [ ] **Chống lặp chéo (SSOT `vocabulary.md §3`):** Không lặp danh sách nhãn option dài giữa `§1.3` và `§4.1`, không lặp tải file tại chỗ vào `§1.2`, không lặp State Preservation giữa `§1.3` và `§4.2`, không tạo `BR` tổng hợp giả gom rule đơn-field, không giữ `§A` khi Decision Table `§5` đã phủ đủ, không ghi `N/A`.
- [ ] **Đầy đủ nghiệp vụ (`§1`–`§7`):**
  - `§1.1` đủ Role/Sub-state; `§1.2` gọn 4 cột chỉ chứa điều hướng màn/link; `§1.3` tách mỗi param 1 dòng riêng kèm quy tắc ghép chiều tường minh (không nhét redirect nội bộ).
  - `§2` nêu rõ tài khoản, dữ liệu cần chuẩn bị và cảnh báo thao tác không hoàn tác.
  - `§4.1` nhóm control cùng bản chất, ghi đủ 100% tên UI gốc (không viết tắt làm mất chuỗi CJK), không khẳng định thiếu giới hạn ký tự server nếu chưa thử; `§4.2` đủ nhãn gốc các trường chỉ đọc cần đối chiếu.
  - `§5` có **Decision Table mini** khi phụ thuộc ≥ 2 biến và **kín 100% các giá trị trạng thái có mặt trong bộ lọc `§4.1`** (trạng thái chưa có data trên Staging ghi rõ `AS-xx`); `§6` giữ 100% text UI gốc.
  - `§7` gọn (**6–12 `AC-xx`**, màn Tier 1 nhiều modal/luồng tối đa **~15 `AC-xx`**), đơn mục tiêu, sắp theo mạch màn hình và **0 hành vi `OBS-Anomaly`** trong Kịch bản/`Then`/`Ref`.
- [ ] **Chuẩn `§8` & `[DOM-only]`:** Có 1 dòng chú thích ký hiệu (`OBS-Anomaly`/`OBS-Legacy`/`AS`/`[DOM-only]`) ngay đầu `§8`; chỉ chứa Bug UI & Giả định nghiệp vụ (`1 OBS = 1 vấn đề`, `Thực tế vs Kỳ vọng`, `Severity`, `Scoped Impact`, `[OBS-xx]` đúng vị trí phát sinh; `1 AS = 1 chủ đề`, không ghi generic `session timeout`/`double-submit`); nhánh tĩnh chưa chạy gắn `[DOM-only]` + `AS-xx`/`OBS-Anomaly`.
- [ ] **Technical & DOM Companion (`_dom/<slug>-dom.md` cho Tier 1 / Automation):** Đủ 4 mục theo `templates/dom-companion.md` (`SCOPE-xx`, 100% atomic DOM Hooks + `§4.2` + `ST`/`MSG`, `API & Mutation Repeatability`, `Automation Testability / TECH-xx / Dev Root-Cause` ánh xạ 1-1 tới `OBS-xx`).
- [ ] **An toàn môi trường, Data Preservation & Changelog:** Host Staging đúng site, 0 PII/credential, 0 tham chiếu PO; giữ tổng bản ghi trên ngưỡng phân trang & khôi phục trạng thái đảo ngược được; khi duyệt thêm dòng `[review]` vào Changelog (`§0`, giữ nguyên `Spec version`) và chuyển `Draft` ➔ `Reviewed` ➔ `Approved-Baseline`.

---

## 3. Quy Ước Evidence & Đóng Vòng Lặp `§8` (`Resolution Loop`)
- **KHÔNG commit ảnh screenshot vào Git repo** — đính kèm ảnh chụp `OBS-Anomaly` trực tiếp vào PR review hoặc Jira ticket.
- **Triage `OBS-Anomaly` (3 nhánh — QA Lead + Dev):**
  1. *BUG sẽ sửa:* Log Jira vào `Mức độ / Ticket`, giữ `Auto: Blocked`; khi Dev sửa & QA re-verify xong ➔ cập nhật Spec + `Resolved`, tăng minor version với tag `[resolve]` (về `Draft` ➔ QA Reviewer `[review]` lại) ➔ mở `Auto: Yes`.
  2. *Chủ ý nghiệp vụ cũ (không đổi hành vi Spec):* Đổi loại sang `OBS-Legacy` và thêm dòng `[dev-confirm]` (người & ngày, giữ nguyên `Spec version`) ➔ mở `Auto: Yes (Baseline)`.
  3. *`Won't Fix`:* Đổi `Trạng thái` sang `Won't Fix`, giữ `OBS-Anomaly` ➔ giữ `Auto: Blocked`.
- **Đóng vòng lặp `AS-xx`:**
  - Nếu Dev xác nhận đúng như Spec đã mô tả (không thay đổi nội dung hành vi) ➔ chuyển `AS-xx` sang `Resolved`, thêm dòng `[dev-confirm]` (người & ngày) vào Changelog (`§0`, giữ nguyên `Spec version`) và chỉ nâng `Trạng thái` lên `Approved-Confirmed` khi mọi `AS-xx` trong `§8` đã rời trạng thái `Open`.
  - Nếu phải cập nhật/bổ sung hành vi thực tế khác giả định vào Spec ➔ tăng minor version (`1.0` ➔ `1.1`) với tag `[resolve]`/`[content]` (đưa về `Draft`), để QA Reviewer `[review]` lại (`Reviewed`), sau đó thêm dòng `[dev-confirm]` (người & ngày Dev xác nhận, giữ nguyên `1.1`) để chốt `Approved-Confirmed`.
