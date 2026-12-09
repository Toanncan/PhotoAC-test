---
trigger: model_decision
description: Hồ sơ cấu hình đặc thù dự án Monorepo Photo-AC & Illust-AC (Sites, Phân vùng Role, CJK Tiếng Nhật, Quy tắc nghiệp vụ, Blast Radius thực tế & Tiêu chí Review 12-17). Đọc trước khi phân tích, viết Spec/Test Case, viết/sửa code hoặc Review trong dự án này.
---

# Project Profile — Monorepo Photo-AC & Illust-AC

File này là **Project Adapter duy nhất** chứa thông số đặc thù của dự án hiện tại. Mọi chi tiết sâu theo tính năng và API utilities nằm ở `.agent/rules/features/README.md` và `.agent/rules/utilities_guide.md` (không lặp lại tại đây).

## 1. Cấu Trúc Repository & Sites
- **Monorepo 2 site + Local Test Portal:**
  - `photo-ac/` ➔ **Photo-AC** (`photo-ac.com`)
  - `illust-ac/` ➔ **Illust-AC** (`ac-illust.com`)
  - `dashboard/` ➔ **Local Test Portal** (8 projects mặc định trên UI: `{chromium,firefox}-{guest,free-user,premium,creator}`; alias `*-downloader` ➔ `*-premium`).
- **Tài liệu:** Spec tại `<site>/docs/specs/*-spec.md`, Test Case tại `<site>/docs/testcases/*-testcases.md` *(không tạo thư mục con `e2e/`)*.
- **Ngoài phạm vi:** Các tiện ích CLI độc lập ngoài `photo-ac/`, `illust-ac/`, `dashboard/` và `.github/workflows/*.yml`.

## 2. Phân Vùng Thư Mục Test & Session Theo Role (Bắt Buộc)
Áp dụng cho cả `photo-ac/` và `illust-ac/` (**CẤM** đặt spec ở gốc `src/tests/downloader/` hoặc tạo `src/tests/e2e/`; chi tiết `.env`/setup xem `.agent/rules/features/auth.md`):

| Vai trò / Module | Thư mục test bắt buộc | Playwright Projects | Session / StorageState |
|---|---|---|---|
| **Guest** | `src/tests/downloader/guest/` | `chromium-guest`, `firefox-guest`, `webkit-guest` | `test.use({ storageState: { cookies: [], origins: [] } })` |
| **Free User** | `src/tests/downloader/free-user/` | `chromium-free-user`, `firefox-free-user` | Project config inject (`.auth/free-user*.json`) |
| **Premium User** | `src/tests/downloader/premium/` | `chromium-premium`, `firefox-premium` | Project config inject (`.auth/premium-user*.json`) |
| **Creator** | `src/tests/creator/` | `chromium-creator`, `firefox-creator` | Project config inject (`.auth/creator*.json`) |
| **Auth** | `src/tests/auth/` | *(Chưa có project riêng — chỉ định file/project phù hợp)* | Tùy kịch bản |
| **Mobile** | `src/tests/mobile/` | `mobile-chromium-guest` *(chỉ có ở `photo-ac/`, dùng `mobile.fixture.ts`)* | Guest isolation |

## 3. Ngôn Ngữ UI & Quy Ước Test Đặc Thù
- **UI gốc Tiếng Nhật:** Giữ nguyên văn bản gốc trong Spec, Test Case và `test.step()`. Phân biệt chính xác Kanji `口` vs Katakana `ロ` (`ログイン`), xử lý `\u3000` (full-width space) và submit form an toàn với IME trên Firefox.
- **Bộ từ khóa baseline (Cross-Role Parity):** `学生`, `猫`, `flower`, `sky`, `ビジネス`, `オフィス`.
- **Phân hóa theo Role (Search / Detail):** Tra cứu ma trận đầy đủ tại `.agent/rules/features/search.md` và `.agent/rules/features/download.md` (Popular Sort, Limit 4 lần/ngày, 210 ảnh/trang, Quickview vs Detail).
- **Gom bước Search:** Luôn gom `homePage.search()` và `searchResultPage.waitForResultDisplay()` vào **chung 1 `test.step`**.

## 4. Ranh Giới Nghiệp Vụ & Tiện Ích Bắt Buộc
*(Chi tiết API & code mẫu xem `.agent/rules/utilities_guide.md`)*
- **Ad-Blocker Safety:** Guest & Free User bắt buộc gọi `await enableAdBlocker(page);` trong `beforeEach`.
- **Cô lập Creator Download (Photo-AC — CRITICAL):** Chỉ tương tác/tải tác phẩm của **`ACworks`** (`ID: 1651238`, Profile `/profile/43626`); cấm tải ảnh creator khác.
- **Search Limit Mock (Guest/Free):** Mock `**/ajax/public/is_enable_search` (`search_zancnt: 4`) trong `beforeEach` ở test search/filter thường (trừ case test Limit Modal).
- **Email & PDF:** Luồng email chính dùng `MailTmHelper` (`photo-ac/src/utils/mail-tm.helper.ts`, bọc `try ... finally` `deleteAccount()` + `dispose()`; cần port sang `illust-ac/` nếu dùng cho Illust-AC). `EmailVerificationHelper` (Gmail API, `test.setTimeout(90_000)`) chỉ dùng phụ trợ. PDF `/user/receipts` dùng `PdfUtils`.
- **An toàn Production:** Tuyệt đối không thanh toán thật, không hủy gói, không tạo/xóa dữ liệu thật trên Production.

## 5. Blast Radius Matrix Thực Tế
- **Tier 1 (CRITICAL):** `photo-ac/playwright.config.ts`, `illust-ac/playwright.config.ts`, `src/fixtures/{base,auth}.fixture.ts`, `src/pages/common/base.page.ts`, `src/utils/{env.config,global-setup}.ts`, `package.json` & `tsconfig.json` *(root và `<site>/`)*, `.github/workflows/*.yml`, `dashboard/{server,reporter}.js`.
- **Tier 2 (HIGH):** `src/pages/common/{login,home,search-results,gmail}.page.ts`, `photo-ac/src/pages/common/register.page.ts`, `photo-ac/src/fixtures/mobile.fixture.ts`, `src/utils/{helpers,test-data,pdf.utils,email-verification.helper,gmail.utils}.ts`, `photo-ac/src/utils/mail-tm.helper.ts`.
- **Tier 3 (LOCAL):** `src/pages/{downloader,creator,mobile}/**`, `src/tests/**`.

## 6. Tiêu Chí Review Mở Rộng (Tiêu Chí 12–17 Cho `/code-review-guardian`)
- **12. Ad-Blocker Safety:** Guest & Free User gọi `await enableAdBlocker(page);` trong `beforeEach`.
- **13. Evidence Naming:** Dùng `captureEvidenceWithUrl(page, testInfo, 'kebab-case-name')`, không khoảng trắng.
- **14. MailTmHelper Lifecycle:** Khởi tạo instance và bọc `try ... finally` gọi `deleteAccount()` + `dispose()`.
- **15. PDF Validation (`/user/receipts`):** Dùng `PdfUtils.validatePdfStructure()` *(synchronous)* và `PdfUtils.verifyContent()`.
- **16. Gmail API Timeout *(nếu dùng phụ trợ)*:** Đặt `test.setTimeout(90_000)`.
- **17. CJK / IME Tiếng Nhật:** Chính xác `口` vs `ロ` (`ログイン`), xử lý `\u3000` và IME Firefox an toàn.

## 7. Tài Liệu Tham Chiếu On-Demand Của Dự Án
- Ma trận tiện ích dùng chung: `.agent/rules/utilities_guide.md`
- Feature Catalogs (Photo-AC & Illust-AC): `.agent/rules/features/README.md`
