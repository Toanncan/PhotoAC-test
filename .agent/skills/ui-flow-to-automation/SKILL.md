---
name: ui-flow-to-automation
description: Chạy UI flow trực tiếp trên trình duyệt qua Playwright MCP (1920x1080), thu thập locators DOM thực tế và sinh Page Objects + Playwright TypeScript (.spec.ts) khi chưa có sẵn file Test Case.
---

# MỤC TIÊU
Chạy trực tiếp một chuỗi thao tác UI trên browser thực bằng **Playwright MCP (`1920x1080`)**, thu thập locators đã xác minh từ DOM thực tế và sinh mã nguồn **Playwright TypeScript** chuẩn POM, kiểm định đa trình duyệt và tự sửa lỗi (Rule E3) — phù hợp khi **chưa có sẵn file manual test case**.

> **Phân biệt phạm vi với `/testcase-to-automation`:**
> - Dùng **`/ui-flow-to-automation`** khi chỉ có **URL + mô tả UI flow / screenshots** muốn automate nhanh một luồng cụ thể.
> - Dùng **`/testcase-to-automation`** khi đã có sẵn **file Test Case 9 cột** (`docs/testcases/*-testcases.md`).

---

## Input Cần Thu Thập

| Input | Ví dụ | Độ ưu tiên |
|---|---|---|
| **URL + mô tả UI flow** | "Vào trang chủ với Guest, tìm từ khóa X, áp dụng bộ lọc Y và xác minh kết quả" | Bắt buộc |
| **Ứng dụng / Site & User Role** | Theo bảng cấu trúc & Role trong `.agent/rules/project_profile.md §1–§2` | Bắt buộc |
| **Môi trường** | Staging hay Production | Khuyến khích |
| **Screenshots đính kèm** | Ảnh chụp các bước cần automate | Tùy chọn |

*(Nếu chưa đủ URL, Role hoặc mô tả flow, hỏi user trước khi bắt đầu.)*

---

# QUY TRÌNH THỰC HIỆN (5 BƯỚC)

## Bước 1: Chuẩn Hóa Ngữ Cảnh & Kiểm Tra Code Hiện Có
1. Chuẩn hóa danh sách UI steps từ mô tả của user (kèm rõ Expected Result tại các điểm kiểm chứng).
2. Đọc `.agent/rules/project_profile.md` (cấu trúc app/site, Role mapping, quy tắc nghiệp vụ đặc thù, Blast Radius), đọc Feature Catalog liên quan tại `.agent/rules/features/` (nếu có) và quét `src/pages/`, `src/fixtures/base.fixture.ts`, `src/utils/` để tái sử dụng và kiểm soát Blast Radius (theo `.agent/skills/code-review-guardian/SKILL.md`).
3. Tạo artifact `task.md` theo dõi tiến độ 5 bước.

## Bước 2: Chạy UI Flow Trực Tiếp & Thu Thập Locators (Live Recon)
1. Mở browser bằng Playwright MCP tại viewport Desktop chuẩn:
   ```text
   browser_navigate(url) → browser_resize(1920, 1080) → browser_wait_for(...) → browser_snapshot()
   ```
2. Thực thi tuần tự từng step: chụp `browser_snapshot` ➔ chọn locator tối ưu (`getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`; cấm dynamic class hash, `nth-child`, positional XPath) ➔ thao tác (`browser_click`, `browser_type`, `browser_select_option`...) ➔ chụp `browser_snapshot` xác nhận kết quả ➔ ghi vào bảng **Locator Collection**.
3. **Xử lý tình huống phát sinh & An toàn Production:**
   - **Login / HTTP Basic Auth / CAPTCHA / anti-bot:** Dừng lại ngay, thông báo user thao tác thủ công. Tuyệt đối không đọc/sửa/xóa `.auth/*.json`.
   - **Banner cookie / Popups quảng cáo:** Đóng quảng cáo; phân biệt rõ quảng cáo vs modal nghiệp vụ (Limit/Upgrade).
   - **SPA / tải bất đồng bộ / Element ngoài màn hình:** Chờ render xong (`browser_wait_for`) hoặc scroll tới phần tử trước khi snapshot.
   - **Action ghi/xóa/thanh toán trên Production:** CẤM xóa dữ liệu thật, CẤM thanh toán thật, CẤM submit rác lên Production; tuân thủ tuyệt đối ranh giới an toàn trong `.agent/rules/project_profile.md §4`.

## Bước 3: Sinh Page Objects & Test Specs Chuẩn Dự Án
Áp dụng đầy đủ chuẩn code & quy tắc dự án từ `.agent/rules/automation_rules.md`, `.agent/rules/project_profile.md`, `.agent/rules/playwright_coding_standards.md`, `.agent/rules/utilities_guide.md` và `.agent/skills/testcase-to-automation/SKILL.md §4`:
- **Page Object (`src/pages/...`):** `1 URL Route = 1 Page Object Class`, 100% Tiếng Anh, kế thừa `BasePage`, sạch `expect()` nghiệp vụ/`test.step()`. Đăng ký Page mới vào `base.fixture.ts` theo OCP.
- **Test Spec (`src/tests/...`):** Đặt đúng thư mục Role (`project_profile.md §2`), import từ `base.fixture.ts`, dùng dữ liệu traceable từ `src/utils/test-data.ts`, áp dụng đầy đủ quy tắc nghiệp vụ & gom step trong `project_profile.md §3–§4` và Cross-Role Parity / Cross-Browser compatibility.

## Bước 4: Kiểm Định Type Check, Chạy Đa Trình Duyệt & Tự Sửa Lỗi (Rule E3)
1. Chạy `npx tsc --noEmit` tại thư mục app/site đích, bắt buộc **0 lỗi**.
2. Debug trên **headed mode** và chạy kiểm định trên các browser project của Role (theo `project_profile.md §2`):
   ```bash
   npx playwright test <test_file> --project=<project_name> --headed
   ```
3. **Rule E3 (Auto-Heal — tối đa 3 vòng):** Tự đọc error log ➔ phân loại nguyên nhân (Locator ➔ MCP snapshot; Timing/Cross-Browser ➔ Web-First wait; Data/State ➔ điều chỉnh) ➔ sửa ➔ chạy lại. Chỉ dừng hỏi user khi mâu thuẫn nghiệp vụ, gặp Login/Basic Auth/CAPTCHA, hoặc hết 3 vòng vẫn fail.
4. Xác minh stability (`--repeat-each=2 --retries=0`) và chạy regression các spec phụ thuộc nếu có sửa file **Tier 1 / Tier 2**.

## Bước 5: Quality Gate, Cleanup & Bàn Giao
1. Rà soát Sign-off Checklist (11 tiêu chí cốt lõi + tiêu chí mở rộng trong `project_profile.md §6`) theo `.agent/skills/code-review-guardian/SKILL.md`.
2. Xóa toàn bộ file tạm/debug phát sinh (bao gồm `.playwright-mcp/` nếu có), không xóa `playwright-report/`, `test-results/`, `logs/`, `artifacts/`.
3. Cập nhật `task.md` và báo cáo: danh sách Page Objects & Test Specs đã tạo/sửa, kết quả `tsc --noEmit` và kết quả chạy từng browser project, bảng Locator Collection đã xác minh và **`🧹 Cleanup Summary`**.

---

### Mối Quan Hệ Với Skills Khác
- Xuất tài liệu Functional Spec trước khi viết test ➔ `/url-to-spec`
- Đã có bộ Test Case 9 cột cần chuyển sang Automation ➔ `/testcase-to-automation`
- Review codebase sâu theo Sign-off Checklist trước khi merge ➔ `/code-review-guardian`
