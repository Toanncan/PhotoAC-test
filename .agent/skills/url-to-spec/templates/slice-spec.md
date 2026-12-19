# Đặc tả phân mảnh chức năng (Feature Slice): {{slice_name}}

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | {{slice_doc_id}} |
| Template version | v1.0 |
| Spec version | 1.0 |
| Loại Spec | Feature Slice (Sub-Screen) |
| Screen Tier | {{screen_tier}} |
| Trạng thái | Draft |
| Site / Môi trường / Viewport | {{site}} (`{{locale}}`) — {{env}} (`{{host}}`) — {{device_scope}} {{browser}} {{viewport}} |
| Khảo sát / Tham chiếu | {{surveyor}}, {{survey_date}} — Hub: `{{hub_doc_id}}` ([{{hub_file}}](./{{hub_file}})) |
| DOM Companion | {{dom_companion_link}} |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | {{survey_date}} | {{surveyor}} | [content] Khởi tạo Feature Slice | Draft |

## 1. Phạm vi phân mảnh (Slice Scope)
| Mục | Giá trị |
|---|---|
| Hub Spec cha | `{{hub_doc_id}}` ([{{hub_file}}](./{{hub_file}})) |
| URL Route kế thừa | `{{route_path}}` |
| Trigger mở / Điều kiện hiển thị | {{slice_trigger}} |
| Role áp dụng | Kế thừa từ `{{hub_doc_id}}` ({{role_override_or_inherit}}) |
| Ngoài phạm vi | Toàn bộ vùng ngoài cụm này (xem `{{hub_doc_id}}`) |

## 2. Điều kiện dữ liệu riêng của cụm
| Mục | Giá trị |
|---|---|
| Dữ liệu cần chuẩn bị | {{slice_data_preconditions}} |
| Lưu ý an toàn dữ liệu | {{slice_data_safety}} |

## 3. Luồng & Trạng thái cụm (Slice Flow & States)
**Luồng chính (Happy Path):**
1. {{step_1}}
2. {{step_2}}

| ID | Trạng thái | Điều kiện xuất hiện & Hiển thị chính |
|---|---|---|
| {{state_id}} | {{state_name}} | {{state_desc}} |

## 4. Thành phần giao diện & Quy tắc nhập liệu
### 4.1 Thành phần tương tác
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| {{fld_id}} | {{label}} | {{type}} | {{required}} | {{default_options}} | {{field_rules}} |

### 4.2 Dữ liệu hiển thị chỉ đọc
| ID | Vùng / Cột hiển thị | Kiểu / Format | Sort | Ghi chú hiển thị |
|---|---|---|---|---|
| {{col_fld_id}} | {{column_name}} | {{format}} | {{sort}} | {{note}} |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref |
|---|---|---|
| {{br_id}} | {{rule}} | {{br_ref}} |

## 6. Danh mục thông báo (Message Catalog)
| ID | Điều kiện hiển thị | Text nguyên văn | Loại (Nguồn) | Vị trí |
|---|---|---|---|---|
| {{msg_id}} | {{trigger}} | `{{message_text}}` | {{msg_type_source}} | {{location}} |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
| ID | Kịch bản kiểm thử (`Given → When → Then`) | Loại | Priority | Ref |
|---|---|---|---|---|
| {{ac_id}} | **Given** {{given}} ➔ **When** {{when}} ➔ **Then** {{then}} | {{ac_type}} | {{priority}} | {{ac_refs}} |

## 8. Bug nghi ngờ & Điểm cần xác nhận (Open Issues)
*(Ký hiệu: `OBS-Anomaly` = nghi bug UI · `OBS-Legacy` = hành vi cũ ổn định · `AS` = chưa kiểm chứng thực tế · `[DOM-only]` = mới đọc từ mã trang, chưa chạy thực tế.)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
| {{issue_id}} | {{issue_type}} | {{content}} | {{impact_refs}} | {{severity_ticket}} | Open |
