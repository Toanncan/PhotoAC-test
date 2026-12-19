---
trigger: model_decision
description: Hồ sơ cấu hình đặc thù dự án Monorepo Photo-AC & Illust-AC (Sites, Phân vùng Role, CJK Tiếng Nhật, Quy tắc nghiệp vụ, Blast Radius thực tế & Tiêu chí Review 12-17). Đọc trước khi phân tích, viết Spec/Test Case, viết/sửa code hoặc Review trong dự án này.
---

# Project Profile — Monorepo Photo-AC & Illust-AC

File này là **Project Adapter duy nhất** chứa thông số đặc thù của dự án hiện tại. Mọi chi tiết sâu theo tính năng và API utilities nằm ở `.agent/rules/features/README.md` và `.agent/rules/utilities_guide.md` (không lặp lại tại đây).

## 1. Cấu Trúc Repository & Sites
- **Monorepo 2 site + Local Test Portal + QA Chrome Extension:**
  - `photo-ac/` ➔ **Photo-AC** (`photo-ac.com`)
  - `illust-ac/` ➔ **Illust-AC** (`ac-illust.com`)
  - `dashboard/` ➔ **Local Test Portal** (8 projects mặc định trên UI: `{chromium,firefox}-{guest,free-user,premium,creator}`; alias `*-downloader` ➔ `*-premium`).
  - `ac-qa-extension/` ➔ **Premium Helper (Chrome Extension MV3 — Staging only):** Chỉ hoạt động trên `test-*.ac-illust.com` và `test-*.photo-ac.com`, chặn cứng Production.
- **Tài liệu:** Spec tại `<site>/docs/specs/*-spec.md`, Test Case tại `<site>/docs/testcases/*-testcases.md` *(không tạo thư mục con `e2e/`)*.
- **Ngoài phạm vi:** Các tiện ích CLI độc lập ngoài `photo-ac/`, `illust-ac/`, `dashboard/`, `ac-qa-extension/` và `.github/workflows/*.yml`.

## 2. Phân Vùng Thư Mục Test & Session Theo Role (Bắt Buộc)
Áp dụng cho cả `photo-ac/` và `illust-ac/` (**CẤM** đặt spec ở gốc `src/tests/downloader/` hoặc tạo `src/tests/e2e/`; chi tiết `.env`/setup xem `.agent/rules/features/auth.md`):

| Vai trò / Module | Thư mục test bắt buộc | Playwright Projects | Session / StorageState |
|---|---|---|---|
| **Guest** | `src/tests/downloader/guest/` | `chromium-guest`, `firefox-guest`, `webkit-guest` | `test.use({ storageState: { cookies: [], origins: [] } })` |
| **Free User** | `src/tests/downloader/free-user/` | `chromium-free-user`, `firefox-free-user` | Project config inject (`.auth/free-user*.json`) |
| **Premium User** | `src/tests/downloader/premium/` | `chromium-premium`, `firefox-premium` | Project config inject (`.auth/premium-user*.json`) |
| **Creator** | `src/tests/creator/` | `chromium-creator`, `firefox-creator` | Project config inject (`.auth/creator*.json`) |
| **Auth** | `src/tests/auth/` | *(Chưa có project riêng — chỉ định file/project phù hợp)* | Tùy kịch bản |
| **Mobile** | `src/tests/mobile/` | `mobile-chromium-guest` *(chỉ có ở `photo-ac/`, dùng `mobile.fixture.ts`)* | Guest isolation |

## 3. Ngôn Ngữ UI & Quy Ước Test Đặc Thù
- **UI gốc Tiếng Nhật:** Giữ nguyên văn bản gốc trong Spec, Test Case và `test.step()`. Phân biệt chính xác Kanji `口` vs Katakana `ロ` (`ログイン`), xử lý `\u3000` (full-width space) và submit form an toàn với IME trên Firefox.
- **Bộ từ khóa baseline (Cross-Role Parity):** `学生`, `猫`, `flower`, `sky`, `ビジネス`, `オフィス`.
- **Phân hóa theo Role (Search / Detail):** Tra cứu ma trận đầy đủ tại `.agent/rules/features/search.md` và `.agent/rules/features/download.md` (Popular Sort, Limit 4 lần/ngày, 210 ảnh/trang, Quickview vs Detail).
- **Gom bước Search:** Luôn gom `homePage.search()` và `searchResultPage.waitForResultDisplay()` vào **chung 1 `test.step`**.

## 4. Ranh Giới Nghiệp Vụ & Tiện Ích Bắt Buộc
*(Chi tiết API & code mẫu xem `.agent/rules/utilities_guide.md`)*
- **Ad-Blocker Safety:** Guest & Free User bắt buộc gọi `await enableAdBlocker(page);` trong `beforeEach`.
- **Cô lập Creator Download (Photo-AC & Illust-AC — CRITICAL):** Chỉ tương tác/tải tác phẩm của **`ACworks`** — Photo-AC: Profile `/profile/43626`, material `1651238`; Illust-AC: Profile `profile.php?id=acworks`, material `75962` *(dự phòng: `640040`)*; cấm tải tác phẩm creator khác.
- **Search Limit Mock (Guest/Free):** Mock `**/ajax/public/is_enable_search` (`search_zancnt: 4`) trong `beforeEach` ở test search/filter thường (trừ case test Limit Modal).
- **Email & PDF:** Luồng email chính dùng `MailTmHelper` (`photo-ac/src/utils/mail-tm.helper.ts`, bọc `try ... finally` `deleteAccount()` + `dispose()`; cần port sang `illust-ac/` nếu dùng cho Illust-AC). `EmailVerificationHelper` (Gmail API, `test.setTimeout(90_000)`) chỉ dùng phụ trợ. PDF `/user/receipts` dùng `PdfUtils`.
- **An toàn Production:** Tuyệt đối không thanh toán thật, không hủy gói, không tạo/xóa dữ liệu thật trên Production.

## 5. Blast Radius Matrix Thực Tế
- **Tier 1 (CRITICAL):** `photo-ac/playwright.config.ts`, `illust-ac/playwright.config.ts`, `src/fixtures/{base,auth}.fixture.ts`, `src/pages/common/base.page.ts`, `src/utils/{env.config,global-setup}.ts`, `package.json` & `tsconfig.json` *(root và `<site>/`)*, `.github/workflows/*.yml`, `dashboard/{server,reporter}.js`.
- **Tier 2 (HIGH):** `src/pages/common/{login,home,search-results,gmail}.page.ts`, `photo-ac/src/pages/common/register.page.ts`, `photo-ac/src/fixtures/mobile.fixture.ts`, `src/utils/{helpers,test-data,pdf.utils,email-verification.helper,gmail.utils}.ts`, `photo-ac/src/utils/mail-tm.helper.ts`.
- **Tier 3 (LOCAL):** `src/pages/{downloader,creator,mobile}/**`, `src/tests/**`.
- **Phân tầng riêng cho `ac-qa-extension/` *(review theo `/chrome-qa-extension` & `node --check`, KHÔNG áp quy trình `tsc`/regression Playwright của `/code-review-guardian`)*:**
  - Core (`Tier 1 Ext`): `ac-qa-extension/{manifest.json,background.js}`, `ac-qa-extension/shared/defaults.js`.
  - Shared (`Tier 2 Ext`): `ac-qa-extension/content/{runner,dom-helpers,hud}.js`, `ac-qa-extension/popup/popup.js`.
  - Local (`Tier 3 Ext`): `ac-qa-extension/content/adapters/**`, `ac-qa-extension/popup/{popup.html,popup.css}`.

## 6. Tiêu Chí Review Mở Rộng (Tiêu Chí 12–17 Cho `/code-review-guardian`)
- **12. Ad-Blocker Safety:** Guest & Free User gọi `await enableAdBlocker(page);` trong `beforeEach`.
- **13. Evidence Naming:** Dùng `captureEvidenceWithUrl(page, testInfo, 'kebab-case-name')`, không khoảng trắng.
- **14. MailTmHelper Lifecycle:** Khởi tạo instance và bọc `try ... finally` gọi `deleteAccount()` + `dispose()`.
- **15. PDF Validation (`/user/receipts`):** Dùng `PdfUtils.validatePdfStructure()` *(synchronous)* và `PdfUtils.verifyContent()`.
- **16. Gmail API Timeout *(nếu dùng phụ trợ)*:** Đặt `test.setTimeout(90_000)`.
- **17. CJK / IME Tiếng Nhật:** Chính xác `口` vs `ロ` (`ログイン`), xử lý `\u3000` và IME Firefox an toàn.

## 7. Tài Liệu Tham Chiếu On-Demand Của Dự Án
- Ma trận tiện ích dùng chung: `.agent/rules/utilities_guide.md`
- Feature Catalogs (Photo-AC & Illust-AC): `.agent/rules/features/README.md`

## 8. Staging Allowlist, Account & Data Policy (dùng cho `/url-to-spec`)
- **Môi trường:** Chỉ **Staging**. Staging có nhiều site; agent khảo sát URL thuộc site nào thì dùng host/`BASE_URL` của đúng site đó (`photo-ac/.env` hoặc `illust-ac/.env`). Host của URL phải trùng host Staging cấu hình ở `.env` của site; không trùng (hoặc là Production) ➔ **dừng, báo user**. Không ghi credential vào Spec/chat.
- **Account:** Do user cung cấp. Lấy credential từ `.env` của site để đăng nhập qua UI, **hoặc** user tự đăng nhập headed. Không đọc/sửa `.auth/*.json`.
- **Downloader (Guest/Free/Premium):** Mọi thao tác tải và tính năng liên quan chỉ trên tác phẩm **ACworks** theo bảng `§8.1`. Thanh toán (Extra License, nâng cấp Premium…) **được chạy hoàn tất trên Staging nhưng mỗi lần phải được user xác nhận trước khi submit** (nêu gói/số tiền/thẻ test); ghi hậu quả vào `§2`/`§C` và `_dom/` Mục 3. Không bao giờ thanh toán trên Production. Không đốt hạn mức tài khoản dùng chung.
- **Creator:** Upload/Edit/Delete chỉ trên account Creator dùng để login trên Staging do user cấp. **Được phép thao tác (Edit/Delete, kể cả nhánh xóa qua modal cho bài quá hạn) trên bất kỳ data nào có sẵn trong tài khoản Creator đó**, hoặc tự upload ảnh `qa_...` rồi Edit/Delete. Chỉ dừng hỏi xác nhận user trước khi thực hiện **xóa hàng loạt (bulk delete)**.
- **Spec:** Lưu tại `<site>/docs/specs/` (tạo `<site>/docs/specs/` nếu chưa có). **Không cần PO review** — review nội bộ team QA; điểm chưa chắc ghi `§8` và confirm với Dev. Không lưu ảnh chụp UI vào repo.
- **Thông tin pháp nhân công khai được phép giữ nguyên trong Spec (không cần che mờ):** Tên pháp nhân `ACワークス株式会社`, địa chỉ trụ sở, mã số thuế hóa đơn `T7010401164444`, SĐT công ty/placeholder công khai `06-6447-2020`, và email hỗ trợ công khai `info@acworks.co.jp` *(mọi email/SĐT/token/cookie của tài khoản user test vẫn cấm tuyệt đối)*.

### 8.1 Định danh ACworks theo site (SSOT — sửa tại đây, không lặp ở skill)
| Site | Creator ACworks | Material mẫu |
|---|---|---|
| Photo-AC | Profile `/profile/43626` | `/main/detail/1651238` (ID `1651238`) |
| Illust-AC | Profile `profile.php?id=acworks` (ID `acworks`) | `/main/detail.php?id=75962` (chính, user chỉ định); dự phòng `/main/detail.php?id=640040`; First Download (`ac-qa-extension`): `/main/detail.php?id=22663105` |

Site mới bổ sung mà dòng này ghi `CHƯA CUNG CẤP` ➔ agent **không được** thao tác Download/Bulk/Data AC/EX trên site đó; dừng và hỏi user.

### 8.2 Account & dữ liệu đặc biệt (dòng "CHƯA CUNG CẤP" = agent dừng và ghi `AS-xx`)
| Mục | Giá trị |
|---|---|
| Account cho luồng đổi trạng thái (đăng ký/nâng cấp/hủy/tạm nghỉ Premium, đổi gói) | **Tạo mới mỗi lần qua API mail.tm** (Photo-AC dùng `photo-ac/src/utils/mail-tm.helper.ts` bọc `try ... finally` `deleteAccount()` + `dispose()`; Illust-AC hiện chưa có file `mail-tm.helper.ts` riêng nên dùng chung helper của `photo-ac/` hoặc gọi trực tiếp REST API `https://api.mail.tm` và dọn tài khoản sau phiên). Không cần user cấp; chỉ chạy trên Staging; thanh toán vẫn cần user xác nhận từng lần |
| Hạn mức Free (8S+1M/L hay 10 lượt/ngày?) | Chưa xác minh; spec ghi `AS-xx`, sẽ scan và cập nhật ở lần tạo spec sau (số liệu trong `download.md` đang mâu thuẫn) |
| Dữ liệu Creator được phép thao tác / xóa (kể cả bài quá hạn xóa qua modal `#delReqModal`) | **Bất kỳ tác phẩm nào có sẵn trong tài khoản Creator dùng để login trên Staging** (hoặc bản ghi `qa_...` tự upload). Chỉ hỏi xác nhận nếu thực hiện **xóa hàng loạt** |

### 8.3 Bộ file upload chuẩn (Creator)
- Thư mục: `<site>/test-data/upload/` *(hiện mới có `sample-search.jpg` 640x464, dành cho search — không phải bộ upload chuẩn)*.
- Bộ tối thiểu: file hợp lệ (đạt kích thước/dung lượng tối thiểu), file sai đuôi/định dạng, file vượt dung lượng tối đa. **Ngưỡng cụ thể đọc từ màn upload của từng site** rồi mới tạo file; chưa có thư mục/file ➔ agent tạo (tên `qa_...`) sau khi đọc ngưỡng, không dùng ảnh tùy tiện.

### 8.4 Quy ước mã Site & Module (tên file/Doc ID)
- `{SITE}`: Photo-AC = `PAC`, Illust-AC = `IAC`. Tên file dùng `photo-ac` / `illust-ac`. *(Khi mở rộng sang các site khác như Silhouette-AC, Video-AC, Design-AC, Data-AC… ➔ chỉ cần bổ sung dòng mã `{SITE}`, host `.env` và dòng `§8.1`/`§8.5` tại đây mà không sửa lớp Core `url-to-spec`.)*
- `{MODULE}` chọn trong: `AUTH`, `SEARCH`, `DETAIL`, `DOWNLOAD`, `PREMIUM`, `CREATOR`, `USER`, `COMMON`. Cần module mới ➔ bổ sung vào danh sách này trước khi dùng.
- Phạm vi khảo sát spec: **chỉ Chrome Desktop (1920x1080)**; không cần ghi Firefox/WebKit/Mobile vào `Chưa khảo sát được`.

### 8.5 Đặc thù khảo sát theo Domain (Photo-AC & Illust-AC — Site Adapter cho `/url-to-spec`)
*(Tách khỏi lớp Core để đảm bảo tính portable khi mở rộng sang các site AC Works khác.)*
- **Màn Download / Detail (`§B`, `DL-xx`):** Khảo sát đủ 4 Role (`Guest` / `Free User` / `Premium User` / `Creator`) cho các hạng mục áp dụng của site:
  - Download theo size/định dạng (Photo-AC: `S/M/L JPEG`, `PSD`; Illust-AC: `JPEG`, `PNG`, `AI/EPS`), hiển thị hạn mức Free (`AS-xx` nếu chưa xác minh), **Bulk Download**, **Design AC** (`無料編集ツールで開く`), **Data AC** (nút chữ `A`), **Extra License** (`今すぐ購入`, Cart `ライセンスまとめて購入`), và đối chiếu lịch sử `/user/downloads` (hoặc `/user/downloads.php`).
- **Màn Creator (`§4.1`, `§5`, `_dom/` Mục 3):** Khảo sát đủ Upload (`accept`, ngưỡng kích thước/dung lượng/hệ màu RGB, AI/EPS magic header `%!PS-Adobe`/`%PDF`, tag 5–50, category ≤ 3 & loại trừ `その他 ※4`, khóa AI overlay nếu đang tạm ngưng), Danh sách (`/creator/list` hoặc `/creator/upload_lst.php`), Edit (chế độ `?mode=read&no=<id>` khi `審査中`), và Delete (xóa trực tiếp `?mode=del` vs modal `#delReqModal` cho bài quá hạn/`公開`).
- **Màn Search / Filter (`§1.3`, `§4.1`, `§4.2`):** Đối chiếu Feature Parity giữa Photo-AC và Illust-AC tại `.agent/rules/features/search.md` (AI Search, Model/Property Release, People/Age, PSD vs Vector/PNG, Search Limit 4 lần/ngày, Popular Sort, Display 70 vs 210, QuickView vs Detail, Group Sites modal).
- **Màn Premium / Receipts (`§1.1`, `§5`, `§C`):** Khảo sát đủ Sub-state tài khoản (`Free chưa từng mua` vs `Free đã hủy Premium`; `Premium Credit Card` vs `Premium Paid` vs `Premium 休会中` vs `No-Ads`), Time Sale 20% OFF, bảng giá/thuế 10% (`§C.2`), cấu trúc hóa đơn PDF `/user/receipts(.php)` & Email xác nhận (`§C.1`), và modal ngữ cảnh (`#alertModalGlobal` / `localStorage.hideModalGlobal`, `#prBirthdayModal`).
