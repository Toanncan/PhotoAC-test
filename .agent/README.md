# Hướng Dẫn Quản Trị & Đồng Bộ `.agent/` (Đa Máy, Team & Đa Dự Án)

Thư mục `.agent/` là **Single Source of Truth** trong Git cho toàn bộ Rules và Skills Playwright TypeScript. Mọi đường dẫn bên trong đều dùng chuẩn tương đối POSIX (`/`) để chạy đồng nhất trên cả **macOS**, **Windows** và **Linux**.

---

## 1. Kiến Trúc 2 Lớp × 3 Tầng (Tiết Kiệm Quota & Portable 100%)

`.agent/` tách rõ **Lớp Core (dùng chung cho mọi dự án Playwright)** và **Lớp Project Adapter (thay đổi theo từng dự án)**:

| Tầng | File / Thư mục | Lớp | Cơ chế nạp | Mục đích |
|---|---|---|---|---|
| **Tầng 1: Core Invariants** | `.agent/rules/automation_rules.md` | Core | `always_on`<br>(~1,000–1,250 tokens; cộng Global `GEMINI.md` + 1 pointer `model_decision` chỉ ~1,500–1,900 tokens ≈ **8–9.5%** Rules budget) | Bất biến Playwright/POM/Locator/Cleanup dùng chung cho mọi dự án + lệnh đọc `project_profile.md` *(nếu có)* khi làm task dự án. |
| **Tầng 2: Project & Contextual** | `.agent/rules/project_profile.md`<br>`.agent/rules/playwright_coding_standards.md`<br>`.agent/rules/chrome_extension_standards.md`<br>`.agent/rules/utilities_guide.md`<br>`.agent/rules/features/*.md` | Project<br>Core<br>Core<br>Project<br>Project | `model_decision`<br>`glob: "**/*.ts"`<br>`glob: "**/*qa-extension/**"`<br>On-demand pointer<br>On-demand pointer | `project_profile.md` nạp đúng lúc cần thông số riêng (Sites, Roles, Locale/IME, Blast Radius, tiêu chí 12–17); `playwright_coding_standards.md` nạp khi chạm `.ts`; `chrome_extension_standards.md` nạp khi chạm `*qa-extension/**` (tách khỏi chuẩn Playwright & `/code-review-guardian`); `utilities_guide.md` & `features/*.md` đọc theo nhu cầu (**0 tokens** mặc định) — giữ mặc định **< 10% ngân sách Rules**. |
| **Tầng 3: On-Demand Skills (9 Skills)** | `.agent/skills/*` (`/url-to-spec`, `/spec-to-testcase`, `/testcase-to-automation`, `/ui-flow-to-automation`, `/code-review-guardian`, `/requirements-analyzer`, `/framework-architect`, `/test-runner-portal`, `/chrome-qa-extension`) | Core | Progressive Disclosure (~60–75 tokens metadata/skill, thuộc Customization budget riêng) + Slash Command (`/<name>`) | Chỉ nạp toàn văn khi gõ lệnh `/<name>` hoặc khi ngữ cảnh khớp — tự đọc cấu hình dự án từ `project_profile.md`, bao trọn luồng Phân tích ➔ Spec ➔ Test Case ➔ Automation ➔ Review ➔ Scaffold ➔ Local Test Portal ➔ QA Chrome Extension. |
| **Templates** | `.agent/templates/project_profile.template.md`<br>`.agent/templates/utilities_guide.template.md`<br>`.agent/templates/features_readme.template.md` | Core | Không nạp tự động (**0 tokens**) | Bộ mẫu chuẩn project-agnostic để sao chép sang `.agent/rules/` khi áp dụng cho dự án mới. |

---

## 2. Cách Áp Dụng `.agent/` Cho Một Dự Án Playwright Mới Bất Kỳ (3 Bước)

Không cần sửa bất kỳ dòng nào trong 9 Skills hay 3 file Rules lõi (`automation_rules.md`, `playwright_coding_standards.md`, `chrome_extension_standards.md`):

1. **Sao chép `.agent/`** vào thư mục gốc của repository dự án mới.
2. **Thay hồ sơ dự án (`project_profile.md`):**
   - Copy `.agent/templates/project_profile.template.md` đè vào `.agent/rules/project_profile.md`.
   - Điền thông tin dự án mới (Single-App/Monorepo, danh sách Role & thư mục test, ngôn ngữ UI gốc, quy tắc an toàn nghiệp vụ, danh sách file Blast Radius và tiêu chí review mở rộng nếu có).
3. **Cập nhật tài liệu đặc thù dự án:**
   - Copy `.agent/templates/utilities_guide.template.md` đè vào `.agent/rules/utilities_guide.md` rồi điền các helper thực tế của dự án mới (hoặc xóa nếu chưa có).
   - Xóa các file feature cũ trong `.agent/rules/features/` (giữ nguyên `_TEMPLATE.md` đã chuẩn hóa project-agnostic), sau đó copy `.agent/templates/features_readme.template.md` đè vào `.agent/rules/features/README.md` và tạo Feature Catalog mới khi phát triển module mới.
   - *(Tùy chọn cho `/url-to-spec` & `/spec-to-testcase`)* Copy thêm `scripts/lint-specs.mjs` cùng 2 npm scripts `spec:lint` / `spec:index` trong `package.json` (hỗ trợ ghi đè danh sách host Production và liên hệ công khai bằng biến môi trường `PROD_HOSTS`, `PUBLIC_SPEC_EMAILS`, `PUBLIC_SPEC_PHONES`). Nếu chưa tích hợp linter, vẫn tự rà soát thủ công theo `REVIEW-CHECKLIST.md §2`.

> **Phạm vi áp dụng & Mở rộng đa dự án:**
> - Bộ `.agent/` này áp dụng trực tiếp cho **mọi dự án Web E2E Playwright TypeScript** (Single-App hoặc Monorepo, đa ngôn ngữ UI, Single-Role hoặc Multi-Role). Nếu dự án mới chưa có framework Playwright, chỉ cần gõ `/framework-architect` — skill sẽ tự scaffold toàn bộ cấu trúc chuẩn và khởi tạo `project_profile.md` theo yêu cầu.
> - Khi quản trị đồng thời **≥ 3 dự án Playwright**, cân nhắc đóng gói **Lớp Core** (Core Rules + 9 Skills + Templates) thành **Antigravity Plugin** hoặc **Template Repository** dùng chung để nâng cấp 1 nơi cho mọi dự án, mỗi repo chỉ giữ riêng Lớp Project Adapter (`project_profile.md`, `utilities_guide.md`, `features/`).

---

## 3. Hướng Dẫn Đồng Bộ Giữa Máy Công Ty, Máy Cá Nhân & Thành Viên Mới

### A. Thành viên mới (chưa từng cài rule tay ở Global)
- Chỉ cần `git clone` / `git pull` repo và mở bằng Antigravity.
- **KHÔNG cần copy** bất kỳ file rule nào sang `~/.gemini/config/rules/`.

### B. Máy công ty / máy cá nhân cũ (trước đây đã copy rule Playwright sang `~/.gemini/config/rules/`)
Để tránh nạp trùng lặp gây tốn quota (và giữ sạch cho các project khác ngoài Playwright), thực hiện **1 lần duy nhất** trên máy đó:
1. Chạy `git pull` trong repo.
2. Xóa các file Playwright/Photo-AC cũ trong `~/.gemini/config/rules/` (nếu có): `code_review_rules.md`, `playwright_rules.md`, `locator_strategy.md`.
3. Xóa các thư mục skill Playwright/QA thế hệ cũ trong `~/.gemini/config/skills/` (nếu có): `code_review_guardian`, `qa_automation_engineer`, `rbt_manual_testing`, `smart_locator_agent`, `test_data_generator`, `ui_debug_agent` (tránh nạp song song với 9 workspace skills do khác tên `Title Case` vs `kebab-case`).
4. Giữ `~/.gemini/GEMINI.md` gọn nhẹ (~25 dòng cho ngôn ngữ, an toàn dữ liệu và cleanup).
5. Kiểm tra **Antigravity Settings → Customizations**: mục **Rules** sẽ chỉ còn `~8–10%` ngân sách (`~1,500–1,900 / 20,000 tokens`) và mục **Skills** hiển thị đúng 9 skills chuẩn `kebab-case` (không còn bản trùng lặp từ Global).

---

## 4. Quy Ước Khi Cập Nhật Rules Về Sau (Giữ Quota Luôn < 20%)

- **KHÔNG thêm nội dung dài vào `automation_rules.md` (`always_on`)** và giữ `project_profile.md` ở `trigger: model_decision` (không lặp lại chi tiết đã có trong `features/` hoặc `utilities_guide.md`).
- Quy tắc kỹ thuật Playwright dùng chung cho mọi dự án ➔ thêm vào `.agent/rules/playwright_coding_standards.md`.
- Quy tắc chốt chặn Chrome QA Extension (MV3) dùng chung cho mọi dự án ➔ thêm vào `.agent/rules/chrome_extension_standards.md`.
- Thông số / quy tắc đặc thù của riêng dự án hiện tại (thêm site, thêm role, thêm tiêu chí review) ➔ thêm vào `.agent/rules/project_profile.md`.
- Đặc tả chi tiết theo từng tính năng ➔ thêm vào `.agent/rules/features/<feature>.md` (từ `_TEMPLATE.md`, không gắn frontmatter `trigger:`) và đăng ký vào `.agent/rules/features/README.md`.
- Quy trình review chung ➔ cập nhật `.agent/skills/code-review-guardian/SKILL.md`.
- Luôn dùng **đường dẫn tương đối** (`.agent/...`), tuyệt đối không ghi đường dẫn tuyệt đối theo máy cá nhân (`C:\`, `D:\`, `/Users/...`).

---

## 5. Checklist Tự Kiểm Định `.agent/` (Bắt Buộc Chạy Sau Mỗi Đợt Sửa Rules/Skills)

Dùng checklist cố định này mỗi khi chỉnh sửa hoặc review `.agent/` để tránh sót lỗi giữa các phiên làm việc:

- [ ] **1. Sạch Leak Ở Lớp Core:** Quét `.agent/rules/automation_rules.md`, `.agent/rules/playwright_coding_standards.md`, `.agent/rules/chrome_extension_standards.md`, `.agent/skills/*/SKILL.md`, `.agent/skills/*/references/*.md`, `.agent/templates/*.md` và `.agent/rules/features/_TEMPLATE.md` — đảm bảo **0 tên dự án, domain, ID tài khoản/dữ liệu hay helper đặc thù dự án hiện tại**.
- [ ] **2. Khớp Ground-Truth Ở Lớp Project Adapter:** Đối chiếu `project_profile.md`, `utilities_guide.md` và `features/*.md` với mã nguồn thực tế (`playwright.config.ts`, `src/fixtures/`, `src/utils/`, `dashboard/`, `ac-qa-extension/`) — đảm bảo đường dẫn, tên project, chữ ký/output mẫu của utility và Blast Radius Matrix khớp 100%.
- [ ] **3. Toàn Vẹn Liên Kết & Tham Chiếu:** Xác nhận **0 broken links** (`./...`) và **0 missing refs** (`.agent/...`) trên toàn bộ `.agent/`; mọi hướng dẫn copy template trong `.agent/README.md` đều trỏ đúng file template tồn tại thật.
- [ ] **4. Frontmatter & Hygiene:** Tất cả `SKILL.md` có YAML frontmatter hợp lệ (`name` khớp tên thư mục dạng `kebab-case`, có `description`); chỉ `automation_rules.md` dùng `always_on`, `project_profile.md` dùng `model_decision`, `playwright_coding_standards.md` dùng `glob: "**/*.ts"`, `chrome_extension_standards.md` dùng `glob: "**/*qa-extension/**"`; `utilities_guide.md` và `features/*.md` không gắn `trigger:`; **0 đường dẫn tuyệt đối máy cá nhân**.
- [ ] **5. Ngân Sách Token & Chống Trùng Lặp:** Kiểm tra tổng Baseline Rules (Global `GEMINI.md` + `automation_rules.md` + pointer `project_profile.md`) luôn **< 20% ngân sách Rules (20,000 tokens)** (mục tiêu `< 10%`); không sao chép lặp nguyên văn bảng quy tắc giữa Rules và Skills.
- [ ] **6. Kiểm Tra Kịch Bản Dự Án Mới (Portability Dry-Run):** Giả lập áp dụng 3 bước ở §2 sang một dự án Playwright mới (Single-Role hoặc Multi-Role, ngôn ngữ UI khác, có thể chưa tạo `project_profile.md`) — xác nhận mọi Core Rule & Skill đều có fallback hợp lệ.
