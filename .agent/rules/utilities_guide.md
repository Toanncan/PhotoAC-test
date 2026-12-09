# Quản Trị Tiện Ích Dùng Chung (Utilities Matrix)

> **On-Demand Utilities Guide:** Đọc tài liệu này khi viết hoặc review mã nguồn `.ts` trong dự án **Photo-AC & Illust-AC** (không gắn frontmatter `trigger:` — tốn **0 tokens** khi không dùng).

Tài liệu hướng dẫn sử dụng các tiện ích dùng chung cho dự án **Photo-AC & Illust-AC** Monorepo.  
**BẮT BUỘC tái sử dụng các utility có sẵn, TUYỆT ĐỐI KHÔNG tự viết lại logic.**

---

## 1. Ma Trận Tiện Ích (Utilities Matrix)

| Utility | File nguồn | Nghiệp vụ áp dụng & Lưu ý quan trọng |
|---|---|---|
| **`MailTmHelper`** *(Chính)* | `photo-ac/src/utils/mail-tm.helper.ts` *(chưa có ở `illust-ac/`)* | **Công cụ email chính** quản lý fake email ngẫu nhiên qua REST API `mail.tm` để test luồng đăng ký tài khoản / nâng cấp Premium (vượt qua bộ lọc chặn `+` alias). Instance methods: `createAccount(options?)`, `getEmailAddress()`, `getPassword()`, `waitForEmail(options?)`, `extractActivationLink(message)`, `extractVerificationCode(content?)`, `deleteAccount()`, `dispose()`. |
| **`PdfUtils`** | `src/utils/pdf.utils.ts` | Verify PDF hóa đơn (`/user/receipts`). Static methods: `saveAndAttach(download, testInfo, prefix)`, `validatePdfStructure(filePath, minBytes)` *(đồng bộ — `void`)*, `verifyContent(filePath, expectedStrings)`, `extractText(filePath)`, `getMetadata(filePath)`. |
| **`test-data.ts`** | `src/utils/test-data.ts` | Sinh dữ liệu traceable: `generateEmail()`, `generateUsername()`, `generatePassword()`, `generatePhone()`, `generateDisplayName()`, hằng số `GROUP_SITES`. |
| **`helpers.ts`** | `src/utils/helpers.ts` | Tiện ích chung: `retry(fn, maxRetries, delayMs)`, `formatDate(date)`, `normalizeWhitespace(str)`, `randomString(len)`, `enableAdBlocker(page)`, `captureEvidenceWithUrl(page, testInfo, name)`. |
| **`envConfig`** | `src/utils/env.config.ts` | Cấu hình môi trường (`baseUrl`, `env`, `allureResultsDir`, credentials: `premiumUser`, `freeUser`, `creatorUser`, `adminUser`, `gmailUser`). Đọc qua `envConfig`. |
| **`EmailVerificationHelper`** *(Phụ trợ)* | `src/utils/email-verification.helper.ts` *(dùng `gmail.utils.ts` nội bộ)* | **Chỉ dùng bổ trợ khi cần kiểm tra Gmail thật** (không phải luồng chính; luồng chính dùng `MailTmHelper`). Static methods: `verifyAmountInEmail(options)`, `verifyTextInEmail(options)`, `verifyEmailExists(options)`. Cần `credentials.json` + `gmail-token.json` và `test.setTimeout(90_000)`. |

---

## 2. Hướng Dẫn Chi Tiết Từng Utility

> **Lưu ý đường dẫn import tương đối:** Các ví dụ bên dưới dùng `../../../utils/...` cho spec ở 3 cấp thư mục (`src/tests/downloader/<role>/*.spec.ts`). Với spec ở 2 cấp (`src/tests/creator/`, `src/tests/auth/`, `src/tests/mobile/`), đổi thành `../../utils/...`.

### 2.1 Sinh Dữ Liệu Traceable (`src/utils/test-data.ts`)
Mọi dữ liệu định danh như Email, Username... **bắt buộc sinh động** với timestamp để dễ dàng trace log và tránh trùng lặp:

```typescript
import { generateEmail, generateUsername, generatePassword } from '../../../utils/test-data';

const uniqueEmail = generateEmail('register');      // auto_register_20260709213700_A3F2@test.com
const uniqueUser = generateUsername('creator');     // auto_creator_20260709213700_A3F2
const securePassword = generatePassword();          // 12 ký tự ngẫu nhiên (chữ hoa, chữ thường, số, ký tự đặc biệt)
```

---

### 2.2 Đăng Ký Tài Khoản Ảo Với Mail.tm (`photo-ac/src/utils/mail-tm.helper.ts` — Luồng Email Chính)
Dùng cho luồng Đăng ký Free User, kích hoạt tài khoản hoặc nâng cấp Premium cần nhận email mà không làm rác hòm thư thật *(hiện có sẵn tại `photo-ac/src/utils/mail-tm.helper.ts`)*:

```typescript
import { MailTmHelper } from '../../../utils/mail-tm.helper';

// 1. Khởi tạo instance và tạo tài khoản ảo ngẫu nhiên
const mailHelper = new MailTmHelper();

try {
  const account = await mailHelper.createAccount({ usernamePrefix: 'ac_test_user' });
  const email = account.address; // hoặc mailHelper.getEmailAddress()
  const password = account.password; // hoặc mailHelper.getPassword()

  // Thực hiện điền form đăng ký trên UI...

  // 2. Chờ email kích hoạt gửi về (filter theo subjectContains / fromContains)
  const message = await mailHelper.waitForEmail({
    subjectContains: '登録',
    timeoutMs: 60_000,
  });

  // 3. Trích xuất activation link trực tiếp từ object message
  const activationLink = mailHelper.extractActivationLink(message);
  if (activationLink) {
    await page.goto(activationLink);
  }
} finally {
  // 4. Luôn dọn dẹp tài khoản và APIRequestContext sau khi test
  await mailHelper.deleteAccount().catch(() => {});
  await mailHelper.dispose().catch(() => {});
}
```

---

### 2.3 Kiểm Tra Hóa Đơn PDF (`src/utils/pdf.utils.ts`)
Dùng cho màn hình Xuất hóa đơn (`/user/receipts`):

```typescript
import { PdfUtils } from '../../../utils/pdf.utils';

// Khi người dùng click nút download hóa đơn PDF:
const [download] = await Promise.all([
  page.waitForEvent('download'),
  receiptsPage.clickDownloadPdfButton(),
]);

// 1. Lưu file và đính kèm vào Allure Report
const savedPdfPath = await PdfUtils.saveAndAttach(download, test.info(), 'receipt');

// 2. Kiểm tra cấu trúc file PDF (tối thiểu dung lượng)
PdfUtils.validatePdfStructure(savedPdfPath, 5000);

// 3. Kiểm tra nội dung text xuất hiện trong file PDF
await PdfUtils.verifyContent(savedPdfPath, [
  '領収書',
  'ACワークス株式会社',
  testCompanyName,
  testPersonName,
]);
```

---

### 2.4 Xác Minh Email Gmail Qua API (`src/utils/email-verification.helper.ts` — Phụ Trợ)
*(Chỉ dùng cho các test case kiểm tra hòm thư Gmail thật đặc thù; các luồng đăng ký/email chính ưu tiên dùng `MailTmHelper` ở §2.2.)*

```typescript
import { EmailVerificationHelper } from '../../../utils/email-verification.helper';

// Tăng timeout vì Gmail API cần thời gian đồng bộ
test.setTimeout(90_000);

await EmailVerificationHelper.verifyAmountInEmail({
  subject: 'プレミアム会員サービス登録完了のご連絡',
  expectedAmounts: ['1800', '1980'],
  contextLabel: '会員種別-Amount',
});
```

---

### 2.5 Tiện Ích Chung (`src/utils/helpers.ts`)
- **Chặn quảng cáo (Google Vignette Ads)**: `await enableAdBlocker(page);` (khuyên dùng trong `beforeEach` cho Guest & Free User).
- **Chụp ảnh bằng chứng kèm URL**: `await captureEvidenceWithUrl(page, testInfo, 'search-result');` *(hoặc dùng `test.info()` nếu không khai báo tham số `testInfo`, đảm bảo không để dead parameter và tên evidence luôn `kebab-case`)*.
- **Thử lại khi network chập chờn**: `await retry(async () => { ... }, 3, 2000);`
