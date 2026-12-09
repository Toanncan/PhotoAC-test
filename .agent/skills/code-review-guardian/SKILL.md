---
name: code-review-guardian
description: Quy chuẩn Code Review 5 bước, kiểm soát Blast Radius (Tier 1/2/3), chống hồi quy (Zero Regression), quản trị file dùng chung và Sign-off Checklist 17 tiêu chí cho Monorepo Photo-AC & Illust-AC (Playwright TypeScript). Kích hoạt khi review code/PR, audit codebase, chạy /code-review-guardian, hoặc trước khi chỉnh sửa file lõi dùng chung (Tier 1/Tier 2).
---

# Code Review Guardian — Quy Chuẩn Review & Quản Trị Rủi Ro Hồi Quy

Áp dụng cho mọi tác vụ review PR, audit mã nguồn, tái cấu trúc (refactor) và chỉnh sửa file dùng chung trong **Monorepo Photo-AC & Illust-AC**.

**3 Mục tiêu tối thượng:**
1. **100% Consistency:** Code mới đồng bộ tuyệt đối với kiến trúc chuẩn dự án.
2. **Zero Regression:** Thay đổi mới không làm gãy bất kỳ test case, fixture hay utility hiện hữu nào.
3. **Shared Files Governance:** Hạn chế tối đa sửa file dùng chung; khi bắt buộc sửa phải đảm bảo tương thích ngược và kiểm tra vùng ảnh hưởng (Blast Radius).

## Quy Trình Review 5 Bước (Bắt Buộc)
1. **Xác định phạm vi & phân loại 3 Tiers:** Lấy danh sách file do user chỉ định hoặc qua `git status` / `git diff`, phân loại theo Ma trận Blast Radius (§1).
2. **Blast Radius Audit (nếu chạm Tier 1 / Tier 2):** Quét `grep` toàn bộ callers trong `src/`, xác minh OCP & Backward Compatibility (§2) và lập danh sách specs cần chạy hồi quy. *(Nếu chỉ sửa Tier 3, chuyển thẳng Bước 3.)*
3. **Kiểm định Sign-off Checklist 17 tiêu chí (§4):** Chạy `npx tsc --noEmit` tại site tương ứng và chấm điểm `PASS` / `FAIL` / `N/A` từng tiêu chí kèm file & dòng cụ thể.
4. **Quét Zero-Tolerance Anti-Patterns (§3):** REJECT / BLOCK ngay nếu phát hiện vi phạm cấm tuyệt đối.
5. **Xuất Lead Sign-Off Report 5 phần (§5)** kèm kết luận `APPROVED ✅` / `CHANGES REQUESTED ⚠️` / `BLOCKED ⛔` và **`🧹 Cleanup Summary`**.

---

## 1. Ma Trận Vùng Ảnh Hưởng (Blast Radius Matrix — Photo-AC & Illust-AC)

| Phân tầng (Tier) | Danh sách file / thư mục thực tế | Mức độ rủi ro | Quy chế can thiệp |
|---|---|---|---|
| **Tier 1: Core Framework (Toàn hệ thống)** | `playwright.config.ts`<br>`photo-ac/playwright.config.ts`<br>`illust-ac/playwright.config.ts`<br>`src/fixtures/base.fixture.ts`<br>`src/fixtures/auth.fixture.ts`<br>`src/pages/common/base.page.ts`<br>`src/utils/env.config.ts`<br>`src/utils/global-setup.ts`<br>`tsconfig.json`, `package.json`<br>`.github/workflows/*.yml`, `dashboard/server.js` | 🔴 **CRITICAL** | - Hạn chế tối đa thay đổi.<br>- Cấm đổi signature hàm đã có; chỉ mở rộng bằng `optional params` hoặc method mới.<br>- Bắt buộc chạy regression toàn bộ test projects (`guest`, `free-user`, `premium`, `creator` trên cả Chromium & Firefox). |
| **Tier 2: Shared Module (Nhiều spec dùng chung)** | `src/pages/common/login.page.ts`<br>`src/pages/common/home.page.ts`<br>`src/pages/common/search-results.page.ts`<br>`src/pages/common/gmail.page.ts`<br>`src/utils/helpers.ts`<br>`src/utils/test-data.ts`<br>`src/utils/pdf.utils.ts`<br>`src/utils/mail-tm.helper.ts` *(chính — `photo-ac/`)*<br>`src/utils/email-verification.helper.ts` *(phụ trợ)* | 🟠 **HIGH** | - Quét `grep` tìm toàn bộ callers trong `src/` trước khi sửa method/locator.<br>- Tuyệt đối không xóa/đổi tên locator đang được gọi.<br>- Bắt buộc chạy regression tất cả các specs phụ thuộc trực tiếp. |
| **Tier 3: Domain Pages & Specs (Cục bộ)** | `src/pages/downloader/**`<br>`src/pages/creator/**`<br>`src/tests/downloader/{guest,free-user,premium}/**`<br>`src/tests/creator/**`<br>`src/tests/auth/**`<br>`src/tests/mobile/**` | 🟢 **LOW / MEDIUM** | - Tuân thủ chuẩn POM (`1 Route = 1 Page`), gom nhóm search + wait.<br>- Đảm bảo độc lập tuyệt đối giữa các test case.<br>- Đảm bảo Cross-Role Parity giữa Guest, Free User và Premium.<br>- Chạy pass 100% trên cả Chromium và Firefox theo cấu hình project. |

---

## 2. Nguyên Tắc Quản Trị File Dùng Chung (Shared Files Governance)

Bắt buộc tuân thủ khi can thiệp **Tier 1** hoặc **Tier 2**:

1. **Open-Closed Principle (OCP):** Ưu tiên mở rộng bằng method mới chuyên biệt hoặc tham số tùy chọn có giá trị mặc định thay vì sửa hành vi mặc định của method cũ.
2. **Backward Compatibility Protocol:** Cấm đổi thứ tự, kiểu dữ liệu, đổi tên hoặc xóa tham số bắt buộc / method đang có caller gọi tới:
   ```typescript
   // ĐÚNG (Backward-compatible — thêm optional param có default):
   async search(keyword: string, options?: { pressEnter?: boolean; timeout?: number }): Promise<void>

   // SAI (BREAKING CHANGE — làm gãy toàn bộ caller cũ):
   async search(searchOptions: { keyword: string; pressEnter: boolean }): Promise<void>
   ```
3. **Blast Radius Audit:** Trước khi lưu thay đổi trên file dùng chung, quét `grep` tên class/method/locator trên toàn bộ `src/`, lập danh sách specs bị ảnh hưởng và xác nhận hành vi mặc định không thay đổi với caller cũ.
4. **Session Storage (`.auth/*.json`):** TUYỆT ĐỐI CẤM test đọc/sửa/xóa/ghi đè trực tiếp `.auth/*.json`. Guest bắt buộc dùng `test.use({ storageState: { cookies: [], origins: [] } })`; Free/Premium/Creator kế thừa tự động qua project trong `playwright.config.ts`.

---

## 3. Danh Mục Cấm Tuyệt Đối (Zero-Tolerance Anti-Patterns — REJECT/BLOCK Ngay)

| Anti-Pattern | Giải pháp chuẩn bắt buộc |
|---|---|
| `test.only`, `describe.only`, `fit(`, `fdescribe(` | Xóa bỏ hoàn toàn trước khi commit. |
| `page.waitForTimeout(...)` / `setTimeout` / hard sleep | Dùng Web-First Assertions (`expect(locator).toBeVisible()`, `toHaveURL()`...). |
| `console.log(...)`, `debugger`, code comment thừa không lý do | Xóa sạch trước khi review. |
| Hardcode credentials (mật khẩu/token) hoặc dữ liệu định danh | Đọc credentials qua `process.env`/`envConfig`; sinh data qua `src/utils/test-data.ts`. |
| Dynamic/Positional CSS/XPath (`div:nth-child(3) > a`, `.css-hash`), đoán mò locator | Inspect DOM thực tế; ưu tiên `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`. |
| Import `{ test, expect }` từ `@playwright/test` trong `.spec.ts` | Bắt buộc import từ `base.fixture` (chỉ ngoại lệ `mobile.fixture.ts` cho `src/tests/mobile/`). |
| Đặt `expect()` nghiệp vụ hoặc `test.step()` trong Page Object | Page chỉ chứa locators & UI actions/getters; toàn bộ `expect()` nghiệp vụ & `test.step()` đặt ở `.spec.ts`. |
| Đặt file spec trực tiếp ở gốc `src/tests/downloader/` hoặc lặp tên role (`search-guest.spec.ts`) | Bắt buộc đặt đúng subfolder `guest/`, `free-user/`, `premium/` với tên tinh gọn (`search.spec.ts`). |
| Gắn tag (`@smoke`, `@regression`, `@guest`...) vào tiêu đề test hoặc `allure.tag('ui')` | Dùng tiêu đề sạch: `TC-[MODULE]-[ROLE]-[001]: Mô tả ngắn gọn`. |
| Tách rời `homePage.search()` và `searchResultPage.waitForResultDisplay()` | Bắt buộc gom vào chung 1 `test.step` duy nhất. |
| Lạm dụng URL query params bypass UI (`page.goto('/search?...')`, `searchWithCombinedParams`) | Mô phỏng 100% UI thật (chỉ dùng URL injection cho test deep-link/routing). |
| Gọi `locator.count()` ngay sau navigation/filter không có Web-First wait | Đặt `await expect(locator.first()).toBeVisible()` trước khi gọi `.count()`. |
| `.catch(() => {})` nuốt timeout rồi `click({ force: true })` trên dropdown động | Chờ menu hiển thị tường minh (`expect(target).toBeVisible()`) rồi click tự nhiên. |
| `setInputFiles` trên input ẩn không dispatch sự kiện `change` | Luôn bổ sung `await fileInput.dispatchEvent('change').catch(() => {})`. |
| Cross-Role Drift (lệch biến/keyword/step/timeout giữa Guest, Free, Premium) | Đồng bộ 100% 7 yếu tố theo Cross-Role Parity Protocol (`.agent/rules/playwright_coding_standards.md`). |
| Dead parameter (`testInfo` thừa không chụp ảnh) hoặc tên screenshot chứa khoảng trắng | Xóa `testInfo` thừa; đặt tên evidence kebab-case có gạch nối (`Filter-縦長`). |
| Tự viết lại logic đã có trong `src/utils/` | Bắt buộc tái sử dụng `helpers.ts`, `pdf.utils.ts`, `mail-tm.helper.ts`, `email-verification.helper.ts`. |

---

## 4. Sign-Off Checklist Đầy Đủ (17 Tiêu Chí Bắt Buộc)

### A. 11 Tiêu Chí Kiến Trúc & Chất Lượng Cốt Lõi
- [ ] **1. Type Check:** `npx tsc --noEmit` tại site (`photo-ac/` hoặc `illust-ac/`) biên dịch 0 lỗi.
- [ ] **2. Import Check:** Mọi `.spec.ts` import `{ test, expect }` từ `base.fixture.ts`; Page Object không import `test`.
- [ ] **3. Shared File Safety:** Nếu can thiệp Tier 1/Tier 2, đã đảm bảo OCP & Backward Compatibility chưa?
- [ ] **4. Blast Radius:** Đã quét caller và chạy regression tất cả các spec chịu ảnh hưởng chưa?
- [ ] **5. Anti-Pattern Scan:** Sạch `test.only`, `console.log`, hard sleep, raw XPath, URL bypass, code comment rác.
- [ ] **6. Multi-Role & Browser Compatibility:** Đã kiểm tra tương thích Chromium & Firefox (và WebKit với Guest nếu áp dụng).
- [ ] **7. Naming & Formatting:** Đúng kebab-case / camelCase, phân vùng thư mục Role chuẩn, dùng `test.step()` Tiếng Việt (gom search + wait).
- [ ] **8. True E2E Simulation:** Tương tác 100% qua UI thật (Toolbar, Dropdown, Input).
- [ ] **9. Cross-Role Parity Check:** Các test case chung giữa Guest / Free / Premium đồng nhất 100% về biến, test data, `test.step`, `expect`, tên evidence và timeouts.
- [ ] **10. Clean Parameters & Titles:** Không còn `testInfo` thừa; tiêu đề test sạch `@tag` và không dùng `allure.tag('ui')`.
- [ ] **11. POM Purity:** `1 URL Route = 1 Page Object`; Page Object hoàn toàn không chứa `expect()` nghiệp vụ và không chứa `test.step()`.

### B. 6 Tiêu Chí Nghiệp Vụ Đặc Thù Photo-AC & Illust-AC
- [ ] **12. Ad-Blocker Safety:** Test của Guest và Free User đã gọi `await enableAdBlocker(page);` trong `beforeEach` để chặn Google Vignette Ads.
- [ ] **13. Evidence Traceability & Naming:** Đã chụp bằng chứng qua `captureEvidenceWithUrl(page, testInfo, 'kebab-case-name')` tại các điểm kiểm chứng quan trọng, không có khoảng trắng trong tên.
- [ ] **14. Fake Email Lifecycle (`MailTmHelper` — Luồng Email Chính):** Mọi luồng dùng `MailTmHelper` đã khởi tạo instance (`new MailTmHelper()`) và bọc trong `try ... finally` gọi `await mailHelper.deleteAccount(); await mailHelper.dispose();`.
- [ ] **15. PDF Validation (`/user/receipts`):** Đã kiểm tra cấu trúc qua `PdfUtils.validatePdfStructure()` *(synchronous)* và nội dung văn bản qua `PdfUtils.verifyContent()`.
- [ ] **16. Gmail API & Timeout *(nếu dùng `EmailVerificationHelper` phụ trợ)*:** Kịch bản gọi `EmailVerificationHelper` đã đặt `test.setTimeout(90_000)`.
- [ ] **17. CJK / IME & Tiếng Nhật Đặc Thù:** Đã phân biệt chính xác Kanji `口` vs Katakana `ロ` (`ログイン`), xử lý chuẩn khoảng trắng full-width (`\u3000`), và submit form an toàn với IME trên Firefox.

---

## 5. Định Dạng Báo Cáo Phê Duyệt (Lead Sign-Off Report)

Mọi phiên review code BẮT BUỘC xuất báo cáo gọn rõ gồm 5 phần:
1. **Phân loại thay đổi & Blast Radius:** Liệt kê từng file sửa đổi theo Tier 1 / Tier 2 / Tier 3 và danh sách callers ảnh hưởng.
2. **Scorecard Kiểm Định 17 Tiêu Chí:** Bảng trạng thái (`PASS` / `FAIL` / `N/A`) kèm vị trí file & dòng cụ thể cho các mục chưa đạt.
3. **Danh mục Anti-Patterns / Code Smells cần dọn dẹp** (nếu có).
4. **Lệnh chạy kiểm thử hồi quy đề xuất** (`npx tsc --noEmit` + lệnh `npx playwright test ...` theo project).
5. **Kết luận (Verdict):** **`APPROVED ✅`**, **`CHANGES REQUESTED ⚠️`**, hoặc **`BLOCKED ⛔`** kèm hành động tiếp theo và **`🧹 Cleanup Summary`**.
