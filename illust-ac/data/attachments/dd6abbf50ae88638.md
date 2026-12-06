# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: downloader/guest/download.spec.ts >> Download — Guest User (No login) >> TC-DOWNLOAD-GUEST-002: Click Buy Extra License hiển thị thông tin mua bản quyền
- Location: illust-ac/src/tests/downloader/guest/download.spec.ts:49:7

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('a[href*="profile.php"]').filter({ hasText: /ACworks/i }).first()
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for locator('a[href*="profile.php"]').filter({ hasText: /ACworks/i }).first()

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic: "📍 URL: https://test-lien.ac-illust.com/main/detail.php?id=640040"
```

# Test source

```ts
  1  | import { test, expect } from '../../../fixtures/base.fixture';
  2  | import { captureEvidenceWithUrl, enableAdBlocker } from '../../../utils/helpers';
  3  | import { IllustDetailPage } from '../../../pages/downloader/illust-detail.page';
  4  | 
  5  | /**
  6  |  * Test Suite: Download — Guest User (No login) on AC-Illust
  7  |  * 100% tương tác UI thật, kiểm thử trên tác phẩm creator Acworks (ID: 640040).
  8  |  */
  9  | test.describe('Download — Guest User (No login)', () => {
  10 |   // Session rỗng cho Guest User
  11 |   test.use({ storageState: { cookies: [], origins: [] } });
  12 | 
  13 |   test.beforeEach(async ({ page, illustDetailPage }) => {
  14 |     await enableAdBlocker(page);
  15 |     await illustDetailPage.goToDetailPage(IllustDetailPage.ACWORKS_DEFAULT_ILLUST_ID);
  16 | 
  17 |     await test.step('Xác minh tác phẩm thuộc creator Acworks', async () => {
> 18 |       await expect(illustDetailPage.creatorName).toBeVisible();
     |                                                  ^ Error: expect(locator).toBeVisible() failed
  19 |       await expect(illustDetailPage.creatorLink).toHaveAttribute('href', /profile\.php\?id=acworks/);
  20 |     });
  21 |   });
  22 | 
  23 |   /**
  24 |    * TC-DOWNLOAD-GUEST-001: Guest click button Download -> Yêu cầu đăng nhập / đăng ký
  25 |    */
  26 |   test('TC-DOWNLOAD-GUEST-001: Click Download yêu cầu đăng ký tài khoản', async ({
  27 |     page,
  28 |     illustDetailPage,
  29 |   }, testInfo) => {
  30 |     await test.step('Chọn định dạng JPEG', async () => {
  31 |       await illustDetailPage.selectFormat('JPEG');
  32 |       await expect(illustDetailPage.formatRadioJpeg).toBeVisible();
  33 |     });
  34 | 
  35 |     await test.step('Click button Download và xác minh yêu cầu đăng ký/đăng nhập', async () => {
  36 |       await expect(illustDetailPage.downloadButton).toBeVisible();
  37 |       const href = await illustDetailPage.downloadButton.getAttribute('href');
  38 |       expect(href).toMatch(/login|signup/);
  39 | 
  40 |       await illustDetailPage.clickDownload();
  41 |       await expect(page).toHaveURL(/login|signup/);
  42 |       await captureEvidenceWithUrl(page, testInfo, 'Guest-Download-Login-Required');
  43 |     });
  44 |   });
  45 | 
  46 |   /**
  47 |    * TC-DOWNLOAD-GUEST-002: Guest click 今すぐ購入 (Extra license) -> Hiển thị thông tin mua license
  48 |    */
  49 |   test('TC-DOWNLOAD-GUEST-002: Click Buy Extra License hiển thị thông tin mua bản quyền', async ({
  50 |     page,
  51 |     illustDetailPage,
  52 |   }, testInfo) => {
  53 |     await test.step('Xác minh nút「今すぐ購入」và thông tin bản quyền thương mại hiển thị', async () => {
  54 |       await expect(illustDetailPage.buyExtraLicenseButton).toBeVisible();
  55 |       await expect(page.locator('text=テンプレートなどの商品販売ができるライセンスです').first()).toBeVisible();
  56 |       await captureEvidenceWithUrl(page, testInfo, 'Guest-Buy-Extra-License-Modal');
  57 |     });
  58 |   });
  59 | 
  60 |   /**
  61 |    * TC-DOWNLOAD-GUEST-003: Guest click nút Fan -> Hiển thị tooltip hoặc popover
  62 |    */
  63 |   test('TC-DOWNLOAD-GUEST-003: Click Fan hiển thị tooltip hoặc popover', async ({
  64 |     page,
  65 |     illustDetailPage,
  66 |   }, testInfo) => {
  67 |     await test.step('Click nút Fan trên trang chi tiết tranh', async () => {
  68 |       await expect(illustDetailPage.fanButton).toBeVisible();
  69 |       await illustDetailPage.clickFan();
  70 |     });
  71 | 
  72 |     await test.step('Xác minh tooltip hoặc popover hiển thị', async () => {
  73 |       await expect(illustDetailPage.guestNoticePopover).toBeVisible();
  74 |       await expect(illustDetailPage.guestNoticePopover).toContainText(/ファン登録|ログイン/);
  75 |       await captureEvidenceWithUrl(page, testInfo, 'Guest-Fan-Tooltip-Popover');
  76 |     });
  77 |   });
  78 | });
  79 | 
```