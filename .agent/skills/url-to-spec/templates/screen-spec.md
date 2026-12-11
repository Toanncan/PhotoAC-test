# Đặc tả chức năng: {{screen_name}}

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | {{doc_id}} |
| Template version | v2.2 |
| Spec version | 1.0 |
| Loại Spec | {{spec_type}} |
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

## 1. Tổng quan chức năng (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `{{url}}` |
| URL Route & Query Params | `{{route_query}}` |
| Page Title / H1 & Header State | {{page_title_header_state}} |
| Role khảo sát | {{roles}} |
| Điều kiện hệ thống lúc khảo sát (Survey Context) | {{survey_context}} |
| Mục đích chức năng | {{purpose}} |
| Đường vào (Entry point) | {{entry_point}} |
| Console/Network | {{console_network}} |
| Ngoài phạm vi | {{out_of_scope}} |
| Chưa khảo sát được | {{not_surveyed}} |

### 1.1 Truy cập & Phân quyền (Access & Behavior Matrix)
| Hành vi / Thành phần | {{role_1}} | {{role_2}} |
|---|---|---|
| Truy cập trực tiếp URL | {{result_1}} | {{result_2}} |

### 1.2 Màn hình liên kết
| Trigger (FLD) | Màn đích (Doc ID hoặc URL) | Cách mở | Data truyền / Điều kiện | Hành vi Back / Cancel |
|---|---|---|---|---|
| {{trigger_fld}} | {{target}} | {{open_mode}} | {{data_passed}} | {{back_behavior}} |

### 1.3 URL Query Parameters & Chế độ màn hình (Modes)
| Param / Mode | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên | Ảnh hưởng UI (FLD/ST) |
|---|---|---|---|---|
| `{{param_name}}` | {{valid_values}} | {{default_value}} | {{invalid_boundary_behavior}} | {{ui_impact}} |

## 2. Điều kiện tiên quyết & Dữ liệu cần có (Preconditions & Test Data)
| Mục | Giá trị |
|---|---|
| Tài khoản/Role cần có | {{accounts}} |
| Trạng thái dữ liệu cần có | {{data_state}} |
| Tài sản / File / Dữ liệu test cần chuẩn bị | {{test_assets}} |
| Dữ liệu đã tạo/đổi khi khảo sát & cách dọn | {{created_changed_data}} |
| Tác dụng phụ đã kích hoạt (email, thông báo, webhook) | {{side_effects}} |
| Lưu ý khả năng tự động hóa (Testability & Blockers) | {{testability_blockers}} |

## 3. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
**Happy Path** *(Chi tiết nghiệm thu: {{happy_path_ac_ref}})*:
1. {{step_1}}
2. {{step_2}}

| ID | Trạng thái | Mô tả / Điều kiện xuất hiện |
|---|---|---|
| {{state_id}} | {{state_name}} | {{state_desc}} |

### 3.1 Hành vi cấp trang (Page-level Behavior)
| Hành vi | Kết quả quan sát | Ref (AC/AS) |
|---|---|---|
| Reload (F5) | {{reload_result}} | {{reload_ref}} |
| Browser Back / Forward | {{back_result}} | {{back_ref}} |
| Double-click / Double-submit | {{double_submit_result}} | {{double_submit_ref}} |
| Session hết hạn | {{session_result}} | {{session_ref}} |

## 4. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)
**Bản đồ vùng UI (UI Region Map):**
- `4.1.1` {{region_1_summary}}
- `4.1.2` {{region_2_summary}}

### 4.1 Thành phần / Trường
| ID | Label gốc trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc / Hành vi cấp field |
|---|---|---|---|---|---|
| {{fld_id}} | {{label}} | {{type}} | {{required}} | {{default_options}} | {{field_rules}} |

### 4.2 Cột dữ liệu
| ID | Tên cột gốc | Kiểu dữ liệu | Sort | Format | Ghi chú |
|---|---|---|---|---|---|
| {{col_fld_id}} | {{column_name}} | {{data_type}} | {{sort}} | {{format}} | {{note}} |

**Hành vi danh sách (List Controls):**
- **Default sort:** {{default_sort}}
- **Pagination / Page size:** {{pagination}}
- **Filter / Search:** {{filter_search}}
- **Empty state:** {{empty_state}}

### 4.3 Test Data & Boundary (Dữ liệu kiểm thử gợi ý)
| FLD | Nhóm điều kiện | Giá trị hợp lệ (ví dụ giả) | Giá trị không hợp lệ / Biên (ví dụ giả) | Kết quả / Thông báo kỳ vọng (MSG/ST) |
|---|---|---|---|---|
| {{fld_id}} | {{condition_group}} | {{valid_samples}} | {{invalid_boundary_samples}} | {{expected_msg_or_state}} |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref (FLD/ST) |
|---|---|---|
| {{br_id}} | {{rule}} | {{br_ref}} |

## 6. Danh mục thông báo (Message Catalog)
| ID | Ref (FLD/BR/ST) | Điều kiện kích hoạt | Text nguyên văn | Loại | Nguồn (Client/Server) | Vị trí hiển thị |
|---|---|---|---|---|---|---|
| {{msg_id}} | {{msg_ref}} | {{trigger}} | `{{message_text}}` | {{msg_type}} | {{msg_source}} | {{location}} |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
- **{{ac_id}} ({{scenario_name}})** — Loại: `{{ac_type}}` — Priority: `{{priority}}` — Ref: `{{ac_refs}}`
  - **Given:** {{given}}
  - **When:** {{when}}
  - **Then:** {{then}}

## 8. Điểm cần xác nhận (Open Issues)
| ID | Loại | Nội dung | Vì sao cần xác nhận | Ảnh hưởng tới | Trạng thái |
|---|---|---|---|---|---|
| {{issue_id}} | {{issue_type}} | {{content}} | {{reason}} | {{impact_refs}} | Open |

## A. Event → System Response
| Trigger (FLD) | Phản hồi UI | Network | Giữ sau reload? | Tác động dữ liệu / Quota / Email |
|---|---|---|---|---|
| {{trigger_fld}} | {{ui_response}} | {{network}} | {{persisted}} | {{data_impact}} |

## B. Ghi nhận kỹ thuật (Technical Notes)
### B.1 DOM Hooks (Automation-Ready Discovery Snapshot)
| Ref (FLD/ST/MSG) | Semantic Locator ưu tiên | Stable CSS Fallback | Widget / Interaction Trap | Wait / Sync Signal |
|---|---|---|---|---|
| {{ref_id}} | `{{semantic_locator}}` | `{{css_fallback}}` | {{interaction_trap}} | {{wait_signal}} |

### B.2 Endpoint & Hệ thống
| Loại | Nội dung |
|---|---|
| Endpoint chính | `{{method}} {{endpoint}}` — {{purpose}} |
| Nguồn đối chiếu White-box | {{whitebox_source}} |
| Console/Network bất thường | {{anomaly}} |
| Lưu ý tương tác đặc biệt | {{interaction_note}} |

## C. Vòng đời trạng thái dữ liệu (Data State Lifecycle)
| Từ trạng thái | Sự kiện/Điều kiện | Sang trạng thái | Hành động cho phép (tại trạng thái đích) |
|---|---|---|---|
| {{from_state}} | {{event}} | {{to_state}} | {{allowed_actions}} |

## D. Ma trận Tải xuống & Hạn mức (Download & Quota Matrix)
| ID | Role | Định dạng / Biến thể | Điều kiện & Hạn mức | Kết quả mong đợi (UI + file tải về) | Tên file / Định dạng | Ghi nhận lịch sử / Quota |
|---|---|---|---|---|---|---|
| {{dl_id}} | {{role}} | {{variant}} | {{condition_quota}} | {{expected_result}} | {{file_name_format}} | {{history_quota}} |

## E. Ma trận Thao tác Nội dung / Tác phẩm (Content / Item CRUD Matrix)
| ID | Thao tác (Upload / Edit / Delete) | Điều kiện & Ràng buộc file/dữ liệu | Trường cho phép sửa / Nhánh xử lý | Hiệu ứng phụ & Dọn dẹp |
|---|---|---|---|---|
| {{op_id}} | {{operation}} | {{constraints}} | {{editable_fields_or_branch}} | {{side_effects_cleanup}} |

## F. Đặc tả Đầu ra Xuất file / Email / Bảng tính (Output & Calculation Spec)
### F.1 Cấu trúc File xuất / Email (PDF, CSV, Excel, Email)
| ID | Loại đầu ra | Pattern tên file / Subject nguyên văn | Vùng / Cột dữ liệu & Format bắt buộc | Encoding / Scope / Điều kiện phát sinh |
|---|---|---|---|---|
| {{out_id}} | {{output_type}} | `{{pattern_or_subject}}` | {{fields_columns}} | {{encoding_scope_trigger}} |

### F.2 Bảng tính / Giá / Chiết khấu (Calculation & Pricing Matrix)
| ID | Hạng mục / Gói | Đầu vào / Điều kiện áp dụng | Công thức & Quy tắc làm tròn | Ví dụ đối chiếu (`input → output` giả) |
|---|---|---|---|---|
| {{calc_id}} | {{item_name}} | {{condition}} | {{formula_rounding}} | {{sample_io}} |
