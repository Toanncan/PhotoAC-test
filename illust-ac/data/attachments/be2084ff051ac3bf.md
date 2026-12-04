# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth/creator.setup.ts >> authenticate as creator
- Location: illust-ac/src/tests/auth/creator.setup.ts:6:6

# Error details

```
TimeoutError: page.waitForURL: Timeout 30000ms exceeded.
=========================== logs ===========================
waiting for navigation until "domcontentloaded"
============================================================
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
  1   | import { type Page, expect } from '@playwright/test';
  2   | import { BasePage } from './base.page';
  3   | 
  4   | /**
  5   |  * LoginPage — Page Object for the login screen.
  6   |  */
  7   | export class LoginPage extends BasePage {
  8   |   // Locators
  9   |   /** Login link/button in the header navigation */
  10  |   private readonly loginButton = this.page.getByRole('button', { name: /ログイン/ }).first();
  11  | 
  12  |   private readonly downloaderLoginButton = this.page.locator('text=ダウンロードユーザー').nth(1);
  13  | 
  14  |   private readonly creatorLoginButton = this.page
  15  |     .locator('.dropdown-menu.show button:has-text("イラストレーター"), button#login_anchor:has-text("イラストレーター"):visible')
  16  |     .first();
  17  | 
  18  |   /** Downloader login inputs */
  19  |   private readonly emailInput = this.page.getByPlaceholder('メールアドレス');
  20  |   private readonly passwordInput = this.page.getByPlaceholder('パスワード');
  21  |   private readonly submitDownloaderButton = this.page.getByRole('button', { name: /ログイン/ });
  22  | 
  23  |   /** Creator login dialog modal */
  24  |   private readonly creatorDialog = this.page.getByRole('dialog');
  25  | 
  26  |   /** Email input inside creator login modal */
  27  |   private readonly creatorEmailInput = this.creatorDialog.getByPlaceholder('メールアドレス');
  28  | 
  29  |   /** Password input inside creator login modal */
  30  |   private readonly creatorPasswordInput = this.creatorDialog.getByPlaceholder('パスワード');
  31  | 
  32  |   /** Submit / Login button inside creator login modal */
  33  |   private readonly submitCreatorButton = this.creatorDialog.locator('button[type="submit"]').or(this.creatorDialog.getByRole('button', { name: '口グイン' }));
  34  | 
  35  |   /** Error message container shown after failed login */
  36  |   private readonly errorMessage = this.page.locator('[class*="error"], [class*="alert"], [class*="message"]')
  37  |     .filter({ hasText: /invalid|incorrect|failed|error/i });
  38  | 
  39  |   constructor(page: Page) {
  40  |     super(page);
  41  |   }
  42  | 
  43  |   /**
  44  |    * Navigate to the home page and click the Login link.
  45  |    */
  46  |   async goToDownloaderLoginPage(): Promise<void> {
  47  |     await this.navigate('/');
  48  |     await this.waitForPageLoad();
  49  |     await this.clickElement(this.loginButton);
  50  |     await this.clickElement(this.downloaderLoginButton);
  51  |   }
  52  | 
  53  |   async goToCreatorLoginPage(): Promise<void> {
  54  |     await this.navigate('/');
  55  |     await this.waitForPageLoad();
  56  |     await this.clickElement(this.loginButton);
  57  |     await this.clickElement(this.creatorLoginButton);
  58  |     await expect(this.creatorDialog).toBeVisible({ timeout: 15_000 });
  59  |     await expect(this.creatorEmailInput).toBeVisible({ timeout: 15_000 });
  60  |   }
  61  | 
  62  |   /**
  63  |    * Perform a full login flow: navigate to login page, fill credentials, submit.
  64  |    * @param email - User email address
  65  |    * @param password - User password
  66  |    */
  67  |   async loginAsDownloader(email: string, password: string): Promise<void> {
  68  |     await this.goToDownloaderLoginPage();
  69  |     await this.fillInput(this.emailInput, email);
  70  |     await this.fillInput(this.passwordInput, password);
  71  |     await this.clickElement(this.submitDownloaderButton);
  72  | 
  73  |     // Wait for redirect and user menu to be visible — ensures session cookies are fully established
  74  |     await this.page.waitForURL(/\/(user|$)/, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  75  |     await this.closePhotoAiModelContent();
  76  |     // Wait for user info menu to confirm login succeeded — non-blocking fallback if selector differs
  77  |     await this.page.locator('#user-info-dropdown, [class*="user-menu"], .user-nav').first().waitFor({ state: 'visible', timeout: 15_000 }).catch(() => {});
  78  |   }
  79  | 
  80  |   /**
  81  |    * Perform full creator login flow.
  82  |    * @param email - Creator email address
  83  |    * @param password - Creator password
  84  |    */
  85  |   async loginAsCreator(email: string, password: string): Promise<void> {
  86  |     await this.goToCreatorLoginPage();
  87  |     await this.fillInput(this.creatorEmailInput, email);
  88  |     await this.fillInput(this.creatorPasswordInput, password);
  89  |     await this.clickElement(this.submitCreatorButton);
> 90  |     await this.page.waitForURL(/\/creator/, { waitUntil: 'domcontentloaded', timeout: 30_000 });
      |                     ^ TimeoutError: page.waitForURL: Timeout 30000ms exceeded.
  91  |   }
  92  | 
  93  |   /**
  94  |    * Get the text of the error message displayed after a failed login attempt.
  95  |    * @returns Error message text, or empty string if not found
  96  |    */
  97  |   async getErrorMessage(): Promise<string> {
  98  |     return this.getText(this.errorMessage);
  99  |   }
  100 | }
  101 | 
```