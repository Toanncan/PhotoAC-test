# Technical & DOM Companion: {{screen_name}}

| Mục | Giá trị |
|---|---|
| Spec tham chiếu | `{{doc_id}}` ([{{spec_file}}]({{spec_rel_path}})) |
| URL Route | `{{route_path}}` |
| Cập nhật lần cuối | {{survey_date}} ({{surveyor}}) |
| Vai trò tài liệu | Tài liệu kỹ thuật cho Automation QA (Playwright) & Dev (API, Repeatability, Bug Root-Cause) — sau khi POM vận hành, **code POM là SSOT selector** |

## 1. Container & Scope Hooks
| ID | Vai trò vùng / Container | Locator ưu tiên | Stable CSS Fallback | Kiểm chứng Count / Ghi chú Scope |
|---|---|---|---|---|
| SCOPE-01 | {{scope_role}} | `{{scope_locator}}` | `{{scope_css}}` | {{count_and_scope_note}} |

## 2. DOM Hooks & Assertion Targets (Automation-Ready)
| Ref (FLD/ST/MSG/SCOPE) | Semantic Locator ưu tiên | Stable CSS Fallback | Widget / Interaction Trap | Wait / Sync Signal |
|---|---|---|---|---|
| {{ref_id}} | `{{semantic_locator}}` | `{{css_fallback}}` | {{interaction_trap}} | {{wait_signal}} |

## 3. API / Network & Mutation Repeatability
| Trigger (Ref) | Phản hồi UI | Network (Method / Endpoint / Status) | Giữ sau reload? | Tác động dữ liệu & Repeatability |
|---|---|---|---|---|
| {{trigger_ref}} | {{ui_response}} | {{network}} | {{persisted}} | {{data_impact_repeatability}} |

## 4. Automation Testability, DOM Hygiene & Dev Bug Notes
| Hạng mục | Nội dung kỹ thuật |
|---|---|
| Automation Setup & Blockers | {{automation_setup_blockers}} |
| Cross-Browser & Widget Notes | {{cross_browser_notes}} |
| Console / Network bất thường | {{console_network_anomaly}} |
| Dev Root-Cause (Ánh xạ `OBS-xx`) | {{dev_bug_notes}} |
| DOM Hygiene & Technical Anomalies | {{dom_hygiene_notes}} |
| Nguồn đối chiếu White-box | {{whitebox_source}} |
