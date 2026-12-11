# Đặc tả luồng: {{flow_name}}

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | {{doc_id}} |
| Template version | v2.2 |
| Spec version | 1.0 |
| Loại Spec | Flow (E2E) |
| Trạng thái | Draft |
| Site & Locale | {{site}} (`{{locale}}`) |
| Môi trường & Host | {{env}} (`{{host}}`) |
| Build/Version | {{build}} |
| Thiết bị / Browser / Viewport | {{device_scope}} — {{browser}}, {{viewport}} |
| Khảo sát (Người, ngày) | {{surveyor}}, {{survey_date}} |
| Review (Người, ngày) | - |
| Duyệt (Người, ngày) | - |
| Dev confirm (Người, ngày) | - |
| Tham chiếu requirement | {{requirement_ref}} |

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
| Console/Network | {{console_network}} |
| Dọn dẹp dữ liệu test (Cleanup Route) | {{cleanup_route}} |

## 2. Sơ đồ chuyển màn hình
```mermaid
flowchart TD
    S1["{{doc_id_1}}<br/>{{screen_1_label}}"] -->|"{{transition_label}}"| S2["{{doc_id_2}}<br/>{{screen_2_label}}"]
```

| Bước | Nhánh / Biến thể (Variant) | Màn hình (Doc ID) | Hành động kích hoạt | Màn hình kế tiếp (Doc ID) | Hành vi bỏ dở / Quay lại |
|---|---|---|---|---|---|
| 1 | {{variant}} | `{{doc_id_1}}` | {{action}} | `{{doc_id_2}}` | {{abandon_back}} |

## 3. Ma trận đồng bộ dữ liệu xuyên màn
| Dữ liệu | Nguồn (`Doc ID#FLD-xx`) | Chuỗi điểm chạm (Màn hình / Email / File xuất) | Chuyển đổi định dạng & Quy tắc đối chiếu |
|---|---|---|---|
| {{data_name}} | `{{doc_id_1}}#{{src_fld_id}}` | `{{doc_id_2}}#{{dst_fld_id}}` | {{format_transform_and_rule}} |

## 4. Tiêu chí nghiệm thu E2E (Cross-Screen AC)
- **{{e2e_ac_id}} ({{scenario_name}})** — Loại: `Cross-Screen` — Priority: `{{priority}}` — Ref: `{{e2e_refs}}`
  - **Given:** {{given}}
  - **When:** {{when}}
  - **Then:** {{then}}

## 5. Điểm cần xác nhận cấp luồng (Open Issues)
| ID | Loại | Nội dung | Vì sao cần xác nhận | Ảnh hưởng tới | Trạng thái |
|---|---|---|---|---|---|
| {{issue_id}} | {{issue_type}} | {{content}} | {{reason}} | {{impact_refs}} | Open |
