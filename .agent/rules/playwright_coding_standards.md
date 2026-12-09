---
trigger: glob
globs: "**/*.ts"
description: Quy chuẩn lập trình Playwright TypeScript chuyên sâu dùng chung cho mọi dự án (Cross-Role Parity, Cross-Browser Chromium/Firefox/WebKit, Locator Stability, Test Data, Evidence & Blast Radius Guard).
---

# Quy Chuẩn Lập Trình Playwright TypeScript Chuyên Sâu

Áp dụng tự động khi tạo, chỉnh sửa hoặc refactor bất kỳ file `.ts` nào. Kết hợp với cấu hình đặc thù của dự án hiện tại trong `.agent/rules/project_profile.md`.

---

## 1. Quy Chuẩn Đồng Bộ Hóa Đa Vai Trò (Cross-Role Parity Protocol)

Áp dụng cho mọi tính năng đa vai trò khai báo trong `.agent/rules/project_profile.md §2`:

### 1.1 Nhóm Luồng Chức Năng Chung (Common Functional Flows)
BẮT BUỘC **đồng bộ 100% (Identical)** giữa các role về 7 yếu tố:
1. **Tên biến:** Thống nhất hoàn toàn giữa các role (`keyword`, `initialKeyword`, `newKeyword`, `itemId`, `count`, `countPage1`...). CẤM role này dùng `baseKeyword` role kia dùng `keyword`.
2. **Bộ dữ liệu chuẩn (Shared Baseline):** Dùng chung 1 bộ dữ liệu/từ khóa chuẩn quy định trong `.agent/rules/project_profile.md §3`. CẤM pha trộn ngôn ngữ/dữ liệu lệch nhau giữa các role.
3. **Cấu trúc `test.step`:** Số lượng, thứ tự và câu chữ mô tả giống hệt nhau; CẤM chèn tên role vào mô tả step chung (vd: cấm viết `Verify... cho Role A`).
4. **Khẳng định (`expect`) & Web-First Waiting:** Dùng chung matchers, custom error messages và luôn chờ Web-First (`heading.toBeVisible()`, `resultItems.first().toBeVisible()`) trước khi đếm.
5. **Tên Evidence:** Bắt buộc dùng `kebab-case` chữ thường có gạch nối (`filter-vertical`, `sort-newest`, `default-page-1`). CẤM dùng khoảng trắng trong tên file/evidence.
6. **Timeout:** Đồng bộ `test.setTimeout(90_000)` hoặc `120_000` cho toàn bộ các role ở những case nhiều thao tác UI/phân trang/lọc kết hợp (không bỏ quên bất kỳ role nào).
7. **Không có Dead Parameter:** CẤM khai báo `testInfo` nếu trong test không gọi helper chụp ảnh hoặc `testInfo.attach()`.

### 1.2 Nhóm Luồng Phân Hóa Phân Quyền (Divergent Flows)
Chỉ được khác nhau ở điểm nghiệp vụ phân quyền cốt lõi (theo bảng phân hóa trong `.agent/rules/project_profile.md §3` và `.agent/rules/features/`), vẫn giữ nguyên văn phong `test.step`, tên biến và format evidence.

---

## 2. Tương Thích Đa Trình Duyệt (Chromium, Firefox, WebKit)

1. **Bẫy `locator.count()` Non-Auto-Waiting (BẮT BUỘC):**
   `locator.count()` KHÔNG auto-wait. Sau navigation, đổi URL hoặc filter, BẮT BUỘC đặt Web-First assertion trước khi đếm để tránh `count = 0` ngẫu nhiên trên Firefox/WebKit:
   ```typescript
   await expect(resultPage.resultItems.first()).toBeVisible({ timeout: 10_000 });
   const count = await resultPage.getResultCount();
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
4. **Form Submit & Bộ Gõ IME (CJK / Tiếng Việt / Đa Ngôn Ngữ):**
   Ưu tiên click nút Submit icon/button hoặc fallback `press('Enter')` an toàn để tránh bị nuốt sự kiện IME composition trên Firefox.
5. **Link mở tab mới (`target="_blank"`):**
   Khi cần điều hướng trên cùng tab, xóa cả thuộc tính `target` và `rel="noopener noreferrer"` để tránh Safari chặn hoặc mở background tab.

---

## 3. Chiến Lược Locator & Xác Minh DOM

- Mỗi locator phải match **đúng 1 phần tử duy nhất**, sống sót khi đổi layout, tương tác được ở mọi trạng thái (loading, có data, rỗng, reload).
- Dùng `.or()` an toàn cho phần tử đại diện trang (vd: heading fallback sang form chính hoặc logo).
- Khai báo locator ngay trong class body (`private readonly` / `readonly`) và tương tác thông qua phương thức của `BasePage` (`clickElement`, `fillInput`, `getText`...).

---

## 4. Test Data, Tiện Ích Dùng Chung & Quy Tắc Nghiệp Vụ Dự Án

- **Test Data Traceable:** Không hardcode dữ liệu định danh; bắt buộc sinh qua `src/utils/test-data.ts` *(hoặc đường dẫn helper tương đương khai báo trong `project_profile.md`)* theo format `auto_<testName>_<timestamp>_<random>`.
- **Tái sử dụng Utilities:** Bắt buộc kiểm tra và tái sử dụng các helper hiện có trong `src/utils/` *(hoặc thư mục utils của dự án — chi tiết API xem `.agent/rules/utilities_guide.md`)*, tuyệt đối không tự viết lại logic trùng lặp.
- **Quy tắc nghiệp vụ đặc thù dự án** (Ad-Blocker, cô lập dữ liệu test, mock quota, Email/PDF helper lifecycle, an toàn Production): tuân thủ tuyệt đối `.agent/rules/project_profile.md §4`.

---

## 5. Blast Radius Guard (Bảo Vệ File Dùng Chung Khi Sửa Code)

Danh sách file cụ thể của từng Tier được khai báo trong `.agent/rules/project_profile.md §5`. Mọi thao tác sửa code phải tuân thủ nguyên tắc phân tầng sau:

- **Tier 1 (CRITICAL — Core Framework):** Hạn chế tối đa thay đổi (`playwright.config.ts`, fixtures, `base.page.ts`, config/global setup, CI, portal server).
  - Cấm đổi signature hàm đã có; chỉ mở rộng bằng `optional params` hoặc method mới (Open-Closed Principle). Phải chạy regression trên toàn bộ test projects đa trình duyệt.
- **Tier 2 (HIGH — Shared Modules):** Common pages và shared utilities.
  - Bắt buộc `grep` tìm toàn bộ callers trong `src/` trước khi sửa; cấm xóa/đổi tên locator/method đang dùng; chạy lại toàn bộ specs phụ thuộc.
- **Tier 3 (LOCAL — Domain Pages & Specs):** Domain pages và test specs.
  - Đảm bảo độc lập, `npx tsc --noEmit` 0 lỗi, pass trên toàn bộ browser projects của Role tương ứng.
- Khi cần review/audit đầy đủ theo **Sign-off Checklist**, kích hoạt skill `.agent/skills/code-review-guardian/SKILL.md`.
