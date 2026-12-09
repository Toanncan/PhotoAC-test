---
description: Phân tích requirement document (Jira ticket, .doc, user story, mockup) — phát hiện điểm mơ hồ (AMB-XX) và rủi ro (RISK-XX), KHÔNG sinh test cases.
---

> **BẮT BUỘC (MANDATORY SKILL & RULES):** Bạn PHẢI nạp và đọc kỹ nội dung của skill **`requirements_analyzer`** (tại `.agent/skills/requirements_analyzer/SKILL.md`) và tuân thủ `.agent/rules/automation_rules.md` trước khi bắt đầu. Nếu ticket thuộc **Photo-AC** hoặc **Illust-AC**, đối chiếu thêm Feature Catalog tại `.agent/rules/features/README.md` và các file Spec hiện có trong `<site>/docs/specs/`.

# Workflow: Phân Tích Requirement Document

Workflow này phân tích **tài liệu yêu cầu có sẵn** (Jira tickets, file `.doc`/`.md`, user stories, design mockups) và xuất tài liệu phân tích chi tiết. **KHÔNG sinh test cases** — chỉ tập trung hiểu nghiệp vụ, phân rã Acceptance Criteria, trích xuất Field Specifications và phát hiện điểm mơ hồ/rủi ro để làm rõ với PO/BA.

> **Phân biệt phạm vi với `/generate_spec_from_url`:**
> - Dùng **`/analyze_requirement_document`** khi đầu vào là **tài liệu / Jira ticket / mockup**.
> - Dùng **`/generate_spec_from_url`** (skill `url-to-spec`) khi đầu vào là **URL hệ thống đang chạy** cần khảo sát trực tiếp trên trình duyệt để viết Functional Spec.

---

## Khi Nào Sử Dụng

- User cung cấp Jira ticket (`.doc`), file đặc tả thô, hoặc user story và yêu cầu "phân tích yêu cầu" / "review ticket".
- User muốn nắm rõ scope, acceptance criteria, dependencies và mâu thuẫn với hệ thống hiện tại trước khi viết test.
- User cần danh sách câu hỏi làm rõ (`AMB-XX`) để trao đổi với PO/BA/Dev.

---

## Đầu Vào (Input)

| # | Input | Bắt buộc | Mô tả |
|---|---|---|---|
| 1 | **Requirement document** | Có | File `.doc`, `.md`, URL Jira, hoặc nội dung mô tả yêu cầu |
| 2 | **Mockup / Screenshot** | Khuyến khích | Hình ảnh UI design, wireframe hoặc ảnh màn hình hiện tại |
| 3 | **Tickets liên quan** | Tùy chọn | Các ticket phụ thuộc hoặc tham chiếu trong AC |
| 4 | **Site / Hệ thống áp dụng** | Khuyến khích | `Photo-AC`, `Illust-AC`, hoặc tên hệ thống khác |

> Nếu user chỉ cung cấp document mà không có mockup, vẫn phân tích đầy đủ dựa trên document. Nếu có mockup/screenshot, phân tích chi tiết UI và so sánh phát hiện bất nhất.

---

## Các Bước Thực Hiện (6 Bước)

### Bước 1: Thu Thập, Đọc Hiểu & Kiểm Tra Ngữ Cảnh Hệ Thống

1. **Đọc requirement document** được user cung cấp (nếu file `.doc` export HTML từ Jira thì trích xuất sạch nội dung; **không bỏ qua Jira comments**).
   - Xác định: Ticket ID, Type, Priority, Status, Reporter, Assignee, Fix Version, Sprint, Labels.
2. **Đọc mockup/screenshot** và **tickets liên quan** (nếu có).
3. **Đối chiếu hệ thống hiện hữu (nếu thuộc Photo-AC / Illust-AC):**
   - Kiểm tra Feature Catalog tại `.agent/rules/features/` và file Spec liên quan trong `<site>/docs/specs/` để phát hiện thay đổi/conflict so với hành vi đang chạy theo từng Role (`Guest`, `Free User`, `Premium User`, `Creator`).

### Bước 2: Trích Xuất Thông Tin Cốt Lõi

1. **Tổng quan Ticket:** Bảng metadata đầy đủ.
2. **User Story:** Trích xuất theo cấu trúc *"As a... I want... So that..."*.
3. **Phạm vi áp dụng (Scope):** Liệt kê rõ Site, Modules, Pages, Components và User Roles bị ảnh hưởng.
4. **Acceptance Criteria:** Phân rã từng AC thành nhóm logic, phân biệt rõ hành vi mặc định vs tùy chọn, và giữ nguyên chuỗi UI gốc (ví dụ Tiếng Nhật: phân biệt Kanji `口` vs Katakana `ロ`, khoảng trắng full-width `\u3000`).

### Bước 3: Phân Tích UI & Đặc Tả Trường Dữ Liệu (Kết Hợp `requirements_analyzer`)

1. **Mô tả layout & components** từ mockup/document (Breadcrumb, Header, Sidebar, Main content, Tables, Forms, Modals, Buttons, Dropdowns, Tabs).
2. **Lập bảng Đặc Tả Trường Dữ Liệu (Field Specifications)** theo chuẩn `requirements_analyzer`:
   - `Tên trường (Label gốc trên UI)` | `Loại (Type UI)` | `Bắt buộc` | `Validation Rules / Giá trị mặc định` | `Ghi chú`
3. **Đối chiếu mockup vs document:** Ghi rõ mọi điểm không nhất quán về tên nhãn, định dạng, bố cục hoặc hành vi.

### Bước 4: Phân Tích Dependencies & Business Rules

1. Tóm tắt nội dung từng ticket/feature phụ thuộc (kèm mockup phụ thuộc nếu có).
2. Tổng hợp **Business Rules** từ toàn bộ tài liệu + mockups, đánh dấu rõ rule nào từ ticket chính vs ticket phụ thuộc vs hệ thống hiện tại.

### Bước 5: Phát Hiện Điểm Mơ Hồ (`AMB-XX`) và Rủi Ro (`RISK-XX`) — Trọng Tâm

1. **Điểm Mơ Hồ (Ambiguities — `AMB-XX`):**
   - Mỗi điểm ghi rõ: **Mã (`AMB-01`...)** | **Câu hỏi cần làm rõ** | **Nguy cơ nếu chưa chốt** | **Mức độ (`Cao` / `Trung bình` / `Thấp`)**.
   - Soát kỹ: từ khóa mơ hồ (*"where applicable"*, *"as needed"*, *"similar to"*, *"etc."*), thiếu validation (min/max/format/required), edge case (data rỗng, concurrent, phân quyền Role), bất nhất document vs mockup, conflict giữa requirement mới và Feature Catalog cũ.
   - *(Lưu ý: Các mã `AMB-XX` chưa được giải đáp sẽ được ánh xạ trực tiếp sang danh sách `[CL-xx]` khi chuyển sang bước sinh Test Case theo `spec-to-testcase`.)*
2. **Rủi Ro Kiểm Thử (Testing Risks — `RISK-XX`):**
   - Mỗi rủi ro ghi rõ: **Mã (`RISK-01`...)** | **Tên rủi ro** | **Mô tả** | **Cách giảm thiểu**.

### Bước 6: Tổng Hợp, Xuất Artifact & Dọn Dẹp

1. Lập **Ma trận trạng thái** (nếu có state transitions), **Checklist AC** dạng checkbox và **Khuyến nghị kiểm thử** (top các điểm cần chú ý — KHÔNG phải test cases).
2. Xuất toàn bộ phân tích thành Artifact Markdown theo cấu trúc chuẩn bên dưới (copy ảnh vào thư mục artifacts nếu cần embed).
3. Xóa mọi file trung gian tạm (nếu có phát sinh khi parse `.doc`/HTML) và báo cáo **`🧹 Cleanup Summary`**.

---

## Cấu Trúc Output (Template Artifact)

```markdown
# Phân Tích Requirement: [TICKET-ID]
## [Ticket Title]

## 1. Tổng Quan Ticket
(Bảng metadata)

## 2. User Story
(As a... I want... So that...)

## 3. Phạm Vi Áp Dụng (Scope & Roles)
(Bảng liệt kê site/modules/pages/roles bị ảnh hưởng)

## 4. Acceptance Criteria — Phân Tích Chi Tiết
### 4.1. [Nhóm AC 1]
### 4.N. [Nhóm AC N]

## 5. Đặc Tả Trường Dữ Liệu & Phân Tích Mockup
### 5.1. Bảng Field Specifications (Label gốc, Type UI, Bắt buộc, Validation Rules, Ghi chú)
### 5.2. Quan Sát Mockup & Bất Nhất Với Document

## 6. Phụ Thuộc & Business Rules Tổng Hợp (Dependencies)
### 6.1. [Ticket phụ thuộc / Đối chiếu Feature Catalog hiện tại]
### 6.2. Business Rules tổng hợp

## 7. Các Điểm Mơ Hồ và Rủi Ro
### 7.1. Điểm Mơ Hồ (Ambiguities — AMB-XX)
(Bảng: Mã, Câu hỏi, Nguy cơ, Mức độ)
### 7.2. Rủi Ro Kiểm Thử (Testing Risks — RISK-XX)
(Bảng: Mã, Rủi ro, Mô tả, Cách giảm thiểu)

## 8. Ma Trận Trạng Thái (nếu applicable)
(Bảng state → behavior)

## 9. Tóm Tắt Acceptance Criteria (Checklist)
(Checkbox nhóm theo chức năng)

## 10. Khuyến Nghị Cho Kiểm Thử
(Danh sách gợi ý trọng tâm — KHÔNG phải test cases)
```

---

## Quy Tắc Quan Trọng

- **KHÔNG sinh test cases** — workflow này chỉ phân tích yêu cầu.
- **KHÔNG tự suy diễn business logic** khi tài liệu không nói rõ — đưa toàn bộ vào mục `AMB-XX`.
- **Giữ nguyên chuỗi UI gốc** (Tiếng Nhật / đa ngôn ngữ) trong document/mockup.
- **An toàn dữ liệu:** Không in thông tin nhạy cảm (credentials, token, connection string); không để sót file tạm ngoài `/tmp/`.
- Viết bằng **Tiếng Việt**, format Markdown chuẩn, xuất Artifact.

---

## Mối Quan Hệ Với Workflows Khác

| Sau khi phân tích xong | Workflow tiếp theo |
|---|---|
| Cần khảo sát thêm màn hình thực tế trên trình duyệt để viết Spec | `/generate_spec_from_url` |
| Cần sinh bộ Test Case chuẩn bảng 9 cột (Quick hoặc Interactive RBT) | `/generate_testcases_from_requirements` |
| Cần sinh automation scripts từ bộ Test Case đã có | `/generate_automation_from_testcases` |
