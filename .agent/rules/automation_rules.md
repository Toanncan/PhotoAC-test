---
trigger: always_on
description: Quy chuẩn cốt lõi (Core Invariants) bắt buộc cho Monorepo Photo-AC & Illust-AC (Playwright TypeScript).
---

# Quy Chuẩn Cốt Lõi — Monorepo Photo-AC & Illust-AC

## 1. Quy Tắc Chung (Áp Dụng Mọi Máy & Thành Viên)
- **Ngôn ngữ:** Giao tiếp, phân tích, tiêu đề test và `test.step()` viết bằng **Tiếng Việt** (giữ nguyên chuỗi UI Tiếng Nhật gốc trên màn hình). Tầng kỹ thuật (`src/pages/`, `src/fixtures/`, `src/utils/`), tên biến/hàm/class và code comments viết **100% Tiếng Anh**.
- **An toàn dữ liệu (CRITICAL):** CẤM tự ý chạy lệnh phá hủy (`DROP TABLE`, `DELETE`, `rm -rf`, `Remove-Item -Recurse -Force`) khi chưa có sự đồng ý rõ ràng từ USER. CẤM in hoặc commit thông tin nhạy cảm (API Keys, Passwords, Tokens, Connection Strings).
- **Cleanup Temp Files:** Mọi file debug/tạm phải lưu vào `/tmp/`. Cuối mỗi nhiệm vụ bắt buộc xóa file tạm ngoài `src/`/`tests/`/`scripts/` (`*_debug.txt`, `*_output.txt`, `*.tmp`, `*.temp`, `snapshot_*.md`, `page_snapshot.md`, `dom_dump.txt`, `html_dump.html`, `network_requests.txt`, `console_log.txt`, `scratch_*`), **KHÔNG xóa** `playwright-report/`, `test-results/`, `logs/`, `artifacts/`, config hoặc thư mục hệ thống, và thông báo `🧹 Cleanup Summary`.

## 2. Phân Vùng Thư Mục Test (Bắt Buộc)
Áp dụng cho cả `photo-ac/` và `illust-ac/`. **CẤM** tạo `.spec.ts` trực tiếp ở gốc `src/tests/downloader/`, **CẤM** lặp tên role trong tên file (`search-guest.spec.ts`), và **CẤM** tạo `src/tests/e2e/`:

| Vai trò / Module | Thư mục bắt buộc | Ví dụ tên file |
|---|---|---|
| Guest | `src/tests/downloader/guest/` | `search.spec.ts`, `download.spec.ts` |
| Free User | `src/tests/downloader/free-user/` | `search.spec.ts`, `download.spec.ts`, `register.spec.ts` |
| Premium User | `src/tests/downloader/premium/` | `search.spec.ts`, `download.spec.ts`, `receipts.spec.ts`, `profile-edit.spec.ts` |
| Creator / Auth / Mobile | `src/tests/creator/`, `src/tests/auth/`, `src/tests/mobile/` | `upload.spec.ts`, `login.spec.ts`, `search-mobile.spec.ts` |

## 3. Bất Biến POM, Allure & Test Spec
- **1 URL Route = 1 Page Object Class:** Đặt tên theo thực thể trang (`PhotoDetailPage`, không đặt `DownloadImagePage`). CẤM gom locator của route khác vào chung 1 class.
- **Tách biệt tầng POM:** Page Object chỉ chứa locator (`private readonly`/`readonly`) và UI interactions/getters qua `BasePage`. Mọi `expect()` khẳng định nghiệp vụ PHẢI nằm ở `.spec.ts` (chỉ cho phép auto-wait nội bộ trong Page). **TUYỆT ĐỐI CẤM đặt `test.step()` trong Page Object.**
- **Import bắt buộc:** Mọi `.spec.ts` PHẢI `import { test, expect }` từ `base.fixture` (CẤM import trực tiếp từ `@playwright/test`).
- **Tiêu đề Test & Allure:**
  - Format ID tăng dần liên tục: `TC-[MODULE]-[ROLE]-[001]: Mô tả ngắn gọn`. **CẤM gắn tag (`@smoke`, `@regression`, `@guest`...) vào tiêu đề/describe** và **CẤM dùng `allure.tag('ui')`**.
  - Bọc các bước chính và assertion trong `test.step('Mô tả Tiếng Việt')`. Luôn **gom `homePage.search()` và `searchResultPage.waitForResultDisplay()` vào chung 1 `test.step`**.

## 4. Bất Biến Browser, Locator & Zero-Tolerance
- **Playwright MCP & Debug:** Viewport desktop **`1920x1080`** — LUÔN gọi `browser_resize(width=1920, height=1080)` ngay sau `browser_navigate(url)`. Luôn debug trên **headed mode** (chỉ chạy headless khi đã pass 100% hoặc CI/CD).
- **Zero-Guessing Locator:** BẮT BUỘC inspect DOM thực tế qua Playwright MCP trước khi viết selector (cấm đoán mò hoặc copy locator cũ chưa kiểm chứng). Thứ tự ưu tiên: `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css` (cấm dynamic class hash, `nth-child`, auto-ID, positional XPath).
- **True E2E UI:** Thao tác 100% qua UI thật (dropdown, input, click); CẤM dùng URL query params để bypass luồng UI (trừ test chuyên biệt về deep-link/routing).
- **Cấm tuyệt đối:** `test.only`/`describe.only`, `page.waitForTimeout`/`setTimeout`, `console.log` debug, code comment rác, hardcode dữ liệu định danh, ký tự box-drawing (`─────`, `====`), đọc/sửa/xóa `.auth/*.json` (Guest dùng `test.use({ storageState: { cookies: [], origins: [] } })`).
- **CJK / Tiếng Nhật:** Phân biệt chính xác Kanji `口` vs Katakana `ロ` (vd: `ログイン`) và khoảng trắng full-width (`\u3000`) vs half-width.

## 5. Tài Liệu & Skills On-Demand
- Quy chuẩn code Playwright chuyên sâu (Cross-Role Parity, Cross-Browser, Evidence, Blast Radius Guard): `.agent/rules/playwright_coding_standards.md` *(tự động nạp khi chạm `**/*.ts`)*.
- Code Review, Blast Radius Matrix & Checklist 17 tiêu chí: Skill `.agent/skills/code-review-guardian/SKILL.md`.
- Tiện ích dùng chung (Gmail API, PDF, Mail.tm, Test Data, Helpers): `.agent/rules/utilities_guide.md`.
- Đặc tả hành vi 2 site theo tính năng: `.agent/rules/features/README.md`.
- Local Test Portal (`dashboard/`): Skill `.agent/skills/test_runner_portal/SKILL.md`.
