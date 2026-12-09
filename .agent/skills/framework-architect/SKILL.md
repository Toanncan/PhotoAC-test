---
name: framework-architect
description: Thiết kế và scaffold framework Playwright TypeScript chuẩn Role-based (BasePage, fixtures, envConfig, Allure, CI/CD) hoặc chuẩn hóa framework hiện có cho dự án web bất kỳ.
---

# Framework Architect (Playwright TypeScript)

Thiết kế, scaffold từ đầu hoặc chuẩn hóa automation framework chuẩn sản xuất bằng **Playwright + TypeScript** (Allure Report + Playwright HTML Report + GitHub Actions CI/CD).

> **Áp dụng đa dự án:** Nếu repo đã có `.agent/rules/project_profile.md`, đọc phân vùng Role/Site từ đó. Nếu khởi tạo **dự án mới hoàn toàn**, thu thập danh sách Role & cấu trúc ở Bước 1 và tạo luôn `.agent/rules/project_profile.md` từ `.agent/templates/project_profile.template.md`.

---

## Khi Nào Sử Dụng
- Khởi tạo/thiết kế automation framework Playwright TypeScript mới cho bất kỳ dự án web nào.
- Chuẩn hóa cấu trúc, tách tầng POM/Fixtures hoặc nâng cấp reporting & CI/CD cho framework hiện tại.
- Từ khóa kích hoạt: *"create framework"*, *"design framework"*, *"scaffold project"*, *"thiết kế framework"*, *"tạo project mới"*.

---

## Cấu Trúc Thư Mục Dự Án Chuẩn (Playwright + TypeScript)

```text
<ten-du-an>/
├── playwright.config.ts            # Cấu hình Playwright (baseURL, viewport 1920x1080, timeout, reporters, projects)
├── package.json                    # Dependencies và scripts chạy test/report
├── tsconfig.json                   # Cấu hình TypeScript (strict mode, path aliases nếu cần)
├── .env.example                    # Template biến môi trường (KHÔNG commit .env thật)
├── .gitignore                      # Loại trừ node_modules, .env, .auth, allure-results, playwright-report
├── README.md                       # Hướng dẫn setup, chạy test và cấu trúc dự án
│
├── src/
│   ├── pages/                      # Page Object Classes (1 URL Route = 1 Page, 100% Tiếng Anh)
│   │   ├── common/                 # Các trang dùng chung giữa các role
│   │   │   ├── base.page.ts        # BasePage: navigate, clickElement, fillInput, getText, isVisible, waitForElement
│   │   │   └── login.page.ts       # Page Object màn hình đăng nhập
│   │   └── <domain>/               # Nhóm Page Objects theo nghiệp vụ (vd: downloader/, creator/, admin/, checkout/)
│   │
│   ├── fixtures/                   # Custom Playwright fixtures
│   │   ├── base.fixture.ts         # Mở rộng và re-export { test, expect } cho toàn bộ spec
│   │   └── auth.fixture.ts         # Quản lý storageState theo Role & Browser (.auth/{role}.json, .auth/{role}-firefox.json)
│   │
│   ├── utils/                      # Tiện ích dùng chung (100% Tiếng Anh)
│   │   ├── env.config.ts           # Đọc & validate biến môi trường từ .env (typed config)
│   │   ├── test-data.ts            # Sinh dữ liệu unique + traceable (auto_<testName>_<timestamp>_<random>)
│   │   └── helpers.ts              # Tiện ích chung (retry, formatDate, captureEvidenceWithUrl...)
│   │
│   └── tests/                      # Test specs phân vùng theo Role (KHÔNG tạo src/tests/e2e/)
│       ├── auth/                   # Luồng đăng nhập / đăng xuất / đăng ký chung
│       │   └── login.spec.ts
│       ├── <role-a>/               # VD: guest/, free-user/, premium/ (hoặc user/, admin/)
│       └── mobile/                 # (Tùy chọn) Test spec giao diện mobile khi dự án yêu cầu
│
├── test-data/                      # Dữ liệu mẫu ngoài (JSON/YAML, không chứa credentials thật)
├── docs/                           # Tài liệu Functional Spec (specs/) & Test Cases 9 cột (testcases/)
├── allure-results/                 # Kết quả raw Allure (.gitkeep)
├── allure-report/                  # Báo cáo HTML Allure (.gitkeep)
└── .github/
    └── workflows/
        └── playwright.yml          # Pipeline CI/CD GitHub Actions (tsc --noEmit + headless test + upload artifacts)
```

---

## Nguyên Tắc Kiến Trúc & Trách Nhiệm Từng Tầng

Toàn bộ bất biến về POM Purity, Locator, Cross-Role Parity, Cross-Browser và Zero-Tolerance Anti-Patterns tuân thủ **100%** theo:
- `.agent/rules/automation_rules.md` *(Core Invariants)*
- `.agent/rules/playwright_coding_standards.md` *(Playwright TS chuyên sâu)*
- `.agent/rules/project_profile.md` *(Thông số dự án hiện tại, nếu đã có)*

Tóm tắt trách nhiệm cốt lõi khi scaffold:
1. **Configuration (`playwright.config.ts`, `env.config.ts`):** Tập trung `baseURL`, `viewport: { width: 1920, height: 1080 }`, `screenshot/video: 'only-on-failure'`, `retries` (CI ≥ 1, local 0), reporters (`html` + `allure-playwright`), và danh sách `projects` ánh xạ đúng thư mục Role + `storageState` tách biệt giữa Chromium và Firefox.
2. **Base Layer (`base.page.ts`, `helpers.ts`, `test-data.ts`):** 100% Tiếng Anh; chỉ dùng Web-First smart waits (cấm `waitForTimeout`); tuyệt đối không đặt `test.step()` hay `expect()` nghiệp vụ trong Page Object.
3. **Fixture Layer (`auth.fixture.ts`, `base.fixture.ts`):** Re-export `{ test, expect }` từ `base.fixture.ts` để mọi `.spec.ts` import thống nhất; tách riêng setup/session giữa Chromium (`.auth/{role}.json`) và Firefox (`.auth/{role}-firefox.json`); Guest cô lập hoàn toàn (`cookies: []`).
4. **Reporting & CI/CD:** Tích hợp Allure Report + HTML Report; workflow `.github/workflows/playwright.yml` chạy `npx tsc --noEmit`, chạy test headless theo project và upload artifacts (`allure-results`, `playwright-report`).

---

## Quy Trình Triển Khai 7 Bước (Bắt Buộc Khi Scaffold Mới)

1. **Bước 1 — Thu thập yêu cầu (CHECKPOINT — Chờ User xác nhận):**
   Hỏi rõ: Tên project, Single-App hay Monorepo, URL ứng dụng (để cấu hình trong `.env`), danh sách User Roles cần phân vùng (vd: `guest`, `user`, `admin` hoặc cấu trúc riêng), trình duyệt mục tiêu (mặc định Chromium + Firefox, tùy chọn WebKit/Mobile), Allure Report & GitHub Actions CI/CD, và tùy chọn tích hợp Local Test Portal (`/test-runner-portal`). Tóm tắt cấu hình và chờ user duyệt trước khi tạo file.
2. **Bước 2 — Scaffold Project Structure:**
   Tạo artifact `task.md` theo dõi 7 bước; dựng đúng cây thư mục phân vùng Role (không tạo `src/tests/e2e/`) cùng `package.json`, `playwright.config.ts`, `tsconfig.json`, `.env.example`, `.gitignore`, `README.md`. Nếu là dự án mới, khởi tạo luôn `.agent/rules/project_profile.md` (từ `.agent/templates/project_profile.template.md`), `.agent/rules/utilities_guide.md` (từ `.agent/templates/utilities_guide.template.md`) và `.agent/rules/features/README.md` (từ `.agent/templates/features_readme.template.md`).
3. **Bước 3 — Base Layer (100% Tiếng Anh):**
   Sinh `base.page.ts`, `env.config.ts`, `test-data.ts` (`auto_<testName>_<timestamp>_<random>`) và `helpers.ts` (`captureEvidenceWithUrl` chuẩn `kebab-case`, `retry`).
4. **Bước 4 — Fixture Layer:**
   Sinh `auth.fixture.ts` (tách session Chromium/Firefox theo Role, Guest cô lập `cookies: []`) và `base.fixture.ts` (re-export `{ test, expect }`).
5. **Bước 5 — Example Page & Spec:**
   Sinh `login.page.ts` (100% Tiếng Anh, chuẩn POM Purity) và `src/tests/auth/login.spec.ts` (import từ `base.fixture`, tiêu đề `TC-AUTH-GUEST-001: ...` sạch `@tag` và `test.step()` Tiếng Việt — hoặc theo quy ước ghi đè trong `project_profile.md §3`).
6. **Bước 6 — Reporting & CI/CD:**
   Cấu hình `reporter: [['html'], ['allure-playwright']]`, scripts `report:allure` và `.github/workflows/playwright.yml`.
7. **Bước 7 — Quality Gate & Bàn giao:**
   Chạy `npm install && npx playwright install && npx tsc --noEmit && npx playwright test --list`, chạy kiểm thử example spec, rà soát theo `.agent/skills/code-review-guardian/SKILL.md`, cập nhật `task.md` và xuất **`🧹 Cleanup Summary`**.

> **Tình huống chuẩn hóa framework cũ:** Đọc cấu trúc hiện tại, đánh giá Blast Radius theo `/code-review-guardian` và đề xuất kế hoạch migration từng phần trước khi sửa; nếu cần Local Test Portal ➔ kết hợp `/test-runner-portal`.

---

## Liên Kết Skills Tiếp Theo
- Viết automation từ bộ Test Case 9 cột ➔ `/testcase-to-automation`
- Viết automation trực tiếp từ UI flow ➔ `/ui-flow-to-automation`
- Cài đặt/vận hành Local Test Portal ➔ `/test-runner-portal`
- Review chất lượng framework trước khi commit ➔ `/code-review-guardian`
