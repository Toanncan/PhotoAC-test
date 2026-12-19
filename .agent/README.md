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
   - *(Tùy chọn cho `/url-to-spec` & `/spec-to-testcase`)* Copy thêm `scripts/lint-specs.mjs`, `scripts/verify-qa-system.mjs` cùng 3 npm scripts `spec:lint` / `spec:index` / `qa:verify` trong `package.json` (hỗ trợ bổ sung danh sách host Production và liên hệ công khai bằng biến môi trường `PROD_HOSTS`, `PUBLIC_SPEC_EMAILS`, `PUBLIC_SPEC_PHONES`). Nếu chưa tích hợp linter, vẫn tự rà soát thủ công theo `REVIEW-CHECKLIST.md §2`.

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

## 5. Giao Thức Tự Kiểm Định & Chống Review Nhiều Phiên (Single-Session Zero-Drift)

Mỗi khi chỉnh sửa hoặc review bộ `.agent/` / `scripts/lint-specs.mjs` / Spec mẫu, **bắt buộc thực hiện trọn gói trong 1 phiên duy nhất** theo 4 bước sau (không đẩy lỗi sang các cuộc trò chuyện sau):

1. **Chạy bộ tự kiểm định máy vĩnh viễn (`npm run qa:verify` — bắt buộc 100% PASS):** Tự động kiểm tra toàn bộ 4 tầng trong `< 3 giây`: (a) `lint-specs.mjs --strict --with-tc-if-present` trên toàn repo & Golden Sample, (b) 0 Core leaks, 0 broken relative links, 0 personal absolute paths & Frontmatter/Trigger hợp lệ, (c) biên dịch JS snippet trong `dom-probe-protocol.md`, và (d) ma trận 13 kịch bản regression linter (`Screen Tier 1`, `Tier 2`, `Shared Spec`, `Feature Slice`, `Flow Spec`, `Lifecycle State Machine`, `Anti-Lock-in`, `Clean Business Layer`).
2. **Đồng bộ dây chuyền (Ripple-Effect Sync — chống Fix-Induced Drift):**
   - Sửa luật/template ở `url-to-spec` ➔ rà đồng bộ 1 lượt 8 mắt xích: `SKILL.md` ↔ `vocabulary.md` ↔ `REVIEW-CHECKLIST.md` ↔ `templates/*` ↔ `GOLDEN-SAMPLE*` ↔ `spec-to-testcase` ↔ `testcase-to-automation` ↔ `lint-specs.mjs` (và bổ sung test case mới vào `scripts/verify-qa-system.mjs`).
   - Sửa nội dung Spec (`*-spec.md`) ➔ rà đồng bộ 4 mắt xích: `*-spec.md` ↔ `_dom/*-dom.md` ↔ `*-testcases.md` ↔ `INDEX.md`.
   - Sửa Project Adapter (`project_profile.md`, `utilities_guide.md`, `features/*.md`) ➔ đối chiếu ground-truth mã nguồn (`playwright.config.ts`, `src/fixtures/`, `src/utils/`, `dashboard/`, `ac-qa-extension/`) và đảm bảo Baseline Rules luôn **< 20%** ngân sách (mục tiêu `< 10%`).
3. **Thẩm định độc lập ngay trong phiên (`Maker ➔ Fresh-Context Critic ➔ Final Fix`):** Sau khi người thực hiện (**Maker**) sửa xong và pass `npm run qa:verify`, kích hoạt **1 subagent `research` độc lập (context sạch)** kiểm tra `git diff` theo 6 trục cố định (Contract/Ripple Sync, All Spec Variants, Logic Dry-Run từng bước TC & State Machine, Đối chiếu nguồn gốc không rơi dữ liệu, Portability dự án mới, Hygiene). Phân loại kết quả rõ **P0/P1** vs **P2/P3** và **fix dứt điểm toàn bộ P0/P1 ngay trong phiên hiện tại** (giới hạn tối đa 1 vòng Critic-Fix).
4. **Severity Gate & Quy tắc Đóng Băng (`Freeze`):** Khi `npm run qa:verify` đạt **100% PASS** và **0 lỗi P0/P1** sau vòng Fresh-Context Critic ➔ **dừng review lý thuyết và đóng băng phiên bản** để áp dụng thực chiến trên màn hình thật; mọi cải tiến tiếp theo chỉ mở khi phát sinh vấn đề thực tế từ công việc vận hành.
