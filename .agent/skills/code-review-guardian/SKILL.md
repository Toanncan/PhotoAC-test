---
name: code-review-guardian
description: Code Review 5 bước cho Playwright TypeScript — kiểm soát Blast Radius (Tier 1/2/3), chống hồi quy và chấm Sign-off Checklist (11 tiêu chí cốt lõi + tiêu chí mở rộng từ project_profile.md). Dùng khi review PR, audit code hoặc sửa file Tier 1/2.
---

# Code Review Guardian — Quy Chuẩn Review & Quản Trị Rủi Ro Hồi Quy

Áp dụng cho mọi tác vụ review PR, audit mã nguồn, tái cấu trúc (refactor) và chỉnh sửa file dùng chung trong dự án Playwright TypeScript. Thông số thực tế của dự án hiện tại (danh sách file Tier 1/2/3 và tiêu chí kiểm định mở rộng) được đọc trực tiếp từ **`.agent/rules/project_profile.md`**.

**3 Mục tiêu tối thượng:**
1. **100% Consistency:** Code mới đồng bộ tuyệt đối với kiến trúc chuẩn dự án.
2. **Zero Regression:** Thay đổi mới không làm gãy bất kỳ test case, fixture hay utility hiện hữu nào.
3. **Shared Files Governance:** Hạn chế tối đa sửa file dùng chung; khi bắt buộc sửa phải đảm bảo tương thích ngược và kiểm tra vùng ảnh hưởng (Blast Radius).

## Quy Trình Review 5 Bước (Bắt Buộc)
1. **Xác định phạm vi & phân loại 3 Tiers:** Đọc `.agent/rules/project_profile.md §5` *(nếu có; nếu chưa có dùng bảng mặc định §1)*, lấy danh sách file do user chỉ định hoặc qua `git status` / `git diff`, phân loại theo Ma trận Blast Radius (§1).
2. **Blast Radius Audit (nếu chạm Tier 1 / Tier 2):** Quét `grep` toàn bộ callers trong `src/`, xác minh OCP & Backward Compatibility (§2) và lập danh sách specs cần chạy hồi quy. *(Nếu chỉ sửa Tier 3, chuyển thẳng Bước 3.)*
3. **Kiểm định Sign-off Checklist (§4):** Chạy `npx tsc --noEmit` tại app/site tương ứng và chấm điểm `PASS` / `FAIL` / `N/A` cho đủ **11 tiêu chí cốt lõi** + **các tiêu chí mở rộng trong `.agent/rules/project_profile.md §6`** *(nếu có)* kèm file & dòng cụ thể.
4. **Quét Zero-Tolerance Anti-Patterns (§3):** REJECT / BLOCK ngay nếu phát hiện vi phạm cấm tuyệt đối.
5. **Xuất Lead Sign-Off Report 5 phần (§5)** kèm kết luận `APPROVED ✅` / `CHANGES REQUESTED ⚠️` / `BLOCKED ⛔` và **`🧹 Cleanup Summary`**.

---

## 1. Ma Trận Vùng Ảnh Hưởng (Blast Radius Matrix)

*(Ánh xạ danh sách file thực tế từ `.agent/rules/project_profile.md §5`; nếu dự án mới chưa có `project_profile.md`, áp dụng phân tầng mặc định bên dưới.)*

| Phân tầng (Tier) | Phạm vi chuẩn | Mức độ rủi ro | Quy chế can thiệp |
|---|---|---|---|
| **Tier 1: Core Framework (Toàn hệ thống)** | `playwright.config.ts` *(của từng app/site)*, `src/fixtures/{base,auth}.fixture.ts`, `src/pages/common/base.page.ts`, `src/utils/{env.config,global-setup}.ts`, `tsconfig.json`, `package.json`, `.github/workflows/*.yml`, `dashboard/server.js` *(nếu có)* | 🔴 **CRITICAL** | - Hạn chế tối đa thay đổi.<br>- Cấm đổi signature hàm đã có; chỉ mở rộng bằng `optional params` hoặc method mới.<br>- Bắt buộc chạy regression toàn bộ test projects đa trình duyệt của dự án. |
| **Tier 2: Shared Module (Nhiều spec dùng chung)** | `src/pages/common/**` *(trừ `base.page.ts`)*, `src/utils/**` *(helpers, test-data, email/PDF/API helpers...)* | 🟠 **HIGH** | - Quét `grep` tìm toàn bộ callers trong `src/` trước khi sửa method/locator.<br>- Tuyệt đối không xóa/đổi tên locator đang được gọi.<br>- Bắt buộc chạy regression tất cả các specs phụ thuộc trực tiếp. |
| **Tier 3: Domain Pages & Specs (Cục bộ)** | `src/pages/<domain>/**`, `src/tests/**` | 🟢 **LOW / MEDIUM** | - Tuân thủ chuẩn POM (`1 Route = 1 Page`), độc lập giữa các test case.<br>- Đảm bảo Cross-Role Parity giữa các vai trò dùng chung luồng.<br>- Chạy pass 100% trên các browser projects cấu hình cho Role tương ứng. |

---

## 2. Nguyên Tắc Quản Trị File Dùng Chung (Shared Files Governance)

Bắt buộc tuân thủ khi can thiệp **Tier 1** hoặc **Tier 2**:

1. **Open-Closed Principle (OCP):** Ưu tiên mở rộng bằng method mới chuyên biệt hoặc tham số tùy chọn có giá trị mặc định thay vì sửa hành vi mặc định của method cũ.
2. **Backward Compatibility Protocol:** Cấm đổi thứ tự, kiểu dữ liệu, đổi tên hoặc xóa tham số bắt buộc / method đang có caller gọi tới:
   ```typescript
   // ĐÚNG (Backward-compatible — thêm optional param có default):
   async search(keyword: string, options?: { pressEnter?: boolean; timeout?: number }): Promise<void>

   // SAI (BREAKING CHANGE — làm gãy toàn bộ caller cũ):
   async search(searchOptions: { keyword: string; pressEnter: boolean }): Promise<void>
   ```
3. **Blast Radius Audit:** Trước khi lưu thay đổi trên file dùng chung, quét `grep` tên class/method/locator trên toàn bộ `src/`, lập danh sách specs bị ảnh hưởng và xác nhận hành vi mặc định không thay đổi với caller cũ.
4. **Session Storage (`.auth/*.json`):** TUYỆT ĐỐI CẤM test đọc/sửa/xóa/ghi đè trực tiếp `.auth/*.json`. Guest bắt buộc dùng `test.use({ storageState: { cookies: [], origins: [] } })`; các Role đăng nhập kế thừa tự động qua project trong `playwright.config.ts`.

---

## 3. Danh Mục Cấm Tuyệt Đối (Zero-Tolerance — REJECT/BLOCK Ngay)

Đối chiếu đầy đủ bất biến trong `.agent/rules/automation_rules.md`, `.agent/rules/playwright_coding_standards.md` và `.agent/rules/project_profile.md`. **REJECT/BLOCK ngay** nếu vi phạm bất kỳ nhóm nào sau đây:

| Nhóm vi phạm chặn (Blocker) | Điều kiện REJECT/BLOCK |
|---|---|
| **Debug & Hard-Wait** | `test.only`/`describe.only`/`fit`/`fdescribe`, `page.waitForTimeout`/`setTimeout`, `console.log`/`debugger`, comment rác, hardcode credentials hoặc dữ liệu định danh (chưa dùng `envConfig`/`test-data.ts`). |
| **Kiến trúc POM & Import** | `.spec.ts` import `{ test, expect }` từ `@playwright/test` thay vì `base.fixture` *(trừ ngoại lệ `project_profile.md`)*; Page Object chứa `expect()` nghiệp vụ hoặc `test.step()`; sai phân vùng Role / lặp tên role / tạo `src/tests/e2e/`; tự viết lại helper đã có trong `src/utils/` (`.agent/rules/utilities_guide.md`). |
| **Locator & Cross-Browser** | Dynamic hash / `nth-child` / positional XPath / đoán mò locator; gọi `locator.count()` không có Web-First wait; `.catch(() => {})` nuốt lỗi rồi `click({ force: true })` trên dropdown động; `setInputFiles` input ẩn thiếu `dispatchEvent('change')`; dùng URL query params bypass luồng UI (không phải test deep-link). |
| **Tiêu đề, Parity & Evidence** | Gắn `@tag` / `allure.tag('ui')` trái `project_profile.md §3`; vi phạm quy tắc gom `test.step`; Cross-Role Drift (lệch 1 trong 7 yếu tố Parity); dead parameter `testInfo` thừa; tên evidence chứa khoảng trắng hoặc không phải `kebab-case`. |
| **Shared Files & Session** | Sửa Tier 1/2 gây breaking change signature hoặc không chạy regression caller; đọc/sửa/xóa trực tiếp `.auth/*.json`. |

---

## 4. Sign-Off Checklist Bắt Buộc

### A. 11 Tiêu Chí Kiến Trúc & Chất Lượng Cốt Lõi (Áp Dụng Mọi Dự Án)
- [ ] **1. Type Check:** `npx tsc --noEmit` tại thư mục app/site tương ứng biên dịch 0 lỗi.
- [ ] **2. Import Check:** Mọi `.spec.ts` import `{ test, expect }` từ `base.fixture.ts` *(hoặc fixture chuyên biệt hợp lệ)*; Page Object không import `test`.
- [ ] **3. Shared File Safety:** Nếu can thiệp Tier 1/Tier 2, đã đảm bảo OCP & Backward Compatibility chưa?
- [ ] **4. Blast Radius:** Đã quét caller và chạy regression tất cả các spec chịu ảnh hưởng chưa?
- [ ] **5. Anti-Pattern Scan:** Sạch `test.only`, `console.log`, hard sleep, raw XPath, URL bypass, code comment rác.
- [ ] **6. Multi-Role & Browser Compatibility:** Đã kiểm tra tương thích các browser projects khai báo cho Role tương ứng (Chromium, Firefox, WebKit nếu áp dụng).
- [ ] **7. Naming & Formatting:** Đúng `kebab-case` / `camelCase`, phân vùng thư mục Role chuẩn theo `project_profile.md`, dùng `test.step()` rõ ràng theo ngôn ngữ quy định (mặc định Tiếng Việt, trừ khi `project_profile.md §3` ghi đè).
- [ ] **8. True E2E Simulation:** Tương tác 100% qua UI thật (Toolbar, Dropdown, Input).
- [ ] **9. Cross-Role Parity Check:** Các test case chung giữa các Role đồng nhất 100% về biến, test data, `test.step`, `expect`, tên evidence và timeouts.
- [ ] **10. Clean Parameters & Titles:** Không còn `testInfo` thừa; tiêu đề test sạch `@tag` và không dùng `allure.tag('ui')` *(trừ khi `project_profile.md §3` quy định khác)*.
- [ ] **11. POM Purity:** `1 URL Route = 1 Page Object`; Page Object hoàn toàn không chứa `expect()` nghiệp vụ và không chứa `test.step()`.

### B. Tiêu Chí Nghiệp Vụ Mở Rộng Theo Dự Án (Đọc Từ `.agent/rules/project_profile.md §6`)
- Bắt buộc nạp và chấm điểm đầy đủ toàn bộ các tiêu chí mở rộng (từ **12 trở đi**) khai báo trong `.agent/rules/project_profile.md §6` *(nếu dự án mới không có mục mở rộng, đánh dấu Phần B là `N/A` và hoàn tất chấm điểm theo 11 tiêu chí Phần A)*.

---

## 5. Định Dạng Báo Cáo Phê Duyệt (Lead Sign-Off Report)

Mọi phiên review code BẮT BUỘC xuất báo cáo gọn rõ gồm 5 phần:
1. **Phân loại thay đổi & Blast Radius:** Liệt kê từng file sửa đổi theo Tier 1 / Tier 2 / Tier 3 và danh sách callers ảnh hưởng.
2. **Scorecard Kiểm Định Checklist:** Bảng trạng thái (`PASS` / `FAIL` / `N/A`) cho toàn bộ 11 tiêu chí cốt lõi + các tiêu chí mở rộng từ `project_profile.md §6`, kèm vị trí file & dòng cụ thể cho mục chưa đạt.
3. **Danh mục Anti-Patterns / Code Smells cần dọn dẹp** (nếu có).
4. **Lệnh chạy kiểm thử hồi quy đề xuất** (`npx tsc --noEmit` + lệnh `npx playwright test ...` theo project).
5. **Kết luận (Verdict):** **`APPROVED ✅`**, **`CHANGES REQUESTED ⚠️`**, hoặc **`BLOCKED ⛔`** kèm hành động tiếp theo và **`🧹 Cleanup Summary`**.
