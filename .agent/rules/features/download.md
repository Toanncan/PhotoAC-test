# Feature Catalog: Download, Receipts & Profile — Photo-AC & Illust-AC

> **On-Demand Feature Catalog:** Đọc tài liệu này khi làm việc với bất kỳ task nào liên quan đến:
> - Tải ảnh (Download Page / Material Detail `/main/detail/:id`)
> - Hóa đơn PDF (Receipts `/user/receipts`)
> - Chỉnh sửa hồ sơ (Profile edit `/user/profile`)

---

## 1. Feature Parity Matrix — Download & Material Actions

| Tính năng | Photo-AC | Illust-AC | Ghi chú kỹ thuật |
|---|:---:|:---:|---|
| **Tải ảnh trực tiếp (Single Download)** | ✅ | ✅ | Premium: download ngay (S/M/L). Free: qua review/quảng cáo. Guest: redirect login/signup. |
| **Tải hàng loạt (Bulk Download)** | ✅ | ✅ | Chỉ dành cho Premium User. Free/Guest hiển thị tooltip chặn. |
| **Mở công cụ Design AC** | ✅ | ✅ | Nút "無料編集ツールで開く" mở sang tab `design-ac.net`. |
| **Mua bản quyền thương mại (Extra License)** | ✅ | ✅ | Nút "今すぐ購入". Chỉ Premium User được phép mua. |
| **Giỏ hàng bản quyền (Bulk Extra License)** | ✅ | ✅ | Nút Cart "ライセンスまとめて購入". Chỉ dành cho Premium User. |
| **Lưu vào Data AC** | ✅ | ✅ | Button logo chữ "A" lưu ảnh vào Data AC. |
| **Hóa đơn PDF (`/user/receipts`)** | ✅ | ✅ | Chỉ Premium User có hóa đơn. Verify qua `PdfUtils`. |
| **Verify email (Mail.tm / Gmail API)** | ✅ | ✅ | Luồng email chính dùng `MailTmHelper` (`photo-ac/`); `EmailVerificationHelper` (Gmail API) chỉ dùng phụ trợ. |
| **Chỉnh sửa Profile (`/user/profile`)** | ✅ | ✅ | Đổi tên hiển thị, avatar. Cùng cơ chế cả 2 site. |
| **Lịch sử tải về (`/user/downloads`)** | ✅ | ✅ | Hiển thị danh sách ảnh đã tải. |

---

## 2. Behavior Matrix — Theo Role Trên Download Page

| Hành vi trên trang Detail (`/main/detail/:id`) | Guest (Chưa đăng nhập) | Free User | Premium User | Creator |
|---|:---:|:---:|:---:|:---:|
| **Click button Download (S/M/L)** | Redirect trang login/signup | Tải theo hạn mức (8S + 1M/L) | ✅ Tải ngay không giới hạn | ✅ Theo quyền downloader |
| **Click "まとめてダウンロード" (Bulk download)** | Redirect trang login/signup | ❌ Tooltip `プレミアム専用です` | ✅ Thêm vào folder bulk download | N/A |
| **Click "無料編集ツールで開く" (Design AC)** | Redirect trang login/signup | Tab Design AC + popup Premium | ✅ Mở trực tiếp sang Design AC | N/A |
| **Click "今すぐ購入" (Extra license)** | Popover yêu cầu login/signup | ❌ Popover giới hạn Premium | ✅ Modal nhập thông tin mua EX | N/A |
| **Click icon Cart (Bulk Extra license)** | Popover yêu cầu login/signup | ❌ Tooltip `プレミアム専用です` | ✅ Thêm EX vào giỏ hàng | N/A |
| **Lưu vào Data AC** | Redirect login/signup | Lưu thành công (Size S) | ✅ Lưu thành công mọi size | N/A |

---

## 3. Quy Tắc Cô Lập Creator Acworks (BẮT BUỘC)

> **CRITICAL RULE**: Khi viết automation test cho Download trên Photo-AC, **BẮT BUỘC** chỉ được download tác phẩm của chính **Acworks**, tuyệt đối **CẤM** download tác phẩm của các Creator cá nhân khác nhằm tránh ảnh hưởng số liệu thống kê điểm thưởng/ranking của creator.

- **Sample Material ID chính thức**: `1651238` (Tiêu đề: `ソファーでVRゴーグルをつけている男性5`)
- **Creator Profile chính thức**: `/profile/43626` (Tên hiển thị: `ACworks`)
- **Safety Badge**: Đảm bảo huy hiệu `SAFETY - 本人確認済` hiển thị trên trang chi tiết.

```typescript
// Bắt buộc verify creator trước khi thực hiện hành động download:
await expect(photoDetailPage.creatorName).toBeVisible();
await expect(photoDetailPage.creatorLink).toHaveAttribute('href', /profile\/43626/);
```

---

## 4. Bảng Tra Cứu Locators Đã Xác Minh Trên UI Thực Tế

| Role | Thành phần UI | Semantic Locator / CSS Selector đã verify | Hành vi phản hồi mong đợi |
|---|---|---|---|
| **Guest** | Nút Download | `getByRole('button', { name: 'ダウンロード', exact: true })`<br>hoặc `a.historyDowloads:has-text("ダウンロード")` | Chuyển hướng tới URL chứa `/login` hoặc `/signup` |
| **Guest** | Nút Bulk Download | `locator('a[aria-label="まとめてダウンロード"]')`<br>hoặc `getByRole('button', { name: 'まとめてダウンロード' })` | Chuyển hướng tới URL chứa `/login` hoặc `/signup` |
| **Guest** | Nút 今すぐ購入 | `locator('a[data-popover-content="#license-nologin-popover"]')` | Hiển thị popover `先にログインをお願いします。初めての方は無料会員登録` |
| **Free** | Nút Bulk Download | `locator('a.btn-bulkdownload')` | Hiển thị tooltip `div.tooltip.show` chứa text `プレミアム専用です` |
| **Free** | Nút 今すぐ購入 | `locator('a[data-popover-content="#ex-ticket-tooltip-msg"]')` | Hiển thị popover `div.popover.show` chứa text `商品化ライセンスの購入は、プレミアム会員様限定です` |
| **Free** | Nút Cart | `locator('a.btn-ex-cart')` | Hiển thị tooltip `div.tooltip.show` chứa text `プレミアム専用です` |
| **Premium** | Nút Download Size S | `locator('a.button-download[href*="sz=s"]')` | Phát sinh sự kiện tải file `page.waitForEvent('download')` |
| **Premium** | Nút Download Size M | `locator('a.button-download[href*="sz=m"]')` | Phát sinh sự kiện tải file `page.waitForEvent('download')` |
| **Premium** | Nút Download Size L | `locator('a.button-download[href*="sz=l"]')` | Phát sinh sự kiện tải file `page.waitForEvent('download')` |
| **Premium** | Nút Mở Design AC | `locator('a[title="無料編集ツールで開く"]')` | Mở URL hoặc tab mới chứa domain `design-ac.net` |

---

## 5. URL Patterns

| Thao tác | Photo-AC URL | Illust-AC URL |
|---|---|---|
| **Chi tiết ảnh Acworks** | `/main/detail/1651238` | `/main/detail/:id` |
| **Profile Creator Acworks** | `/profile/43626` | `/profile/:id` |
| **Lịch sử tải ảnh** | `/user/downloads` | `/user/downloads` |
| **Hóa đơn thanh toán** | `/user/receipts` | `/user/receipts` |
| **Chỉnh sửa hồ sơ** | `/user/profile` | `/user/profile` |

---

## 6. Receipts — Quy Tắc Kiểm Thử PDF Hóa Đơn

- **Tiện ích bắt buộc:** Sử dụng `PdfUtils` (`saveAndAttach`, `validatePdfStructure` đồng bộ, `verifyContent`, `getMetadata`) — xem chi tiết API & code mẫu tại `.agent/rules/utilities_guide.md §2.3`.
- **Phân vùng chuẩn theo Role (KHÔNG dùng `process.env.USER_ROLE` để skip):**
  - Receipts là tính năng độc quyền Premium User ➔ đặt spec tại `src/tests/downloader/premium/receipts.spec.ts` và chạy qua project `chromium-premium` / `firefox-premium`.
  - Format tiêu đề chuẩn: `TC-RECEIPT-PREMIUM-001: Tải và xác minh nội dung PDF hóa đơn thanh toán`.

---

## 7. Email Verification — Quy Tắc Kiểm Thử Email

- **Luồng email chính:** Dùng **`MailTmHelper`** (REST API `mail.tm`, bọc `try ... finally` gọi `deleteAccount()` + `dispose()`) — xem code mẫu tại `.agent/rules/utilities_guide.md §2.2`.
- **Luồng phụ trợ (Gmail thật):** Dùng **`EmailVerificationHelper`** (`verifyAmountInEmail` / `verifyTextInEmail`, bắt buộc `test.setTimeout(90_000)`) — xem code mẫu tại `.agent/rules/utilities_guide.md §2.4`.

---

## 8. Quy Trình Bắt Buộc Khi Viết Test Cho Download Feature

```
BƯỚC 1: XÁC MINH SITE & CREATOR
   - Chỉ test trên material thuộc creator Acworks (ID: 1651238, creator ID: 43626).
   - Tuyệt đối KHÔNG tương tác vào ảnh của creator bên thứ ba.

BƯỚC 2: AD BLOCKER & MODAL DEFENSE
   - Gọi `await enableAdBlocker(page);` trong beforeEach cho Guest và Free User để chặn Google Vignette Ads.

BƯỚC 3: SỬ DỤNG PAGE OBJECT DÙNG CHUNG
   - Photo-AC: Sử dụng `PhotoDetailPage` (`src/pages/downloader/photo-detail.page.ts`).
   - Illust-AC: Sử dụng `IllustDetailPage` (`src/pages/downloader/illust-detail.page.ts`).
   - Import `{ test, expect }` từ `src/fixtures/base.fixture`.

BƯỚC 4: SESSION ISOLATION & LƯU ĐÚNG THƯ MỤC THEO ROLE MATRIX
   - Guest: Lưu tại `src/tests/downloader/guest/download.spec.ts`. Dùng `test.use({ storageState: { cookies: [], origins: [] } })`.
   - Free User: Lưu tại `src/tests/downloader/free-user/download.spec.ts` (project `chromium-free-user` tự inject auth state).
   - Premium User: Lưu tại `src/tests/downloader/premium/download.spec.ts` (project `chromium-premium` tự inject auth state).
   - ⚠️ TUYỆT ĐỐI CẤM tạo file `download*.spec.ts` trực tiếp ở thư mục gốc `src/tests/downloader/`.
```

---

## 9. Danh Mục Cấm Tuyệt Đối (Anti-Patterns) Cho Feature Download

| Anti-Pattern | Lý do cấm | Giải pháp chuẩn |
|---|---|---|
| **Tải ảnh của creator khác** | Làm sai lệch ranking/thu nhập của creator thật trên hệ thống production/staging | **Bắt buộc** chỉ dùng ảnh của creator `ACworks` (`ID: 1651238`, Profile: `/profile/43626`) |
| **Chạy test "Check limit download" trên tài khoản chung** | Đốt hết 10 lượt tải/ngày của tài khoản Free User dùng chung, làm gãy các spec khác | Phải dùng tài khoản test độc lập hoặc test ở môi trường mock |
| **Gửi thanh toán ở các test Mua EX** | Production: gây phát sinh chi phí thật. Staging: tạo giao dịch/dữ liệu test | **Production: cấm tuyệt đối.** Staging: chỉ gửi form khi **user xác nhận từng lần** (gói/số tiền/thẻ test do user cấp); automation mặc định chỉ kiểm tra đến modal/popover |
| **Dùng `page.waitForTimeout` chờ tải file** | Gây flaky test do mạng dao động | Bắt buộc dùng `page.waitForEvent('download', { timeout: 30_000 })` |
| **Bỏ qua `enableAdBlocker` ở Guest/Free User** | Google Vignette overlay che mất nút download gây `TimeoutError` | Luôn gọi `await enableAdBlocker(page)` trong `beforeEach` |

