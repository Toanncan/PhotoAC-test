---
name: ui-flow-to-automation
description: Thực thi UI flow trực tiếp trên browser bằng Playwright MCP (Desktop 1920x1080), thu thập locators thực tế từ DOM và sinh Page Objects cùng kịch bản Playwright TypeScript (.spec.ts) chuẩn dự án Photo-AC & Illust-AC khi chưa có sẵn file Test Case.
---

# MỤC TIÊU
Chạy trực tiếp một chuỗi thao tác UI trên browser thực bằng **Playwright MCP (`1920x1080`)**, thu thập locators đã xác minh từ DOM thực tế và sinh mã nguồn **Playwright TypeScript** chuẩn POM, kiểm định đa trình duyệt và tự sửa lỗi (Rule E3) — phù hợp khi **chưa có sẵn file manual test case**.

> **Phân biệt phạm vi với `/testcase-to-automation`:**
> - Dùng **`/ui-flow-to-automation`** khi chỉ có **URL + mô tả UI flow / screenshots** muốn automate nhanh một luồng cụ thể.
> - Dùng **`/testcase-to-automation`** khi đã có sẵn **file Test Case 9 cột** (`<site>/docs/testcases/*-testcases.md`).

---

## Input Cần Thu Thập

| Input | Ví dụ | Độ ưu tiên |
|---|---|---|
| **URL + mô tả UI flow** | "Vào Photo-AC với Guest, tìm từ khóa `猫`, lọc ảnh dọc và xác minh kết quả" | Bắt buộc |
| **Site & User Role** | `Photo-AC` (`photo-ac/`) hoặc `Illust-AC` (`illust-ac/`); `Guest` / `Free User` / `Premium` / `Creator` | Bắt buộc |
| **Môi trường** | Staging hay Production | Khuyến khích |
| **Screenshots đính kèm** | Ảnh chụp các bước cần automate | Tùy chọn |

*(Nếu chưa đủ URL, Role hoặc mô tả flow, hỏi user trước khi bắt đầu.)*

---

# QUY TRÌNH THỰC HIỆN (5 BƯỚC)

## Bước 1: Chuẩn Hóa Ngữ Cảnh & Kiểm Tra Code Hiện Có
1. Chuẩn hóa danh sách UI steps từ mô tả của user (kèm rõ Expected Result tại các điểm kiểm chứng).
2. Xác định Site (`photo-ac/` hoặc `illust-ac/`), đọc Feature Catalog liên quan tại `.agent/rules/features/` (nếu có) và quét `src/pages/`, `src/fixtures/base.fixture.ts`, `src/utils/` để tái sử dụng, kiểm soát Blast Radius (Tier 1/2/3 theo `.agent/skills/code-review-guardian/SKILL.md`).
3. Tạo artifact `task.md` theo dõi tiến độ 5 bước.

## Bước 2: Chạy UI Flow Trực Tiếp & Thu Thập Locators (Live Recon)
1. Mở browser bằng Playwright MCP tại viewport Desktop chuẩn:
   ```text
   browser_navigate(url) → browser_resize(1920, 1080) → browser_wait_for(...) → browser_snapshot()
   ```
2. Thực thi tuần tự từng step: chụp `browser_snapshot` ➔ chọn locator tối ưu (`getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`; cấm dynamic class hash, `nth-child`, positional XPath) ➔ thao tác (`browser_click`, `browser_type`, `browser_select_option`...) ➔ chụp `browser_snapshot` xác nhận kết quả ➔ ghi vào bảng **Locator Collection**.
3. **Xử lý tình huống phát sinh & An toàn Production:**
   - **Login / HTTP Basic Auth / CAPTCHA / anti-bot:** Dừng lại ngay, thông báo user thao tác thủ công. Tuyệt đối không đọc/sửa/xóa `.auth/*.json`.
   - **Banner cookie / Google Vignette Ads:** Đóng quảng cáo; phân biệt rõ quảng cáo vs modal nghiệp vụ (Limit/Upgrade).
   - **SPA / tải bất đồng bộ / Element ngoài màn hình:** Chờ render xong (`browser_wait_for`) hoặc scroll tới phần tử trước khi snapshot.
   - **Action ghi/xóa/thanh toán trên Production:** CẤM xóa dữ liệu thật, CẤM thanh toán thật, CẤM submit rác lên Production; với Photo-AC Download chỉ tương tác tác phẩm của `ACworks` (`ID: 1651238`, `/profile/43626`).

## Bước 3: Sinh Page Objects & Test Specs Chuẩn Dự Án
Tuân thủ 100% quy chuẩn code trong `.agent/rules/automation_rules.md`, `.agent/rules/playwright_coding_standards.md`, `.agent/rules/utilities_guide.md` và `.agent/skills/testcase-to-automation/SKILL.md §4`:
- **Page Object (`src/pages/{common,downloader,creator}/`):** `1 URL Route = 1 Page Object Class`, đặt tên Entity-Based, 100% Tiếng Anh, kế thừa `BasePage`, **không chứa `expect()` nghiệp vụ và không chứa `test.step()`**. Đăng ký Page mới vào `base.fixture.ts` theo nguyên tắc OCP.
- **Test Spec (`src/tests/`):** Phân vùng đúng Role (`downloader/{guest,free-user,premium}/`, `creator/`, `auth/`, cấm gốc `downloader/` và cấm `src/tests/e2e/`), import `{ test, expect }` từ `base.fixture.ts`, tiêu đề chuẩn `TC-[MODULE]-[ROLE]-[001]: Mô tả Tiếng Việt` (sạch `@tag`, cấm `allure.tag('ui')`), `test.step()` Tiếng Việt (gom `homePage.search()` + `waitForResultDisplay()`), `enableAdBlocker(page)` cho Guest/Free, Web-First wait trước `.count()`, Cross-Role Parity, Cross-Browser compatibility, `captureEvidenceWithUrl` kebab-case, dữ liệu từ `src/utils/test-data.ts`.

## Bước 4: Kiểm Định Type Check, Chạy Đa Trình Duyệt & Tự Sửa Lỗi (Rule E3)
1. Chạy `npx tsc --noEmit` tại thư mục site (`photo-ac/` hoặc `illust-ac/`), bắt buộc **0 lỗi**.
2. Debug trên **headed mode** và chạy kiểm định trên các browser project của Role (`chromium-*`, `firefox-*`, và `webkit-guest` nếu là Guest):
   ```bash
   npx playwright test <test_file> --project=<project_name> --headed
   ```
3. **Rule E3 (Auto-Heal — tối đa 3 vòng):** Tự đọc error log ➔ phân loại nguyên nhân (Locator ➔ MCP snapshot; Timing/Cross-Browser ➔ Web-First wait; Data/State ➔ điều chỉnh) ➔ sửa ➔ chạy lại. Chỉ dừng hỏi user khi mâu thuẫn nghiệp vụ, gặp Login/Basic Auth/CAPTCHA, hoặc hết 3 vòng vẫn fail.
4. Xác minh stability (`--repeat-each=2 --retries=0`) và chạy regression các spec phụ thuộc nếu có sửa file **Tier 1 / Tier 2**.

## Bước 5: Quality Gate (17 Tiêu Chí), Cleanup & Bàn Giao
1. Rà soát 17 tiêu chí theo `.agent/skills/code-review-guardian/SKILL.md`.
2. Xóa toàn bộ file tạm/debug phát sinh (bao gồm `.playwright-mcp/` nếu có), không xóa `playwright-report/`, `test-results/`, `logs/`, `artifacts/`.
3. Cập nhật `task.md` và báo cáo: danh sách Page Objects & Test Specs đã tạo/sửa, kết quả `tsc --noEmit` và kết quả chạy từng browser project, bảng Locator Collection đã xác minh và **`🧹 Cleanup Summary`**.

---

### Mối Quan Hệ Với Skills Khác
- Xuất tài liệu Functional Spec trước khi viết test ➔ `/url-to-spec`
- Đã có bộ Test Case 9 cột cần chuyển sang Automation ➔ `/testcase-to-automation`
- Review codebase sâu theo 17 tiêu chí trước khi merge ➔ `/code-review-guardian`
