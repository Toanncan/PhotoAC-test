---
description: Thực thi UI flow trực tiếp trên browser bằng Playwright MCP (1920x1080), thu thập locators thực tế từ DOM và sinh automation scripts Playwright TypeScript chuẩn dự án.
---

# Workflow: Sinh Automation từ UI Flow (Playwright TypeScript)

> **BẮT BUỘC (MANDATORY SKILLS & RULES):** Trước khi bắt đầu, bạn PHẢI nạp và tuân thủ:
> - Skill **`.agent/skills/url-to-spec/SKILL.md`** — Quy chuẩn khảo sát UI trực tiếp, an toàn Production, xử lý Auth/Ad/DOM
> - Skill **`.agent/skills/testcase-to-automation/SKILL.md`** — Quy chuẩn sinh POM, Test Spec, Blast Radius & kiểm định đa trình duyệt
> - Skill **`.agent/skills/code-review-guardian/SKILL.md`** — Sign-off Checklist 17 tiêu chí & Zero Regression
> - Rules: `.agent/rules/automation_rules.md`, `.agent/rules/playwright_coding_standards.md`, `.agent/rules/utilities_guide.md`, `.agent/rules/features/README.md`

Workflow này giúp agent **thực thi trực tiếp** một chuỗi thao tác UI trên browser thực bằng Playwright MCP, thu thập locators đã xác minh từ DOM thực tế và sinh automation scripts hoàn chỉnh — phù hợp khi **chưa có sẵn file manual test case**.

---

## Sự Khác Biệt Với `/generate_automation_from_testcases`

| Tiêu chí | `/generate_automation_from_testcases` | `/generate_automation_from_ui_flow` (workflow này) |
|---|---|---|
| **Đầu vào** | File Test Case 9 cột (`docs/testcases/*-testcases.md`) | URL + mô tả UI steps bằng lời / screenshots |
| **Cách tiếp cận** | Lọc `Auto: Yes` ➔ xác minh DOM ➔ sinh code | **Chạy trực tiếp flow trên browser** ➔ thu thập locator ➔ sinh code |
| **Khi nào dùng** | Đã có tài liệu Spec & Test Case chuẩn | Chưa có file Test Case, muốn automate nhanh 1 luồng UI cụ thể |

---

## Nguyên Tắc Thực Thi

- **Ngôn ngữ:** Giao tiếp, tiêu đề test và `test.step()` bằng **Tiếng Việt** (giữ nguyên chuỗi UI Tiếng Nhật gốc); tầng kỹ thuật (`src/pages/`, `src/fixtures/`, `src/utils/`) và code comments bằng **100% Tiếng Anh**.
- **Zero-Guessing Locator:** TUYỆT ĐỐI KHÔNG đoán selector — phải chạy từng bước thật trên browser MCP tại viewport Desktop **`1920x1080`**.
- **An toàn Production:** KHÔNG xóa dữ liệu thật, KHÔNG thanh toán thật, KHÔNG submit dữ liệu rác lên Production; với Download Photo-AC chỉ tương tác tác phẩm của `ACworks` (`ID: 1651238`, `/profile/43626`); cấm đọc/sửa `.auth/*.json`.
- **Rule E3 (Auto-Heal):** Khi test FAIL, tự đọc log ➔ sửa ➔ chạy lại (tối đa **3 vòng**). Chỉ hỏi user khi gặp business logic mâu thuẫn, Login/Basic Auth/CAPTCHA, hoặc hết 3 vòng vẫn fail.

---

## Input Cần Thu Thập

| Input | Ví dụ | Độ ưu tiên |
|---|---|---|
| **URL + mô tả UI flow** | "Vào Photo-AC với Guest, tìm từ khóa `猫`, lọc ảnh dọc và xác minh kết quả" | Phổ biến nhất |
| **Site & User Role** | `Photo-AC` (`photo-ac/`) hoặc `Illust-AC` (`illust-ac/`); `Guest` / `Free User` / `Premium` / `Creator` | Bắt buộc |
| **Môi trường** | Staging hay Production | Khuyến khích |
| **URL + screenshots** | Ảnh chụp các bước cần automate | Tùy chọn |

Nếu user chưa cung cấp đủ URL, Role hoặc mô tả flow, hỏi rõ trước khi bắt đầu.

---

## Các Bước Thực Hiện (5 Bước)

### Bước 1: Tiếp Nhận, Kiểm Tra Ngữ Cảnh & Chuẩn Bị

1. **Chuẩn hóa danh sách UI steps** từ mô tả của user (kèm rõ Expected Result tại các điểm kiểm chứng).
2. **Xác định Site & Kiểm tra Feature Catalog / Mã nguồn hiện có:**
   - `Photo-AC` ➔ `photo-ac/`; `Illust-AC` ➔ `illust-ac/`.
   - Đọc `.agent/rules/features/<feature>.md` (nếu có) để tránh giả định sai đặc thù 2 site.
   - Quét `src/pages/`, `src/fixtures/base.fixture.ts`, `src/utils/` để **tái sử dụng** Page Object, fixture và utility đã có; kiểm soát Blast Radius (Tier 1/2/3).
3. **Tạo artifact `task.md`** theo dõi tiến độ 5 bước.

---

### Bước 2: Chạy UI Flow Trực Tiếp & Thu Thập Locators (Live Recon)

1. **Mở browser bằng Playwright MCP (Desktop chuẩn):**
   ```text
   browser_navigate(url) → browser_resize(1920, 1080) → browser_wait_for(...) → browser_snapshot()
   ```
2. **Thực thi tuần tự từng step:**
   - Chụp `browser_snapshot` ➔ chọn locator tối ưu ➔ thực thi thao tác (`browser_click`, `browser_type`, `browser_select_option`...) ➔ chụp `browser_snapshot` xác nhận kết quả ➔ ghi vào bảng **Locator Collection**.
3. **Thứ tự ưu tiên Locator:**
   `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`
   *(Nghiêm cấm dynamic CSS hash, `nth-child`, auto-ID, positional XPath).*
4. **Xử lý tình huống phát sinh:**

| Tình huống | Cách xử lý |
|---|---|
| Login / HTTP Basic Auth / CAPTCHA | Dừng lại, thông báo user thao tác thủ công trên trình duyệt |
| Banner cookie / Google Vignette Ads | Đóng quảng cáo; phân biệt rõ quảng cáo vs modal nghiệp vụ (Limit/Upgrade) |
| SPA / tải bất đồng bộ | `browser_wait_for` text/element render xong trước khi snapshot |
| Element ngoài màn hình | Scroll tới element rồi snapshot lại |
| Action có thể tạo/xóa dữ liệu thật trên Production | Dừng thao tác ghi dữ liệu, chỉ khảo sát tối đa tới bước trước khi submit |

5. **Ghi nhận bảng Locator Collection:**

| Step | Page (Route) | Action | Element | Primary Locator | Verified |
|---|---|---|---|---|---|
| 1 | `HomePage` (`/`) | Fill + Click | Search box | `getByRole('textbox', ...)` | Đúng |

---

### Bước 3: Sinh Page Objects & Test Scripts Chuẩn Dự Án

1. **Tầng Page Object (`src/pages/...`):**
   - Tuân thủ **1 URL Route = 1 Page Object Class**, đặt tên Entity-Based, phân tầng đúng `src/pages/common/`, `src/pages/downloader/`, `src/pages/creator/`.
   - **100% Tiếng Anh**, kế thừa `BasePage`, thao tác qua `clickElement`/`fillInput`/`getText`...
   - **KHÔNG đặt `expect()` nghiệp vụ** và **TUYỆT ĐỐI CẤM đặt `test.step()` trong Page Object**.
   - Nếu tạo Page Object mới, đăng ký vào `src/fixtures/base.fixture.ts` theo nguyên tắc tương thích ngược (OCP).

```typescript
// src/pages/common/login.page.ts
import { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  private readonly emailInput: Locator;
  private readonly passwordInput: Locator;
  private readonly loginButton: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.getByLabel('メールアドレス');
    this.passwordInput = page.getByLabel('パスワード');
    this.loginButton = page.getByRole('button', { name: 'ログイン' });
  }

  async login(email: string, password: string): Promise<void> {
    await this.fillInput(this.emailInput, email);
    await this.fillInput(this.passwordInput, password);
    await this.clickElement(this.loginButton);
  }
}
```

2. **Tầng Test Spec — Phân vùng thư mục BẮT BUỘC theo Role:**
   - Guest: `src/tests/downloader/guest/<feature>.spec.ts` (`storageState: { cookies: [], origins: [] }` + `enableAdBlocker(page)`)
   - Free User: `src/tests/downloader/free-user/<feature>.spec.ts` (`enableAdBlocker(page)`)
   - Premium User: `src/tests/downloader/premium/<feature>.spec.ts`
   - Creator: `src/tests/creator/<feature>.spec.ts`
   - Auth chung: `src/tests/auth/<feature>.spec.ts`
   - **CẤM** đặt file trực tiếp ở gốc `src/tests/downloader/`, **CẤM** lặp tên role trong tên file, **CẤM** tạo `src/tests/e2e/`.

3. **Chuẩn code Test Spec:**
   - Import `{ test, expect }` từ `base.fixture.ts` (CẤM import từ `@playwright/test`).
   - Tiêu đề chuẩn `TC-[MODULE]-[ROLE]-[001]: Mô tả ngắn gọn` (sạch `@tag`, cấm `allure.tag('ui')`).
   - Bọc các bước và assertion trong `test.step('Mô tả Tiếng Việt')`; gom `homePage.search()` và `searchResultPage.waitForResultDisplay()` vào chung 1 `test.step`.
   - Áp dụng đầy đủ **Cross-Role Parity**, **Cross-Browser compatibility** (Web-First wait trước `.count()`, `setInputFiles` + `dispatchEvent('change')`, submit IME an toàn), **True E2E UI** (không dùng URL query bypass), `captureEvidenceWithUrl` kebab-case, và dữ liệu từ `src/utils/test-data.ts`.

---

### Bước 4: Kiểm Định Type Check, Chạy Đa Trình Duyệt & Tự Sửa Lỗi (Rule E3)

1. **Type Check bắt buộc (tại thư mục site):**
   ```bash
   npx tsc --noEmit
   ```
2. **Chạy test thực tế (headed mode khi debug) trên các browser project của Role** (`chromium-*`, `firefox-*`, và `webkit-guest` nếu là Guest):
   ```bash
   npx playwright test <test_file> --project=<project_name> --headed
   ```
3. **Vòng tự sửa lỗi (Rule E3 — tối đa 3 vòng):**
   - Đọc error log ➔ phân loại lỗi (Locator ➔ MCP snapshot sửa; Timing/Cross-Browser ➔ thêm Web-First wait; State/Data ➔ điều chỉnh flow/data) ➔ sửa code ➔ chạy lại.
4. **Xác minh stability & regression:**
   - Chạy pass ổn định (`--repeat-each=2 --retries=0`) trên các browser project mục tiêu.
   - Nếu có sửa file **Tier 1 / Tier 2**, chạy regression các `.spec.ts` liên quan.

---

### Bước 5: Quality Gate (17 Tiêu Chí), Cleanup & Bàn Giao

1. **Kiểm định 17 tiêu chí** theo `.agent/skills/code-review-guardian/SKILL.md` & `.agent/rules/playwright_coding_standards.md`:
   - Sạch `test.only`, `page.waitForTimeout()`, `console.log()`, comment thừa, dead parameter `testInfo`, URL bypass.
   - Đúng Import, đúng POM, đúng phân vùng Role và tương thích đa trình duyệt.
2. **Dọn dẹp file tạm (Cleanup):** Xóa toàn bộ file tạm/screenshot nháp phát sinh (bao gồm `.playwright-mcp/` nếu có).
3. **Cập nhật artifact `task.md` và báo cáo cho user:**
   - Danh sách Page Objects & Test Specs đã tạo/sửa.
   - Kết quả `npx tsc --noEmit` và kết quả chạy test theo từng browser project.
   - Bảng Locator Collection đã xác minh & `🧹 Cleanup Summary`.

---

## Mối Quan Hệ Với Workflows Khác

| Tình huống | Workflow tương ứng |
|---|---|
| Muốn xuất tài liệu Functional Spec trước khi viết test | `/generate_spec_from_url` |
| Đã có sẵn bộ Test Case chuẩn 9 cột | `/generate_automation_from_testcases` |
| Cần review codebase sâu theo 17 tiêu chí trước khi merge | `/review_codebase` |
