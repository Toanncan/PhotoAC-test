---
name: testcase-to-automation
description: Chuyển đổi bộ Test Case (docs/testcases/*.md) kết hợp tài liệu Spec (docs/specs/*.md) thành Page Objects và kịch bản Playwright TypeScript (.spec.ts) chuẩn dự án Illust-AC & Photo-AC (ưu tiên Desktop). Tuân thủ nghiêm ngặt POM, Blast Radius, Cross-Role Parity, xác minh DOM thực tế và chạy kiểm định đa trình duyệt.
---

# MỤC TIÊU
Biến bộ Test Case đã duyệt (`<site>/docs/testcases/*-testcases.md` — bảng 9 cột) thành mã nguồn kiểm thử tự động **Playwright TypeScript** trên **Desktop (`1920x1080`)** sạch, không gây hồi quy (Zero Regression), đồng bộ 100% với kiến trúc chuẩn của dự án `Illust-AC` & `Photo-AC`, chạy Pass đa trình duyệt và tự sửa lỗi (Rule E3 Auto-Heal).

## Input Cần Thu Thập
| Input | Nguồn / Ví dụ | Bắt buộc |
|---|---|---|
| **File Test Cases** | `<site>/docs/testcases/*-testcases.md` (hoặc file MD/JSON/URL user cung cấp) | Có |
| **File Spec tham chiếu** | `<site>/docs/specs/*-spec.md` (nếu có) | Khuyến khích |
| **Site & Role mục tiêu** | `Photo-AC` (`photo-ac/`) hoặc `Illust-AC` (`illust-ac/`); `Guest` / `Free User` / `Premium` / `Creator` | Có |
| **URL / Môi trường** | Staging hoặc Production (mặc định đọc từ `envConfig` / `playwright.config.ts`) | Tùy chọn |

*(Nếu thiếu thông tin bắt buộc, hỏi user trước khi bắt đầu. Khuyến nghị tạo artifact `task.md` theo dõi tiến độ các bước và danh sách TC `Auto: Yes` vs bỏ qua.)*

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 1. Đọc & Lọc phạm vi (Input & Scope Filtering)
- Đọc file Test Case (`<site>/docs/testcases/*-testcases.md`) và file Spec tham chiếu (`<site>/docs/specs/*-spec.md`).
- **Lọc theo cờ Automation trong cột `Note`:**
  - **Chỉ chuyển đổi các Test Case có nhãn `Auto: Yes`.**
  - **Bỏ qua** các case `Auto: Manual-Only` và `Auto: Blocked ([CL-xx])` — tuyệt đối không tự bịa assertion cho các case chưa chốt `[Assumption]`. Liệt kê danh sách case đã bỏ qua trong báo cáo cuối.
- **Xác định Site & Phân vùng thư mục đích (Ưu tiên Desktop):**
  - `Illust-AC` ➔ làm việc trong `illust-ac/`
  - `Photo-AC` ➔ làm việc trong `photo-ac/`
  - Phân vùng file `.spec.ts` đúng chuẩn Role (không tạo ở gốc `downloader/`, không lặp tên role trong tên file, **TUYỆT ĐỐI KHÔNG tạo thư mục `src/tests/e2e/`** vì `playwright.config.ts` ánh xạ `storageState` theo thư mục Role):
    - `src/tests/downloader/guest/<feature>.spec.ts`
    - `src/tests/downloader/free-user/<feature>.spec.ts`
    - `src/tests/downloader/premium/<feature>.spec.ts`
    - `src/tests/creator/<feature>.spec.ts`
    - `src/tests/auth/<feature>.spec.ts`
  - *(Với bộ `*-e2e-testcases.md` hoặc kịch bản liên kết nhiều màn hình, đặt `.spec.ts` trong đúng thư mục Role thực hiện luồng đó và kết hợp nhiều Page Object fixtures từ `base.fixture.ts`, vẫn giữ nguyên chuẩn `1 URL Route = 1 Page Object`).*
  - *(Chỉ tạo `src/tests/mobile/<feature>-mobile.spec.ts` khi người dùng yêu cầu riêng Mobile và site đó có cấu hình mobile project/fixture tương ứng).*

## 2. Kiểm tra Feature Catalog, Code Hiện Có & Xử lý Xung đột File Cũ (Blast Radius Audit)
- **Kiểm tra Feature Catalog (`.agent/rules/features/`):**
  - Nếu có file catalog tương ứng (`search.md`, `download.md`, `premium.md`, `creator.md`, `auth.md`), đọc để nắm quy tắc đặc thù của feature.
  - **Nếu CHƯA có file feature trong `.agent/rules/features/`:** Lấy file Spec (`docs/specs/*.md`) và DOM thực tế trên trình duyệt làm chuẩn duy nhất; sau khi hoàn tất có thể đề xuất tạo catalog mới từ `.agent/rules/features/_TEMPLATE.md`.
- **Quét mã nguồn hiện có để tái sử dụng & bảo toàn tương thích:**
  - Kiểm tra các `Page Object` đã tồn tại trong `src/pages/`, các fixtures trong `src/fixtures/base.fixture.ts`, và các utilities trong `src/utils/` (`helpers.ts`, `test-data.ts`, `pdf.utils.ts`, `mail-tm.helper.ts`, `email-verification.helper.ts`).
  - Tuân thủ **Blast Radius (`.agent/skills/code-review-guardian/SKILL.md` & `.agent/rules/playwright_coding_standards.md`)**:
    - Hạn chế tối đa sửa file **Tier 1** (`base.fixture.ts`, `base.page.ts`, `playwright.config.ts`). Chỉ bổ sung fixture Page mới nếu tạo Page Object mới.
    - Với file **Tier 2** (Page/Helper dùng chung), tìm toàn bộ callers trước khi sửa; chỉ mở rộng bằng method mới hoặc optional parameter (Open-Closed Principle), tuyệt đối không phá vỡ signature cũ.
- **Đối chiếu file `.spec.ts` đích (nếu đã tồn tại):**
  - Kiểm tra xem file `.spec.ts` hiện có dùng bộ `TC-...` cũ hay đang gộp nhiều URL Route vào 1 file không.
  - **Tuyệt đối không append mù quáng** nếu mã `TC-...` bị trùng/lệch nghĩa với file Test Case mới; thay vào đó, đối chiếu và cập nhật/chuẩn hóa lại file spec theo bộ Test Case mới (hoặc tách route khác sang đúng spec riêng theo chuẩn 1 Route = 1 Page/Spec).
  - **Không sao chép anti-pattern từ file cũ trong repo** (như gắn `@smoke`/`@creator` trong `describe`/title, `allure.tag('ui')`, hoặc assertion lỏng `expect(a || b).toBeTruthy()`). Luôn lấy `automation_rules.md` và skill này làm chuẩn duy nhất.

## 3. Xác minh DOM thực tế trước khi code (Zero Guessing)
- Đối chiếu các selector gợi ý trong Spec (Mục 3 & Mục 5) với Page Object hiện có.
- Nếu thiếu selector hoặc cần kiểm chứng phần tử mới/trạng thái động, **bắt buộc dùng Playwright MCP** (`browser_navigate` ➔ `browser_resize(1920, 1080)` ➔ `browser_snapshot`) để xác minh locator trực tiếp trên DOM thực tế.
- **Thứ tự ưu tiên Locator:** `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`. Nghiêm cấm dynamic class hash hoặc positional XPath (`//div[3]/...`). Ghi nhận bảng **Locator Collection** (Page, Element, Action, Primary Locator, Verified).
- **An toàn thao tác & Cổng chặn:** Nếu gặp Login / HTTP Basic Auth / CAPTCHA, dừng lại thông báo user xử lý thủ công; không đọc/sửa/xóa `.auth/*.json` và không tạo/xóa dữ liệu thật trên Production.

## 4. Triển khai Page Object & Test Spec theo Chuẩn Dự Án

### 4.1 Tầng Page Object (`src/pages/...`)
- **1 URL Route = 1 Page Object Class** (không nhét locator của route khác vào chung 1 class).
- **100% Tiếng Anh** (tên class, method, locator, JSDoc/comment).
- Kế thừa `BasePage`; dùng các helper sẵn có (`clickElement`, `fillInput`, `getText`...).
- **KHÔNG đặt `expect()` nghiệp vụ** (chỉ được phép auto-wait nội bộ) và **TUYỆT ĐỐI CẤM đặt `test.step()` trong Page Object**.
- **Tương thích đa trình duyệt (Chromium, Firefox, WebKit):**
  - Upload file ẩn: gọi `await fileInput.setInputFiles(path)` kèm `await fileInput.dispatchEvent('change').catch(() => {})`.
  - Form/Tag tiếng Nhật (IME): ưu tiên click nút submit hoặc xử lý `Enter` an toàn để không bị nuốt sự kiện IME trên Firefox.
  - Không dùng `.catch(() => {})` nuốt lỗi timeout rồi `click({ force: true })` trên dropdown động.

### 4.2 Tầng Test Spec (`src/tests/.../*.spec.ts`)
- **Import bắt buộc:** `import { test, expect } from '../../fixtures/base.fixture';` (hoặc `../../../fixtures/base.fixture`). **Cấm** import từ `@playwright/test`. *(Ngoại lệ: chỉ dùng `mobile.fixture.ts` nếu viết test riêng trong `src/tests/mobile/`).*
- **Tiêu đề Test sạch Tag:** Dùng đúng mã ID từ file Test Case: `TC-[MODULE]-[ROLE]-[001]: Mô tả ngắn gọn`. **Cấm** gắn `@smoke`, `@creator`, `@guest`... vào tiêu đề test hoặc `test.describe`.
- **Cấu trúc `test.step` & Ngôn ngữ:**
  - Tiêu đề test và mô tả `test.step('...')` viết bằng **Tiếng Việt**, giữ nguyên UI text tiếng Nhật gốc trong dấu ngoặc/quote.
  - Nếu có luồng tìm kiếm, gom `homePage.search()` và `searchResultPage.waitForResultDisplay()` vào **chung 1 `test.step`**.
  - Tuân thủ **Cross-Role Parity (`.agent/rules/playwright_coding_standards.md §1`)** khi viết cho nhiều Role của cùng tính năng (đồng bộ tên biến, keyword, `test.step`, `expect`, tên evidence kebab-case, và `test.setTimeout`).
- **Session, Ad-Blocker & Parallel Isolation:**
  - Guest: `test.use({ storageState: { cookies: [], origins: [] } });` + `await enableAdBlocker(page);` trong `beforeEach`.
  - Free User: `await enableAdBlocker(page);` trong `beforeEach`.
  - Free / Premium / Creator: để `playwright.config.ts` tự inject `storageState`, **cấm** đọc/ghi đè `.auth/*.json`.
  - Với các suite có thay đổi state tài khoản chung (Upload ➔ Verify list ➔ Delete, Profile Edit), dùng `test.describe.configure({ mode: 'serial' })` hoặc dữ liệu cô lập theo timestamp để tránh xung đột khi `fullyParallel: true`.
- **Quy tắc Nghiệp vụ & Tiện ích Bắt buộc (`utilities_guide.md` & `features/`):**
  - **Download (Photo-AC):** Chỉ tương tác/tải tác phẩm của creator **`ACworks`** (`ID: 1651238`, `/profile/43626`), cấm tải ảnh của creator khác.
  - **Search Guest/Free:** Mock `**/ajax/public/is_enable_search` (`search_zancnt: 4`) trong `beforeEach` ở các test search/filter thông thường (trừ case test Limit Modal).
  - **PDF Receipts (`/user/receipts`):** Dùng `PdfUtils.saveAndAttach()`, `validatePdfStructure()`, `verifyContent()`.
  - **Email / Đăng ký ảo:** Luồng email chính dùng `MailTmHelper` (`new MailTmHelper()`, hiện có ở `photo-ac/src/utils/mail-tm.helper.ts`) bọc trong `try ... finally` (`deleteAccount()`, `dispose()`); `EmailVerificationHelper` (kèm `test.setTimeout(90_000)`) chỉ dùng phụ trợ khi cần kiểm tra Gmail thật.
  - **Staging HTTP Basic Auth:** Kiểm tra `playwright.config.ts` của project đích đã có `httpCredentials` cho Role đó chưa nếu chạy trên môi trường Staging có Basic Auth.
- **Web-First Assertions & Evidence:**
  - Luôn đặt Web-First assertion (`await expect(locator.first()).toBeVisible()`) trước khi gọi `.count()`.
  - Dùng `captureEvidenceWithUrl(page, testInfo, 'kebab-case-name')` cho các điểm kiểm chứng quan trọng (không chứa khoảng trắng; bỏ tham số `testInfo` nếu test không gọi chụp ảnh).
- **Cleanup & Zero Anti-Patterns:**
  - Nếu Test Case có ghi chú `Cleanup` (VD: upload tác phẩm mới), thực hiện xóa/dọn dữ liệu test ở bước cuối hoặc `afterEach`.
  - Cấm `test.only`, `page.waitForTimeout`, `console.log` debug, code comment thừa, URL query param bypass UI.

## 5. Kiểm định Bắt buộc, Tự Sửa Lỗi (Rule E3) & Dọn dẹp
1. **Type Check:** Chạy `npx tsc --noEmit` tại thư mục site (`illust-ac/` hoặc `photo-ac/`), bắt buộc **0 lỗi**.
2. **Chạy Test Thực Tế (Desktop — Headed khi debug):**
   - Chạy bộ `.spec.ts` vừa tạo/cập nhật trên cả project `chromium-*` và `firefox-*` tương ứng với Role (và `webkit-guest` nếu là test cho Guest): `npx playwright test <test_file> --project=<project_name> --headed`.
   - **Rule E3 (Auto-Heal — CRITICAL):** Khi test FAIL, tự đọc error log ➔ phân tích nguyên nhân (Locator ➔ mở MCP snapshot sửa; Timing ➔ bổ sung Web-First wait; Cross-Browser trap ➔ áp dụng `.agent/rules/playwright_coding_standards.md §2`; Data conflict ➔ đổi data traceable) ➔ sửa code ➔ chạy lại (tối đa **3 vòng**, cấm hỏi user giữa chừng; chỉ dừng khi gặp business logic mâu thuẫn, cổng chặn Login/CAPTCHA/Basic Auth, hoặc hết 3 vòng vẫn fail).
   - Xác minh độ ổn định (`--repeat-each=2 --retries=0`) và chạy thêm regression các `.spec.ts` phụ thuộc nếu có sửa file **Tier 1 / Tier 2**.
3. **Quality Gate (17 Tiêu Chí), Cleanup & Báo cáo:**
   - Rà soát nhanh theo Sign-off Checklist 17 tiêu chí trong `.agent/skills/code-review-guardian/SKILL.md`.
   - Xóa mọi file debug/tạm thời phát sinh (bao gồm trong `.playwright-mcp/` nếu có), xác nhận không xóa `playwright-report/`, `test-results/`, `logs/`, `artifacts/`.
   - Báo cáo rõ: danh sách file đã tạo/sửa, số TC đã automate (PASS/FAIL từng browser project) vs số TC bỏ qua (`Manual-Only` / `Blocked`), kết quả `npx tsc --noEmit`, bảng Locator Collection tham khảo và **`🧹 Cleanup Summary`**.

### Mối Quan Hệ Với Skills Khác
- Chưa có file Test Case, chỉ có URL / mô tả UI flow ➔ `/ui-flow-to-automation`
- Cần rà soát code sâu theo 17 tiêu chí trước khi commit / merge ➔ `/code-review-guardian`
