# Đặc tả luồng: {{flow_name}}

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | {{doc_id}} |
| Template version | v1.0 |
| Spec version | 1.0 |
| Loại Spec | Flow (E2E) |
| Screen Tier | Tier 1 (Core) |
| Trạng thái | Draft |
| Site / Môi trường / Viewport | {{site}} (`{{locale}}`) — {{env}} (`{{host}}`) — {{device_scope}} {{browser}} {{viewport}} |
| Khảo sát / Tham chiếu | {{surveyor}}, {{survey_date}} — {{requirement_ref}} |
| DOM Companion | - |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | {{survey_date}} | {{surveyor}} | [content] Khởi tạo | Draft |

## 1. Phạm vi & Điều kiện tiên quyết liên màn
| Mục | Giá trị |
|---|---|
| Role tham gia | {{roles}} |
| Mục đích luồng | {{purpose}} |
| Screen Spec thành phần | `{{doc_id_1}}` ([{{file_1}}]({{rel_path_1}})), `{{doc_id_2}}` ([{{file_2}}]({{rel_path_2}})) |
| Điều kiện tiên quyết liên màn | {{preconditions}} |
| Tích hợp & Múi giờ nghiệp vụ | {{cross_system_timezone}} |
| Dọn dẹp dữ liệu test (Cleanup Route) | {{cleanup_route}} |

## 2. Sơ đồ chuyển màn hình
```mermaid
flowchart TD
    S1["{{doc_id_1}} — {{screen_1_label}}"] -->|"{{transition_label}}"| S2["{{doc_id_2}} — {{screen_2_label}}"]
```

| Bước | Nhánh / Biến thể (Variant) | Màn hình (Doc ID) | Hành động kích hoạt | Màn hình kế tiếp (Doc ID) | Hành vi bỏ dở / Quay lại |
|---|---|---|---|---|---|
| 1 | {{variant}} | `{{doc_id_1}}` | {{action}} | `{{doc_id_2}}` | {{abandon_back}} |

## 3. Ma trận đồng bộ dữ liệu xuyên màn
| Dữ liệu | Nguồn (`Doc ID#FLD-xx`) | Chuỗi điểm chạm (Màn hình / Email / File xuất) | Chuyển đổi định dạng & Quy tắc đối chiếu |
|---|---|---|---|
| {{data_name}} | `{{doc_id_1}}#{{src_fld_id}}` | `{{doc_id_2}}#{{dst_fld_id}}` | {{format_transform_and_rule}} |

## 4. Tiêu chí nghiệm thu E2E (Cross-Screen AC)
| ID | Kịch bản nghiệm thu E2E (`Given → When → Then`) | Loại | Priority | Ref |
|---|---|---|---|---|
| {{e2e_ac_id}} | **Given** {{given}} ➔ **When** {{when}} ➔ **Then** {{then}} | Cross-Screen | {{priority}} | {{e2e_refs}} |

## 5. Bug nghi ngờ & Điểm cần xác nhận cấp luồng (Open Issues)
*(Ký hiệu: `OBS-Anomaly` = nghi bug UI · `OBS-Legacy` = hành vi cũ ổn định · `AS` = chưa kiểm chứng thực tế · `[DOM-only]` = mới đọc từ mã trang, chưa chạy thực tế.)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
| {{issue_id}} | {{issue_type}} | {{content}} | {{impact_refs}} | {{severity_ticket}} | Open |
