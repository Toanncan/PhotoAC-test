---
name: requirements-analyzer
description: Phân tích tài liệu yêu cầu (Jira, .doc/.md, User Story, Mockup) — trích xuất Acceptance Criteria, Field Specs, Business Rules, điểm mơ hồ (AMB-XX) và rủi ro (RISK-XX); KHÔNG sinh test cases.
---

# Kỹ Năng Phân Tích Yêu Cầu (Requirement Document Analysis)

Phân tích **tài liệu yêu cầu có sẵn** (Jira tickets, file `.doc`/`.md`, user stories, design mockups/screenshots) và xuất Artifact phân tích chi tiết. **KHÔNG sinh test cases** — chỉ tập trung hiểu nghiệp vụ, phân rã Acceptance Criteria, trích xuất Field Specifications và phát hiện điểm mơ hồ (`AMB-XX`) / rủi ro (`RISK-XX`) để làm rõ với PO/BA/Dev.

> **Phân biệt phạm vi với `/url-to-spec`:**
> - Dùng **`/requirements-analyzer`** khi đầu vào là **tài liệu yêu cầu / Jira ticket / `.doc` / mockup**.
> - Dùng **`/url-to-spec`** khi đầu vào là **URL màn hình đang chạy** cần khảo sát DOM trực tiếp trên trình duyệt để viết Functional Spec.

---

## Đầu Vào (Input)

| # | Input | Bắt buộc | Mô tả |
|---|---|---|---|
| 1 | **Requirement document** | Có | File `.doc`, `.md`, URL Jira, hoặc nội dung mô tả yêu cầu |
| 2 | **Mockup / Screenshot** | Khuyến khích | Hình ảnh UI design, wireframe hoặc ảnh màn hình hiện tại |
| 3 | **Tickets liên quan** | Tùy chọn | Các ticket phụ thuộc hoặc tham chiếu trong AC |
| 4 | **Ứng dụng / Site áp dụng** | Khuyến khích | Tên ứng dụng/site (đọc mặc định từ `.agent/rules/project_profile.md` nếu có) |

*(Nếu chỉ có document không có mockup, vẫn phân tích đầy đủ từ document; nếu có mockup/screenshot, đối chiếu chi tiết để phát hiện bất nhất.)*

---

## Quy Trình Thực Hiện (6 Bước)

1. **Thu thập, đọc hiểu & đối chiếu ngữ cảnh hệ thống:**
   - Đọc toàn bộ requirement document (nếu `.doc` export HTML từ Jira thì trích xuất sạch nội dung; **không bỏ qua Jira comments**), mockup/screenshot và tickets liên quan.
   - Ghi nhận metadata: Ticket ID, Type, Priority, Status, Reporter, Assignee, Fix Version, Sprint, Labels.
   - Đọc `.agent/rules/project_profile.md` (nếu có) để nắm danh sách Role, lưu ý ngôn ngữ UI đặc thù; đối chiếu Feature Catalog tại `.agent/rules/features/` và Spec `As-Is` hiện có tại `<site>/docs/specs/` (sinh từ `/url-to-spec`) để phát hiện conflict theo từng Role và trích xuất **Impact Analysis** theo các mã `FLD-xx` / `BR-xx` / `AC-xx` / `Tích hợp liên hệ thống` hiện hữu đang bị thay đổi.
2. **Trích xuất thông tin cốt lõi:**
   - Lập bảng **Tổng quan Ticket**, trích xuất **User Story** (*"As a... I want... So that..."*), **Phạm vi áp dụng (Scope & Roles)** và phân rã **Acceptance Criteria** thành nhóm logic (giữ nguyên **100% chuỗi UI gốc** của ứng dụng; tuân thủ lưu ý ngôn ngữ đặc thù trong `project_profile.md §3` nếu có).
3. **Phân tích UI & Đặc tả Trường Dữ Liệu (Field Specifications):**
   - Mô tả layout & components từ mockup/document (Header, Sidebar, Forms, Tables, Modals, Buttons, Dropdowns, Tabs).
   - Lập bảng Field Specifications: `Tên trường (Label gốc trên UI)` | `Loại (Type UI)` | `Bắt buộc` | `Validation Rules / Giá trị mặc định` | `Ghi chú`.
   - Đối chiếu **Mockup vs Document** để liệt kê mọi điểm không nhất quán.
4. **Phân tích Dependencies & Business Rules:**
   - Tóm tắt từng ticket/feature phụ thuộc và tổng hợp Business Rules (đánh dấu rõ nguồn: ticket chính vs ticket phụ thuộc vs hệ thống hiện tại).
5. **Phát hiện Điểm Mơ Hồ (`AMB-XX`) & Rủi Ro (`RISK-XX`) — Trọng Tâm:**
   - **Ambiguities (`AMB-XX`):** Bảng `Mã (AMB-01...)` | `Câu hỏi cần làm rõ` | `Nguy cơ nếu chưa chốt` | `Mức độ (Cao / Trung bình / Thấp)`. Soát kỹ từ khóa mơ hồ (*"where applicable"*, *"as needed"*, *"similar to"*, *"etc."*), thiếu validation/edge case/phân quyền Role, bất nhất mockup vs document hoặc conflict với Feature Catalog. *(Các mã `AMB-XX` chưa giải đáp sẽ ánh xạ trực tiếp sang `[CL-xx]` ở `/spec-to-testcase`.)*
   - **Testing Risks (`RISK-XX`):** Bảng `Mã (RISK-01...)` | `Tên rủi ro` | `Mô tả` | `Cách giảm thiểu`.
6. **Tổng hợp, xuất Artifact & Dọn dẹp:**
   - Lập **Ma trận trạng thái** (nếu có), **Checklist AC** và **Khuyến nghị kiểm thử** (KHÔNG phải test cases).
   - Xuất Artifact Markdown theo template 10 mục bên dưới (copy ảnh vào thư mục artifacts nếu cần embed), xóa mọi file trung gian tạm và xuất **`🧹 Cleanup Summary`**.

---

## Cấu Trúc Output (Template Artifact 10 Mục)

```markdown
# Phân Tích Requirement: [TICKET-ID]
## [Ticket Title]

## 1. Tổng Quan Ticket
## 2. User Story
## 3. Phạm Vi Áp Dụng (Scope & Roles)
## 4. Acceptance Criteria — Phân Tích Chi Tiết
## 5. Đặc Tả Trường Dữ Liệu & Phân Tích Mockup
### 5.1. Bảng Field Specifications
### 5.2. Quan Sát Mockup & Bất Nhất Với Document
## 6. Phụ Thuộc & Business Rules Tổng Hợp (Dependencies)
## 7. Các Điểm Mơ Hồ và Rủi Ro
### 7.1. Điểm Mơ Hồ (Ambiguities — AMB-XX)
### 7.2. Rủi Ro Kiểm Thử (Testing Risks — RISK-XX)
## 8. Ma Trận Trạng Thái (nếu applicable)
## 9. Tóm Tắt Acceptance Criteria (Checklist)
## 10. Khuyến Nghị Cho Kiểm Thử
```

---

## Quy Tắc Bắt Buộc & Liên Kết Skills
- **KHÔNG sinh test cases** và **KHÔNG tự suy diễn business logic** khi tài liệu không nói rõ — đưa toàn bộ vào `AMB-XX`.
- Viết bằng **Tiếng Việt**, giữ nguyên **100% chuỗi UI gốc**; không in thông tin nhạy cảm và không để sót file tạm ngoài `/tmp/`.
- **Mối quan hệ với Skills khác:**
  - Cần khảo sát màn hình thực tế trên trình duyệt để dựng Spec `As-Is` làm Regression Baseline (hoặc đối chiếu Impact Analysis khi có thay đổi lên màn hình legacy) ➔ `/url-to-spec`
  - Cần sinh bộ Test Case chuẩn bảng 9 cột (Quick hoặc Interactive RBT) ➔ `/spec-to-testcase`
  - Cần sinh automation scripts từ bộ Test Case đã có ➔ `/testcase-to-automation`
