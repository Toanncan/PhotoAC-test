# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth/premium-user.setup.ts >> Authenticate as premium user
- Location: illust-ac/src/tests/auth/premium-user.setup.ts:6:6

# Error details

```
TimeoutError: locator.waitFor: Timeout 20000ms exceeded.
Call log:
  - waiting for getByPlaceholder('メールアドレス') to be visible

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - img "ACworks" [ref=e4]
  - generic [ref=e5]: セキュリティ調査およびメンテナンスに伴う運営サイト一時停止のお知らせ
  - generic [ref=e6]: "----------------------------------------------"
  - paragraph [ref=e7]: 平素はACワークス株式会社運営サイトをご利用いただき、誠にありがとうございます。
  - paragraph [ref=e8]: 現在、サービスの安全を守るための詳細な調査および対応のため、運営サイトの公開を一時停止しております。
  - paragraph [ref=e9]: 対策の完了を確認でき次第、公開を再開いたします。
  - paragraph [ref=e10]: お客様にはご不便をおかけし、誠に申し訳ございません。何卒ご理解を賜りますようお願い申し上げます。
  - generic [ref=e11]: "----------------------------------------------"
  - paragraph [ref=e12]: ACワークス株式会社
```

# Test source

```ts
  1   | import { type Page, type Locator, expect } from '@playwright/test';
  2   | 
  3   | /**
  4   |  * BasePage — Abstract base class for all Page Object classes.
  5   |  * Contains common reusable methods with smart waits.
  6   |  * NEVER place assertions here — assertions belong in test files.
  7   |  */
  8   | export abstract class BasePage {
  9   |   protected readonly page: Page;
  10  | 
  11  |   protected readonly photoAiModelContent: Locator;
  12  | 
  13  |   protected readonly closeButton: Locator;
  14  | 
  15  |   protected readonly pageLoadingIcon: Locator;
  16  | 
  17  |   constructor(page: Page) {
  18  |     this.page = page;
  19  |     this.photoAiModelContent = this.page.locator('.photo-ai-lab-modal__content');
  20  |     this.closeButton = this.page.getByRole('button', { name: '閉じる' }).nth(1);
  21  |     this.pageLoadingIcon = page.locator('#full_page_loading').first();
  22  |   }
  23  | 
  24  |   // Navigation
  25  |   /**
  26  |    * Navigate to a URL path relative to baseURL with resilient retry on transient network timeouts.
  27  |    * @param path - Relative path (e.g., '/login') or absolute URL
  28  |    * @param options - Optional navigation configuration
  29  |    */
  30  |   async navigate(path: string = '/', options?: { timeout?: number }): Promise<void> {
  31  |     const timeout = options?.timeout ?? 25_000;
  32  |     try {
  33  |       await this.page.goto(path, { waitUntil: 'domcontentloaded', timeout });
  34  |     } catch {
  35  |       // Retry once if navigation timed out due to staging network latency
  36  |       await this.page.goto(path, { waitUntil: 'domcontentloaded', timeout });
  37  |     }
  38  |   }
  39  | 
  40  |   /**
  41  |    * Wait for the page to reach a stable network state.
  42  |    */
  43  |   async waitForPageLoad(): Promise<void> {
  44  |     await this.page.waitForLoadState('domcontentloaded', { timeout: 15_000 });
  45  |   }
  46  | 
  47  |   // Element Interaction
  48  |   /**
  49  |    * Click an element after ensuring it is visible and enabled.
  50  |    * @param locator - Playwright Locator object
  51  |    */
  52  |   async clickElement(locator: Locator, options?: { force?: boolean; noWaitAfter?: boolean }): Promise<void> {
  53  |     await locator.waitFor({ state: 'visible', timeout: 20_000 });
  54  |     const startUrl = this.page.url();
  55  |     const clickOpts = {
  56  |       ...(options?.force ? { force: true } : {}),
  57  |       ...(options?.noWaitAfter ? { noWaitAfter: true } : {}),
  58  |     };
  59  |     if (options?.force || options?.noWaitAfter) {
  60  |       await locator.click(clickOpts);
  61  |     } else {
  62  |       try {
  63  |         await locator.click(clickOpts);
  64  |       } catch (err: any) {
  65  |         // Nếu URL đã thay đổi (click đã kích hoạt điều hướng thành công), không retry trên element cũ của trang trước!
  66  |         if (this.page.url() !== startUrl) return;
  67  |         const errMessage = String(err?.message || '');
  68  |         if (errMessage.includes('Execution context was destroyed') || errMessage.includes('frame was detached')) {
  69  |           return;
  70  |         }
  71  |         await locator.click({ force: true, ...(options?.noWaitAfter ? { noWaitAfter: true } : {}) });
  72  |       }
  73  |     }
  74  |   }
  75  | 
  76  |   /**
  77  |    * Fill an input field — clears existing value first.
  78  |    * @param locator - Playwright Locator for the input
  79  |    * @param value - Text to type into the field
  80  |    */
  81  |   async fillInput(locator: Locator, value: string): Promise<void> {
> 82  |     await locator.waitFor({ state: 'visible', timeout: 20_000 });
      |                   ^ TimeoutError: locator.waitFor: Timeout 20000ms exceeded.
  83  |     await locator.fill('');
  84  |     await locator.fill(value);
  85  |   }
  86  | 
  87  |   /**
  88  |    * Get trimmed text content of an element.
  89  |    * @param locator - Playwright Locator
  90  |    * @returns Text content string
  91  |    */
  92  |   async getText(locator: Locator): Promise<string> {
  93  |     await locator.waitFor({ state: 'visible', timeout: 20_000 });
  94  |     return (await locator.textContent())?.trim() ?? '';
  95  |   }
  96  | 
  97  |   /**
  98  |    * Get the value of an input element.
  99  |    * @param locator - Playwright Locator for the input
  100 |    */
  101 |   async getInputValue(locator: Locator): Promise<string> {
  102 |     return locator.inputValue();
  103 |   }
  104 | 
  105 |   /**
  106 |    * Check if an element is visible on the page.
  107 |    * @param locator - Playwright Locator
  108 |    * @returns true if visible, false otherwise
  109 |    */
  110 |   async isVisible(locator: Locator): Promise<boolean> {
  111 |     return locator.isVisible();
  112 |   }
  113 | 
  114 |   /**
  115 |    * Wait for an element to become visible within timeout.
  116 |    * @param locator - Playwright Locator
  117 |    * @param timeout - Optional custom timeout in ms
  118 |    */
  119 |   async waitForElement(locator: Locator, timeout?: number): Promise<void> {
  120 |     await expect(locator).toBeVisible({ timeout });
  121 |   }
  122 | 
  123 |   /**
  124 |    * Wait for page loading overlay icon to disappear (hidden or detached).
  125 |    * @param timeout - Optional custom timeout in ms (default: 25_000)
  126 |    */
  127 |   async waitForPageLoadingIconHidden(timeout: number = 25_000): Promise<void> {
  128 |     await this.pageLoadingIcon.waitFor({ state: 'hidden', timeout }).catch(() => {});
  129 |   }
  130 | 
  131 |   /**
  132 |    * Select an option in a <select> dropdown by visible text.
  133 |    * @param locator - Playwright Locator for the select element
  134 |    * @param label - Visible text of the option to select
  135 |    */
  136 |   async selectOption(locator: Locator, label: string): Promise<void> {
  137 |     await expect(locator).toBeVisible();
  138 |     await locator.selectOption({ label });
  139 |   }
  140 | 
  141 |   /**
  142 |    * Check a checkbox if it is not already checked.
  143 |    * @param locator - Playwright Locator for the checkbox
  144 |    */
  145 |   async checkCheckbox(locator: Locator): Promise<void> {
  146 |     if (!(await locator.isChecked())) {
  147 |       await locator.check();
  148 |     }
  149 |   }
  150 | 
  151 |   /**
  152 |    * Uncheck a checkbox if it is currently checked.
  153 |    * @param locator - Playwright Locator for the checkbox
  154 |    */
  155 |   async uncheckCheckbox(locator: Locator): Promise<void> {
  156 |     if (await locator.isChecked()) {
  157 |       await locator.uncheck();
  158 |     }
  159 |   }
  160 | 
  161 |   // URL and Title
  162 |   /**
  163 |    * Get current page URL.
  164 |    */
  165 |   getCurrentUrl(): string {
  166 |     return this.page.url();
  167 |   }
  168 | 
  169 |   /**
  170 |    * Get current page title.
  171 |    */
  172 |   async getPageTitle(): Promise<string> {
  173 |     return this.page.title();
  174 |   }
  175 | 
  176 |   // Screenshot
  177 |   /**
  178 |    * Take a screenshot and return the Buffer.
  179 |    * @param name - Optional file name (without extension)
  180 |    */
  181 |   async takeScreenshot(name?: string): Promise<Buffer> {
  182 |     return this.page.screenshot({
```