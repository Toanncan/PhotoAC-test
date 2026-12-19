---
trigger: model_decision
description: Hồ sơ cấu hình đặc thù cho dự án <TEN_DU_AN> (Cấu trúc repo, Role Matrix, Ngôn ngữ UI, Quy tắc nghiệp vụ, Blast Radius & Tiêu chí Review mở rộng). Đọc trước khi phân tích, viết Spec/Test Case, viết/sửa code hoặc Review trong dự án này.
---

# Project Profile — <TEN_DU_AN>

> **Hướng dẫn sử dụng khi áp dụng `.agent/` cho dự án mới:**
> 1. Sao chép file này sang `.agent/rules/project_profile.md` (ghi đè file cũ của dự án trước).
> 2. Điền thông tin thực tế của dự án mới vào các mục 1–8 bên dưới (xóa các dòng không áp dụng).
> 3. Sao chép `.agent/templates/utilities_guide.template.md` sang `.agent/rules/utilities_guide.md` (hoặc xóa nếu chưa có), sao chép `.agent/templates/features_readme.template.md` sang `.agent/rules/features/README.md`, xóa các file feature cũ và tạo Feature Catalogs mới từ `_TEMPLATE.md`.

## 1. Cấu Trúc Repository & Ứng Dụng
- **Loại repo:** `<Single-App (root) | Monorepo (app-a/, app-b/)>`
- **Ứng dụng / Sites:**
  - `<path-hoac-root>` ➔ **<Tên Ứng Dụng>** (`<domain.example.com>`)
- **Đường dẫn tài liệu:**
  - Functional Spec: `<docs/specs/*-spec.md>`
  - Test Cases: `<docs/testcases/*-testcases.md>`
- **Phạm vi kiểm thử:** `<Web Desktop E2E (1920x1080) | Bổ sung Mobile / API nếu có>`
- **Local Test Portal (nếu có):** `<Có tại dashboard/ | Không áp dụng>`
- **QA Chrome Extension (nếu có):** `<Có tại <app>-qa-extension/ | Không áp dụng>`

## 2. Phân Vùng Thư Mục Test & Session Theo Role
| Vai trò / Module | Thư mục test bắt buộc | Playwright Projects | Session / StorageState |
|---|---|---|---|
| **Guest** | `src/tests/guest/` *(hoặc phân vùng riêng)* | `chromium-guest`, `firefox-guest` | `test.use({ storageState: { cookies: [], origins: [] } })` |
| **Standard User** | `src/tests/user/` | `chromium-user`, `firefox-user` | Project config tự inject (`.auth/user*.json`) |
| **Admin** | `src/tests/admin/` | `chromium-admin`, `firefox-admin` | Project config tự inject (`.auth/admin*.json`) |
| **Auth** | `src/tests/auth/` | `chromium-auth` | Tùy kịch bản |

## 3. Ngôn Ngữ UI & Chuẩn Dữ Liệu Dự Án
- **Ngôn ngữ giao diện (UI gốc):** `<Tiếng Anh / Tiếng Việt / Tiếng Nhật / Đa ngôn ngữ>` — luôn giữ nguyên văn bản UI gốc trong Spec, Test Case và `test.step()`.
- **Ngôn ngữ tài liệu Spec / Test Case (nếu ghi đè):** `<Mặc định Tiếng Việt | VD: Tiếng Anh / Tiếng Nhật theo yêu cầu khách hàng>`
- **Ghi đè quy ước code test (nếu có):** `<Giữ mặc định Tiếng Việt & sạch @tag | VD: Tiêu đề & test.step() bằng Tiếng Anh; cho phép @smoke/@regression cho CI>`
- **Lưu ý ngôn ngữ / IME đặc thù (nếu có):** `<Không có | VD: xử lý RTL, dấu tiếng Việt, CJK IME...>`
- **Bộ dữ liệu chuẩn (Cross-Role Parity Baseline):** `<VD: "laptop", "shoes", "order-001"...>`
- **Quy tắc gom `test.step` đặc thù (nếu có):** `<VD: gom hành động search + chờ kết quả vào 1 step>`

## 4. Quy Tắc Nghiệp Vụ Đặc Thù & An Toàn Dữ Liệu
- **Chặn quảng cáo / Popups (nếu có):** `<Không áp dụng | VD: gọi helper tắt banner/cookie trong beforeEach>`
- **Cô lập dữ liệu test:** `<VD: chỉ thao tác trên tài khoản/sản phẩm test đánh dấu auto_*>`
- **Tích hợp Email / PDF / Payment (nếu có):** `<Liệt kê helper bắt buộc dùng và cách cleanup>`
- **An toàn môi trường Production:** Tuyệt đối không thanh toán thật, không xóa/sửa dữ liệu thật trên Production.

## 5. Blast Radius Matrix Thực Tế Của Dự Án
- **Tier 1 (CRITICAL):** `playwright.config.ts`, `src/fixtures/{base,auth}.fixture.ts`, `src/pages/common/base.page.ts`, `src/utils/{env.config,global-setup}.ts`, `tsconfig.json`, `package.json`, `.github/workflows/*.yml`.
- **Tier 2 (HIGH):** `src/pages/common/**`, `src/utils/**`.
- **Tier 3 (LOCAL):** `src/pages/<domain>/**`, `src/tests/**`.

## 6. Tiêu Chí Review Mở Rộng (Cho `/code-review-guardian`)
*(Để trống hoặc ghi `N/A` nếu dự án chỉ cần 11 tiêu chí cốt lõi)*
- **12. Evidence Naming:** Dùng helper chụp bằng chứng chuẩn kebab-case (nếu có).
- **13. `<Tiêu chí đặc thù 1>`:** `<Mô tả kiểm chứng>`
- **14. `<Tiêu chí đặc thù 2>`:** `<Mô tả kiểm chứng>`

## 7. Tài Liệu Tham Chiếu On-Demand Của Dự Án
- Ma trận tiện ích dùng chung: `.agent/rules/utilities_guide.md` *(nếu dự án có)*
- Feature Catalogs: `.agent/rules/features/README.md` *(nếu dự án có)*

## 8. Staging Allowlist, Account & Data Policy (dùng cho `/url-to-spec`)
- **Môi trường:** Chỉ **Staging**. Host của URL khảo sát phải khớp host Staging cấu hình tại `.env` của ứng dụng/site đích; không khớp hoặc là Production ➔ **dừng, báo user**. Không ghi credential vào Spec/chat.
- **Account:** Do user cung cấp (lấy từ `.env` để đăng nhập qua UI hoặc user tự login headed). Cấm đọc/sửa `.auth/*.json`.
- **An toàn thao tác ghi / thanh toán / xóa:** Thanh toán trên Staging **bắt buộc hỏi xác nhận user từng lần trước khi submit**; thao tác xóa hàng loạt (bulk delete) luôn dừng hỏi user; không bao giờ thanh toán hay thay đổi dữ liệu thật trên Production.
- **Spec:** Lưu tại `<docs-dir>/specs/` (tạo nếu chưa có); review nội bộ team QA (`Draft` ➔ `Reviewed` ➔ `Approved-Baseline`), điểm chưa chắc ghi `§8` và confirm với Dev; không lưu ảnh chụp UI vào repo.
- **Thông tin pháp nhân công khai được phép giữ nguyên (nếu có):** `<VD: tên công ty, SĐT/email hỗ trợ công khai — mọi PII tài khoản user test vẫn cấm tuyệt đối>`.

### 8.1 Đối tượng / Dữ liệu mẫu được phép thao tác (SSOT)
| Site / Module | Đối tượng mẫu (Owner / Category) | Bản ghi / Item mẫu |
|---|---|---|
| `<Tên App/Site>` | `<VD: Profile test / Merchant test>` | `<VD: /items/1001 — CHƯA CUNG CẤP thì agent dừng hỏi user>` |

### 8.2 Account cô lập & dữ liệu đặc biệt (dòng "CHƯA CUNG CẤP" = agent dừng và ghi `AS-xx`)
| Mục | Giá trị |
|---|---|
| Account cho luồng đổi trạng thái (đăng ký/nâng cấp/hủy gói) | `<VD: Tạo mới qua API email tạm + dọn sau phiên | Hoặc dùng account staging cô lập do user cấp>` |
| Dữ liệu được phép sửa / xóa trên Staging | `<VD: Bản ghi có tiền tố qa_... tự tạo hoặc data trên tài khoản test cô lập>` |

### 8.3 Bộ file upload chuẩn (nếu có tính năng Upload)
- Thư mục: `<path/test-data/upload/>`
- Bộ tối thiểu: file hợp lệ, file sai định dạng, file vượt dung lượng tối đa (tạo tên `qa_...` sau khi đọc ngưỡng từ màn upload).

### 8.4 Quy ước mã Site & Module (tên file / Doc ID)
- `{SITE}`: `<VD: APP>` (tên file dùng `<app-slug>`).
- `{MODULE}`: `<VD: AUTH, SEARCH, DETAIL, CHECKOUT, ADMIN, USER, COMMON>`.
- Phạm vi khảo sát spec: `<VD: Chỉ Chrome Desktop (1920x1080)>`.

### 8.5 Đặc thù khảo sát theo Domain (Site Adapter cho `/url-to-spec`)
- **Màn Download / Tài nguyên (`§B`, `DL-xx`):** `<Các biến thể tải, hạn mức theo Role, lịch sử tải nếu áp dụng>`
- **Màn Quản lý CRUD (`§4.1`, `§5`, `_dom/` Mục 3):** `<Quy tắc tạo/sửa/xóa đặc thù nếu áp dụng>`
- **Màn Thanh toán / Hóa đơn (`§1.1`, `§5`, `§C`):** `<Sub-state gói, khuyến mãi, công thức thuế §C.2, PDF/Email §C.1 nếu áp dụng>`
