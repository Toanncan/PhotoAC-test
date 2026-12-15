---
name: spec-to-testcase
description: Chuyển Functional Spec (docs/specs/, hỗ trợ Spec cũ, v2, v2.1–v2.4 kể cả Feature Slice) hoặc Requirements/Jira thành file Test Case bảng 9 cột chuẩn Markdown (docs/testcases/) theo chế độ Quick (mặc định) hoặc Interactive RBT (Q&A + Risk).
---

# MỤC TIÊU
Chuyển đổi tài liệu đặc tả chức năng (`docs/specs/*.md`) hoặc tài liệu Requirements (kể cả kết quả từ `/requirements-analyzer`) thành bộ Test Case tinh gọn, đầy đủ, không dư thừa theo đúng cấu trúc **bảng 9 cột** chuẩn, đảm bảo truy vết 100% với Spec (`AC`, `BR`, `FLD`, `MSG`/`ERR`, `Phụ lục C–F`: `DL`/`OP`/`OUT`/`CALC`), đồng bộ đa vai trò (Cross-Role Parity), không khóa bug vào bộ hồi quy tự động và sẵn sàng chuyển đổi sang Playwright Automation (`/testcase-to-automation`).

---

# CHỌN CHẾ ĐỘ THỰC THI (TỰ ĐỘNG ĐIỀU PHỐI)

| Chế độ | Khi nào áp dụng | Cách chạy |
|---|---|---|
| **Chế độ 1: Quick (Mặc định)** | Đã có Functional Spec (`docs/specs/*-spec.md`) hoặc Requirements rõ ràng | Chạy **1 lượt duy nhất**, không dừng giữa chừng, xuất thẳng file Test Case chuẩn 9 cột theo Mục 1–3 bên dưới |
| **Chế độ 2: Interactive RBT** | Yêu cầu thô/mơ hồ nhiều điểm chưa chốt, phạm vi lớn (> 3 modules), logic chồng chéo, hoặc user yêu cầu *"chạy kỹ / chế độ RBT"* | Chạy tuần tự có **2 Checkpoint dừng chờ user**: **(1)** Q&A làm rõ điểm mơ hồ (`Q1`, `Q2`...; điểm chưa chốt đưa vào `[CL-xx]`) ➔ **(2)** Phân rã Module, đánh giá Risk (`Cao` / `Trung bình` / `Thấp`) & review danh sách High-Level Scenarios ánh xạ `REQ-xx`/`AC-xx` ➔ sau khi user duyệt mới sinh Test Case chi tiết bảng 9 cột (ghi thêm `Risk: High/Medium/Low` vào cột `Note` mà **không đổi schema 9 cột**) |

> Nếu đang ở chế độ Quick nhưng phát hiện yêu cầu quá mơ hồ hoặc thiếu thông tin cốt lõi, chủ động đề xuất chuyển sang **Chế độ Interactive RBT** trước khi sinh test case.

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 1. Đọc, Nhận Diện Phiên Bản Spec & Chế Độ Update/Delta
- Đọc `.agent/rules/project_profile.md` (nếu có) để nắm đường dẫn `docs/specs/` & `docs/testcases/`, danh sách Site/Role, bộ dữ liệu baseline (`§3`) và lưu ý ngôn ngữ UI đặc thù.
- Đọc toàn bộ file Spec được chỉ định (nếu là Monorepo nhiều site, tách riêng theo từng Site vì UI/nghiệp vụ có thể khác nhau).

### 1.1. Nhận diện phiên bản Spec (Hỗ trợ cả 5 thế hệ: `Spec cũ`, `v2`, `v2.1 / v2.2`, `v2.3`, `v2.4`)
- Spec có `Template version` = **`v2.4`** trong Mục 0 ➔ đọc theo cột **`Spec v2.1–v2.4`** với thiết kế 2 tầng Tester-First Lean: Spec chính (`<slug>-spec.md`) dùng ngôn ngữ tự nhiên (không Hybrid DSL), `§4.1` nhóm control theo chức năng, `§6` 5 cột (`Loại (Nguồn)`), `§8` 6 cột (chỉ bug UI & giả định nghiệp vụ, dùng `Scoped Impact`), không có `§A`/`§3.1`/`§4.3` dư thừa; **đọc thêm `_dom/<slug>-dom.md` (Mục 3 & 4)** để lấy **`Mutation Repeatability`** (`Reversible`/`Self-Seeded`/`Irreversible-Depleting`), độ bền sau reload và blockers CI khi gán cờ `Auto:` (tuyệt đối không chép selector/HTTP vào Test Case).
- Spec có `Template version` = **`v2.3`** trong Mục 0 ➔ đọc theo cột **`Spec v2.1–v2.4`** với các tinh gọn `v2.3`: `§0` gọn 9 dòng (Dev confirm ở Changelog `[dev-confirm]`), `§1` có `Lưu ý tĩnh` & `§1.4 Feature Slices`, `§2`/`§A` có **`Mutation Repeatability`**, `§4.3` Optional cho biên/edge đặc biệt, `§7` là **Bảng AC Gọn 5 cột**, `§8` dùng **`Scoped Impact` (`ID (nhánh ...)`)**, không có `§E`, và phần kỹ thuật tách sang `_dom/<slug>-dom.md` (chỉ tham khảo, không chép selector vào TC).
- Spec có `Template version` = **`v2.1`** hoặc **`v2.2`** trong Mục 0 ➔ đọc theo cột **`Spec v2.1–v2.4`** (SSOT phân tầng, gồm cả `§E` nếu có).
- Spec có `Template version` = **`v2`** trong Mục 0 ➔ đọc theo cột **`Spec v2`** (`ERR-xx`, `OBS-xx` ở Phụ lục C).
- Spec **không có `Template version`** ➔ xử lý theo cột **`Spec cũ`**.

| Nội dung cần lấy | Spec cũ | Spec v2 | Spec v2.1–v2.4 |
|---|---|---|---|
| Mã tài liệu, Version, Trạng thái | — | Mục 0 | **Mục 0** (`Doc ID`, `Spec version`, `Trạng thái`, `Dev confirm` hoặc Changelog `[dev-confirm]`) ➔ ghi `Spec Source: {DOC_ID}@{Ver} ({Status})` |
| Overview, Tiêu đề/Header, Lưu ý nghiệp vụ & Role Matrix | Mục 1 | Mục 1 | **Mục 1** (`Tiêu đề / Header` / `Page Title`, `Lưu ý nghiệp vụ` / `Lưu ý tĩnh`, `§1.4 Feature Slices`) & **Mục `1.1`** (Access Matrix theo Role × Sub-state) |
| Màn hình liên kết | Mục 1 | Mục 1 | **Mục `1.2`** (Trigger, Màn đích, Cách mở, Data truyền, Back/Cancel) |
| URL Query Params, Modes & State Preservation | Mục 1 | Mục 1 | **Mục `1.3`** (Param/Mode, giá trị hợp lệ, mặc định, biên/sai, State Preservation) |
| Precondition, Test Assets, Testability, Repeatability, Cleanup | Rải Mục 1–2 | Mục 2 | **Mục 2** (tài khoản, dữ liệu cần chuẩn bị, cảnh báo mất dữ liệu); với **`v2.4`** đọc thêm **`Mutation Repeatability` & Automation Blockers ở `_dom/<slug>-dom.md` Mục 3–4** |
| User Flow, UI States & Hành vi trang | Mục 2 | Mục 3 (`ST-xx`) | **Mục 3** (`ST-xx`, cấp trang/modal, Reload/Back-Forward) & **Mục `3.1`** *(nếu có ở `v2.1`–`v2.3`)* |
| Validation / Boundary / Timing / Recovery cấp field | Mục 3 | Mục 4 (`FLD-xx`) | **Mục `4.1`** (`Quy tắc & Hành vi` tiếng Việt tự nhiên ở `v2.4` hoặc Hybrid DSL ở `v2.1`–`v2.3` — **SSOT cấp field**; giữ 100% text gốc trong backtick) |
| Dữ liệu hiển thị chỉ đọc & Bảng danh sách | Mục 3 | Mục 4 | **Mục `4.2`** (cột danh sách, metadata card, trường chỉ đọc đối chiếu trong modal) |
| Dữ liệu biên / Edge Case đặc biệt | — | — | Inline tại **`§4.1`** (trên `v2.4`) hoặc **Mục `4.3`** *(trên `v2.1`–`v2.3`)* |
| Business Rules, Decision Table, Validation Order & Error Presentation | Mục 4 | Mục 5 (`BR-xx`) | **Mục 5** (`BR-xx`, **Decision Table mini**, Validation Order, Error Presentation) |
| Text thông báo nguyên văn, Nguồn & Vị trí | Rải Mục 2–3 | **Mục 6 (`ERR-xx`)** | **Mục 6 (`MSG-xx`, 5 cột `Loại (Nguồn)` ở `v2.4` hoặc 7 cột ở `v2.1`–`v2.3`, nhãn `[DOM-only]` nếu có)** *(tương thích ngược đọc cả `ERR-xx`)* |
| Kịch bản nghiệp vụ cốt lõi cấp màn hình | Mục 6 | Mục 7 (`AC-xx`) | **Mục 7** (`AC-xx`: Bảng AC Gọn 5 cột ở `v2.3`/`v2.4` hoặc danh sách G/W/T ở `v2.1`/`v2.2`, kèm `Loại` & `Priority`) |
| Điểm mở & Bất thường (`Scoped Impact`) | Inline `[Assumption]` | Mục 8 (`AS`) + Phụ lục C (`OBS`) | **Mục `8` *(Flow Spec: Mục `5`)*** — 3 nhãn `OBS-Legacy` / `OBS-Anomaly` / `AS`, `Mức độ / Ticket`, **phạm vi `ID` (toàn phần) vs `ID (nhánh ...)` (cục bộ)**, nhãn `[DOM-only]` & `Trạng thái` |
| Phản hồi Mutation/AJAX/Download & Repeatability | Rải Mục 2–4 | — | **`_dom/<slug>-dom.md` Mục 3** *(trên `v2.4`)* hoặc **Phụ lục `A`** *(trên `v2.1`–`v2.3`)* — lấy bền vững sau reload, tác động dữ liệu & `Mutation Repeatability` |
| Vòng đời trạng thái dữ liệu | — | — | **Decision Table `§5`** và/hoặc **Phụ lục `C`** *(nếu có)* ➔ State Transition Testing |
| Ma trận Tải xuống / Output & Pricing *(và `§E` nếu là `v2.1`/`v2.2`)* | — | — | **Phụ lục `D` (`DL-xx`)**, **Phụ lục `F` (`OUT-xx`, `CALC-xx`)**, và **Phụ lục `E` (`OP-xx`)** *(nếu Spec là `v2.1`/`v2.2`)* |
| Ghi nhận kỹ thuật / DOM Hooks | Mục 5 | Mục 4 + Phụ lục B | **Technical & DOM Companion `_dom/<slug>-dom.md`** *(trên `v2.3`/`v2.4`)* hoặc **Phụ lục `B.1`/`B.2`** *(chỉ tham khảo widget/repeatability, KHÔNG chép selector hay HTTP payload vào TC)* |

- **Cảnh báo trạng thái Spec (`v2`–`v2.4`):**
  - Với `v2.1`–`v2.4`, bắt buộc ghi `- **Spec Source:** \`{DOC_ID}@{SpecVersion} ({Status})\`` ở Mục 1 file Test Case.
  - Nếu `Trạng thái` là `Draft` hoặc `Reviewed` (chưa đạt `Approved-Baseline`): vẫn sinh Test Case bình thường, nhưng **bắt buộc chèn cảnh báo** `> [!WARNING]` ngay dưới Mục 1 để QA biết Spec chưa được chốt Baseline.
- **Feature Slice (`v2.3`/`v2.4`, `<slug>--<slice>-spec.md`):** Xuất file Test Case riêng `<slug>--<slice>-testcases.md` (giữ gọn phạm vi, dễ chia song song nhiều Tester/Automation QA) và trỏ `Spec Source` về chính `Doc ID` của Slice.
- **Flow Spec (`v2`–`v2.4`):** Đọc `E2E-AC-xx` (Mục `4`), Open Issues ở Mục `5` và `Ref` dạng `{DOC_ID}#FLD-xx` (hoặc `<screen-spec-file>#FLD-xx`).
- **Mục Core rỗng (`v2.1`–`v2.4`):** Nếu `§5`, `§6`, hoặc `§8`/`§5` chứa dòng `Không có (đã rà soát)` ➔ bỏ qua bình thường, không tự bịa BR/MSG/CL.

### 1.2. Đường dẫn chuẩn & Quy tắc Chế độ Update/Delta (BẤT BIẾN TEST CASE ID)
- **Đường dẫn chuẩn duy nhất (Không tạo thư mục `e2e/`):**
  - Screen Test Case: `<docs-dir>/testcases/<ten-file-spec-bo-duoi-spec>-testcases.md`
  - Flow Test Case (chỉ khi có Flow Spec Mức 2 ≥ 3 màn hình): `<docs-dir>/testcases/<site>-<flowname>-e2e-testcases.md` ngay trong `docs/testcases/`.
- **Quy tắc Update / Delta (CRITICAL — khi file đích đã tồn tại):**
  1. **Bắt buộc đọc toàn bộ file hiện có trước khi ghi.**
  2. **TUYỆT ĐỐI KHÔNG đánh lại số thứ tự các `Test Case ID` cũ** (`TC-001`, `TC-002`...) khi Spec nâng version (`1.0` ➔ `1.1`) hay khi chạy lại delta để mở khóa `Auto: Blocked` — tránh làm lệch tham chiếu với code Playwright `.spec.ts` và lịch sử báo cáo test.
  3. **Thêm mới:** Đánh số nối tiếp vào cuối dãy ID của từng Role.
  4. **Cập nhật (kể cả khi `AS`/`OBS-Anomaly` chuyển sang `Resolved`):** Sửa nội dung tại chỗ đúng dòng `Test Case ID` đó, cập nhật cờ `Auto:` và bump `Spec Source` ở đầu file.
  5. **Loại bỏ case do Spec thay đổi / Deprecate:** **Không xóa trắng dòng làm hổng tham chiếu.** Giữ nguyên `Test Case ID`, thêm tiền tố `[Deprecated]` vào đầu `Title`, ghi `Deprecated (từ Spec v<x.y>, <lý do>)<br>Auto: Deprecated` ở cột `Note`, và **không tính vào tổng số `Auto: Yes`** ở bảng thống kê Mục 1.

### 1.3. Cross-Screen E2E & Cross-Role Parity
- **Kịch bản liên kết nhiều màn hình (Cross-Screen E2E — Screen-First):**
  - *Mức 1 (2 màn hình liên kết cùng module / bảng `1.2`):* Đọc bảng `1.2` (và Screen Spec liên quan nếu có) để bổ sung trực tiếp các Test Case **Navigation / Data Continuity / Back-Cancel** ngay vào bộ Test Case hiện có, không sinh thêm file mới.
  - *Mức 2 (≥ 3 màn hình / Flow Spec `*-e2e-spec.md`):* Sinh bộ Test Case E2E (`TC-E2E-[ROLE]-001...`) chỉ tập trung vào tính toàn vẹn dữ liệu, chuyển tiếp trạng thái, bỏ dở/quay lại sửa dữ liệu và phân quyền xuyên luồng — **tuyệt đối không lặp lại** các case validation đơn màn hình.
- **Giao thức Đồng bộ hóa Đa vai trò (Cross-Role Parity — Master Role + Delta):**
  1. Phân định 2 nhóm: *Common Flows* (dùng chung giữa các Role) và *Divergent Flows* (theo bảng `1.1` trong Spec & `project_profile.md §3`).
  2. Cố định 1 bộ dữ liệu chuẩn từ `.agent/rules/project_profile.md §3`.
  3. Nếu đã có bộ Test Case của Role gốc (Master Role), **bắt buộc đọc trước**; giữ nguyên **100%** `Test data`, thứ tự `Step` và điều kiện cốt lõi ở `Expected` cho *Common Flows* (chỉ đổi `Test Case ID`, `[Role]` ở `Title`, và `Precondition`).

---

## 2. Kỹ Thuật Thiết Kế Kiểm Thử & Ma Trận Cờ `Auto:` (Khóa Chặt Độ Phủ)

Phân rã đầy đủ từ **cả 4 tầng SSOT** của Spec `v2.1` / `v2.2` (cùng `1.1`, `1.2`, `1.3`, `3.1`, `4.3`, `6`, `8`, `A`, `C`, `D`, `E`, `F`) theo thứ tự từ luồng chính đến biên/ngoại lệ:

### 2.1. Ánh xạ kỹ thuật thiết kế Test theo từng Mục Spec
1. **Từ Mục `1`, `1.1` & `1.3` (Overview, Page Title/Header, Access Matrix & Query Params / Modes):**
   - *Direct URL Access & Phân quyền:* Truy cập trực tiếp URL bởi mọi Role và Sub-state có trong `1.1` (cả Role hợp lệ lẫn Role/Sub-state bị chặn); đối chiếu `Page Title / H1 & Header State` (`§1`) trong TC Initial State và sau các thao tác đổi quyền/trạng thái.
   - *Query Parameters & Multi-Mode (`1.3`):* Kiểm tra giá trị hợp lệ, rỗng, không tồn tại/biên/rác (Search/Filter/Pagination) và các điểm khác biệt UI/quyền giữa các chế độ trên cùng 1 URL (vd Create vs Edit).
2. **Từ Mục `1.2` (Màn hình liên kết):**
   - Với mỗi liên kết cùng hệ thống/module: kiểm tra Trigger (`FLD-xx`), Cách mở (`Cùng tab`/`Tab mới`/`Modal`/`Redirect`/`Download`), dữ liệu truyền sang màn đích, và hành vi `Back / Cancel` (bảo toàn hay reset dữ liệu).
3. **Từ Mục `2` (Preconditions, Test Assets, Testability, `Mutation Repeatability`, Cleanup & Legacy Data):**
   - Flow ghi dữ liệu thật ➔ ghi rõ `Môi trường Test/Staging`, tài sản/file cần chuẩn bị ở `Precondition`, và `Cleanup: ...` ở `Note`.
   - Đọc `Testability & Blockers` + **`Mutation Repeatability`** (`§2` / `§A`):
     - `Reversible` ➔ ghi rõ `Cleanup: Khôi phục trạng thái ban đầu` (`Auto: Yes`).
     - `Self-Seeded` ➔ ghi rõ `Precondition: Tạo mới bản ghi qa_...` + `Cleanup` (`Auto: Yes`, giữ nguyên tổng số bản ghi Staging trên ngưỡng phân trang).
     - **`Irreversible-Depleting`** (làm cạn vĩnh viễn dữ liệu không hoàn tác/tái tạo được qua UI, VD gửi đơn xóa bài quá hạn) ➔ mặc định gán **`Auto: Manual-Only (data-depleting — không tự seed/hoàn tác qua UI)`** *(ghi chú có thể mở `Auto: Yes` nếu team bổ sung DB seed hoặc mock API)*.
     - Case phụ thuộc CAPTCHA thật, Drag & Drop OS, IME OS hoặc email ngoài kiểm soát ➔ `Auto: Manual-Only (<lý do>)`.
   - Nếu có **Legacy / Grandfathered Data** ➔ sinh 1 TC kiểm tra xem/cập nhật bản ghi thế hệ cũ không crash.
   - Nếu có **tác dụng phụ** (email, thông báo, webhook) ➔ bổ sung kiểm tra vào `Expected` (hoặc TC riêng đối chiếu `OUT-xx` ở `§F.1`).
4. **Từ Mục `3` & `3.1` (User Flow, UI States & Hành vi cấp trang):**
   - *Happy Path:* Luồng thao tác chuẩn từ đầu đến cuối.
   - *Gom nhóm UI tĩnh (Chống phân mảnh):* **Gom toàn bộ kiểm tra Initial State + danh sách Options tĩnh vào 1 Test Case duy nhất** (chỉ tách TC riêng cho option có business rule đặc biệt hoặc hiển thị động).
   - *UI States, Confirmation & System-triggered Modals:* `Selected`, `Empty state`, `Loading`, `Error state`, `Confirmation` (kiểm tra bảo toàn dữ liệu khi Cancel/Close), `Success state`, `Feature Gate`, và các modal/banner tự kích hoạt (kèm kiểm tra điều kiện hiển thị & cơ chế nhớ trạng thái đóng).
   - *Resilience (Mục `3.1`):* Chỉ sinh TC cho các dòng có mặt trong `3.1` (`Reload (F5)`, `Browser Back/Forward`, `Double-click/Double-submit`, `Session hết hạn`). Nếu dòng ghi `Chưa kiểm chứng — xem AS-xx` ➔ gắn `Auto: Blocked ([CL-xx])`.
5. **Từ Mục `4.1` (Hybrid DSL), Mục `4.3` (Test Data & Boundary) & Mục `6` (`MSG-xx`/`ERR-xx`):**
   - **Dùng thẳng dữ liệu cụ thể từ `§4.3`** cho cột `Test data` và ánh xạ đúng `MSG`/`ST` kỳ vọng theo từng nhóm điều kiện (không tự bịa giá trị khác nếu `§4.3` đã nêu rõ).
   - **EP & BVA khóa chặt theo Hybrid DSL (`§4.1`):**
     - `required=Y`: 1 TC bỏ trống (kiểm tra đúng `MSG-xx` nguyên văn).
     - `len:min-max`: `min-1` (nếu `min > 1`), biên hợp lệ (`min` và `max` — gom 1 TC hợp lệ nếu không khác hành vi), và `max+1` (1 TC lỗi riêng).
     - `range:min-max` / `min-count:N` / `max-count:N`: `min-1`, biên hợp lệ (`min`/`max`), `max+1`, và 1 TC nhập chữ / số âm / thập phân (với trường số nguyên).
     - `fmt:*` (`email`, `url`, `date`, `pattern`) / `forbid-chars:*` / `fullwidth:*`: 1 giá trị hợp lệ đại diện + 1–2 giá trị sai định dạng/ký tự cấm/full-width điển hình (không sinh tràn lan).
     - `trim:Y`: 1 TC kiểm tra khoảng trắng đầu-cuối + toàn khoảng trắng (`"   "` và `"\u3000"` nếu CJK).
     - `ext` / `max-size`: 1 định dạng hợp lệ đại diện + 1 sai định dạng/header + 1 vượt dung lượng.
     - **Timing & Error Recovery (`on:*`, `block-input`, `clear-on-err`, `recover:*`):** Phản ánh chính xác thời điểm kích hoạt lỗi vào `Step`/`Expected` (vd `on:change` không cần bấm Submit; `clear-on-err:Y` kiểm tra input/file bị xóa; `recover:input` kiểm tra lỗi tự tắt khi sửa hợp lệ).
   - **Trường động:** Add/Remove row, xóa lẻ tag chip, đổi/gỡ file, conditional field, bộ đếm ký tự realtime.
   - **Dữ liệu đặc thù ngôn ngữ (có chọn lọc theo `project_profile.md §3` — KHÔNG nhồi máy móc):**
     - *IME `Enter`:* Chỉ cho ô bắt sự kiện `Enter` (Tag Editor, Search box) khi ứng dụng hỗ trợ CJK/IME.
     - *Duplicate:* Chỉ cho trường danh sách không cho trùng (như Tag).
     - *Emoji / HTML tag (`<script>`) / Số full-width:* Gom **1 TC đại diện** cho form lưu DB và render lại lên UI (hoặc trường số); không tách từng field.
6. **Từ Mục `4.2` (Cột dữ liệu & Hành vi danh sách):**
   - Gom kiểm tra đủ cột + Format hiển thị + Default sort vào TC List Initial State.
   - Tách TC cho các cột `Sort = Y`, Filter/Search, Pagination/Page size, và Empty State (0 dữ liệu & tìm không có kết quả).
7. **Từ Mục `5` (Business Rules & Validation Order):**
   - *Decision Table & Validation Priority:* Chỉ sinh các tổ hợp điều kiện thực sự khác nhánh kết quả (không tạo tích Descartes dư thừa); kiểm tra đúng **Thứ tự ưu tiên validate** (vd bỏ trống toàn form kiểm tra lớp 1 trước lớp 2), ẩn/hiện, bật/tắt, loại trừ lẫn nhau (`Mutual exclusion`), nút Reset/Clear, và ngoại lệ theo locale/khu vực (nếu có).
8. **Từ Phụ lục `C` (Data State Lifecycle — State Transition Testing):**
   - Mỗi cạnh chuyển trạng thái hợp lệ (`Từ trạng thái` ➔ `Sự kiện` ➔ `Sang trạng thái`): ít nhất **1 TC Positive** kiểm tra chuyển đúng trạng thái mới và tập `Hành động cho phép` tương ứng.
   - Mỗi trạng thái bị giới hạn hành động: ít nhất **1 TC Negative/Guard** kiểm tra hành động **không thuộc** `Hành động cho phép` bị ẩn/disable hoặc bị chặn.
9. **Từ Phụ lục `A`, `D`, `E`, `F` (nếu có trong Spec `v2.1` / `v2.2`):**
   - **Phụ lục `A` (`Event → System Response`):** Dùng cột `Phản hồi UI`, `Giữ sau reload?` và `Tác động dữ liệu / Quota / Email` để viết đầy đủ bước kiểm chứng bền vững sau reload, hậu điều kiện và ghi chú `Cleanup:` *(không chép raw HTTP endpoint/payload vào `Step`/`Expected`)*.
   - **Phụ lục `D` (`DL-xx` — Download & Quota Matrix):** Mỗi dòng `DL-xx` (Role × Định dạng/Hạn mức) tối thiểu **1 TC**; dòng gắn `AS-xx` / `OBS-Anomaly` xử lý cờ `Auto: Blocked` theo Mục `2.2`.
   - **Phụ lục `E` (`OP-xx` — Content / Item CRUD Matrix):** Mỗi dòng `OP-xx` (Upload/Edit/Delete) tối thiểu **1 TC Positive** + **1 TC Negative/Guard** theo ràng buộc/nhánh xử lý.
   - **Phụ lục `F` (`OUT-xx` / `CALC-xx` — Output & Calculation Spec):** Mỗi `OUT-xx` tối thiểu **1 TC** đối soát tên file/Subject, đủ vùng/cột dữ liệu và format/encoding; mỗi `CALC-xx` tối thiểu **1 TC** kiểm chứng công thức tính, thuế/chiết khấu và quy tắc làm tròn.
10. **Từ Mục `7` (`AC-xx`) & Kiểm Tra Độ Phủ Toàn Diện:**
    - Đảm bảo **100%** các mã/hạng mục sau (không `Deprecated`) đều được phủ bởi ít nhất 1 Test Case:
      1. Mọi `AC-xx` (Mục `7`) hoặc `E2E-AC-xx` (Flow Spec).
      2. Mọi `BR-xx` (Mục `5`) và mọi Role/Sub-state ở `§1.1` / Query Param & Mode ở `§1.3`.
      3. Mọi `MSG-xx` / `ERR-xx` (Mục `6`), mọi field có ràng buộc nghiệp vụ ở `§4.1` + `§4.3`, và mọi cột `Sort = Y` ở `§4.2`.
      4. Mọi cạnh chuyển trạng thái ở `§C` và mọi mã `DL-xx` (`§D`), `OP-xx` (`§E`), `OUT-xx`/`CALC-xx` (`§F`) nếu có.
    - **Phụ lục `B.1`, `B.2`:** Chỉ dùng tham khảo kỹ thuật/widget (Select2, Tag Editor, modal nhiều bước, iframe) để viết bước chính xác; **KHÔNG** sinh TC riêng cho Network/DevTools/API 4xx-5xx (trừ khi user yêu cầu riêng). Không còn bước nào chờ PO.

### 2.2. Ma Trận Quyết Định Cờ `Auto:` Theo 3 Nhãn Mục 8 (Chống Khóa Bug Legacy)

| Nguồn từ Mục 8 / Nhãn `[DOM-only]` / `Repeatability` (Spec `v2.1`–`v2.4`) | Trạng thái Mục 8 | Đưa vào `[CL-xx]`? | Giá trị cột `Note` (Cờ Automation) | Nguyên tắc xử lý |
|---|---|---|---|---|
| Hành vi rõ ràng, ổn định (đã verify runtime, `Read-Only`/`Reversible`/`Self-Seeded`) | — | Không | `Auto: Yes` | Sẵn sàng sang Playwright |
| Gắn `[OBS-xx]` loại **`OBS-Legacy`** | `Open` / `Confirmed` / `Resolved` | Không *(ghi chú tham chiếu)* | `Spec Ref: ..., OBS-xx (Baseline)`<br>`Auto: Yes` | **Không block.** Chấp nhận làm Regression Baseline hiện tại |
| Gắn `[OBS-xx]` loại **`OBS-Anomaly`** *(toàn phần ID, hoặc đúng nhánh con trong `ID (nhánh ...)`)* | `Open` / `Confirmed` | **Có** | `Auto: Blocked ([CL-xx], known-issue: OBS-xx)` | **Không khóa bug vào bộ hồi quy tự động.** Cột `Expected` luôn ghi **Kỳ vọng chuẩn** + `[Known Issue: OBS-xx — Hiện tại: ...]`. *(Với `ID (nhánh ...)`, Happy Path TC dùng chung `ID` ngoài nhánh lỗi vẫn giữ `Auto: Yes`!)* |
| Gắn `[OBS-xx]` loại **`OBS-Anomaly`** | **`Won't Fix`** | **Có** | `Auto: Blocked (known-issue: OBS-xx, Won't Fix)` *(hoặc `Manual-Only`)* | Giữ nguyên không viết assertion cho hành vi lỗi. Chỉ mở `Auto: Yes` nếu QA Lead đổi loại sang `OBS-Legacy` |
| Nhánh gắn **`[DOM-only]`** (chưa kích hoạt runtime) | `Open` / `Confirmed` | **Có** | `Auto: Blocked ([CL-xx], dom-only)` | **Cấm đặt `Auto: Yes`** — tránh biến dead JS code thành test case fail |
| Phụ thuộc **`AS-xx`** *(toàn phần ID, hoặc đúng nhánh con trong `ID (nhánh ...)`)* | `Open` / `Confirmed` | **Có** | `Auto: Blocked ([CL-xx])` | **Block cục bộ** đúng các TC phụ thuộc AS/nhánh này; TC độc lập khác vẫn `Auto: Yes` |
| Phụ thuộc **`AS-xx`** | **`Won't Fix`** | **Có** | `Auto: Blocked ([CL-xx], Won't Fix)` | Chưa xác nhận được expected ➔ không được tự bịa assertion |
| **`OBS-Anomaly`** hoặc **`AS-xx`** đã chốt & cập nhật Spec | **`Resolved`** | Không *(gỡ khỏi `[CL-xx]`)* | `Auto: Yes` | Mở khóa tại chỗ giữ nguyên `Test Case ID` khi chạy lại delta |
| Thao tác gắn **`Irreversible-Depleting`** (`§2`/`§A`) | — | Không | `Auto: Manual-Only (data-depleting)` | Tránh đốt cạn dữ liệu quá hạn/không hoàn tác trên CI (chỉ mở `Auto: Yes` nếu có DB seed/mock API) |
| Visual/layout, OS dialog, IME OS, CAPTCHA thật, email ngoài kiểm soát | — | Không | `Auto: Manual-Only (<lý do>)` | Không phù hợp tự động hóa |
| TC bị bỏ khi cập nhật Spec Delta | — | Không | `Deprecated (từ Spec v<x.y>, <lý do>)`<br>`Auto: Deprecated` | Giữ nguyên ID cũ, không tính vào tổng số `Auto: Yes` |

*(Với Spec `v2` cũ chưa phân tách `OBS-Legacy`/`OBS-Anomaly`: mọi `OBS-xx` chưa xác nhận mặc định xử lý như `OBS-Anomaly` ➔ `Auto: Blocked ([CL-xx])`.)*

## 3. Xuất File Test Case Markdown & Báo Cáo
- Kiểm tra chéo đảm bảo số liệu trong bảng thống kê Mục 1 khớp **100%** với tổng số dòng active trong bảng Test Case (tách rõ số lượng `Deprecated` nếu có).
- Nếu Spec là `v2.1`–`v2.4`, khuyến nghị chạy kiểm tra chéo `node scripts/lint-specs.mjs <path-to-spec> --with-tc` để xác nhận 0 lỗi cấu trúc, 100% độ phủ `AC`/`BR`/`MSG`/`DL`/`OP`/`OUT`/`CALC` và 0 trường hợp `Auto: Yes` trỏ nhầm vào `OBS-Anomaly`/`AS`/`[DOM-only]` đang `Open` *(với `Scoped Impact ID (nhánh ...)`, Happy Path TC hợp lệ sẽ không bị false-positive)*.
- Trong câu trả lời cho user: gắn link file đã tạo, hiển thị thống kê nhanh theo `Priority` và cờ `Auto:` (`Yes` / `Manual-Only` / `Blocked` / `Deprecated`), liệt kê `[CL-xx]` cần làm rõ và xuất **`🧹 Cleanup Summary`**.

### Mối Quan Hệ Với Skills Khác
- Phân tích Jira ticket / `.doc` / Mockup trước đó ➔ `/requirements-analyzer`
- Khảo sát URL thực tế tạo Functional Spec `v2.4` trước đó ➔ `/url-to-spec`
- Chuyển các case `Auto: Yes` sang Playwright TypeScript ➔ `/testcase-to-automation`

---

# NGUYÊN TẮC VIẾT TEST CASE & ĐỊNH DẠNG BẢNG 9 CỘT

1. **Giữ nguyên văn bản UI gốc & Không tự bịa text chưa có trong Spec:**
   - Mọi tên nút, label, placeholder, option và thông báo trong Mục `6` (`MSG-xx`/`ERR-xx`) phải giữ nguyên ký tự gốc trong cột `Step` và `Expected` *(với Spec `v2.2` dùng định dạng `` `Label gốc` *(Nghĩa ngắn)* `` ở `§4.1`, luôn trích nguyên văn chuỗi nằm trong dấu backtick)*.
   - Nếu kịch bản thuộc `AS-xx` / `[DOM-only]` / `[Assumption]` chưa có text lỗi gốc: **tuyệt đối không tự bịa text**; chỉ mô tả hành vi mong đợi kèm `[Assumption - Cần đối chiếu text thực tế]`.
2. **Ngôn ngữ sạch cho Manual QA (Cấm rò rỉ selector/code vào `Step` & `Expected`):**
   - Mô tả thao tác và kết quả bằng **Label UI gốc + tên vùng/modal** (VD: `ô tìm kiếm タイトル、またはタグ、ID を入力してください。`, `nút 削除 bị khóa không thể click`).
   - **KHÔNG** nhét CSS selector (`#keywords`, `.btn-submit`), tên thuộc tính CSS (`pointer-events: none`) hay HTTP payload (`POST /ajax/...`) vào `Step`/`Expected` *(QA Automation đối chiếu qua Phụ lục `B.1`/`B.2` trong Spec)*.
3. **Dữ liệu test cụ thể (Concrete Test Data):** Không viết chung chung *"Nhập dữ liệu hợp lệ/không hợp lệ"*; ghi rõ giá trị cụ thể vào cột `Test data` (nếu không cần input, ghi `-`).
4. **Đơn mục tiêu (Atomic):** Mỗi Test Case kiểm tra 1 điều kiện/hành vi độc lập (trừ TC UI Initial State + options tĩnh + cột bảng mặc định được phép gom chung).
5. **Quy tắc điền từng cột trong bảng 9 cột (KHÔNG đổi schema 9 cột):**
   - `Test Case ID`: Chuẩn đồng nhất với Automation **`TC-[MODULE]-[ROLE]-[001]`** tăng dần liên tục `001`, `002`... theo từng Role (bất biến khi update delta).
   - `Title`: Bắt đầu bằng `[Role]` + hành vi kiểm thử *(nếu deprecated: `[Deprecated] [Role] ...`)*.
   - `System`: Tên hệ thống/site lấy từ Spec.
   - `Precondition`: Role đăng nhập, URL khởi đầu, môi trường (`Môi trường Test/Staging` nếu có thao tác ghi dữ liệu), trạng thái dữ liệu cần có (ngăn cách bằng `<br>`).
   - `Test data`: Giá trị đầu vào cụ thể (ngăn cách bằng `<br>`).
   - `Step`: Các bước đánh số `1.`, `2.`, `3.` ngăn cách bằng `<br>`.
   - `Expected`: Kết quả mong đợi tương ứng từng bước hoặc kết quả cuối, ngăn cách bằng `<br>`.
   - `Priority`: `High` (Happy Path, validation bắt buộc, phân quyền/chặn nghiệp vụ), `Medium` (Boundary BVA, Filter/Sort/Pagination, State Transition, Resilience, Cross-Screen, Dynamic UI, Edge Case), `Low` (UI Initial State, Tooltip, điều hướng phụ). *(Với `v2`/`v2.1`: kế thừa `Priority` của AC; chỉ đổi khi có lý do và ghi ở `Note`.)*
   - `Note`: Ghi đầy đủ ngăn cách bằng `<br>`:
     1. `Spec Ref: <AC-xx / BR-xx / FLD-xx / MSG-xx / ST-xx / DL-xx / OP-xx / OUT-xx / CALC-xx>` *(kèm `OBS-xx (Baseline)` hoặc `[CL-xx]` nếu có)*.
     2. `Cleanup: <cách dọn>` *(chỉ khi TC tạo/sửa dữ liệu trên Staging)*.
     3. Cờ `Auto:` theo đúng bảng Mục `2.2` (`Auto: Yes`, `Auto: Manual-Only (<lý do>)`, `Auto: Blocked (...)`, hoặc `Auto: Deprecated`).
6. **Xuất 1 bảng duy nhất & An toàn Markdown:**
   - Toàn bộ Test Case nằm trong **một bảng 9 cột liền mạch**, không chèn cột thực thi rỗng (`Execution date`, `Status`, `Tester`).
   - Tuyệt đối không dùng `\n` bên trong cell bảng Markdown (luôn dùng `<br>`), và luôn escape `\|` nếu nội dung có ký tự `|`.

---

# CẤU TRÚC FILE TEST CASE ĐẦU RA (MARKDOWN)

```markdown
# Bộ Test Case: <Tên chức năng / Màn hình>

## 1. Thông tin tổng quan & Độ phủ (Test Coverage Summary)
- **Tài liệu Spec tham chiếu:** `[<ten-file-spec>.md](../specs/<ten-file-spec>.md)`
- **Spec Source:** `<DOC_ID>@<SpecVersion> (<Status>)`
- **System / Site:** `<Tên hệ thống>`
- **URL chức năng:** `<URL tham chiếu từ Spec>`
- **User Role áp dụng:** `<Danh sách Role>`

> [!WARNING]
> *(Chỉ hiển thị block này khi Status là `Draft` hoặc `Reviewed` — xóa hẳn nếu Spec đã đạt `Approved-Baseline` / `Approved-Confirmed`.)* Bộ Test Case được sinh từ Spec chưa chốt `Approved-Baseline`; cần QA Lead rà soát lại trước khi chạy Regression/Automation.

- **Thống kê số lượng Test Case:**
  | Priority | Số lượng | Phạm vi chính |
  |---|---|---|
  | **High** | ... | Happy Path, luồng nghiệp vụ chính, validation bắt buộc, phân quyền |
  | **Medium** | ... | Boundary (BVA), Filter/Sort/Pagination, State Transition, Resilience, Cross-Screen, Dynamic UI |
  | **Low** | ... | UI Initial State, Tooltip, điều hướng phụ |
  | **Tổng cộng (Active)** | **...** | *(Sẵn sàng Automation: ... `Auto: Yes` \| `Manual-Only`: ... \| `Blocked`: ... \| `Deprecated`: ...)* |

## 2. Ma trận truy vết Spec (Spec Coverage Matrix)
| Mã nguồn (AC / BR / FLD / MSG / State / DL / OP / OUT / CALC) | Ref liên quan | Mô tả ngắn gọn | Mã Test Case phủ (Test Case ID) |
|---|---|---|---|
| AC-01 | FLD-01, BR-01 | ... | TC-<MODULE>-<ROLE>-001 |
| FLD-02 / MSG-01 | Mục 4.1, 4.3, 6 | Validation cấp field | TC-<MODULE>-<ROLE>-002 |
| DL-01 / OP-01 / OUT-01 | Phụ lục D / E / F | Quy tắc đặc thù / đầu ra | TC-<MODULE>-<ROLE>-003 |

## 3. Danh sách điểm cần làm rõ (Clarification / Known-Issue List)
- **[CL-01]** `[AS-01]` `<Nội dung điểm mở>` ➔ Ảnh hưởng tới: `TC-<MODULE>-<ROLE>-xxx`
- **[CL-02]** `[OBS-02 — OBS-Anomaly]` `<Nội dung nghi bug>` ➔ Ảnh hưởng tới: `TC-<MODULE>-<ROLE>-yyy`

---

## 4. Danh sách Test Cases

| Test Case ID | Title | System | Precondition | Test data | Step | Expected | Priority | Note |
|---|---|---|---|---|---|---|---|---|
| TC-<MODULE>-<ROLE>-001 | [<Role>] ... | <System> | 1. Đăng nhập tài khoản <Role> trên môi trường Test/Staging<br>2. Mở trang `<URL>` | - | 1. ...<br>2. ... | 1. ...<br>2. ... | High | Spec Ref: AC-01, BR-01<br>Auto: Yes |
| TC-<MODULE>-<ROLE>-002 | [<Role>] ... | <System> | 1. Đang ở màn hình `<URL>` | Trường `<Label gốc>`: `<Giá trị cụ thể>` | 1. Nhập dữ liệu vào `<Label gốc>`<br>2. Bấm nút `<Tên nút gốc>` | 1. Hiển thị thông báo `<Text nguyên văn từ MSG-xx>`<br>2. Form không được gửi đi | High | Spec Ref: FLD-02, MSG-01<br>Auto: Yes |
```
