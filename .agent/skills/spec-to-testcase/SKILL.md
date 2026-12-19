---
name: spec-to-testcase
description: Chuyển Functional Spec (docs/specs/, chuẩn v1.0+ kể cả Feature Slice và Spec cũ Legacy) hoặc Requirements/Jira thành file Test Case bảng 9 cột chuẩn Markdown (docs/testcases/) theo chế độ Quick (mặc định) hoặc Interactive RBT (Q&A + Risk).
---

# MỤC TIÊU
Chuyển đổi tài liệu đặc tả chức năng (`docs/specs/*.md`) hoặc tài liệu Requirements (kể cả kết quả từ `/requirements-analyzer`) thành bộ Test Case tinh gọn, đầy đủ, không dư thừa theo đúng cấu trúc **bảng 9 cột** chuẩn, đảm bảo truy vết 100% với Spec (`AC`, `BR`, `FLD`, `MSG`, `Phụ lục A/B/C`: `DL`/`OUT`/`CALC`), đồng bộ đa vai trò (Cross-Role Parity), không khóa bug vào bộ hồi quy tự động và sẵn sàng chuyển đổi sang Playwright Automation (`/testcase-to-automation`).

---

# CHỌN CHẾ ĐỘ THỰC THI (TỰ ĐỘNG ĐIỀU PHỐI)

| Chế độ | Khi nào áp dụng | Cách chạy |
|---|---|---|
| **Chế độ 1: Quick (Mặc định)** | Đã có Functional Spec (`docs/specs/*-spec.md`) hoặc Requirements rõ ràng | Chạy **1 lượt duy nhất**, không dừng giữa chừng, xuất thẳng file Test Case chuẩn 9 cột theo Mục 1–3 bên dưới |
| **Chế độ 2: Interactive RBT** | Yêu cầu thô/mơ hồ nhiều điểm chưa chốt, phạm vi lớn (> 3 modules), logic chồng chéo, hoặc user yêu cầu *"chạy kỹ / chế độ RBT"* | Chạy tuần tự có **2 Checkpoint dừng chờ user**: **(1)** Q&A làm rõ điểm mơ hồ (`Q1`, `Q2`...; điểm chưa chốt đưa vào `[CL-xx]`) ➔ **(2)** Phân rã Module, đánh giá Risk (`Cao` / `Trung bình` / `Thấp`) & review danh sách High-Level Scenarios ánh xạ `REQ-xx`/`AC-xx` ➔ sau khi user duyệt mới sinh Test Case chi tiết bảng 9 cột (ghi thêm `Risk: High/Medium/Low` vào cột `Note` mà **không đổi schema 9 cột**) |

> Nếu đang ở chế độ Quick nhưng phát hiện yêu cầu quá mơ hồ hoặc thiếu thông tin cốt lõi, chủ động đề xuất chuyển sang **Chế độ Interactive RBT** trước khi sinh test case.

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 1. Đọc, Nhận Diện Chuẩn Spec & Chế Độ Update/Delta
- Đọc `.agent/rules/project_profile.md` (nếu có) để nắm đường dẫn `docs/specs/` & `docs/testcases/`, danh sách Site/Role, bộ dữ liệu baseline (`§3`) và lưu ý ngôn ngữ UI đặc thù.
- Đọc toàn bộ file Spec được chỉ định (nếu là Monorepo nhiều site, tách riêng theo từng Site vì UI/nghiệp vụ có thể khác nhau).

### 1.1. Nhận diện chuẩn Spec (2 chế độ: `Spec v1.0+` và `Spec cũ Legacy`)
- **Spec chuẩn `v1.0+`** (có `Template version: v1.0` trở lên ở `§0`): Thiết kế 2 tầng Tester-First Lean — đọc Business Spec chính (`<slug>-spec.md`) kết hợp **đọc thêm `_dom/<slug>-dom.md` (Mục 3 & 4)** để lấy **`Mutation Repeatability`** (`Reversible`/`Self-Seeded`/`Irreversible-Depleting`), độ bền sau reload và blockers CI khi gán cờ `Auto:` *(tuyệt đối không chép selector/HTTP vào Test Case)*.
- **Spec cũ (`Legacy` — không có `Template version`):** Ánh xạ linh hoạt theo cột `Spec cũ (Legacy)` bên dưới.

| Nội dung cần lấy | Spec cũ (Legacy) | Spec chuẩn `v1.0+` |
|---|---|---|
| Mã tài liệu, Version, Trạng thái | — | **Mục 0** (`Doc ID`, `Spec version`, `Trạng thái`, Changelog `[dev-confirm]`) ➔ ghi `Spec Source: {DOC_ID}@{Ver} ({Status})` |
| Overview, Tiêu đề/Header, Lưu ý nghiệp vụ & Role Matrix | Mục 1 | **Mục 1** (`Tiêu đề / Header`, `Lưu ý nghiệp vụ`, `§1.4 Feature Slices`) & **Mục `1.1`** (Access Matrix theo Role × Sub-state) |
| Màn hình liên kết | Mục 1 | **Mục `1.2`** (4 cột: Trigger, Màn đích, Cách mở, Điều kiện / Khi quay lại) |
| URL Query Params, Modes & State Preservation | Mục 1 | **Mục `1.3`** (Param/Mode, giá trị hợp lệ, mặc định, biên/sai, State Preservation) |
| Precondition, Data Safety, Repeatability & Blockers | Rải Mục 1–2 | **Mục 2** (tài khoản, dữ liệu cần chuẩn bị, cảnh báo mất dữ liệu) + **`_dom/<slug>-dom.md` Mục 3–4** (`Mutation Repeatability`, độ bền sau reload & Automation blockers) |
| User Flow, UI States & Reload/Back-Forward | Mục 2 | **Mục 3** (Happy Path, `ST-xx` cấp trang/modal, Reload F5 & Back/Forward) |
| Quy tắc nhập liệu, ràng buộc & biên cấp field | Mục 3 | **Mục `4.1`** (`Quy tắc & Hành vi` tiếng Việt tự nhiên + ví dụ biên inline — **SSOT cấp field**; giữ 100% chuỗi UI gốc trong backtick) |
| Dữ liệu hiển thị chỉ đọc | Mục 3 | **Mục `4.2`** (metadata thẻ, cột bảng, trường chỉ đọc đối chiếu trong modal) |
| Business Rules, Decision Table & Thứ tự kiểm tra | Mục 4 | **Mục 5** (`BR-xx`, **Decision Table mini**, thứ tự kiểm tra & cách hiển thị lỗi) |
| Text thông báo nguyên văn, Loại (`Client`/`Server`) & Vị trí | Rải Mục 2–3 | **Mục 6** (`MSG-xx`, 5 cột gồm `Loại (Nguồn)` và nhãn `[DOM-only]` nếu có) |
| Kịch bản nghiệm thu cốt lõi cấp màn hình | Mục 6 | **Mục 7** (`AC-xx`: Bảng 5 cột kèm `Loại`, `Priority`, `Ref`) |
| Điểm mở & Bất thường (`Scoped Impact`) | Inline `[Assumption]` | **Mục `8` *(Flow Spec: Mục `5`)*** — 3 nhãn `OBS-Legacy` / `OBS-Anomaly` / `AS`, `Mức độ / Ticket`, **phạm vi `ID` (toàn phần) vs `ID (nhánh ...)` (cục bộ)**, `[DOM-only]` & `Trạng thái` |
| Vòng đời trạng thái, Tải xuống & Output/Pricing | — | **Decision Table `§5`** / **Phụ lục `A`**, **Phụ lục `B` (`DL-xx`)**, **Phụ lục `C` (`OUT-xx`, `CALC-xx`)** |
| Ghi nhận kỹ thuật / DOM Hooks | Mục 5 | **Technical & DOM Companion `_dom/<slug>-dom.md`** *(chỉ tham khảo widget/repeatability, KHÔNG chép selector hay HTTP payload vào TC)* |

- **Cảnh báo trạng thái Spec (`v1.0+`):**
  - Bắt buộc ghi `- **Spec Source:** \`{DOC_ID}@{SpecVersion} ({Status})\`` ở Mục 1 file Test Case.
  - Nếu `Trạng thái` là `Draft` hoặc `Reviewed` (chưa đạt `Approved-Baseline`): vẫn sinh Test Case bình thường, nhưng **bắt buộc chèn cảnh báo** `> [!WARNING]` ngay dưới Mục 1 để QA biết Spec chưa được chốt Baseline.
- **Feature Slice (`<slug>--<slice>-spec.md`):** Xuất file Test Case riêng `<slug>--<slice>-testcases.md` và trỏ `Spec Source` về chính `Doc ID` của Slice.
- **Flow Spec (`*-e2e-spec.md`):** Đọc `E2E-AC-xx` (Mục `4`), Open Issues ở Mục `5` và `Ref` dạng `{DOC_ID}#FLD-xx`.
- **Mục Core rỗng:** Nếu `§5`, `§6`, hoặc `§8`/`§5` chứa dòng `Không có (đã rà soát)` ➔ bỏ qua bình thường, không tự bịa BR/MSG/CL.

### 1.2. Đường dẫn chuẩn & Quy tắc Chế độ Update/Delta (BẤT BIẾN TEST CASE ID)
- **Đường dẫn chuẩn duy nhất (Không tạo thư mục `e2e/`):**
  - Screen Test Case: `<docs-dir>/testcases/<ten-file-spec-bo-duoi-spec>-testcases.md`
  - Flow Test Case (Mức 2 ≥ 3 màn hình): `<docs-dir>/testcases/<site>-<flowname>-e2e-testcases.md` ngay trong `docs/testcases/`.
- **Quy tắc Update / Delta (CRITICAL — khi file đích đã tồn tại):**
  1. **Bắt buộc đọc toàn bộ file hiện có trước khi ghi.**
  2. **TUYỆT ĐỐI KHÔNG đánh lại số thứ tự các `Test Case ID` cũ** (`TC-001`, `TC-002`...) khi Spec nâng version (`1.0` ➔ `1.1`) hay khi chạy lại delta để mở khóa `Auto: Blocked` — tránh làm lệch tham chiếu với code Playwright `.spec.ts` và lịch sử báo cáo test.
  3. **Thêm mới:** Đánh số nối tiếp vào cuối dãy ID của từng Role.
  4. **Cập nhật (kể cả khi `AS`/`OBS-Anomaly` chuyển sang `Resolved`):** Sửa nội dung tại chỗ đúng dòng `Test Case ID` đó, cập nhật cờ `Auto:` và cập nhật `Spec Source` ở đầu file.
  5. **Loại bỏ case do Spec thay đổi / Deprecate:** **Không xóa trắng dòng làm hổng tham chiếu.** Giữ nguyên `Test Case ID`, thêm tiền tố `[Deprecated]` vào đầu `Title`, ghi `Deprecated (từ Spec v<x.y>, <lý do>)<br>Auto: Deprecated` ở cột `Note`, và **không tính vào tổng số `Auto: Yes`** ở bảng thống kê Mục 1.

### 1.3. Cross-Screen E2E & Cross-Role Parity
- **Kịch bản liên kết nhiều màn hình (Cross-Screen E2E — Screen-First):**
  - *Mức 1 (2 màn hình liên kết cùng module / bảng `§1.2`):* Đọc bảng `§1.2` để bổ sung trực tiếp các Test Case **Navigation / Data Continuity / Back-Cancel** ngay vào bộ Test Case hiện có, không sinh thêm file mới.
  - *Mức 2 (≥ 3 màn hình / Flow Spec `*-e2e-spec.md`):* Sinh bộ Test Case E2E (`TC-E2E-[ROLE]-001...`) chỉ tập trung vào tính toàn vẹn dữ liệu, chuyển tiếp trạng thái, bỏ dở/quay lại sửa dữ liệu và phân quyền xuyên luồng — **tuyệt đối không lặp lại** các case validation đơn màn hình.
- **Giao thức Đồng bộ hóa Đa vai trò (Cross-Role Parity — Master Role + Delta):**
  1. Phân định 2 nhóm: *Common Flows* (dùng chung giữa các Role) và *Divergent Flows* (theo bảng `§1.1` trong Spec & `project_profile.md §3`).
  2. Cố định 1 bộ dữ liệu chuẩn từ `.agent/rules/project_profile.md §3`.
  3. Nếu đã có bộ Test Case của Role gốc (Master Role), **bắt buộc đọc trước**; giữ nguyên **100%** `Test data`, thứ tự `Step` và điều kiện cốt lõi ở `Expected` cho *Common Flows* (chỉ đổi `Test Case ID`, `[Role]` ở `Title`, và `Precondition`).

---

## 2. Kỹ Thuật Thiết Kế Kiểm Thử & Ma Trận Cờ `Auto:` (Khóa Chặt Độ Phủ)

Phân rã đầy đủ từ Spec `v1.0+` (`§1`–`§8`, `§A`/`§B`/`§C` và `_dom/` Mục 3–4) theo thứ tự từ luồng chính đến biên/ngoại lệ:

### 2.1. Ánh xạ kỹ thuật thiết kế Test theo từng Mục Spec
1. **Từ Mục `1`, `1.1` & `1.3` (Overview, Tiêu đề/Header, Access Matrix & Query Params / Modes):**
   - *Direct URL Access & Phân quyền:* Truy cập trực tiếp URL bởi mọi Role và Sub-state trong `§1.1`; đối chiếu `Tiêu đề / Header` (`§1`) trong TC Initial State và sau thao tác đổi quyền/trạng thái.
   - *Query Parameters & Multi-Mode (`§1.3`):* Kiểm tra giá trị hợp lệ, rỗng, không tồn tại/biên/rác, State Preservation và khác biệt giữa các chế độ trên cùng 1 URL.
2. **Từ Mục `1.2` (Màn hình liên kết):**
   - Kiểm tra Trigger (`FLD-xx`), Cách mở (`Cùng tab`/`Tab mới`/`Modal`/`Redirect`/`Download`), dữ liệu truyền sang màn đích và hành vi `Back / Cancel`.
3. **Từ Mục `2` & `_dom/<slug>-dom.md` Mục 3–4 (Preconditions, `Mutation Repeatability`, Cleanup & Blockers):**
   - Flow ghi dữ liệu thật ➔ ghi rõ `Môi trường Staging`, dữ liệu cần chuẩn bị ở `Precondition`, và `Cleanup: ...` ở `Note`.
   - Đọc **`Mutation Repeatability` & Automation Blockers** ở `_dom/` Mục 3–4:
     - `Reversible` ➔ ghi `Cleanup: Khôi phục trạng thái ban đầu` (`Auto: Yes`).
     - `Self-Seeded` ➔ ghi `Precondition: Tạo mới bản ghi qa_...` + `Cleanup` (`Auto: Yes`, giữ nguyên tổng bản ghi Staging trên ngưỡng phân trang).
     - **`Irreversible-Depleting`** (không hoàn tác/tái tạo được qua UI) ➔ mặc định gán **`Auto: Manual-Only (data-depleting — không tự seed/hoàn tác qua UI)`** *(trừ khi có DB seed hoặc mock API)*.
     - Case phụ thuộc CAPTCHA thật, Drag & Drop OS, IME OS hoặc email ngoài kiểm soát ➔ `Auto: Manual-Only (<lý do>)`.
   - Dùng cột `Phản hồi UI` & `Giữ sau reload?` ở `_dom/` Mục 3 để viết đầy đủ bước kiểm chứng bền vững sau F5 *(không chép raw HTTP endpoint/payload vào TC)*.
4. **Từ Mục `3` (Happy Path, UI States & Reload/Back-Forward):**
   - *Happy Path:* Luồng thao tác chuẩn từ đầu đến cuối.
   - *Gom nhóm UI tĩnh (Chống phân mảnh):* **Gom toàn bộ kiểm tra Initial State + danh sách Options tĩnh vào 1 Test Case duy nhất** (chỉ tách TC riêng cho option có business rule đặc biệt hoặc hiển thị động).
   - *UI States & Resilience:* `Empty state`, `Loading`, `Error state`, `Confirmation` (bảo toàn hay xóa lọc khi hủy/đóng), `Success state`, `Reload (F5)` và `Browser Back/Forward`.
5. **Từ Mục `4.1` (Quy tắc trường & Ví dụ biên) & Mục `6` (`MSG-xx`):**
   - Dùng trực tiếp các ví dụ biên cụ thể ghi trong `§4.1` cho cột `Test data` và ánh xạ đúng `MSG-xx` nguyên văn ở `§6`.
   - **EP & BVA theo đúng ràng buộc thực tế ở `§4.1`:**
     - `Bắt buộc = Y`: 1 TC bỏ trống / toàn khoảng trắng (`"   "`, `"\u3000"` nếu cắt khoảng trắng).
     - Độ dài/phạm vi (`min`–`max`): `min-1` (nếu `min > 1`), biên hợp lệ (`min`/`max`), `max+1` (1 TC lỗi riêng).
     - Định dạng / tệp tải lên / số lượng chọn: 1 giá trị hợp lệ đại diện + 1–2 giá trị sai định dạng / vượt giới hạn điển hình.
     - **Thời điểm báo lỗi & tắt lỗi:** Phản ánh chính xác vào `Step`/`Expected` (báo ngay khi gõ/chọn hay khi bấm submit; lỗi có tự tắt khi gõ lại không).
   - **Dữ liệu đặc thù ngôn ngữ (có chọn lọc theo `project_profile.md §3`):** Chỉ áp dụng IME `Enter` cho ô bắt sự kiện `Enter`; kiểm tra trùng chỉ cho trường cấm trùng; gom Emoji/HTML/số full-width thành 1 TC đại diện cho form lưu DB.
6. **Từ Mục `4.2` (Dữ liệu hiển thị chỉ đọc):**
   - Gom kiểm tra đủ nhãn gốc + format hiển thị + sắp xếp mặc định vào TC Initial State / Hiển thị thẻ; tách TC cho cột `Sort = Y`, Filter/Search, Pagination và Empty State.
7. **Từ Mục `5` (Business Rules & Decision Table) và Phụ lục `A` (nếu có):**
   - *Decision Table & Thứ tự kiểm tra:* Chỉ sinh các tổ hợp điều kiện thực sự khác nhánh kết quả; kiểm tra đúng thứ tự báo lỗi (đồng loạt hay tuần tự) và từng cạnh chuyển trạng thái hợp lệ + guard chặn hành động không được phép.
8. **Từ Phụ lục `B` (`DL-xx`) & Phụ lục `C` (`OUT-xx`, `CALC-xx`) nếu có:**
   - Mỗi `DL-xx` tối thiểu 1 TC theo Role × Định dạng/Hạn mức; mỗi `OUT-xx` tối thiểu 1 TC đối soát tên file/Subject, cột/vùng & encoding; mỗi `CALC-xx` tối thiểu 1 TC kiểm chứng công thức & làm tròn.
9. **Từ Mục `7` (`AC-xx`) & Kiểm Tra Độ Phủ Toàn Diện:**
   - Đảm bảo **100%** mọi mã active (`AC-xx` / `E2E-AC-xx`, `BR-xx`, `MSG-xx`, `DL-xx`, `OUT-xx`, `CALC-xx`, các Role ở `§1.1`, Query Param ở `§1.3`, field có ràng buộc ở `§4.1` và cột `Sort = Y` ở `§4.2`) đều được phủ bởi ít nhất 1 Test Case.
   - **KHÔNG** sinh TC riêng cho Network/DevTools/API 4xx-5xx (trừ khi user yêu cầu riêng). Không còn bước nào chờ PO.

### 2.2. Ma Trận Quyết Định Cờ `Auto:` Theo 3 Nhãn Mục 8 (Chống Khóa Bug Legacy)

| Nguồn từ Mục 8 / `[DOM-only]` / `Repeatability` (`_dom/` Mục 3) | Trạng thái Mục 8 | Đưa vào `[CL-xx]`? | Giá trị cột `Note` (Cờ Automation) | Nguyên tắc xử lý |
|---|---|---|---|---|
| Hành vi rõ ràng, ổn định (đã kiểm chứng thực tế, `Read-Only`/`Reversible`/`Self-Seeded`) | — | Không | `Auto: Yes` | Sẵn sàng sang Playwright |
| Gắn `[OBS-xx]` loại **`OBS-Legacy`** | `Open` / `Confirmed` / `Resolved` | Không *(ghi chú tham chiếu)* | `Spec Ref: ..., OBS-xx (Baseline)`<br>`Auto: Yes` | **Không block.** Chấp nhận làm Regression Baseline hiện tại |
| Gắn `[OBS-xx]` loại **`OBS-Anomaly`** *(toàn phần ID, hoặc đúng nhánh con trong `ID (nhánh ...)`)* | `Open` / `Confirmed` | **Có** | `Auto: Blocked ([CL-xx], known-issue: OBS-xx)` | **Không khóa bug vào bộ hồi quy tự động.** Cột `Expected` luôn ghi **Kỳ vọng chuẩn** + `[Known Issue: OBS-xx — Hiện tại: ...]`. *(Với `ID (nhánh ...)`, Happy Path TC dùng chung `ID` ngoài nhánh lỗi vẫn giữ `Auto: Yes`!)* |
| Gắn `[OBS-xx]` loại **`OBS-Anomaly`** | **`Won't Fix`** | **Có** | `Auto: Blocked (known-issue: OBS-xx, Won't Fix)` *(hoặc `Manual-Only`)* | Không viết assertion cho hành vi lỗi. Chỉ mở `Auto: Yes` nếu QA Lead đổi sang `OBS-Legacy` |
| Nhánh gắn **`[DOM-only]`** (chưa chạy thực tế) | `Open` / `Confirmed` | **Có** | `Auto: Blocked ([CL-xx], dom-only)` | **Cấm đặt `Auto: Yes`** — tránh biến dead code thành test case fail |
| Phụ thuộc **`AS-xx`** *(toàn phần ID, hoặc đúng nhánh con trong `ID (nhánh ...)`)* | `Open` / `Confirmed` | **Có** | `Auto: Blocked ([CL-xx])` | **Block cục bộ** đúng các TC phụ thuộc AS/nhánh này; TC độc lập khác vẫn `Auto: Yes` |
| Phụ thuộc **`AS-xx`** | **`Won't Fix`** | **Có** | `Auto: Blocked ([CL-xx], Won't Fix)` | Chưa xác nhận được expected ➔ không tự bịa assertion |
| **`OBS-Anomaly`** hoặc **`AS-xx`** đã chốt & cập nhật Spec | **`Resolved`** | Không *(gỡ khỏi `[CL-xx]`)* | `Auto: Yes` | Mở khóa tại chỗ giữ nguyên `Test Case ID` khi chạy lại delta |
| Thao tác gắn **`Irreversible-Depleting`** (`_dom/` Mục 3) | — | Không | `Auto: Manual-Only (data-depleting)` | Tránh đốt cạn dữ liệu quá hạn/không hoàn tác trên CI (chỉ mở `Auto: Yes` nếu có DB seed/mock API) |
| Visual/layout, OS dialog, IME OS, CAPTCHA thật, email ngoài kiểm soát | — | Không | `Auto: Manual-Only (<lý do>)` | Không phù hợp tự động hóa |
| TC bị bỏ khi cập nhật Spec Delta | — | Không | `Deprecated (từ Spec v<x.y>, <lý do>)`<br>`Auto: Deprecated` | Giữ nguyên ID cũ, không tính vào tổng số `Auto: Yes` |

## 3. Xuất File Test Case Markdown & Báo Cáo
- Kiểm tra chéo đảm bảo số liệu trong bảng thống kê Mục 1 khớp **100%** với tổng số dòng active trong bảng Test Case (tách rõ số lượng `Deprecated` nếu có).
- Với Spec chuẩn `v1.0+` (nếu dự án có `scripts/lint-specs.mjs`), chạy kiểm tra chéo `node scripts/lint-specs.mjs <path-to-spec> --with-tc --strict` để xác nhận **0 Error, 0 Warning**, 100% độ phủ `AC`/`BR`/`MSG`/`DL`/`OUT`/`CALC` và 0 trường hợp `Auto: Yes` trỏ nhầm vào `OBS-Anomaly`/`AS`/`[DOM-only]` đang `Open` *(nếu dự án chưa tích hợp linter ➔ tự đối soát thủ công các tiêu chí trên)*.
- Trong câu trả lời cho user: gắn link file đã tạo, hiển thị thống kê nhanh theo `Priority` và cờ `Auto:` (`Yes` / `Manual-Only` / `Blocked` / `Deprecated`), liệt kê `[CL-xx]` cần làm rõ và xuất **`🧹 Cleanup Summary`**.

### Mối Quan Hệ Với Skills Khác
- Phân tích Jira ticket / `.doc` / Mockup trước đó ➔ `/requirements-analyzer`
- Khảo sát URL thực tế tạo Functional Spec `v1.0` trước đó ➔ `/url-to-spec`
- Chuyển các case `Auto: Yes` sang Playwright TypeScript ➔ `/testcase-to-automation`

---

# NGUYÊN TẮC VIẾT TEST CASE & ĐỊNH DẠNG BẢNG 9 CỘT

1. **Giữ nguyên văn bản UI gốc & Không tự bịa text chưa có trong Spec:**
   - Mọi tên nút, label, placeholder, option và thông báo trong Mục `6` (`MSG-xx`) phải giữ nguyên ký tự gốc trong cột `Step` và `Expected` *(trích nguyên văn chuỗi nằm trong dấu backtick của `` `Label gốc` *(Nghĩa ngắn)* `` ở `§4.1`)*.
   - Nếu kịch bản thuộc `AS-xx` / `[DOM-only]` / `[Assumption]` chưa có text lỗi gốc: **tuyệt đối không tự bịa text**; chỉ mô tả hành vi mong đợi kèm `[Assumption - Cần đối chiếu text thực tế]`.
2. **Ngôn ngữ sạch cho Manual QA (Cấm rò rỉ selector/code vào `Step` & `Expected`):**
   - Mô tả thao tác và kết quả bằng **Label UI gốc + tên vùng/modal** (VD: `ô tìm kiếm Tìm theo tiêu đề hoặc mã bài...`, `nút Xóa bị khóa không thể bấm`).
   - **KHÔNG** nhét CSS selector (`#keywords`, `.btn-submit`), ngưỡng pixel CSS giao diện (`height: 24px`, `> 24px` — *kích thước ảnh/tài nguyên nghiệp vụ như `640×427px` vẫn hợp lệ*), micro-timing (`300ms`), thuộc tính CSS (`pointer-events: none`) hay HTTP payload (`POST /ajax/...`) vào `Precondition`/`Step`/`Expected` *(QA Automation đối chiếu trực tiếp qua `_dom/<slug>-dom.md`)*.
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
   - `Priority`: `High` (Happy Path, validation bắt buộc, phân quyền/chặn nghiệp vụ), `Medium` (Boundary BVA, Filter/Sort/Pagination, State Transition, Resilience, Cross-Screen, Dynamic UI, Edge Case), `Low` (UI Initial State, Tooltip, điều hướng phụ). *(Kế thừa `Priority` của AC; chỉ đổi khi có lý do và ghi ở `Note`.)*
   - `Note`: Ghi đầy đủ ngăn cách bằng `<br>`:
     1. `Spec Ref: <AC-xx / BR-xx / FLD-xx / MSG-xx / ST-xx / DL-xx / OUT-xx / CALC-xx>` *(kèm `OBS-xx (Baseline)` hoặc `[CL-xx]` nếu có)*.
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
- **Tài liệu Spec tham chiếu:** `[<ten-file-spec>.md](../specs/<ten-file-spec>.md)` *(với Shared Spec: `../specs/_shared/<ten-file-spec>.md`)*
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
| Mã nguồn (AC / BR / FLD / MSG / State / DL / OUT / CALC) | Ref liên quan | Mô tả ngắn gọn | Mã Test Case phủ (Test Case ID) |
|---|---|---|---|
| AC-01 | FLD-01, BR-01 | ... | TC-<MODULE>-<ROLE>-001 |
| FLD-02 / MSG-01 | Mục 4.1, 6 | Ràng buộc cấp field | TC-<MODULE>-<ROLE>-002 |
| DL-01 / OUT-01 | Phụ lục B / C | Quy tắc đặc thù / đầu ra | TC-<MODULE>-<ROLE>-003 |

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
