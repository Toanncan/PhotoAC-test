# Đặc tả chức năng: {{screen_name}}

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | {{doc_id}} |
| Template version | v1.0 |
| Spec version | 1.0 |
| Loại Spec | {{spec_type}} |
| Screen Tier | {{screen_tier}} |
| Trạng thái | Draft |
| Site / Môi trường / Viewport | {{site}} (`{{locale}}`) — {{env}} (`{{host}}`) — {{device_scope}} {{browser}} {{viewport}} |
| Khảo sát / Tham chiếu | {{surveyor}}, {{survey_date}} — {{requirement_ref}} |
| DOM Companion | {{dom_companion_link}} |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | {{survey_date}} | {{surveyor}} | [content] Khởi tạo | Draft |

## 1. Tổng quan & Phân quyền (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `{{url}}` |
| URL Route | `{{route_path}}` |
| Tiêu đề / Header | {{page_title_header_state}} |
| Role khảo sát | {{roles}} |
| Mục đích & Đường vào | {{purpose_and_entry}} |
| Lưu ý nghiệp vụ | {{business_notes}} |
| Ngoài phạm vi | {{out_of_scope}} |

### 1.1 Truy cập & Phân quyền (Access Matrix)
| Hành vi / Thành phần | {{role_1}} | {{role_2}} |
|---|---|---|
| Truy cập trực tiếp URL | {{result_1}} | {{result_2}} |

### 1.2 Màn hình liên kết
| Trigger | Màn đích (Doc ID hoặc URL) | Cách mở | Điều kiện / Khi quay lại |
|---|---|---|---|
| {{trigger}} | {{target}} | {{open_mode}} | {{condition_and_back}} |

### 1.3 Tham số URL & Chế độ màn hình (Query Params / Modes)
| Param / Mode | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên |
|---|---|---|---|
| `{{param_name}}` | {{valid_values}} | {{default_value}} | {{invalid_boundary_behavior}} |

- **Giữ trạng thái lọc (State Preservation):** {{state_preservation_summary}}

### 1.4 Feature Slices (Sub-Specs)
| Doc ID | Phạm vi cụm / Modal | Số FLD | File Spec | DOM Companion |
|---|---|---|---|---|
| `{{slice_doc_id}}` | {{slice_scope}} | {{slice_fld_count}} | [{{slice_file}}](./{{slice_file}}) | [{{slice_dom_file}}](./_dom/{{slice_dom_file}}) |

## 2. Điều kiện dữ liệu kiểm thử (Preconditions)
| Mục | Giá trị |
|---|---|
| Tài khoản / Role cần có | {{accounts}} |
| Dữ liệu cần chuẩn bị | {{data_and_assets}} |
| Lưu ý an toàn dữ liệu | {{data_safety_note}} |

## 3. Luồng sử dụng & Trạng thái màn hình
**Luồng chính (Happy Path):**
1. {{step_1}}
2. {{step_2}}

| ID | Trạng thái màn hình / Modal | Điều kiện xuất hiện & Hiển thị chính |
|---|---|---|
| {{state_id}} | {{state_name}} | {{state_desc}} |

- **Reload (F5) / Back-Forward:** {{page_resilience_summary}}

## 4. Thành phần giao diện & Quy tắc nhập liệu
**Bản đồ vùng UI:**
- `4.1.1` {{region_1_summary}}
- `4.1.2` {{region_2_summary}}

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

## A. Vòng đời trạng thái dữ liệu (Data State Lifecycle)
| Từ trạng thái | Sự kiện / Điều kiện | Sang trạng thái | Hành động cho phép |
|---|---|---|---|
| {{from_state}} | {{event}} | {{to_state}} | {{allowed_actions}} |

## B. Ma trận Tải xuống & Hạn mức (Download & Quota Matrix)
| ID | Role | Định dạng / Biến thể | Điều kiện & Hạn mức | Kết quả mong đợi | Tên file / Định dạng | Lịch sử / Quota |
|---|---|---|---|---|---|---|
| {{dl_id}} | {{role}} | {{variant}} | {{condition_quota}} | {{expected_result}} | {{file_name_format}} | {{history_quota}} |

## C. Đầu ra Xuất file / Email / Bảng tính (Output & Calculation Spec)
### C.1 Cấu trúc File xuất / Email (PDF, CSV, Excel, Email)
| ID | Loại đầu ra | Pattern tên file / Subject nguyên văn | Vùng / Cột dữ liệu & Format bắt buộc | Điều kiện phát sinh & Phạm vi |
|---|---|---|---|---|
| {{out_id}} | {{output_type}} | `{{pattern_or_subject}}` | {{fields_columns}} | {{encoding_scope_trigger}} |

### C.2 Bảng tính / Giá / Chiết khấu (Calculation & Pricing Matrix)
| ID | Hạng mục / Gói | Đầu vào / Điều kiện áp dụng | Công thức & Quy tắc làm tròn | Ví dụ đối chiếu (`input → output` giả) |
|---|---|---|---|---|
| {{calc_id}} | {{item_name}} | {{condition}} | {{formula_rounding}} | {{sample_io}} |
