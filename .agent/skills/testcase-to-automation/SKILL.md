---
name: testcase-to-automation
description: Chuyển đổi bộ Test Case (docs/testcases/*.md) kết hợp tài liệu Spec (docs/specs/*.md) thành Page Objects và kịch bản Playwright TypeScript (.spec.ts) chuẩn dự án Photo-AC & Illust-AC. Tuân thủ nghiêm ngặt POM, Blast Radius, Cross-Role Parity, xác minh DOM thực tế và chạy kiểm định Chromium/Firefox.
---

# MỤC TIÊU
Biến bộ Test Case đã duyệt (`docs/testcases/*-testcases.md`) thành mã nguồn kiểm thử tự động **Playwright TypeScript** sạch, không gây hồi quy (Zero Regression), đồng bộ 100% với kiến trúc hiện có của dự án `Photo-AC` & `Illust-AC` và chạy Pass trên cả **Chromium** và **Firefox**.

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 1. Đọc & Lọc phạm vi (Input & Scope Filtering)
- Đọc file Test Case (`<site>/docs/testcases/*.md`) và file Spec tham chiếu (`<site>/docs/specs/*.md`).
- **Lọc theo cờ Automation trong cột `Note`:**
  - **Chỉ chuyển đổi các Test Case có nhãn `Auto: Yes`.**
  - **Bỏ qua** các case `Auto: Manual-Only` và `Auto: Blocked ([CL-xx])` — tuyệt đối không tự bịa assertion cho các case chưa chốt `[Assumption]`. Liệt kê danh sách case đã bỏ qua trong báo cáo cuối.
- **Xác định Site & Phân vùng thư mục đích:**
  - `Photo-AC` ➔ làm việc trong `photo-ac/`
  - `Illust-AC` ➔ làm việc trong `illust-ac/`
  - Phân vùng file `.spec.ts` đúng chuẩn Role (không tạo ở gốc `downloader/`, không lặp tên role trong tên file):
    - `src/tests/downloader/guest/<feature>.spec.ts`
    - `src/tests/downloader/free-user/<feature>.spec.ts`
    - `src/tests/downloader/premium/<feature>.spec.ts`
    - `src/tests/creator/<feature>.spec.ts`
    - `src/tests/auth/<feature>.spec.ts`
    - `src/tests/mobile/<feature>-mobile.spec.ts`

## 2. Kiểm tra Feature Catalog & Code Hiện Có (Blast Radius Audit)
- **Kiểm tra Feature Catalog (`.agent/rules/features/`):**
  - Nếu có file catalog tương ứng (`search.md`, `download.md`, `creator.md`, `auth.md`), đọc để nắm quy tắc đặc thù của feature.
  - **Nếu CHƯA có file feature trong `.agent/rules/features/`:** Lấy file Spec (`docs/specs/*.md`) và DOM thực tế trên trình duyệt làm chuẩn duy nhất; sau khi hoàn tất có thể đề xuất tạo catalog mới từ `.agent/rules/features/_TEMPLATE.md`.
- **Quét mã nguồn hiện có để tái sử dụng & bảo toàn tương thích:**
  - Kiểm tra các `Page Object` đã tồn tại trong `src/pages/`, các fixtures trong `src/fixtures/base.fixture.ts`, và các utilities trong `src/utils/` (`helpers.ts`, `test-data.ts`, `pdf.utils.ts`, `mail-tm.helper.ts`, `email-verification.helper.ts`).
  - Tuân thủ **Blast Radius (`code_review_rules.md`)**:
    - Hạn chế tối đa sửa file **Tier 1** (`base.fixture.ts`, `base.page.ts`, `playwright.config.ts`). Chỉ bổ sung fixture Page mới nếu tạo Page Object mới.
    - Với file **Tier 2** (Page/Helper dùng chung), tìm toàn bộ callers trước khi sửa; chỉ mở rộng bằng method mới hoặc optional parameter (Open-Closed Principle), tuyệt đối không phá vỡ signature cũ.
  - Đọc file `.spec.ts` đích (nếu đã có) để bổ sung các `TC-...` còn thiếu, tránh làm gãy các test case đang chạy ổn định.

## 3. Xác minh DOM thực tế trước khi code (Zero Guessing)
- Đối chiếu các selector gợi ý trong Spec (Mục 3 & Mục 5) với Page Object hiện có.
- Nếu thiếu selector hoặc cần kiểm chứng phần tử mới/trạng thái động, **bắt buộc dùng Playwright MCP** (`browser_navigate` ➔ `browser_resize(1920, 1080)` ➔ `browser_snapshot`) để xác minh locator trực tiếp trên DOM thực tế.
- **Thứ tự ưu tiên Locator:** `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`. Nghiêm cấm dynamic class hash hoặc positional XPath (`//div[3]/...`).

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
- **Import bắt buộc:** `import { test, expect } from '../../fixtures/base.fixture';` (hoặc `../../../fixtures/base.fixture`). **Cấm** import từ `@playwright/test`.
- **Tiêu đề Test sạch Tag:** Dùng đúng mã ID từ file Test Case: `TC-[MODULE]-[ROLE]-[001]: Mô tả ngắn gọn`. **Cấm** gắn `@smoke`, `@creator`, `@guest`... vào tiêu đề test.
- **Cấu trúc `test.step` & Ngôn ngữ:**
  - Tiêu đề test và mô tả `test.step('...')` viết bằng **Tiếng Việt**, giữ nguyên UI text tiếng Nhật gốc trong dấu ngoặc/quote.
  - Nếu có luồng tìm kiếm, gom `homePage.search()` và `searchResultPage.waitForResultDisplay()` vào **chung 1 `test.step`**.
  - Tuân thủ **Cross-Role Parity (`automation_rules.md §6`)** nếu viết cho nhiều Role của cùng tính năng.
- **Session & Ad-Blocker:**
  - Guest: `test.use({ storageState: { cookies: [], origins: [] } });` + `await enableAdBlocker(page);` trong `beforeEach`.
  - Free User: `await enableAdBlocker(page);` trong `beforeEach`.
  - Free / Premium / Creator: để `playwright.config.ts` tự inject `storageState`, **cấm** đọc/ghi đè `.auth/*.json`.
- **Web-First Assertions & Evidence:**
  - Luôn đặt Web-First assertion (`await expect(locator.first()).toBeVisible()`) trước khi gọi `.count()`.
  - Dùng `captureEvidenceWithUrl(page, testInfo, 'kebab-case-name')` cho các điểm kiểm chứng quan trọng (không chứa khoảng trắng; bỏ tham số `testInfo` nếu test không gọi chụp ảnh).
- **Quản lý Dữ liệu Test & Cleanup:**
  - Dùng `src/utils/test-data.ts` cho dữ liệu định danh; bọc `MailTmHelper` trong `try ... finally` để xóa hòm thư.
  - Nếu Test Case có ghi chú `Cleanup` (VD: upload tác phẩm mới), thực hiện xóa/dọn dữ liệu test ở bước cuối hoặc `afterEach` để đảm bảo tính độc lập (Isolation).
- **Zero Anti-Patterns:** Cấm `test.only`, `page.waitForTimeout`, `console.log` debug, code comment thừa, URL query param bypass UI.

## 5. Kiểm định Bắt buộc & Dọn dẹp (Verification & Cleanup)
1. **Type Check:** Chạy `npx tsc --noEmit` tại thư mục site (`photo-ac/` hoặc `illust-ac/`), bắt buộc 0 lỗi.
2. **Chạy Test Thực Tế (Chromium & Firefox):**
   - Chạy bộ `.spec.ts` vừa tạo/cập nhật trên cả project `chromium-*` và `firefox-*` tương ứng với Role (headed khi debug, verify pass 100%).
   - Nếu có sửa file Tier 1 hoặc Tier 2, chạy thêm regression các `.spec.ts` liên quan.
3. **Cleanup & Báo cáo:**
   - Xóa mọi file debug/tạm thời phát sinh; xác nhận workspace sạch.
   - Báo cáo rõ: danh sách file đã tạo/sửa, số TC đã automate vs số TC bỏ qua (`Manual-Only` / `Blocked`), kết quả `tsc --noEmit` và kết quả chạy test thực tế trên Chromium & Firefox.
