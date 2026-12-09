---
trigger: always_on
description: Quy chuẩn cốt lõi dùng chung (Core Invariants) cho mọi dự án Playwright TypeScript Automation.
---

# Quy Chuẩn Cốt Lõi — Playwright TypeScript (Core Invariants)

> **BẮT BUỘC:** Trước khi phân tích, viết Spec/Test Case, sửa code hoặc review, luôn đọc `.agent/rules/project_profile.md` *(nếu có)* để áp dụng đúng thông số dự án hiện tại (Sites, Roles, Locale/CJK, nghiệp vụ đặc thù, Blast Radius).

## 1. Quy Tắc Chung & An Toàn
- **Ngôn ngữ:** Giao tiếp, phân tích, tiêu đề test & `test.step()` bằng **Tiếng Việt** *(giữ nguyên chuỗi UI gốc; có thể ghi đè ngôn ngữ tiêu đề/`test.step()` trong `project_profile.md §3` nếu dự án yêu cầu khác)*. Code (`src/pages/`, `src/fixtures/`, `src/utils/`), biến/hàm/class & comments **100% Tiếng Anh**.
- **An toàn dữ liệu:** CẤM chạy lệnh phá hủy (`DROP`, `DELETE`, `rm -rf`, `Remove-Item -Recurse -Force`) khi chưa có xác nhận từ USER; CẤM in hoặc commit credentials/tokens.
- **Cleanup:** Lưu file tạm vào `/tmp/` *(hoặc thư mục temp OS trên Windows)*; cuối mỗi task xóa file tạm phát sinh ngoài `src/`/`tests/`/`scripts/` (KHÔNG xóa `playwright-report/`, `test-results/`, `logs/`, `artifacts/`, config) và báo `🧹 Cleanup Summary`.

## 2. Phân Vùng Role, POM & Test Spec
- **Phân vùng thư mục Role:** Đặt `.spec.ts` đúng subfolder Role trong `project_profile.md §2` *(nếu dự án Single-Role hoặc chưa có `project_profile.md`, phân vùng theo module/domain)*; CẤM lặp tên role trong tên file (`search-guest.spec.ts` ➔ `search.spec.ts`), CẤM tạo `src/tests/e2e/`.
- **1 URL Route = 1 Page Object Class** (đặt tên Entity-Based, vd: `ProductDetailPage`); CẤM gom locator của route khác vào chung 1 class.
- **POM Purity:** Page Object kế thừa `BasePage`, chỉ chứa locators & UI actions/getters. Mọi `expect()` nghiệp vụ và `test.step()` PHẢI đặt ở `.spec.ts` (**TUYỆT ĐỐI CẤM `test.step()` trong Page Object**).
- **Import & Tiêu đề:** Mọi `.spec.ts` import `{ test, expect }` từ `base.fixture` (CẤM từ `@playwright/test`, trừ fixture chuyên biệt khai báo trong `project_profile.md`). Format ID: `TC-[MODULE]-[ROLE]-[001]: Mô tả ngắn gọn` — mặc định **CẤM gắn `@tag`** vào tiêu đề/describe và **CẤM `allure.tag('ui')`** *(trừ khi `project_profile.md` quy định khác)*.

## 3. Browser, Locator & Zero-Tolerance
- **Playwright MCP & Debug:** Viewport desktop **`1920x1080`** — LUÔN gọi `browser_resize(width=1920, height=1080)` sau `browser_navigate(url)` *(trừ spec Mobile/API khai báo trong `project_profile.md`)*. Luôn debug bằng **headed mode**.
- **Zero-Guessing Locator:** BẮT BUỘC inspect DOM thực tế trước khi viết selector. Ưu tiên: `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css` (cấm dynamic hash, `nth-child`, auto-ID, positional XPath).
- **True E2E UI:** Thao tác 100% qua UI thật; CẤM dùng URL query params để bypass luồng UI (trừ test deep-link/routing).
- **Cấm tuyệt đối:** `test.only`/`describe.only`, `page.waitForTimeout`/`setTimeout`, `console.log` debug, comment rác, hardcode dữ liệu định danh, ký tự box-drawing (`─────`, `====`), đọc/sửa/xóa `.auth/*.json` (Guest dùng `storageState: { cookies: [], origins: [] }`).

## 4. Tài Liệu On-Demand
- Hồ sơ dự án hiện tại: `.agent/rules/project_profile.md` *(model_decision — đọc đầu mọi task dự án)*
- Chuẩn code TS chuyên sâu: `.agent/rules/playwright_coding_standards.md` *(glob `**/*.ts`)*
- Utilities & Feature Catalogs: `.agent/rules/utilities_guide.md`, `.agent/rules/features/README.md`
