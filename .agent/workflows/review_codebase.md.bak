---
description: Review toàn diện codebase Playwright TypeScript theo chuẩn Senior Automation Dev Lead — kiểm tra đồng bộ kiến trúc, Blast Radius (Tier 1/2/3), chống hồi quy (Zero Regression) và Sign-off Checklist 17 tiêu chí.
---

> **BẮT BUỘC (MANDATORY SKILL & RULES):** Bạn PHẢI nạp và đọc kỹ nội dung của skill **`code-review-guardian`** (tại `.agent/skills/code-review-guardian/SKILL.md`) và tuân thủ quy tắc tại `.agent/rules/automation_rules.md` cùng `.agent/rules/playwright_coding_standards.md` trước khi bắt đầu thực hiện tác vụ này.

# Workflow: Review Codebase & Quản Trị Rủi Ro Hồi Quy (Code Review Guardian)

Workflow này kích hoạt quy trình thanh tra mã nguồn tự động của **Senior Automation Dev Lead** để rà soát các thay đổi mã nguồn trước khi merge/commit trong **Monorepo Photo-AC & Illust-AC**.

---

## Nguyên Tắc Thực Thi

- **Khách quan & Tiêu chuẩn cao:** Không thỏa hiệp với danh mục cấm tuyệt đối (Zero-Tolerance Anti-Patterns trong `code-review-guardian §3`).
- **Zero-Regression là tiên quyết:** Bất kỳ sửa đổi nào trên file dùng chung (**Tier 1 / Tier 2**) phải chứng minh tương thích ngược (OCP) và không làm gãy các tests hiện hữu.
- **Báo cáo chuẩn hóa:** Luôn đưa ra kết luận rõ ràng: **`APPROVED ✅`**, **`CHANGES REQUESTED ⚠️`**, hoặc **`BLOCKED ⛔`**.

---

## Các Bước Thực Hiện (5 Bước)

### Bước 1: Xác Định Phạm Vi & Phân Loại 3 Tiers

1. Xác định phạm vi review dựa trên yêu cầu của User:
   - Nếu User chỉ định cụ thể file/thư mục: tập trung vào phạm vi đó.
   - Nếu User yêu cầu "review code vừa sửa": xác định các file đã thêm/sửa gần nhất (VD: qua `git status` / `git diff`).
2. Phân loại từng file theo **Ma Trận Vùng Ảnh Hưởng (Blast Radius Matrix)** trong `.agent/skills/code-review-guardian/SKILL.md §1`:
   - **Tier 1 (Core — 🔴 CRITICAL):** `playwright.config.ts`, `photo-ac/playwright.config.ts`, `illust-ac/playwright.config.ts`, `src/fixtures/base.fixture.ts`, `src/fixtures/auth.fixture.ts`, `src/pages/common/base.page.ts`, `src/utils/env.config.ts`, `src/utils/global-setup.ts`, `tsconfig.json`, `package.json`.
   - **Tier 2 (Shared Module — 🟠 HIGH):** `src/pages/common/{login,home,search-results,gmail}.page.ts`, `src/utils/{helpers,test-data,pdf.utils,mail-tm.helper,email-verification.helper}.ts`.
   - **Tier 3 (Domain Pages & Specs — 🟢 LOW / MEDIUM):** `src/pages/downloader/**`, `src/pages/creator/**`, `src/tests/downloader/{guest,free-user,premium}/**`, `src/tests/creator/**`, `src/tests/auth/**`, `src/tests/mobile/**`.

---

### Bước 2: Kiểm Soát File Dùng Chung & Vùng Ảnh Hưởng (Blast Radius Audit)

1. Nếu có file **Tier 1** hoặc **Tier 2** bị sửa đổi:
   - Quét tìm toàn bộ vị trí trong `src/` đang gọi tới class/method/locator bị chỉnh sửa.
   - Kiểm tra xem method signature có bị phá vỡ không — nếu thêm tham số, đã dùng `optional param` có giá trị mặc định (Open-Closed Principle) chưa?
   - Kiểm tra không xóa/đổi tên locator đang có caller phụ thuộc; xác định danh sách specs cần chạy hồi quy.
2. Nếu chỉ thay đổi ở **Tier 3**: chuyển thẳng sang Bước 3.

---

### Bước 3: Kiểm Định Theo Sign-Off Checklist 17 Tiêu Chí

Đối chiếu mã nguồn theo đầy đủ **17 tiêu chí bắt buộc** trong `.agent/skills/code-review-guardian/SKILL.md §4`:

**A. 11 Tiêu Chí Kiến Trúc & Chất Lượng Cốt Lõi:**
1. **Type Check:** `npx tsc --noEmit` tại site (`photo-ac/` hoặc `illust-ac/`) đạt **0 lỗi**.
2. **Import Check:** Mọi `.spec.ts` import `{ test, expect }` từ `base.fixture.ts` (ngoại lệ duy nhất `mobile.fixture.ts` cho `src/tests/mobile/`); Page Object không import `test`.
3. **Shared File Safety:** Tuân thủ OCP & Backward Compatibility cho Tier 1/Tier 2; cấm test đọc/sửa/xóa `.auth/*.json`.
4. **Blast Radius:** Đã quét callers và lên kế hoạch chạy regression các specs chịu ảnh hưởng.
5. **Anti-Pattern Scan:** Quét sạch danh mục cấm ở Bước 4.
6. **Multi-Role & Browser Compatibility:** Đúng session matrix Chromium & Firefox (và WebKit với Guest); xử lý đúng các bẫy Cross-Browser (`locator.count()` phải có Web-First wait trước, không dùng `.catch(() => {})` + `click({ force: true })` trên dropdown động, `setInputFiles` luôn kèm `dispatchEvent('change')`).
7. **Naming, Formatting & Directory Partitioning:** Đúng kebab-case/camelCase; phân vùng đúng `downloader/{guest,free-user,premium}/`, `creator/`, `auth/`, `mobile/` (**BLOCK ngay** nếu đặt `.spec.ts` ở gốc `downloader/`, lặp tên role trong tên file, hoặc tạo `src/tests/e2e/`); `test.step()` Tiếng Việt và **gom `homePage.search()` + `searchResultPage.waitForResultDisplay()` vào chung 1 `test.step`**.
8. **True E2E Simulation:** Thao tác 100% qua UI thật; cấm dùng URL query params bypass luồng UI (trừ test chuyên biệt về deep-link/routing).
9. **Cross-Role Parity Check:** Các test case chung giữa Guest / Free / Premium đồng nhất **100%** về 7 yếu tố (tên biến, bộ keyword chuẩn, cấu trúc `test.step`, `expect` + Web-First wait, tên evidence kebab-case, timeout, không có dead parameter `testInfo`).
10. **Clean Parameters & Titles:** Không còn `testInfo` thừa; tiêu đề chuẩn `TC-[MODULE]-[ROLE]-[001]: ...`, sạch `@smoke`/`@regression`/`@role` và cấm `allure.tag('ui')`.
11. **POM Purity & Refactor Completeness:** `1 URL Route = 1 Page Object`, đặt tên Entity-Based, đổi tên đồng bộ 100% ở `base.fixture.ts` & specs (Zero Residual Leak); Page Object **không chứa `expect()` nghiệp vụ** và **tuyệt đối không chứa `test.step()`**.

**B. 6 Tiêu Chí Nghiệp Vụ Đặc Thù Photo-AC & Illust-AC:**
12. **Ad-Blocker Safety:** Test Guest và Free User có gọi `await enableAdBlocker(page);` trong `beforeEach`.
13. **Evidence Traceability & Naming:** Dùng `captureEvidenceWithUrl(page, testInfo, 'kebab-case-name')` không có khoảng trắng.
14. **Fake Email Lifecycle (`MailTmHelper`):** Bọc trong `try ... finally` luôn gọi `deleteAccount()` và `dispose()`.
15. **PDF Validation (`/user/receipts`):** Dùng `PdfUtils.saveAndAttach()`, `validatePdfStructure()`, `verifyContent()`.
16. **Gmail API & Timeout (`/payments`):** Kịch bản gọi `EmailVerificationHelper` có đặt `test.setTimeout(90_000)`.
17. **CJK / IME & Tiếng Nhật Đặc Thù:** Phân biệt chính xác Kanji `口` vs Katakana `ロ` (`ログイン`), xử lý đúng khoảng trắng full-width (`\u3000`), và submit form an toàn với IME trên Firefox.

---

### Bước 4: Quét Vi Phạm Cấm Tuyệt Đối (Zero-Tolerance Anti-Patterns)

Rà soát toàn bộ diff để **REJECT / BLOCK ngay** nếu phát hiện:
- `test.only`, `describe.only`, `fit(`, `fdescribe(`.
- `page.waitForTimeout`, `setTimeout`, hard sleep.
- `console.log`, `debugger`, các khối code lớn bị comment hoặc ký tự box-drawing (`─────`, `====`).
- Mật khẩu/token hoặc dữ liệu định danh hardcode (không dùng `envConfig` / `src/utils/test-data.ts`).
- Ghost locators (đoán mò không có trên DOM thực tế), dynamic CSS hash, `nth-child`, auto-ID, positional XPath.
- Tự viết lại logic đã có trong `src/utils/`.

---

### Bước 5: Tổng Hợp Báo Cáo Phê Duyệt (Lead Sign-Off Report)

Xuất báo cáo Markdown chi tiết theo đúng 5 phần của `.agent/skills/code-review-guardian/SKILL.md §5`:
1. **Phân loại thay đổi & Blast Radius:** Liệt kê từng file sửa đổi theo Tier 1 / Tier 2 / Tier 3 và danh sách callers ảnh hưởng.
2. **Scorecard Kiểm Định 17 Tiêu Chí:** Bảng trạng thái (`PASS` / `FAIL` / `N/A`) kèm đường dẫn file & số dòng cụ thể cho các mục chưa đạt.
3. **Danh mục Anti-Patterns / Code Smells cần dọn dẹp** (nếu có).
4. **Lệnh chạy kiểm thử hồi quy đề xuất:** `npx tsc --noEmit` + các lệnh `npx playwright test ...` theo project tương ứng.
5. **Kết luận (Verdict):** **`APPROVED ✅`**, **`CHANGES REQUESTED ⚠️`**, hoặc **`BLOCKED ⛔`** kèm hành động tiếp theo và `🧹 Cleanup Summary`.
