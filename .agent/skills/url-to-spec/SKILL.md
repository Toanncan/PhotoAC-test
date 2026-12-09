---
name: url-to-spec
description: Truy cập một URL cụ thể bằng Browser Subagent hoặc Playwright MCP, phân tích giao diện thực tế trên Desktop, tương tác kiểm tra các trạng thái UI/validation và xuất file tài liệu đặc tả chức năng (Functional Specification) chuẩn Markdown cho Dev và QA. Sử dụng khi người dùng gửi URL và yêu cầu viết spec, phân tích màn hình chức năng hoặc reverse-engineer giao diện web.
---

# MỤC TIÊU
Phân tích chính xác chức năng tại URL được cung cấp trên trình duyệt thực tế (Desktop `1920x1080`) và xuất ra file tài liệu đặc tả chức năng (**Functional Specification**) định dạng Markdown hoàn chỉnh tại `<site>/docs/specs/`, bám sát thực tế hệ thống, phục vụ trực tiếp cho việc phát triển, viết Test Case (`/spec-to-testcase`) và QA Automation.

> **Phân biệt phạm vi với `/requirements_analyzer`:**
> - Dùng **`/url-to-spec`** khi đầu vào là **URL màn hình đang chạy** cần khảo sát trực tiếp trên trình duyệt để viết Functional Spec.
> - Dùng **`/requirements_analyzer`** khi đầu vào là **Jira ticket / file `.doc`/`.md` / mockup**.

## Input Cần Thu Thập
| # | Input | Bắt buộc | Ví dụ |
|---|---|---|---|
| 1 | **URL cần khảo sát** | Có | `https://www.ac-illust.com/creator/upload.php` |
| 2 | **Site & User Role** | Có | `Illust-AC` (`illust-ac/`) hoặc `Photo-AC` (`photo-ac/`); `Guest` / `Free User` / `Premium User` / `Creator` |
| 3 | **Môi trường** | Khuyến khích | `Staging` hay `Production` (để áp dụng ranh giới an toàn tương tác) |
| 4 | **Phạm vi khảo sát** | Tùy chọn | 1 màn hình (Screen Spec) hay luồng dài ≥ 3 màn hình (Flow Spec `*-e2e-spec.md`); mặc định Desktop `1920x1080` |

*(Nếu thiếu URL hoặc chưa rõ Role cần khảo sát, hỏi người dùng trước khi bắt đầu.)*

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 0. Kiểm tra Feature Catalog trước khi khảo sát
- Kiểm tra xem trong `.agent/rules/features/` đã có file catalog của tính năng tương ứng chưa (VD: `search.md`, `download.md`, `premium.md`, `creator.md`, `auth.md`).
  - **Nếu ĐÃ CÓ:** Đọc nhanh để nắm bối cảnh khác biệt giữa `Photo-AC` vs `Illust-AC`, Behavior Matrix theo Role và các màn hình liên kết (VD: màn hình tạo dữ liệu liên kết với màn hình danh sách để kiểm tra/dọn dẹp). Nếu thực tế trên trình duyệt khác với catalog cũ (như tính năng tạm khóa), ghi chú rõ trong Spec.
  - **Nếu CHƯA CÓ (tính năng mới hoàn toàn):** Không dừng lại và không suy diễn; coi **giao diện thực tế trên trình duyệt tại URL đang khảo sát là nguồn sự thật duy nhất (Single Source of Truth)**. Sau khi xuất file Spec xong, có thể đề xuất người dùng tạo file `.agent/rules/features/<ten-feature>.md` từ `_TEMPLATE.md` (chỉ điền phần đã kiểm chứng thực tế, để `"Cần verify"` cho site/role chưa khảo sát).

## 1. Truy cập & Khảo sát trực quan (Ưu tiên Desktop)
- **Chọn công cụ trình duyệt phù hợp:**
  - Ưu tiên **Playwright MCP** khi cần kiểm tra sâu DOM snapshot, thuộc tính HTML, Network và Console ngay trong luồng chính. Khi dùng Playwright MCP, **bắt buộc** gọi `browser_resize(width=1920, height=1080)` ngay sau khi mở trang để khảo sát ở viewport **Desktop** chuẩn.
  - Dùng **Browser Subagent** khi cần người dùng đăng nhập thủ công trực quan trên trình duyệt hoặc thao tác đa bước phức tạp; trong prompt giao việc cho subagent, **bắt buộc** yêu cầu trả về đầy đủ: URL sau redirect, toàn bộ text UI gốc, danh sách options của dropdown, thông báo validation và lỗi Console/Network (vì subagent không tự xuất file).
  - Với các trang **SPA / tải dữ liệu bất đồng bộ**, chờ UI render xong hoàn toàn (hết spinner/skeleton ban đầu) trước khi chụp snapshot và phân tích.
  - **Phạm vi viewport:** Mặc định chỉ khảo sát trên **Desktop (`1920x1080`)**; chỉ khảo sát thêm Mobile (`390x844`) khi người dùng yêu cầu rõ.
- **Xác định ngữ cảnh khảo sát:** Ghi nhận rõ **Site** (ví dụ: `Illust-AC`, `Photo-AC`, hoặc tên ứng dụng web) và **User Role / Trạng thái đăng nhập** đang sử dụng (`Guest`, `Free User`, `Premium User`, `Creator`, `Admin`...).
- **Xử lý Auth & Cổng chặn:**
  - Nếu trang yêu cầu đăng nhập, hiển thị hộp thoại HTTP Basic Auth hoặc xuất hiện CAPTCHA / anti-bot gate, **dừng lại ngay** và thông báo cho người dùng đăng nhập/xử lý thủ công trên trình duyệt rồi mới tiếp tục.
  - Tuyệt đối không tự ý đọc, sửa hoặc ghi đè các file trong `.auth/*.json` và không in thông tin nhạy cảm (credentials, token).
- **Xử lý Quảng cáo / Banner:** Đóng các banner cookie hoặc popup quảng cáo (như Google Vignette Ads) nếu che khuất màn hình; phân biệt rõ đâu là quảng cáo và đâu là modal/popover nghiệp vụ (như Limit modal, Upgrade popover).

## 2. Tương tác thăm dò (Non-destructive & Kiểm chứng tối đa)
- **Giới hạn phạm vi (Scope Control):** Tập trung đặc tả chi tiết vào **vùng chức năng chính** của màn hình; không lặp lại chi tiết Header/Footer dùng chung trừ khi có thành phần thay đổi trực tiếp theo chức năng đó. Nếu màn hình có nhiều Tab hoặc Modal phức tạp, tách thành từng tiểu mục/bảng riêng biệt.
- **Khảo sát đa dạng loại màn hình:**
  - *Màn hình Form / Upload / CRUD:* Ghi nhận Input, Select/Dropdown, Checkbox/Radio, Textarea, File Upload, nút CTA, modal xác nhận nhiều bước.
  - *Màn hình Danh sách / Table / Grid / Dashboard:* Ghi nhận đầy đủ các cột hiển thị (tên cột gốc, kiểu dữ liệu, có hỗ trợ Sort không), bộ lọc (Filter), tìm kiếm, phân trang (Pagination / Infinite Scroll), và trạng thái không có dữ liệu (`Empty state`).
  - *Màn hình Chi tiết / Tải xuống / Thanh toán:* Ghi nhận thông tin hiển thị, bộ đếm ngược (Countdown), hành vi tải/export file (PDF, CSV, ảnh...), chuyển bước (Wizard).
- **Kiểm tra ràng buộc ẩn trên DOM & Semantic Hooks:**
  - Kiểm tra các HTML attributes ảnh hưởng đến nghiệp vụ như `maxlength`, `minlength`, `min`, `max`, `pattern`, `accept` (file upload), `required`, `disabled`, `readonly`, `target="_blank"`.
  - Ghi nhận kèm **selector gợi ý** (`#id`, `name`, `role`, `data-testid`) ngay cạnh tên trường trong bảng Mục 3 để phục vụ bước QA Automation kế thừa nhanh (nhưng giữ nguyên văn bản UI gốc tiếng Nhật/đa ngôn ngữ).
- **Ghi nhận màn hình liên kết & Luồng đa màn hình (Cross-Screen Flow):**
  - **Mức 1 (2 màn hình liên kết trong cùng module, VD: `/creator/upload.php` ➔ `/creator/upload_lst.php`):** Không tạo thêm file Flow Spec thứ 3; ghi rõ URL màn hình liên kết và dữ liệu cần đối chiếu (Post-condition / Data Continuity / Cleanup Route) ngay trong Screen Spec của từng màn hình.
  - **Mức 2 (≥ 3 màn hình hoặc xuyên nhiều module):** Khi người dùng yêu cầu đặc tả luồng dài, có thể khảo sát nối tiếp qua các màn hình và xuất thêm 1 file Flow Spec rút gọn (chỉ gồm Sơ đồ chuyển màn hình, Ma trận đồng bộ dữ liệu, và E2E Acceptance Criteria — tuyệt đối không lặp lại bảng Field/Validation đã có ở Screen Spec).
- **Kiểm tra phân tầng Validation & State động (giảm thiểu Assumption):**
  - Thử Submit khi form trống hoàn toàn, khi thiếu từng nhóm trường (ví dụ: đủ text nhưng thiếu file đính kèm), hoặc nhập sai định dạng/quá giới hạn (với file/input an toàn trên client-side) để phát hiện đủ các lớp validation (inline, toast, error modal, confirmation modal).
  - Thử chọn các giá trị/file phụ trợ (VD: chọn file phụ để kiểm tra field ẩn như `#eps_version` có hiển thị động không) và mở các dropdown/menu để lấy đầy đủ danh sách options và giá trị mặc định.
  - Kiểm tra trạng thái `disabled`, `readonly`, `hover` tooltip, hoặc các thông báo chặn theo phân quyền (Feature Gate).
  - Chỉ gắn `[Assumption / Cần xác nhận với PO/Dev]` cho các hành vi thực sự không thể kiểm chứng trực tiếp trên giao diện (VD: validate phía server hoặc hành vi của role chưa đăng nhập).
- **An toàn thao tác trên trình duyệt:**
  - Tuyệt đối **KHÔNG** thực hiện các hành động xóa dữ liệu thật (Delete), thanh toán thật, hoặc gửi form tạo dữ liệu rác lên môi trường **Production**.
  - Chỉ thực hiện test Submit hoàn chỉnh (tạo dữ liệu test / upload file thử) trên môi trường **Test/Staging** khi được người dùng cho phép (và ưu tiên tác phẩm/tài khoản test chính chủ như `ACworks` nếu thao tác ở trang Detail/Download để tránh ảnh hưởng số liệu người dùng khác).

## 3. Ghi nhận kỹ thuật (Ngắn gọn, phục vụ UI/State)
- Kiểm tra **Network** và **Console** trong quá trình tương tác để ghi nhận ngắn gọn **các AJAX/POST endpoint chính trực tiếp phục vụ thao tác UI của màn hình** (VD: endpoint load modal, check quota, submit form) và lỗi JS/HTTP ảnh hưởng trực tiếp đến luồng nghiệp vụ. **KHÔNG** biến Spec thành tài liệu API Spec và **KHÔNG** liệt kê request/lỗi từ third-party tracking/analytics/quảng cáo (Google Analytics, GTM, Clarity, YouTube, Karte...).
- Ghi nhận **URL Route** và các **Query Parameters** thay đổi khi thao tác Filter / Sort / Pagination.

## 4. Xuất file Spec Markdown & Dọn dẹp
- **Đường dẫn lưu file:**
  - Screen Spec: `<site>/docs/specs/<ten-chuc-nang>-spec.md` (VD: `illust-ac/docs/specs/illust-ac-creator-upload-spec.md`).
  - Flow Spec (chỉ dùng cho Mức 2, ≥ 3 màn hình): `<site>/docs/specs/<ten-luong>-e2e-spec.md` ngay trong `docs/specs/` (không tạo thư mục `e2e/`).
- **Chống ghi đè khi khảo sát đa vai trò:** Nếu file spec đích đã tồn tại (do đã khảo sát một Role khác trước đó), **bắt buộc đọc file hiện có trước** để cập nhật/bổ sung phần khác biệt vào bảng **Behavior Matrix theo Role** thay vì ghi đè làm mất dữ liệu cũ.
- **Dọn dẹp file tạm:** Không để sót file trung gian ở thư mục gốc dự án; mọi file tạm (kể cả file test upload tạm trong `.playwright-mcp/`) **bắt buộc xóa ngay sau khi hoàn tất**.
- Trong câu trả lời cho người dùng, gắn link trỏ tới file đã tạo, tóm tắt ngắn gọn các điểm nổi bật & danh sách `[Assumption / Cần xác nhận với PO/Dev]`, đề xuất tạo Feature Catalog nếu là tính năng mới, và xuất **`🧹 Cleanup Summary`**.

### Mối Quan Hệ Với Skills Khác
- Sinh bộ Test Case chuẩn bảng 9 cột từ file Spec vừa tạo ➔ `/spec-to-testcase`
- Automate trực tiếp UI flow không qua bước viết Test Case ➔ `/ui-flow-to-automation`

---

# NGUYÊN TẮC VIẾT SPEC
- **Chỉ ghi nghiệp vụ & sự thật quan sát được:** Giữ Spec thuần về nghiệp vụ và hành vi UI cho Dev/QA; **không** chèn hướng dẫn viết code automation vào file Spec. Mọi điểm suy luận hoặc chưa kiểm chứng được phải đánh dấu rõ `[Assumption / Cần xác nhận với PO/Dev]`.
- **Ngôn ngữ & Thuật ngữ:**
  - Viết bằng **Tiếng Việt** rõ ràng, giữ nguyên thuật ngữ kỹ thuật tiếng Anh (`Validation`, `Edge case`, `Empty state`, `CTA`, `Tooltip`, `Feature Gate`).
  - **Giữ nguyên văn bản UI gốc (ví dụ Tiếng Nhật):** Tên nút, label, placeholder, heading, thông báo lỗi trên màn hình phải ghi nguyên văn ký tự gốc (có thể kèm dịch nghĩa tiếng Việt trong ngoặc) để đảm bảo độ chính xác khi viết test case và locator (tránh nhầm lẫn ký tự như Kanji `口` vs Katakana `ロ`, khoảng trắng full-width `\u3000`).

---

# CẤU TRÚC FILE SPEC ĐẦU RA (MARKDOWN)

```markdown
# Đặc tả chức năng: <Tên chức năng / Màn hình>

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `<URL đầy đủ>`
- **URL Route & Query Params:** `<VD: /search?k=...&srt=...>`
- **Site & Role khảo sát:** `<VD: Illust-AC — Creator>`
- **Mục đích chức năng:** Mô tả ngắn gọn màn hình/tính năng này giải quyết bài toán gì.
- **Đối tượng sử dụng (User Role):** Các vai trò được phép truy cập. *(Nếu chức năng phục vụ nhiều Role có hành vi khác nhau, bổ sung bảng **Behavior Matrix theo Role** bên dưới để làm chuẩn cho bước Test Case)*

| Hành vi / Thành phần | Guest | Free User | Premium User | Creator |
|---|---|---|---|---|
| ... | ... | ... | ... | ... |

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
- **Happy Path:** Từng bước thao tác chuẩn từ lúc mở trang đến khi hoàn tất.
- **Các trạng thái giao diện:**
  - *Initial / Empty State:* Hiển thị mặc định ban đầu khi mới vào trang hoặc khi không có dữ liệu.
  - *Loading State:* Hiệu ứng tải dữ liệu (spinner, skeleton...).
  - *Validation / Error State:* Các thông báo lỗi cụ thể khi nhập sai/thiếu hoặc lỗi hệ thống.
  - *Confirmation State (nếu có):* Modal xác nhận trước khi thực hiện hành động chính và hành vi khi Hủy.
  - *Success State:* Phản hồi sau khi thao tác thành công (Toast, Redirect, Modal, cập nhật danh sách...).
  - *Feature Gate / System Notice State (nếu có):* Popover/Modal chặn quyền hoặc thông báo khóa tính năng từ hệ thống.

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)
*(Tách thành từng bảng riêng nếu màn hình có nhiều Tab / Modal, hoặc bổ sung bảng cột dữ liệu nếu là màn hình Table / Danh sách)*
| STT | Tên trường / Label gốc trên UI | Loại (Input, Select, Button, Table Column...) | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | ... | ... | ... | ... | ... |

## 4. Quy tắc nghiệp vụ (Business Rules)
- Điều kiện ẩn/hiện (Conditional visibility) hoặc bật/tắt (Enable/Disable) của từng nút/trường.
- Quy tắc tính toán, sắp xếp (Sort), lọc (Filter), phân trang (Pagination), đếm ngược (Countdown) hoặc tải/export file (nếu có).
- Điều hướng (Navigation) khi bấm các nút CTA hoặc link (mở cùng tab hay tab mới `target="_blank"`).

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính phục vụ màn hình (nếu có):** `<Method> <Endpoint> — Mục đích` (bỏ qua third-party tracking/analytics).
- **Console / Network bất thường:** Ghi nhận lỗi JS/HTTP ảnh hưởng trực tiếp đến chức năng (nếu sạch ghi `Không ghi nhận lỗi nghiệp vụ`).
- **Lưu ý tương tác đặc biệt (nếu có):** Modal xác nhận nhiều bước, iframe, widget JS (Select2/Tag Editor), đếm ngược, hoặc xử lý IME.

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
Liệt kê các kịch bản cốt lõi theo chuẩn **Given - When - Then** (bao gồm Happy Path, Validation/Error Case, và Edge Case / Phân quyền):
- **AC-01 (<Tên kịch bản>):**
  - **Given:** ...
  - **When:** ...
  - **Then:** ...
```
