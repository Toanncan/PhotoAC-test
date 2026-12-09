---
description: Truy cập URL thực tế trên Desktop (1920x1080) bằng Playwright MCP hoặc Browser Subagent, khảo sát UI/Validation/State và xuất Functional Spec chuẩn Markdown tại <site>/docs/specs/.
---

> **BẮT BUỘC (MANDATORY SKILL & RULES):** Trước khi bắt đầu, bạn PHẢI nạp và tuân thủ:
> - Skill **`.agent/skills/url-to-spec/SKILL.md`** — Quy trình khảo sát URL, tương tác an toàn, cấu trúc 6 mục Functional Spec và quy tắc chống ghi đè đa vai trò
> - Rules: `.agent/rules/automation_rules.md` và Feature Catalog tại `.agent/rules/features/README.md`

# Workflow: Sinh Functional Spec từ URL Thực Tế

Workflow này điều phối việc khảo sát trực tiếp một URL đang chạy trên trình duyệt Desktop (`1920x1080`), kiểm chứng các trạng thái UI/Validation/Business Rules thực tế và xuất tài liệu đặc tả chức năng (**Functional Specification**) chuẩn Markdown tại `<site>/docs/specs/`.

> **Phân biệt phạm vi với `/analyze_requirement_document`:**
> - Dùng **`/generate_spec_from_url`** khi đầu vào là **URL màn hình đang chạy** cần reverse-engineer thành Functional Spec chuẩn.
> - Dùng **`/analyze_requirement_document`** khi đầu vào là **Jira ticket / file `.doc` / mockup**.

---

## Input Cần Thu Thập

| # | Input | Bắt buộc | Ví dụ |
|---|---|---|---|
| 1 | **URL cần khảo sát** | Có | `https://www.ac-illust.com/creator/upload.php` |
| 2 | **Site & User Role** | Có | `Illust-AC` (`illust-ac/`) hoặc `Photo-AC` (`photo-ac/`); `Guest` / `Free User` / `Premium User` / `Creator` |
| 3 | **Môi trường** | Khuyến khích | `Staging` hay `Production` (để áp dụng ranh giới an toàn tương tác) |
| 4 | **Phạm vi khảo sát** | Tùy chọn | 1 màn hình (Screen Spec) hay luồng dài ≥ 3 màn hình (Flow Spec `*-e2e-spec.md`); mặc định Desktop `1920x1080` |

Nếu thiếu URL hoặc chưa rõ Role cần khảo sát, hỏi user trước khi bắt đầu.

---

## Các Bước Thực Hiện (4 Bước)

### Bước 1: Kiểm Tra Feature Catalog & File Spec Hiện Có

1. Kiểm tra `.agent/rules/features/` xem đã có catalog của tính năng tương ứng chưa (`search.md`, `download.md`, `creator.md`, `auth.md`) để nắm bối cảnh khác biệt giữa Photo-AC và Illust-AC. Nếu chưa có, coi **giao diện thực tế tại URL là nguồn sự thật duy nhất**.
2. Kiểm tra file đích `<site>/docs/specs/<ten-chuc-nang>-spec.md`:
   - Nếu **đã tồn tại** (do đã khảo sát Role khác trước đó), **bắt buộc đọc trước** để cập nhật/bổ sung vào bảng **Behavior Matrix theo Role**, tuyệt đối không ghi đè làm mất nội dung cũ.

### Bước 2: Truy Cập & Khảo Sát Trực Quan Trên Desktop (`1920x1080`)

1. **Chọn công cụ trình duyệt theo `.agent/skills/url-to-spec/SKILL.md §1`:**
   - Ưu tiên **Playwright MCP** (`browser_navigate(url)` ➔ `browser_resize(1920, 1080)` ➔ chờ SPA render xong ➔ `browser_snapshot`) khi cần soi sâu DOM attributes, Network, Console.
   - Dùng **Browser Subagent** khi cần user đăng nhập thủ công trực quan hoặc tương tác nhiều bước phức tạp (yêu cầu trả về đầy đủ URL sau redirect, text UI gốc, dropdown options, validation messages và lỗi Console/Network).
2. **Xử lý cổng chặn & Quảng cáo:**
   - Gặp **Login / HTTP Basic Auth / CAPTCHA / anti-bot gate** ➔ **dừng lại ngay** để user thao tác thủ công.
   - Tuyệt đối không đọc/sửa/xóa `.auth/*.json` và không in credentials/token.
   - Đóng banner cookie / Google Vignette Ads che màn hình; phân biệt rõ quảng cáo vs modal/popover nghiệp vụ.

### Bước 3: Tương Tác Thăm Dò An Toàn & Ghi Nhận Kỹ Thuật

1. **An toàn thao tác (CRITICAL):**
   - **TUYỆT ĐỐI KHÔNG** xóa dữ liệu thật, thanh toán thật hoặc submit tạo dữ liệu rác trên **Production**.
   - Chỉ thực hiện Submit hoàn chỉnh trên **Test/Staging** khi user cho phép (trên Photo-AC Detail/Download ưu tiên tác phẩm của `ACworks` `ID: 1651238`).
2. **Khảo sát đầy đủ theo `.agent/skills/url-to-spec/SKILL.md §2–§3`:**
   - Kiểm tra các HTML attributes ẩn (`required`, `minlength`, `maxlength`, `min`, `max`, `pattern`, `accept`, `disabled`, `readonly`, `target="_blank"`) và ghi nhận **selector gợi ý** (`#id`, `name`, `role`, `data-testid`) ngay trong bảng Mục 3.
   - Thử validation client-side an toàn (trống toàn bộ, thiếu nhóm trường, chọn giá trị/file phụ để lộ conditional fields, mở dropdown lấy đủ options) nhằm giảm thiểu `[Assumption]`.
   - Ghi nhận **URL Route**, **Query Parameters**, **màn hình liên kết** (Cross-Screen Mức 1/2) và ngắn gọn **AJAX/POST endpoint nghiệp vụ chính** (bỏ qua third-party analytics/tracking).
   - Mọi hành vi không thể kiểm chứng trực tiếp trên UI phải gắn rõ nhãn **`[Assumption / Cần xác nhận với PO/Dev]`**.

### Bước 4: Xuất File Spec Markdown, Dọn Dẹp & Báo Cáo

1. **Lưu file đúng đường dẫn chuẩn (KHÔNG tạo thư mục `e2e/`):**
   - Screen Spec: `<site>/docs/specs/<ten-chuc-nang>-spec.md`
   - Flow Spec (chỉ cho Mức 2 ≥ 3 màn hình): `<site>/docs/specs/<ten-luong>-e2e-spec.md`
2. Đảm bảo đủ **6 mục chuẩn** của `url-to-spec` (Overview + Behavior Matrix theo Role, User Flow & UI States, UI & Field Specifications, Business Rules, Technical & Network Notes, Acceptance Criteria dạng Given-When-Then `AC-01`...), viết **Tiếng Việt** nhưng **giữ nguyên 100% chuỗi UI gốc** (Tiếng Nhật/đa ngôn ngữ) và **không chèn hướng dẫn code automation** vào file Spec.
3. **Dọn dẹp file tạm** (kể cả file test upload tạm trong `.playwright-mcp/` nếu có).
4. Trong câu trả lời cho user: gắn link tới file Spec vừa tạo, tóm tắt điểm nổi bật & danh sách `[Assumption / Cần xác nhận với PO/Dev]`, đề xuất tạo Feature Catalog nếu là tính năng hoàn toàn mới, và xuất **`🧹 Cleanup Summary`**.

---

## Mối Quan Hệ Với Workflows Khác

| Sau khi có Functional Spec | Workflow tiếp theo |
|---|---|
| Sinh bộ Test Case chuẩn bảng 9 cột từ file Spec vừa tạo | `/generate_testcases_from_requirements` |
| Automate trực tiếp UI flow không qua bước viết Test Case | `/generate_automation_from_ui_flow` |
