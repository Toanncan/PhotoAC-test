---
description: Sinh bộ Test Case chuẩn bảng 9 cột (docs/testcases/*-testcases.md) từ Functional Spec hoặc Requirements — mặc định chạy 1 lượt (Quick), tự bật chế độ RBT tương tác (Q&A + Review Scenarios) khi yêu cầu mơ hồ hoặc phức tạp.
---

# Workflow: Sinh Test Cases từ Functional Spec / Requirements

> **BẮT BUỘC (MANDATORY SKILL & RULES):** Trước khi bắt đầu, bạn PHẢI nạp và tuân thủ:
> - Skill **`.agent/skills/spec-to-testcase/SKILL.md`** — Quy chuẩn bảng 9 cột, Cross-Role Parity, kỹ thuật thiết kế kiểm thử và gắn cờ Automation
> - Rule **`.agent/rules/automation_rules.md`** — Quy chuẩn ngôn ngữ, format ID `TC-[MODULE]-[ROLE]-[001]` và giữ nguyên UI text gốc
> - *(Nếu cần phân tích thêm tài liệu thô/UI: tham khảo `.agent/skills/requirements_analyzer/SKILL.md` hoặc `.agent/rules/features/README.md`)*

Workflow này chuyển đổi **Functional Spec** (`<site>/docs/specs/*-spec.md`) hoặc tài liệu **Requirements** thành bộ Test Case chuẩn **bảng 9 cột** tại `<site>/docs/testcases/*-testcases.md`, phục vụ trực tiếp cho cả Manual QA và luồng chuyển đổi sang Playwright Automation (`/generate_automation_from_testcases`).

---

## Chọn Chế Độ Thực Thi (Tự Động Điều Phối)

| Chế độ | Khi nào áp dụng | Cách chạy |
|---|---|---|
| **Chế độ 1: Quick (Mặc định)** | Đã có Functional Spec (`docs/specs/*-spec.md`) hoặc Requirements rõ ràng | Chạy **1 lượt duy nhất**, không dừng giữa chừng, xuất thẳng file Test Case chuẩn 9 cột |
| **Chế độ 2: Interactive RBT** | Yêu cầu thô/mơ hồ nhiều điểm chưa chốt, phạm vi lớn (> 3 modules), logic chồng chéo, hoặc user yêu cầu *"chạy kỹ / chế độ RBT"* | Chạy **tuần tự có 2 Checkpoint dừng chờ user**: (1) Q&A làm rõ điểm mơ hồ & (2) Review danh sách High-Level Scenarios & đánh giá rủi ro theo Module trước khi sinh TC chi tiết |

> Nếu đang ở chế độ Quick nhưng phát hiện yêu cầu quá mơ hồ hoặc thiếu thông tin cốt lõi, agent **chủ động đề xuất chuyển sang Chế độ Interactive RBT** trước khi sinh test case.

---

## Input & Đường Dẫn Output Chuẩn

- **Input:**
  - File Spec tại `<site>/docs/specs/<ten-chuc-nang>-spec.md` (hoặc `*-e2e-spec.md`), **HOẶC**
  - Tài liệu Requirements / Jira ticket / kết quả từ `/analyze_requirement_document`.
- **Output chuẩn (KHÔNG tạo thư mục `e2e/`):**
  - Screen Test Case: `<site>/docs/testcases/<ten-file-spec-bo-duoi-spec>-testcases.md`
  - Flow Test Case (chỉ khi có Flow Spec Mức 2 ≥ 3 màn hình): `<site>/docs/testcases/<ten-luong>-e2e-testcases.md`
  - **Chống ghi đè:** Nếu file đích đã tồn tại, **bắt buộc đọc file hiện có trước** để đánh tiếp số thứ tự `TC-[MODULE]-[ROLE]-[001]` và cập nhật bảng thống kê / AC Traceability / `[CL-xx]`, tuyệt đối không ghi đè làm mất test case cũ.

---

## Các Bước Thực Hiện

### Chế độ 1 — Quick (Mặc định khi Spec/Requirements đã rõ)

1. **Đọc & chuẩn hóa ngữ cảnh:**
   - Đọc Spec/Requirements, xác định Site (`Photo-AC` / `Illust-AC`), URL Route, các Role áp dụng và đối chiếu Feature Catalog (`.agent/rules/features/`) nếu có.
   - Trích xuất toàn bộ `[Assumption / Cần xác nhận với PO/Dev]` (hoặc `AMB-XX` từ bước phân tích requirement) thành danh sách **`[CL-xx]`**.
   - Nếu là bài toán đa vai trò và đã có bộ TC của Role gốc (Master Role), đọc bộ TC gốc trước để áp dụng **Cross-Role Parity (Master Role + Delta)** theo `.agent/skills/spec-to-testcase/SKILL.md §1`.
2. **Thiết kế Test Cases tinh gọn, đủ phủ (`.agent/skills/spec-to-testcase/SKILL.md §2`):**
   - Áp dụng **EP, BVA, Decision Table, State Transition, Role Matrix**.
   - Bao phủ: Direct URL Access & Phân quyền, Happy Path (ghi rõ `Môi trường Test/Staging` & `Cleanup` nếu ghi dữ liệu), gom Initial State + options tĩnh vào 1 TC duy nhất, UI States & Confirmation (giữ data khi Cancel), Validation phân tầng & Negative/Resilience (Double-submit, Reload/Back sau submit), Cross-Screen Data Continuity (nếu Mức 1 có 2 màn hình liên kết).
   - Dữ liệu đặc thù Tiếng Nhật (IME, `\u3000`, duplicate, emoji/XSS) áp dụng **có chọn lọc** theo đúng tính chất trường — không nhồi máy móc.
   - **KHÔNG** sinh TC riêng cho Network/DevTools/API 4xx-5xx (trừ khi user yêu cầu riêng).
3. **Xuất file Test Case Markdown chuẩn 4 mục & bảng 9 cột** tại `<site>/docs/testcases/` và kiểm tra chéo số liệu bảng tổng hợp khớp **100%** với số dòng bảng Test Case.

---

### Chế độ 2 — Interactive RBT (Khi yêu cầu thô/mơ hồ hoặc user yêu cầu chạy kỹ)

1. **Bước 1 — Khởi tạo ngữ cảnh:** Thu thập tên dự án/site, mục tiêu và tài liệu yêu cầu; tóm tắt xác nhận hiểu bối cảnh.
2. **Bước 2 — Phân tích & Q&A (CHECKPOINT 1 — Dừng chờ user):** Xác định Happy/Alternate/Exception Paths, liệt kê câu hỏi Q&A có đánh số (`Q1`, `Q2`...) kèm ngữ cảnh và assumption để user/PO giải đáp. Các điểm chưa chốt giữ lại thành `[CL-xx]`.
3. **Bước 3 — Phân rã Module & Đánh giá Rủi ro (RBT):** Chia tính năng thành Modules/Sub-modules, mô tả dependencies và đánh giá **Risk Level (`Cao` / `Trung bình` / `Thấp`)** cho từng Module.
4. **Bước 4 — Đảm bảo độ phủ & Gap Analysis (CHECKPOINT 2 — Dừng chờ user):** Ánh xạ Module ➔ mã Yêu cầu (`REQ-xx` / `AC-xx`), liệt kê High-Level Scenarios để user review trước khi viết chi tiết.
5. **Bước 5 — Sinh Test Case chi tiết:** Áp dụng toàn bộ quy tắc thiết kế trong `.agent/skills/spec-to-testcase/SKILL.md §2` (EP, BVA, Decision Table, State Transition, Cross-Role Parity, dữ liệu cụ thể); ưu tiên phủ sâu các Module có Risk `Cao`.
6. **Bước 6 — Chuẩn hóa & Xuất file chuẩn 9 cột:** Đóng gói theo đúng cấu trúc 4 mục + bảng 9 cột của `spec-to-testcase` tại `<site>/docs/testcases/` (ghi thêm thông tin `Risk: High/Medium/Low` vào bảng tổng hợp theo Module hoặc cột `Note` mà **không thay đổi schema 9 cột**).

---

## Quy Chuẩn Đầu Ra Bắt Buộc (Bám Sát `spec-to-testcase`)

- **Bảng 9 cột duy nhất, liền mạch** (dùng `<br>` trong cell, escape `\|` nếu có, không thêm cột execution rỗng):
  ```markdown
  | Test Case ID | Title | System | Precondition | Test data | Step | Expected | Priority | Note |
  ```
- **Test Case ID:** `TC-[MODULE]-[ROLE]-[001]` tăng dần liên tục theo từng Role (VD: `TC-SEARCH-GUEST-001`, `TC-UPLOAD-CREATOR-001`).
- **Title:** Bắt đầu bằng `[Role]` + hành vi kiểm thử bằng Tiếng Việt.
- **Priority (3 mức chuẩn):** `High` / `Medium` / `Low`.
- **Cột `Note` bắt buộc đủ 2 thông tin** (ngăn cách bằng `<br>`):
  1. `Spec Ref: <Mục / AC-xx>` (kèm `[CL-xx]`, `Risk: ...`, `Cleanup: ...` nếu có).
  2. Cờ Automation: `Auto: Yes`, `Auto: Manual-Only (<lý do>)`, hoặc `Auto: Blocked ([CL-xx])`.
- **Giữ nguyên văn bản UI gốc (Tiếng Nhật/đa ngôn ngữ)** và **không tự bịa text lỗi** chưa có trong Spec.
- **Dữ liệu test cụ thể** (Concrete Test Data — không viết chung chung "dữ liệu hợp lệ").

---

## Output & Báo Cáo Cho User

- File Markdown hoàn chỉnh tại `<site>/docs/testcases/<ten-file>-testcases.md` gồm đủ 4 mục: (1) Coverage Summary, (2) AC Traceability Matrix, (3) Danh sách `[CL-xx]`, (4) Bảng 9 cột Test Cases.
- Trong câu trả lời: gắn link tới file đã tạo, bảng thống kê nhanh theo Priority (`High` / `Medium` / `Low`) và cờ Automation (`Auto: Yes` / `Manual-Only` / `Blocked`), danh sách `[CL-xx]` cần hỏi PO/Dev, và `🧹 Cleanup Summary`.

---

## Mối Quan Hệ Với Workflows Khác

| Giai đoạn | Workflow tương ứng |
|---|---|
| Trước đó — Phân tích Jira ticket / `.doc` / Mockup | `/analyze_requirement_document` |
| Trước đó — Khảo sát URL thực tế để tạo Functional Spec | `/generate_spec_from_url` |
| Tiếp theo — Chuyển các case `Auto: Yes` sang Playwright TypeScript | `/generate_automation_from_testcases` |
