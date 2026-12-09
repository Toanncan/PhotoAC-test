---
trigger: glob
globs: "**/*.ts"
description: Quy chuẩn viết và sửa mã nguồn Playwright TypeScript chuyên sâu cho Photo-AC & Illust-AC (Cross-Role Parity, Cross-Browser Chromium/Firefox/WebKit, Locator stability, Evidence, Ad-Blocker, Test Data & Blast Radius Guard).
---

# Quy Chuẩn Lập Trình Playwright TypeScript Chuyên Sâu

Áp dụng tự động khi tạo, chỉnh sửa hoặc refactor bất kỳ file `.ts` nào trong dự án **Photo-AC & Illust-AC**.

---

## 1. Quy Chuẩn Đồng Bộ Hóa Đa Vai Trò (Cross-Role Parity Protocol)

Áp dụng cho các tính năng đa vai trò (`downloader/guest/`, `downloader/free-user/`, `downloader/premium/`):

### 1.1 Nhóm Luồng Chức Năng Chung (Common Functional Flows)
BẮT BUỘC **đồng bộ 100% (Identical)** giữa các role về 7 yếu tố:
1. **Tên biến:** Thống nhất hoàn toàn (`keyword`, `initialKeyword`, `newKeyword`, `creatorName`, `excludeKeyword`, `excludeCreatorName`, `photoId`, `count`, `countPage1`...). CẤM role này dùng `baseKeyword` role kia dùng `keyword`.
2. **Bộ từ khóa chuẩn:** Dùng chung 1 bộ từ khóa (`学生`, `猫`, `flower`, `sky`, `ビジネス`, `オフィス`...). CẤM pha trộn tiếng Anh ở role này và tiếng Nhật ở role khác.
3. **Cấu trúc `test.step`:** Số lượng, thứ tự và câu chữ mô tả giống hệt nhau; CẤM chèn tên role vào mô tả step chung (vd: cấm viết `Verify... cho Free User`).
4. **Khẳng định (`expect`) & Web-First Waiting:** Dùng chung matchers, custom error messages và luôn chờ Web-First (`resultHeading.toBeVisible()`, `resultItems.first().toBeVisible()`) trước khi đếm.
5. **Tên Evidence (`captureEvidenceWithUrl`):** Bắt buộc dùng kebab-case có gạch nối (`Filter-縦長`, `Filter-2人`, `Filter-ModelRelease`, `Sort-新着順`, `Default-70-items-p1`). CẤM dùng khoảng trắng (`Filter 縦長`).
6. **Timeout:** Đồng bộ `test.setTimeout(90_000)` hoặc `120_000` cho cả 3 role ở các case filter kết hợp, phân trang hoặc nhiều thao tác UI (không bỏ quên Guest).
7. **Không có Dead Parameter:** CẤM khai báo `testInfo` nếu trong test không gọi `captureEvidenceWithUrl` hoặc `attach`.

### 1.2 Nhóm Luồng Phân Hóa Phân Quyền (Divergent Flows)
Chỉ khác nhau ở điểm nghiệp vụ phân quyền cốt lõi (vẫn giữ cùng văn phong `test.step`, tên biến và format evidence):
- **Popular Sort Feature Gate:** Guest/Free bị chặn (Popover nâng cấp); Premium cho phép (`srt=recent_popular`).
- **Hạn mức tìm kiếm & AI Toggle:** Guest có CTA đăng ký + tooltip login + Semantic AI tự bật màu vàng; Free User ẩn CTA đăng ký, hiện nút coupon; Premium vô hạn và có toggle AI chủ động trên TopPage.
- **Hiển thị 210 ảnh/trang:** Độc quyền Premium (`pp=210`).
- **Click ảnh kết quả:** Guest mở Quickview đòi login/signup; Free chuyển hướng `/main/detail/{id}`; Premium mở Quickview có nút tải nhanh S/M/L.

---

## 2. Tương Thích Đa Trình Duyệt (Chromium, Firefox, WebKit)

1. **Bẫy `locator.count()` Non-Auto-Waiting (BẮT BUỘC):**
   `locator.count()` KHÔNG auto-wait. Sau navigation, đổi URL hoặc filter, BẮT BUỘC đặt Web-First assertion trước khi đếm để tránh `count = 0` ngẫu nhiên trên Firefox/WebKit:
   ```typescript
   await expect(searchResultPage.resultItems.first()).toBeVisible({ timeout: 10_000 });
   const count = await searchResultPage.getResultCount();
   expect(count).toBeGreaterThan(0);
   ```
2. **Dynamic Dropdowns & Menus (Chống Auto-Collapse):**
   CẤM dùng `.catch(() => {})` nuốt timeout rồi `click({ force: true })`. Luôn chờ menu/item hiển thị tường minh (`await expect(targetOption).toBeVisible({ timeout: 10_000 })`) và dùng `:visible` scope khi phần tử nằm trong dropdown/modal.
3. **File Upload trên WebKit/Safari:**
   Sau khi set input ẩn, luôn dispatch sự kiện `change`:
   ```typescript
   await this.fileUploadInput.setInputFiles(filePath);
   await this.fileUploadInput.dispatchEvent('change').catch(() => {});
   ```
4. **Form Submit & Tiếng Nhật (IME):**
   Ưu tiên click nút Submit icon hoặc fallback `press('Enter')` để tránh bị nuốt sự kiện IME composition trên Firefox.
5. **Link mở tab mới (`target="_blank"`):**
   Khi cần điều hướng trên cùng tab, xóa cả thuộc tính `target` và `rel="noopener noreferrer"` để tránh Safari chặn/mở background tab.

---

## 3. Chiến Lược Locator & Xác Minh DOM

- Mỗi locator phải match **đúng 1 phần tử duy nhất**, sống sót khi đổi layout, tương tác được ở mọi trạng thái (loading, có data, rỗng, reload).
- Dùng `.or()` an toàn cho phần tử đại diện trang (vd: heading fallback sang search form hoặc logo).
- Khởi tạo locator ngay trong class body và tương tác thông qua phương thức của `BasePage` (`clickElement`, `fillInput`, `getText`...).

---

## 4. Quy Chuẩn Nghiệp Vụ, Evidence & Tiện Ích Bắt Buộc

- **Ad-Blocker Safety:** Test của **Guest** và **Free User** bắt buộc gọi `await enableAdBlocker(page);` trong `beforeEach` để chặn Google Vignette Ads.
- **Test Data:** Không hardcode dữ liệu định danh; bắt buộc dùng `src/utils/test-data.ts` (format `auto_[tenTest]_[timestamp]_[random]`).
- **Fake Email (`MailTmHelper` — Luồng Email Chính):** Mọi kịch bản dùng `MailTmHelper` (hiện có tại `photo-ac/src/utils/mail-tm.helper.ts`) bắt buộc khởi tạo instance (`new MailTmHelper()`) và bọc trong `try ... finally` để luôn gọi `await mailHelper.deleteAccount(); await mailHelper.dispose();`.
- **PDF Receipts (`/user/receipts`):** Bắt buộc xác minh bằng `PdfUtils.saveAndAttach()`, `validatePdfStructure()` *(synchronous)* và `verifyContent()`.
- **Gmail API (`EmailVerificationHelper` — Phụ Trợ):** Chỉ dùng khi cần kiểm tra Gmail thật; mọi test gọi `EmailVerificationHelper` bắt buộc đặt `test.setTimeout(90_000)`.
- **Tái sử dụng Utilities:** Bắt buộc dùng lại `helpers.ts`, `test-data.ts`, `pdf.utils.ts`, `mail-tm.helper.ts` *(chính)*, `email-verification.helper.ts` *(phụ trợ)* — chi tiết API chuẩn xem `.agent/rules/utilities_guide.md`.

---

## 5. Blast Radius Guard (Bảo Vệ File Dùng Chung Khi Sửa Code)

- **Tier 1 (CRITICAL — Hạn chế tối đa sửa):** `playwright.config.ts`, `src/fixtures/{base,auth}.fixture.ts`, `src/pages/common/base.page.ts`, `src/utils/{env.config,global-setup}.ts`, `tsconfig.json`, `package.json`, `.github/workflows/*.yml`, `dashboard/server.js`.
  - Cấm đổi signature hàm đã có; chỉ mở rộng bằng `optional params` hoặc method mới (Open-Closed Principle). Phải chạy regression trên toàn bộ test projects (Chromium & Firefox).
- **Tier 2 (HIGH):** `src/pages/common/{login,home,search-results,gmail}.page.ts`, `src/utils/{helpers,test-data,pdf.utils,mail-tm.helper,email-verification.helper}.ts` *(lưu ý `mail-tm.helper.ts` hiện có ở `photo-ac/`)*.
  - Bắt buộc `grep` tìm toàn bộ callers trong `src/` trước khi sửa; cấm xóa/đổi tên locator đang dùng; chạy lại toàn bộ specs phụ thuộc.
- **Tier 3 (LOCAL):** `src/pages/{downloader,creator}/**`, `src/tests/**`. Đảm bảo độc lập, `npx tsc --noEmit` 0 lỗi, pass trên cả Chromium & Firefox.
- Khi cần review/audit đầy đủ theo **Sign-off Checklist 17 tiêu chí**, kích hoạt skill `.agent/skills/code-review-guardian/SKILL.md`.
