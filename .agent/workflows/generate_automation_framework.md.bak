---
description: Thiết kế và scaffold automation framework hoàn chỉnh cho Playwright TypeScript — bao gồm cấu trúc thư mục phân vùng Role, base classes, multi-role fixtures, Allure report và CI/CD.
---

# Workflow: Thiết Kế Automation Framework (Playwright TypeScript)

> **BẮT BUỘC (MANDATORY SKILL & RULES):** Bạn PHẢI nạp và đọc kỹ nội dung của skill **`framework_architect`** (tại `.agent/skills/framework_architect/SKILL.md`) trước khi bắt đầu. Ngoài ra, tuân thủ các quy tắc tại `.agent/rules/automation_rules.md`, `.agent/rules/playwright_coding_standards.md` và skill `.agent/skills/code-review-guardian/SKILL.md`. *(Nếu user cần thêm Local Test Portal cho team non-tech, tham khảo `.agent/skills/test_runner_portal/SKILL.md`.)*

Workflow này giúp agent thiết kế, scaffold và triển khai automation framework Playwright TypeScript hoàn chỉnh từ đầu theo kiến trúc chuẩn của dự án.

---

## Nguyên Tắc Thực Thi

- **Ngôn ngữ:** Giao tiếp, tài liệu hướng dẫn, tiêu đề test và `test.step()` bằng **Tiếng Việt**; toàn bộ code tầng kỹ thuật (`src/pages/`, `src/fixtures/`, `src/utils/`) và code comments bằng **100% Tiếng Anh**.
- **KHÔNG đoán thông tin:** Phải hỏi user xác nhận ở Bước 1 trước khi scaffold.
- **Theo dõi tiến độ:** Tạo artifact `task.md` để cập nhật checklist 7 bước.
- **Biên dịch ngay:** Mọi file sinh ra phải pass `npx tsc --noEmit` (0 lỗi) — không để placeholder `// TODO` trong code.

---

## Tech Stack

| Platform | Framework | Ngôn ngữ | Test runner | Report |
|---|---|---|---|---|
| Web | Playwright | TypeScript | Playwright Test | HTML Report + Allure |

---

## Các Bước Thực Hiện (7 Bước)

### Bước 1: Thu Thập Yêu Cầu (CHECKPOINT — Chờ User)

1. **Hỏi user** các thông tin cần thiết:

   | Câu hỏi | Mặc định nếu không trả lời |
   |---|---|
   | Tên project? | `playwright-automation` |
   | URL ứng dụng cần test? | Để trống — cấu hình qua `.env` sau |
   | Cần phân vùng Multi-Role (`guest`, `free-user`, `premium`, `creator`) không? | Có (theo chuẩn Monorepo) |
   | Chạy trên browser nào? | Chromium + Firefox (và WebKit cho Guest nếu cần) |
   | Có cần Allure Report & CI/CD (GitHub Actions) không? | Có |
   | Có cần tích hợp Local Test Portal (`dashboard/`) không? | Không (tùy chọn mở rộng theo `test_runner_portal`) |

2. **Tóm tắt cấu hình và chờ user xác nhận** trước khi sang Bước 2.

---

### Bước 2: Scaffold Project Structure (Foundation)

1. **Tạo artifact `task.md`** theo dõi tiến độ 7 bước.
2. **Tạo cấu trúc thư mục** đồng nhất giữa `framework_architect` & `automation_rules.md` *(KHÔNG tạo `src/tests/e2e/`)*:

   ```text
   <ten-du-an>/
   ├── playwright.config.ts
   ├── package.json
   ├── tsconfig.json
   ├── .env.example
   ├── .gitignore
   ├── README.md
   ├── src/
   │   ├── pages/
   │   │   ├── common/
   │   │   │   ├── base.page.ts
   │   │   │   └── login.page.ts
   │   │   ├── downloader/
   │   │   └── creator/
   │   ├── fixtures/
   │   │   ├── base.fixture.ts
   │   │   └── auth.fixture.ts
   │   ├── utils/
   │   │   ├── test-data.ts
   │   │   ├── env.config.ts
   │   │   └── helpers.ts
   │   └── tests/
   │       ├── auth/
   │       │   └── login.spec.ts
   │       ├── creator/
   │       ├── downloader/
   │       │   ├── guest/
   │       │   ├── free-user/
   │       │   └── premium/
   │       └── mobile/
   ├── test-data/
   │   └── users.json
   ├── allure-results/
   ├── allure-report/
   └── .github/
       └── workflows/
           └── playwright.yml
   ```

3. **Sinh file cấu hình & tài liệu:**
   - `package.json`: `@playwright/test`, `allure-playwright`, TypeScript, scripts chạy test + generate Allure report.
   - `playwright.config.ts`: `baseURL`, viewport desktop `1920x1080`, `timeout`, `retries`, `reporter`, và `projects` ánh xạ đúng từng Role & Browser.
   - `tsconfig.json`: strict mode, path aliases nếu cần.
   - `.env.example` & `.gitignore`: loại trừ `node_modules`, `.env`, `.auth/*.json`, `allure-results`, `allure-report`, `playwright-report`, `test-results`.
   - `README.md`: hướng dẫn prerequisites, cài đặt, chạy test (headed/headless/theo project), xem Allure report và tổng quan cấu trúc.

---

### Bước 3: Sinh Base Classes & Utilities (Base Layer — 100% Tiếng Anh)

1. **`src/pages/common/base.page.ts`:** Các method dùng chung (`navigate`, `clickElement`, `fillInput`, `getText`, `isVisible`, `waitForElement`) chỉ dùng smart waits, không có hard sleep và **không có `test.step()`**.
2. **`src/utils/env.config.ts`:** Đọc biến từ `.env`, export typed config object (không hardcode credentials).
3. **`src/utils/test-data.ts`:** Generators traceable theo format `auto_<testName>_<timestamp>_<random>` (`generateEmail`, `generateUsername`, `generatePassword`, `generatePhone`).
4. **`src/utils/helpers.ts`:** Helper chung (`formatDate`, `randomString`, `normalizeWhitespace`, `retry`, `captureEvidenceWithUrl` với tên kebab-case).

---

### Bước 4: Sinh Fixture Pattern (Authentication & Base Layer)

1. **`src/fixtures/auth.fixture.ts`:**
   - Quản lý `storageState` theo Role và tách biệt giữa các trình duyệt: Chromium (`.auth/{role}.json`) và Firefox (`.auth/{role}-firefox.json`).
   - Thiết kế để test không bao giờ đọc/sửa/xóa `.auth/*.json` trực tiếp; Guest dùng `test.use({ storageState: { cookies: [], origins: [] } })`.
2. **`src/fixtures/base.fixture.ts`:**
   - Mở rộng Playwright `test` với toàn bộ Page Object fixtures của dự án và re-export `{ test, expect }`.
   - Mọi file `.spec.ts` bắt buộc import `{ test, expect }` từ đây.

---

### Bước 5: Sinh Example Page Object & Example Test (Validation Layer)

1. **`src/pages/common/login.page.ts`:**
   - Kế thừa `BasePage`, 100% Tiếng Anh, dùng semantic locators kèm comment hướng dẫn xác minh DOM thực tế trước khi chạy thật.
   - Chỉ chứa locators & UI interactions/getters — **không chứa `expect()` nghiệp vụ và không chứa `test.step()`**.
2. **`src/tests/auth/login.spec.ts`:**
   - Import `{ test, expect }` từ `../../fixtures/base.fixture`.
   - Tiêu đề chuẩn `TC-AUTH-GUEST-001: Đăng nhập thành công với tài khoản hợp lệ` (sạch `@tag`, không dùng `allure.tag('ui')`).
   - Bọc các bước chính và assertion trong `test.step('Mô tả Tiếng Việt')`, không dùng `page.waitForTimeout`, không hardcode credentials.

---

### Bước 6: Cấu Hình Reporting và CI/CD

1. **Allure + HTML Report:**
   - Cấu hình `reporter` trong `playwright.config.ts`:
     ```typescript
     reporter: [['html'], ['allure-playwright']],
     ```
   - Script trong `package.json`:
     ```json
     "report:allure": "allure generate allure-results --clean -o allure-report && allure open allure-report"
     ```
   - Tự động đính kèm screenshot/trace khi test fail.
2. **GitHub Actions CI/CD (`.github/workflows/playwright.yml`):**
   - Cài Node.js, `npm ci`, `npx playwright install`, chạy `npx tsc --noEmit`, chạy test headless theo project, đọc secrets từ GitHub Secrets, upload `allure-results` & `playwright-report` làm artifacts.

---

### Bước 7: Xác Minh và Bàn Giao (Quality Gate)

1. **Kiểm tra cài đặt, Type Check và danh sách test:**
   ```bash
   npm install && npx playwright install && npx tsc --noEmit && npx playwright test --list
   ```
2. **Chạy example test** để xác minh framework khởi chạy ổn định (nếu fail chỉ do chưa có URL/credentials thật thì ghi chú rõ trong `README.md`; nếu lỗi code framework thì sửa ngay).
3. **Rà soát nhanh theo `.agent/skills/code-review-guardian/SKILL.md`:**
   - Cấu trúc thư mục chuẩn phân vùng Role, `npx tsc --noEmit` 0 lỗi, đúng POM, đúng import `base.fixture`, không hard sleep, không debug log/comment rác, không `@tag` trong tiêu đề test.
4. **Cập nhật `task.md`** trạng thái hoàn thành, dọn file tạm và xuất **`🧹 Cleanup Summary`**.

---

## Xử Lý Tình Huống Đặc Biệt

| Tình huống | Cách xử lý |
|---|---|
| User có framework cũ cần chuẩn hóa/refactor | Đọc cấu trúc hiện tại ➔ kiểm tra Blast Radius ➔ đề xuất migration plan từng phần |
| User muốn bổ sung Local Test Portal cho team QA | Tham khảo và triển khai theo `.agent/skills/test_runner_portal/SKILL.md` |

## Mối Quan Hệ Với Workflows Khác

| Sau khi scaffold xong | Workflow tiếp theo |
|---|---|
| Bắt đầu viết automation từ Test Case | `/generate_automation_from_testcases` |
| Bắt đầu viết automation trực tiếp từ UI flow | `/generate_automation_from_ui_flow` |
| Review chất lượng framework trước khi commit | `/review_codebase` |
