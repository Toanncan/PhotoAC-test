---
name: testcase-to-automation
description: Chuyển bộ Test Case (docs/testcases/*.md) và Spec (docs/specs/*.md) thành Page Objects và Playwright TypeScript (.spec.ts) chuẩn Desktop, xác minh DOM thực tế và chạy kiểm định đa trình duyệt.
---

# MỤC TIÊU
Biến bộ Test Case đã duyệt (`docs/testcases/*-testcases.md` — bảng 9 cột) thành mã nguồn kiểm thử tự động **Playwright TypeScript** trên **Desktop (`1920x1080`)** sạch, không gây hồi quy (Zero Regression), đồng bộ 100% với cấu trúc dự án trong `.agent/rules/project_profile.md`, chạy Pass đa trình duyệt và tự sửa lỗi (Rule E3 Auto-Heal).

## Input Cần Thu Thập
| Input | Nguồn / Ví dụ | Bắt buộc |
|---|---|---|
| **File Test Cases** | `<docs-dir>/testcases/*-testcases.md` (hoặc file MD/JSON/URL user cung cấp) | Có |
| **File Spec tham chiếu** | `<docs-dir>/specs/*-spec.md` (nếu có) | Khuyến khích |
| **Ứng dụng / Site & Role mục tiêu** | Theo bảng cấu trúc & Role trong `.agent/rules/project_profile.md §1–§2` | Có |
| **URL / Môi trường** | Staging hoặc Production (mặc định đọc từ `envConfig` / `playwright.config.ts`) | Tùy chọn |

*(Nếu thiếu thông tin bắt buộc, hỏi user trước khi bắt đầu. Khuyến nghị tạo artifact `task.md` theo dõi tiến độ các bước và danh sách TC `Auto: Yes` vs bỏ qua.)*

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 1. Đọc Profile, Lọc phạm vi & Xác định phân vùng đích
- Đọc `.agent/rules/project_profile.md` để nắm thư mục app/site đích, bảng phân vùng Role & Playwright Projects (`§2`), chuẩn ngôn ngữ/step (`§3`) và quy tắc nghiệp vụ đặc thù (`§4`).
- Đọc file Test Case và file Spec tham chiếu.
- **Spec Baseline Gate (Bắt buộc với Spec `v2.1`–`v2.4`):** Kiểm tra dòng `Trạng thái` ở `§0` của Spec tham chiếu (và dòng `Spec Source` ở đầu file Test Case). Nếu Spec vẫn đang là **`Draft`** hoặc **`Reviewed`** (chưa chốt `Approved-Baseline` / `Approved-Confirmed`), **cảnh báo rõ và xác nhận với user** trước khi sinh mã Automation (trừ khi user đã chỉ định rõ viết nháp từ `Draft`).
- **Lọc theo cờ Automation trong cột `Note`:**
  - **Chỉ chuyển đổi các Test Case có nhãn `Auto: Yes`** *(bao gồm các case Regression Baseline có chú thích `OBS-xx (Baseline)` thuộc loại `OBS-Legacy`)*.
  - **Bỏ qua** các case `Auto: Manual-Only`, `Auto: Blocked (...)` *(kể cả `known-issue: OBS-xx`, `dom-only`, `Won't Fix` — tuyệt đối không tự bịa assertion hoặc khóa bug/dead code vào bộ hồi quy tự động)* và `Auto: Deprecated`. Liệt kê danh sách case đã bỏ qua trong báo cáo cuối.
  - Nếu file `.spec.ts` hiện có vẫn còn chứa test mang `Test Case ID` đã bị đánh dấu `Auto: Deprecated` trong file Test Case mới ➔ **báo rõ cho user** để quyết định gỡ hoặc skip thay vì âm thầm giữ lại.
- **Phân vùng file `.spec.ts` đích (Ưu tiên Desktop):**
  - Đặt file spec đúng thư mục Role khai báo trong `.agent/rules/project_profile.md §2` (không lặp tên role trong tên file, **TUYỆT ĐỐI KHÔNG tạo thư mục `src/tests/e2e/`**).
  - *(Với bộ `*-e2e-testcases.md` hoặc kịch bản liên kết nhiều màn hình, đặt `.spec.ts` trong đúng thư mục Role thực hiện luồng đó và kết hợp nhiều Page Object fixtures từ `base.fixture.ts`, vẫn giữ nguyên chuẩn `1 URL Route = 1 Page Object`).*
  - *(Chỉ tạo spec mobile khi người dùng yêu cầu riêng Mobile và dự án có cấu hình mobile project/fixture tương ứng).*

## 2. Kiểm tra Feature Catalog, Code Hiện Có & Blast Radius Audit
- **Kiểm tra Feature Catalog (`.agent/rules/features/`):**
  - Nếu dự án có file catalog tương ứng, đọc để nắm quy tắc đặc thù của feature.
  - **Nếu CHƯA có:** Lấy file Spec (`docs/specs/*.md`) và DOM thực tế trên trình duyệt làm chuẩn duy nhất; sau khi hoàn tất có thể đề xuất tạo catalog mới từ `.agent/rules/features/_TEMPLATE.md`.
- **Quét mã nguồn hiện có để tái sử dụng & bảo toàn tương thích:**
  - Kiểm tra các `Page Object` đã tồn tại trong `src/pages/`, các fixtures trong `src/fixtures/base.fixture.ts`, và các utilities trong `src/utils/` (đối chiếu `.agent/rules/utilities_guide.md` nếu có).
  - Tuân thủ **Blast Radius (`.agent/rules/project_profile.md §5`, `.agent/skills/code-review-guardian/SKILL.md` & `.agent/rules/playwright_coding_standards.md`)**:
    - Hạn chế tối đa sửa file **Tier 1** (`base.fixture.ts`, `base.page.ts`, `playwright.config.ts`). Chỉ bổ sung fixture Page mới nếu tạo Page Object mới.
    - Với file **Tier 2** (Page/Helper dùng chung), tìm toàn bộ callers trước khi sửa; chỉ mở rộng bằng method mới hoặc optional parameter (Open-Closed Principle), tuyệt đối không phá vỡ signature cũ.
- **Đối chiếu file `.spec.ts` đích (nếu đã tồn tại):**
  - Kiểm tra xem file `.spec.ts` hiện có dùng bộ `TC-...` cũ hay đang gộp nhiều URL Route vào 1 file không.
  - **Tuyệt đối không append mù quáng** nếu mã `TC-...` bị trùng/lệch nghĩa với file Test Case mới; thay vào đó, đối chiếu và cập nhật/chuẩn hóa lại file spec theo bộ Test Case mới (hoặc tách route khác sang đúng spec riêng theo chuẩn `1 Route = 1 Page/Spec`).
  - **Không sao chép anti-pattern từ file cũ trong repo** (như gắn `@smoke`/`@role` trong `describe`/title, `allure.tag('ui')`, hoặc assertion lỏng `expect(a || b).toBeTruthy()`). Luôn lấy `automation_rules.md` và `project_profile.md` làm chuẩn duy nhất.

## 3. Xác minh DOM thực tế trước khi code (Zero Guessing)
- Đối chiếu các selector gợi ý và ghi chú testability trong Spec với Page Object hiện có:
  - **Spec `v2.4`:** Đọc trực tiếp file **Technical & DOM Companion (`_dom/<slug>-dom.md`)** (trỏ từ dòng `DOM Companion` ở `§0`) gồm trọn bộ 4 mục: **Mục 1 (`SCOPE-xx`)** chống Strict Mode Violation, **Mục 2** (DOM Hooks 5 cột chi tiết tới từng sub-control atomic, Read-Only Assertion Hooks `§4.2`, `ST`/`MSG`), **Mục 3 (`API / Network & Mutation Repeatability`)** để thiết lập `try ... finally` (`Reversible`) hay tạo `auto_...` (`Self-Seeded`), và **Mục 4 (`Automation Testability, DOM Hygiene & Dev Bug Notes`)** để cấu hình `httpCredentials`, `enableAdBlocker`, `mode: 'serial'`, lọc third-party console noise và né cross-browser traps.
  - **Spec `v2.3`:** Đọc trực tiếp file **DOM Companion (`_dom/<slug>-dom.md`)** (trỏ từ dòng `DOM Companion` ở `§0`): ưu tiên đọc **Mục 1 (`SCOPE-xx` / `LIST-ITEM` & Modal containers)** để dựng phương thức scoped (`getItemCard(id)`) chống Playwright Strict Mode Violation, đọc **Mục 2** (5 cột Automation-Ready phủ 100% atomic `FLD` + Read-Only Assertion Hooks `§4.2` + `ST`/`MSG` containers), và đọc **`Testability, Blockers & Mutation Repeatability`** ở `§2`/`§A` để thiết lập sẵn `enableAdBlocker`, mock API, `mode: 'serial'`, `frameLocator`, `try ... finally` (`Reversible`) hoặc tạo mới `auto_...` (`Self-Seeded`). Với màn lớn tách **Hub + Feature Slice**, tổ chức code theo mô hình **Page Object chính + Component Object(s)** tương ứng.
  - **Spec `v2.2`:** Đọc trực tiếp **Phụ lục `B.1` (5 cột)** và **`Testability & Blockers` (`§2`)**.
  - **Spec `v2.1`:** Đọc từ **Phụ lục `B.1` (`DOM Hooks` — Discovery Snapshot)** ánh xạ theo `FLD-xx`.
  - **Spec `v2` / Spec cũ:** Đọc từ cột `DOM Hook` ở Mục `4` / Phụ lục `B` hoặc Mục `3` & `5`.
  - *(Lưu ý vòng đời: DOM Companion `_dom/<slug>-dom.md` và `§B.1` chỉ là Discovery Snapshot cho lần dựng POM đầu tiên; sau khi POM đã vận hành, **code Page Object là SSOT của selector**, không cần cập nhật ngược vào Spec.)*
- Nếu thiếu selector hoặc cần kiểm chứng phần tử mới/trạng thái động, **bắt buộc dùng Playwright MCP** (`browser_navigate` ➔ `browser_resize(1920, 1080)` ➔ `browser_snapshot`) để xác minh locator trực tiếp trên DOM thực tế.
- **Thứ tự ưu tiên Locator:** `getByRole` > `getByLabel` > `getByPlaceholder` > `getByText` > `getByTestId` > `css`. Nghiêm cấm dynamic class hash hoặc positional XPath (`//div[3]/...`). Ghi nhận bảng **Locator Collection** (Page, Element, Action, Primary Locator, Verified).
- **An toàn thao tác & Cổng chặn:** Nếu gặp Login / HTTP Basic Auth / CAPTCHA, dừng lại thông báo user xử lý thủ công; không đọc/sửa/xóa `.auth/*.json` và không tạo/xóa dữ liệu thật trên Production.

## 4. Triển khai Page Object & Test Spec theo Chuẩn Dự Án
*(Tuân thủ toàn bộ Core Invariants trong `.agent/rules/automation_rules.md`, chuẩn TS/Cross-Role Parity/Cross-Browser trong `.agent/rules/playwright_coding_standards.md`, và thông số/tiện ích dự án trong `.agent/rules/project_profile.md` & `.agent/rules/utilities_guide.md`.)*

### 4.1 Tầng Page Object (`src/pages/...`)
- Chuẩn `1 URL Route = 1 Page Object Class`, 100% Tiếng Anh, kế thừa `BasePage`, chỉ chứa locators & UI actions/getters (tuyệt đối không đặt `expect()` nghiệp vụ hay `test.step()`).
- Áp dụng đầy đủ kỹ thuật tương thích đa trình duyệt (`.agent/rules/playwright_coding_standards.md §2`: upload file ẩn kèm `dispatchEvent('change')`, submit an toàn IME trên Firefox, không `.catch()` nuốt lỗi rồi `force: true` trên dropdown động).

### 4.2 Tầng Test Spec (`src/tests/.../*.spec.ts`)
- **Import & Tiêu đề:** Import `{ test, expect }` từ `base.fixture` *(trừ ngoại lệ khai báo trong `project_profile.md`)*; giữ đúng mã ID từ file Test Case (`TC-[MODULE]-[ROLE]-[001]: ...`), sạch `@tag` và không dùng `allure.tag('ui')` *(trừ khi `project_profile.md §3` quy định khác)*.
- **Cấu trúc `test.step` & Cross-Role Parity:** Viết `test.step()` rõ ràng, giữ nguyên UI text gốc; áp dụng quy tắc gom step (`project_profile.md §3`) và đồng bộ 7 yếu tố Cross-Role Parity (`playwright_coding_standards.md §1`).
- **Session & Parallel Isolation:** Guest dùng `storageState: { cookies: [], origins: [] }`; các Role đăng nhập kế thừa từ `playwright.config.ts` (cấm đụng `.auth/*.json`). Với suite thay đổi state tài khoản chung (CRUD/Profile Edit), dùng `test.describe.configure({ mode: 'serial' })` hoặc dữ liệu cô lập theo timestamp.
- **Nghiệp vụ dự án, Web-First & Cleanup:** Áp dụng đầy đủ `.agent/rules/project_profile.md §4` & `.agent/rules/utilities_guide.md`; đặt Web-First wait trước `.count()`; tên evidence `kebab-case` (bỏ `testInfo` thừa); nếu Test Case có ghi chú `Cleanup`, dọn dữ liệu test ở bước cuối hoặc `afterEach`.

## 5. Kiểm định Bắt buộc, Tự Sửa Lỗi (Rule E3) & Dọn dẹp
1. **Type Check:** Chạy `npx tsc --noEmit` tại thư mục app/site đích, bắt buộc **0 lỗi**.
2. **Chạy Test Thực Tế (Desktop — Headed khi debug):**
   - Chạy bộ `.spec.ts` vừa tạo/cập nhật trên các browser project tương ứng với Role (theo `project_profile.md §2`): `npx playwright test <test_file> --project=<project_name> --headed`.
   - **Rule E3 (Auto-Heal — CRITICAL):** Khi test FAIL, tự đọc error log ➔ phân tích nguyên nhân (Locator ➔ mở MCP snapshot sửa; Timing ➔ bổ sung Web-First wait; Cross-Browser trap ➔ áp dụng `.agent/rules/playwright_coding_standards.md §2`; Data conflict ➔ đổi data traceable) ➔ sửa code ➔ chạy lại (tối đa **3 vòng**, cấm hỏi user giữa chừng; chỉ dừng khi gặp business logic mâu thuẫn, cổng chặn Login/CAPTCHA/Basic Auth, hoặc hết 3 vòng vẫn fail).
   - Xác minh độ ổn định (`--repeat-each=2 --retries=0`) và chạy thêm regression các `.spec.ts` phụ thuộc nếu có sửa file **Tier 1 / Tier 2**.
3. **Quality Gate, Cleanup & Báo cáo:**
   - Rà soát nhanh theo Sign-off Checklist (11 tiêu chí cốt lõi + tiêu chí mở rộng trong `project_profile.md §6`) của `.agent/skills/code-review-guardian/SKILL.md`.
   - Xóa mọi file debug/tạm thời phát sinh (bao gồm trong `.playwright-mcp/` nếu có), xác nhận không xóa `playwright-report/`, `test-results/`, `logs/`, `artifacts/`.
   - Báo cáo rõ: danh sách file đã tạo/sửa, số TC đã automate (PASS/FAIL từng browser project) vs số TC bỏ qua (`Manual-Only` / `Blocked`), kết quả `npx tsc --noEmit`, bảng Locator Collection tham khảo và **`🧹 Cleanup Summary`**.

### Mối Quan Hệ Với Skills Khác
- Chưa có file Test Case, chỉ có URL / mô tả UI flow ➔ `/ui-flow-to-automation`
- Cần rà soát code sâu theo Sign-off Checklist trước khi commit / merge ➔ `/code-review-guardian`
