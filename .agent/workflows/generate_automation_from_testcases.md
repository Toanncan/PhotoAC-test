---
description: Chuyển đổi bộ Test Case chuẩn (docs/testcases/*-testcases.md) kết hợp Spec thành Page Objects và Playwright TypeScript (.spec.ts) theo quy trình 6 bước chuẩn Monorepo Photo-AC & Illust-AC.
---

# Workflow: Sinh Automation Scripts từ Manual Test Cases (Playwright TypeScript)

> **BẮT BUỘC (MANDATORY SKILL & RULES):** Trước khi bắt đầu, bạn PHẢI nạp và tuân thủ:
> - Skill **`.agent/skills/testcase-to-automation/SKILL.md`** — Quy trình chuyển đổi Test Case ➔ Page Objects & Spec chuẩn dự án
> - Skill **`.agent/skills/code-review-guardian/SKILL.md`** — Blast Radius (Tier 1/2/3) & Sign-off Checklist 17 tiêu chí
> - Rules: `.agent/rules/automation_rules.md`, `.agent/rules/playwright_coding_standards.md`, `.agent/rules/utilities_guide.md`, và Feature Catalog tại `.agent/rules/features/README.md`

Workflow này giúp agent đọc file Test Case chuẩn 9 cột (`<site>/docs/testcases/*-testcases.md`) kèm tài liệu Spec (`<site>/docs/specs/*-spec.md`), lọc các kịch bản `Auto: Yes`, xác minh DOM thực tế bằng Playwright MCP trên Desktop (`1920x1080`), sinh mã nguồn Playwright TypeScript chuẩn POM, chạy kiểm định đa trình duyệt và tự sửa lỗi đến khi PASS.

---

## Nguyên Tắc Thực Thi

- **Ngôn ngữ:** Giao tiếp, tiêu đề test và `test.step()` bằng **Tiếng Việt** (giữ nguyên text UI Tiếng Nhật gốc); toàn bộ tầng kỹ thuật (`src/pages/`, `src/fixtures/`, `src/utils/`), tên biến/hàm/class và comment bằng **100% Tiếng Anh**.
- **Zero-Guessing Locator:** TUYỆT ĐỐI KHÔNG đoán selector — xác minh DOM thực tế qua Playwright MCP tại viewport **`1920x1080`**.
- **Chỉ automate `Auto: Yes`:** Bỏ qua các case `Auto: Manual-Only` và `Auto: Blocked ([CL-xx])`; liệt kê rõ trong báo cáo cuối.
- **Rule E3 (Auto-Heal — CRITICAL):** Khi test FAIL, tự đọc log ➔ phân tích ➔ sửa code ➔ chạy lại (tối đa **3 vòng**). CẤM hỏi user giữa chừng; chỉ dừng hỏi khi gặp business logic mâu thuẫn, cổng chặn Login/CAPTCHA/Basic Auth, hoặc hết 3 vòng tự sửa vẫn fail.
- **Theo dõi tiến độ:** Tạo artifact `task.md` để cập nhật trạng thái 6 bước và kết quả từng Test Case.

---

## Input Cần Thu Thập

| Input | Nguồn / Ví dụ | Bắt buộc |
|---|---|---|
| **File Test Cases** | `<site>/docs/testcases/*-testcases.md` (hoặc file MD/JSON/URL user cung cấp) | Có |
| **File Spec tham chiếu** | `<site>/docs/specs/*-spec.md` (nếu có) | Khuyến khích |
| **Site & Role mục tiêu** | `Photo-AC` (`photo-ac/`) hoặc `Illust-AC` (`illust-ac/`); `Guest` / `Free User` / `Premium` / `Creator` | Có |
| **URL / Môi trường** | Staging hoặc Production (mặc định đọc từ `envConfig` / `playwright.config.ts`) | Tùy chọn |

Nếu thiếu thông tin bắt buộc, hỏi user trước khi bắt đầu.

---

## Các Bước Thực Hiện (6 Bước)

### Bước 1: Đọc Input, Lọc Phạm Vi & Kiểm Tra Code Hiện Có (Blast Radius Audit)

1. **Đọc file Test Case & Spec tham chiếu**, trích xuất danh sách Test Case theo cột `Note`:
   - Giữ lại các case có nhãn **`Auto: Yes`**.
   - Loại ra & ghi nhận vào danh sách bỏ qua các case `Auto: Manual-Only` và `Auto: Blocked ([CL-xx])`.
2. **Xác định Site & Feature Catalog:**
   - `Photo-AC` ➔ `photo-ac/`; `Illust-AC` ➔ `illust-ac/`.
   - Kiểm tra `.agent/rules/features/<feature>.md` (nếu đã có) để nắm quy tắc đặc thù của site & role. Nếu chưa có, lấy Spec + DOM thực tế làm nguồn chuẩn duy nhất.
3. **Quét mã nguồn hiện có & Blast Radius:**
   - Kiểm tra các Page Objects trong `src/pages/`, fixtures trong `src/fixtures/base.fixture.ts`, và utilities có sẵn (`helpers.ts`, `test-data.ts`, `pdf.utils.ts`, `mail-tm.helper.ts`, `email-verification.helper.ts`) để tái sử dụng, **không viết lại logic đã có**.
   - Nếu file `.spec.ts` đích đã tồn tại: đối chiếu mã `TC-...` và ranh giới URL Route, **không append mù quáng** và **không sao chép anti-pattern** từ file cũ.
   - Hạn chế tối đa sửa file **Tier 1** (`playwright.config.ts`, `base.fixture.ts`, `base.page.ts`); với **Tier 2**, quét toàn bộ callers trong `src/` trước khi sửa và giữ tương thích ngược (OCP).
4. **Tạo artifact `task.md`** với checklist 6 bước và bảng danh sách TC (`Auto: Yes` vs bỏ qua).

---

### Bước 2: Xác Minh DOM Thực Tế bằng Playwright MCP (Zero Guessing)

1. Đối chiếu các selector gợi ý trong Spec với Page Objects đã có.
2. Với mọi phần tử mới hoặc trạng thái động, mở Playwright MCP:
   ```text
   browser_navigate(url) → browser_resize(1920, 1080) → browser_wait_for(...) → browser_snapshot()
   ```
3. **Thứ tự ưu tiên Locator:** `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`. Nghiêm cấm dynamic CSS hash, `nth-child`, auto-ID, positional XPath.
4. **An toàn thao tác & Xử lý cổng chặn:**
   - Nếu gặp Login / HTTP Basic Auth / CAPTCHA, dừng lại thông báo user xử lý thủ công.
   - Không đọc/sửa/xóa `.auth/*.json`; không xóa dữ liệu thật hay tạo dữ liệu rác trên Production.
   - Ghi nhận bảng **Locator Collection** (Page, Element, Action, Primary Locator, Verified).

---

### Bước 3: Thiết Kế & Triển Khai Page Objects (POM Layer)

1. **Ranh giới bắt buộc:**
   - **1 URL Route = 1 Page Object Class**, đặt tên theo thực thể trang (`PhotoDetailPage`, không đặt `DownloadImagePage`).
   - Đặt đúng tầng thư mục: `src/pages/common/`, `src/pages/downloader/`, `src/pages/creator/` (chỉ tạo `src/pages/mobile/` khi có yêu cầu Mobile riêng).
   - Nếu tạo Page Object mới, đăng ký bổ sung vào `src/fixtures/base.fixture.ts` (không phá vỡ fixture cũ).
2. **Chuẩn code Page Object (100% Tiếng Anh):**
   - Kế thừa `BasePage` và dùng các helper sẵn có (`clickElement`, `fillInput`, `getText`...).
   - **KHÔNG đặt `expect()` nghiệp vụ** (chỉ cho phép auto-wait nội bộ) và **TUYỆT ĐỐI CẤM đặt `test.step()` trong Page Object**.
   - Áp dụng chuẩn tương thích đa trình duyệt (`.agent/rules/playwright_coding_standards.md §2`): upload ẩn luôn kèm `dispatchEvent('change')`, submit form IME an toàn trên Firefox, không dùng `.catch(() => {})` + `click({ force: true })` trên dropdown động.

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

---

### Bước 4: Chuẩn Bị Test Data & Triển Khai Test Specs

1. **Phân vùng thư mục Test BẮT BUỘC theo Role** *(CẤM đặt file trực tiếp ở gốc `src/tests/downloader/`, CẤM lặp tên role trong tên file, CẤM tạo `src/tests/e2e/`)*:

| Vai trò (Role) | Thư mục bắt buộc | Ví dụ file | Session & Ad-Blocker |
|---|---|---|---|
| **Guest** | `src/tests/downloader/guest/` | `search.spec.ts`, `download.spec.ts` | `test.use({ storageState: { cookies: [], origins: [] } })` + `enableAdBlocker(page)` |
| **Free User** | `src/tests/downloader/free-user/` | `search.spec.ts`, `download.spec.ts`, `register.spec.ts` | Project tự inject Free State + `enableAdBlocker(page)` |
| **Premium User** | `src/tests/downloader/premium/` | `search.spec.ts`, `download.spec.ts`, `receipts.spec.ts` | Project tự inject Premium State |
| **Creator** | `src/tests/creator/` | `upload.spec.ts`, `ranking.spec.ts` | Project tự inject Creator State |
| **Auth chung** | `src/tests/auth/` | `login.spec.ts` | Unauthenticated |

2. **Chuẩn code Test Spec** *(chi tiết tại `.agent/skills/testcase-to-automation/SKILL.md §4.2` & `.agent/rules/playwright_coding_standards.md`)*:
   - **Import bắt buộc:** `import { test, expect } from '../../../fixtures/base.fixture';` (CẤM import trực tiếp từ `@playwright/test`).
   - **Tiêu đề sạch Tag:** `TC-[MODULE]-[ROLE]-[001]: Mô tả Tiếng Việt` — CẤM gắn `@smoke`, `@regression`, `@guest`... và CẤM `allure.tag('ui')`.
   - **Allure `test.step()`:** Viết Tiếng Việt, giữ nguyên chuỗi UI Tiếng Nhật gốc; **luôn gom `homePage.search()` và `searchResultPage.waitForResultDisplay()` vào chung 1 `test.step`**.
   - **Cross-Role Parity:** Đồng bộ 100% 7 yếu tố (tên biến, bộ keyword chuẩn, cấu trúc `test.step`, `expect` + Web-First wait, tên evidence kebab-case, timeout, không để dead parameter `testInfo`) giữa Guest / Free / Premium.
   - **Nghiệp vụ đặc thù & Utilities (`.agent/rules/utilities_guide.md`):**
     - Sinh dữ liệu định danh qua `src/utils/test-data.ts`, không hardcode credentials/data.
     - Luôn đặt Web-First assertion (`await expect(locator.first()).toBeVisible()`) trước khi gọi `.count()`.
     - Photo-AC Download chỉ thao tác tác phẩm của `ACworks` (`ID: 1651238`, `/profile/43626`); Search Guest/Free mock `**/ajax/public/is_enable_search` (`search_zancnt: 4`) ở các case thường; PDF dùng `PdfUtils`; Mail.tm bọc `try ... finally` (`deleteAccount()`, `dispose()`); Gmail API đặt `test.setTimeout(90_000)`.
     - Suite mutate state tài khoản chung dùng `test.describe.configure({ mode: 'serial' })` và thực hiện Cleanup dữ liệu nếu Test Case yêu cầu.

```typescript
// src/tests/downloader/guest/search.spec.ts
import { test, expect } from '../../../fixtures/base.fixture';
import { captureEvidenceWithUrl, enableAdBlocker } from '../../../utils/helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Tìm kiếm ảnh — Guest', () => {
  test.beforeEach(async ({ page }) => {
    await enableAdBlocker(page);
  });

  test('TC-SEARCH-GUEST-001: Tìm kiếm thành công với từ khóa hợp lệ', async ({
    page,
    homePage,
    searchResultPage,
  }, testInfo) => {
    const keyword = '猫';

    await test.step('Mở trang chủ Photo-AC', async () => {
      await homePage.navigate('/');
    });

    await test.step(`Tìm kiếm từ khóa "${keyword}" và đợi kết quả hiển thị`, async () => {
      await homePage.search(keyword);
      await searchResultPage.waitForResultDisplay();
    });

    await test.step('Xác minh danh sách kết quả hiển thị đầy đủ', async () => {
      await expect(searchResultPage.resultItems.first()).toBeVisible({ timeout: 10_000 });
      const count = await searchResultPage.getResultCount();
      expect(count, 'Phải trả về ít nhất 1 ảnh kết quả').toBeGreaterThan(0);
      await captureEvidenceWithUrl(page, testInfo, 'Search-Valid-Keyword');
    });
  });
});
```

---

### Bước 5: Kiểm Định Type Check, Chạy Đa Trình Duyệt & Tự Sửa Lỗi (Rule E3)

1. **Type Check bắt buộc (tại thư mục site `photo-ac/` hoặc `illust-ac/`):**
   ```bash
   npx tsc --noEmit
   ```
   Phải đạt **0 lỗi biên dịch** trước khi chạy test.
2. **Debug trên headed mode** và chạy kiểm định thực tế trên đầy đủ browser projects của Role (`chromium-*`, `firefox-*`, và `webkit-guest` nếu là Guest):
   ```bash
   npx playwright test <test_file> --project=<project_name> --headed
   ```
3. **Vòng tự sửa lỗi (Rule E3 — tối đa 3 vòng, KHÔNG hỏi user khi fix):**
   - Đọc error log / stack trace ➔ phân loại nguyên nhân (Locator sai ➔ mở MCP snapshot sửa; Timing ➔ bổ sung Web-First wait; Cross-Browser trap ➔ áp dụng chuẩn §2 `playwright_coding_standards.md`; Data conflict ➔ đổi data traceable) ➔ sửa code ➔ chạy lại.
4. **Xác minh độ ổn định & Hồi quy:**
   - Chạy pass ổn định (`--repeat-each=2 --retries=0`) trên các browser project mục tiêu.
   - Nếu có sửa file **Tier 1 / Tier 2**, bắt buộc chạy regression các `.spec.ts` phụ thuộc.

---

### Bước 6: Quality Gate (17 Tiêu Chí), Cleanup & Bàn Giao

1. **Rà soát Sign-off Checklist 17 tiêu chí** trong `.agent/skills/code-review-guardian/SKILL.md`:
   - Sạch `test.only`, `page.waitForTimeout`, `console.log`, code comment rác, URL query bypass, `@tag` trong tiêu đề, `allure.tag('ui')`, dead parameter `testInfo`.
   - Đúng POM, đúng Import, đúng Cross-Role Parity, đúng quy tắc nghiệp vụ Photo-AC/Illust-AC.
2. **Dọn dẹp file tạm (Cleanup):** Xóa toàn bộ file tạm/debug phát sinh (kể cả trong `.playwright-mcp/` nếu có), xác nhận không xóa `playwright-report/`, `test-results/`, `logs/`, `artifacts/`.
3. **Cập nhật artifact `task.md` và báo cáo cho user:**
   - Tổng số TC đã automate (PASS/FAIL theo từng browser project) vs danh sách TC bỏ qua (`Auto: Manual-Only` / `Auto: Blocked`).
   - Kết quả `npx tsc --noEmit` và danh sách file đã tạo/sửa.
   - Bảng Locator Collection tham khảo & `🧹 Cleanup Summary`.

---

## Mối Quan Hệ Với Workflows Khác

| Tình huống | Workflow tương ứng |
|---|---|
| Chưa có file Test Case, chỉ có URL / mô tả UI flow | `/generate_automation_from_ui_flow` |
| Cần rà soát code sâu trước khi commit / merge | `/review_codebase` |
