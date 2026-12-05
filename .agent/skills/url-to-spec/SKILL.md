---
name: url-to-spec
description: Truy cập một URL cụ thể bằng Browser Subagent hoặc Playwright MCP, phân tích giao diện thực tế, tương tác kiểm tra các trạng thái UI/validation và xuất file tài liệu đặc tả chức năng (Functional Specification) chuẩn Markdown cho Dev và QA. Sử dụng khi người dùng gửi URL và yêu cầu viết spec, phân tích màn hình chức năng hoặc reverse-engineer giao diện web.
---

# MỤC TIÊU
Phân tích chính xác chức năng tại URL được cung cấp trên trình duyệt thực tế và xuất ra file tài liệu đặc tả chức năng (Functional Spec) định dạng Markdown hoàn chỉnh, bám sát thực tế hệ thống, phục vụ trực tiếp cho việc phát triển, viết Test Case và QA Automation.

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 0. Kiểm tra Feature Catalog trước khi khảo sát
- Kiểm tra xem trong `.agent/rules/features/` đã có file catalog của tính năng tương ứng chưa (VD: `search.md`, `download.md`, `creator.md`, `auth.md`).
  - **Nếu ĐÃ CÓ:** Đọc nhanh để nắm bối cảnh khác biệt giữa `Photo-AC` vs `Illust-AC`, Behavior Matrix theo Role và các màn hình liên kết (VD: màn hình tạo dữ liệu liên kết với màn hình danh sách để kiểm tra/dọn dẹp). Nếu thực tế trên trình duyệt khác với catalog cũ (như tính năng tạm khóa), ghi chú rõ trong Spec.
  - **Nếu CHƯA CÓ (tính năng mới hoàn toàn):** Không dừng lại và không suy diễn; coi **giao diện thực tế trên trình duyệt tại URL đang khảo sát là nguồn sự thật duy nhất (Single Source of Truth)**. Sau khi xuất file Spec xong, có thể đề xuất người dùng tạo file `.agent/rules/features/<ten-feature>.md` từ `_TEMPLATE.md` (chỉ điền phần đã kiểm chứng thực tế, để `"Cần verify"` cho site/role chưa khảo sát).

## 1. Truy cập & Khảo sát trực quan
- **Chọn công cụ trình duyệt phù hợp:**
  - Ưu tiên **Playwright MCP** khi cần kiểm tra sâu DOM snapshot, thuộc tính HTML, Network và Console ngay trong luồng chính. Khi dùng Playwright MCP, **bắt buộc** gọi `browser_resize(width=1920, height=1080)` ngay sau khi mở trang để khảo sát ở viewport Desktop chuẩn.
  - Dùng **Browser Subagent** khi cần người dùng đăng nhập thủ công trực quan trên trình duyệt hoặc thao tác đa bước phức tạp; trong prompt giao việc cho subagent, **bắt buộc** yêu cầu trả về đầy đủ: URL sau redirect, toàn bộ text UI gốc, danh sách options của dropdown, thông báo validation và lỗi Console/Network (vì subagent không tự xuất file).
  - Với các trang **SPA / tải dữ liệu bất đồng bộ**, chờ UI render xong hoàn toàn (hết spinner/skeleton ban đầu) trước khi chụp snapshot và phân tích.
  - Kiểm tra thêm giao diện Mobile (viewport `390x844`) nếu trang có giao diện responsive hoặc người dùng yêu cầu.
- **Xác định ngữ cảnh khảo sát:** Ghi nhận rõ **Site** (ví dụ: `Photo-AC`, `Illust-AC`, hoặc tên ứng dụng web) và **User Role / Trạng thái đăng nhập** đang sử dụng (`Guest`, `Free User`, `Premium User`, `Creator`, `Admin`...).
- **Xử lý Auth & Cổng chặn:**
  - Nếu trang yêu cầu đăng nhập hoặc xuất hiện CAPTCHA / anti-bot gate, **dừng lại ngay** và thông báo cho người dùng đăng nhập/xử lý thủ công trên trình duyệt rồi mới tiếp tục.
  - Tuyệt đối không tự ý đọc, sửa hoặc ghi đè các file trong `.auth/*.json` và không in thông tin nhạy cảm (credentials, token).
- **Xử lý Quảng cáo / Banner:** Đóng các banner cookie hoặc popup quảng cáo (như Google Vignette Ads) nếu che khuất màn hình; phân biệt rõ đâu là quảng cáo và đâu là modal/popover nghiệp vụ (như Limit modal, Upgrade popover).

## 2. Tương tác thăm dò (Non-destructive)
- **Giới hạn phạm vi (Scope Control):** Tập trung đặc tả chi tiết vào **vùng chức năng chính** của màn hình; không lặp lại chi tiết Header/Footer dùng chung trừ khi có thành phần thay đổi trực tiếp theo chức năng đó. Nếu màn hình có nhiều Tab hoặc Modal phức tạp, tách thành từng tiểu mục/bảng riêng biệt.
- **Khảo sát đa dạng loại màn hình:**
  - *Màn hình Form / Upload / CRUD:* Ghi nhận Input, Select/Dropdown, Checkbox/Radio, Textarea, File Upload, nút CTA, modal xác nhận nhiều bước.
  - *Màn hình Danh sách / Table / Grid / Dashboard:* Ghi nhận đầy đủ các cột hiển thị (tên cột gốc, kiểu dữ liệu, có hỗ trợ Sort không), bộ lọc (Filter), tìm kiếm, phân trang (Pagination / Infinite Scroll), và trạng thái không có dữ liệu (`Empty state`).
  - *Màn hình Chi tiết / Tải xuống / Thanh toán:* Ghi nhận thông tin hiển thị, bộ đếm ngược (Countdown), hành vi tải/export file (PDF, CSV, ảnh...), chuyển bước (Wizard).
- **Kiểm tra ràng buộc ẩn trên DOM & Semantic Hooks:**
  - Kiểm tra các HTML attributes ảnh hưởng đến nghiệp vụ như `maxlength`, `minlength`, `min`, `max`, `pattern`, `accept` (file upload), `required`, `disabled`, `readonly`, `target="_blank"`.
  - Ghi nhận kèm **selector gợi ý** (`#id`, `name`, `role`, `data-testid`) ngay cạnh tên trường trong bảng Mục 3 để phục vụ bước QA Automation kế thừa nhanh (nhưng giữ nguyên văn bản UI gốc tiếng Nhật/đa ngôn ngữ).
- **Ghi nhận màn hình liên kết (Post-condition / Cleanup Route):** Nếu luồng chính tạo/sửa/xóa dữ liệu cần xác minh hoặc dọn dẹp tại một màn hình khác (VD: `/creator/upload.php` ➔ `/creator/upload_lst.php`), ghi chú rõ URL liên kết để phục vụ E2E Test Case và Automation.
- **Kiểm tra phân tầng Validation & State:**
  - Thử Submit khi form trống hoàn toàn, khi thiếu từng nhóm trường (ví dụ: đủ text nhưng thiếu file đính kèm), hoặc nhập sai định dạng/quá giới hạn để phát hiện đủ các lớp validation (inline, toast, error modal, confirmation modal).
  - Mở các dropdown/menu để lấy đầy đủ danh sách options và giá trị mặc định.
  - Kiểm tra trạng thái `disabled`, `readonly`, `hover` tooltip, hoặc các thông báo chặn theo phân quyền (Feature Gate).
- **Cảnh báo an toàn:**
  - Tuyệt đối **KHÔNG** thực hiện các hành động xóa dữ liệu thật (Delete), thanh toán thật, hoặc gửi form tạo dữ liệu rác lên môi trường **Production**.
  - Chỉ thực hiện test Submit hoàn chỉnh (tạo dữ liệu test / upload file thử) trên môi trường **Test/Staging** khi được người dùng cho phép để ghi nhận đầy đủ modal xác nhận và Success State.

## 3. Ghi nhận kỹ thuật
- Kiểm tra **Network** và **Console** trong quá trình tương tác để ghi nhận **các API endpoint chính của hệ thống phục vụ trực tiếp cho chức năng** (URL, Method, Status) và lỗi liên quan trực tiếp đến luồng nghiệp vụ. **KHÔNG** liệt kê các request hoặc lỗi từ third-party tracking/analytics/quảng cáo/widget ngoài (như Google Analytics, GTM, Clarity, YouTube, Karte...).
- Ghi nhận **URL Route** và các **Query Parameters** thay đổi khi thao tác Filter / Sort / Pagination.

## 4. Xuất file Spec Markdown & Dọn dẹp
- **Đường dẫn lưu file:**
  - `<site>/docs/specs/<ten-chuc-nang>-spec.md` (VD: `illust-ac/docs/specs/illust-ac-creator-upload-spec.md`, `photo-ac/docs/specs/photo-ac-search-spec.md`), hoặc
  - `docs/specs/<ten-chuc-nang>-spec.md` nếu dự án không chia thư mục theo site, hoặc theo đường dẫn cụ thể do người dùng chỉ định.
- **Chống ghi đè khi khảo sát đa vai trò:** Nếu file spec đích đã tồn tại (do đã khảo sát một Role khác trước đó), **bắt buộc đọc file hiện có trước** để cập nhật/bổ sung phần khác biệt theo Role (hoặc bảng **Behavior Matrix theo Role**) thay vì ghi đè làm mất dữ liệu cũ.
- **Dọn dẹp file tạm:** Mọi file trung gian phục vụ khảo sát (screenshot tạm, DOM dump) lưu vào `/tmp/`. Riêng file ảnh/tài liệu tạo tạm để test `browser_file_upload` của Playwright MCP (do MCP giới hạn root workspace) có thể đặt tạm trong `.playwright-mcp/` và **bắt buộc xóa ngay sau khi hoàn tất**, tuyệt đối không để sót file rác ở thư mục gốc dự án.
- Trong câu trả lời cho người dùng, gắn link trỏ tới file đã tạo và tóm tắt ngắn gọn các điểm nổi bật hoặc các mục `[Assumption / Cần xác nhận với PO/Dev]`.

---

# NGUYÊN TẮC VIẾT SPEC
- **Chỉ ghi sự thật quan sát được:** Không tự suy diễn logic backend hay hành vi của các User Role khác chưa trực tiếp kiểm tra. Mọi điểm suy luận hoặc cần làm rõ phải đánh dấu rõ `[Assumption / Cần xác nhận với PO/Dev]`.
- **Ngôn ngữ & Thuật ngữ:**
  - Viết bằng **Tiếng Việt** rõ ràng, giữ nguyên thuật ngữ kỹ thuật tiếng Anh (`Validation`, `Edge case`, `Empty state`, `CTA`, `Tooltip`, `Payload`, `Feature Gate`).
  - **Giữ nguyên văn bản UI gốc (ví dụ Tiếng Nhật):** Tên nút, label, placeholder, heading, thông báo lỗi trên màn hình phải ghi nguyên văn ký tự gốc (có thể kèm dịch nghĩa tiếng Việt trong ngoặc) để đảm bảo độ chính xác khi viết test case và locator (tránh nhầm lẫn ký tự như Kanji `口` vs Katakana `ロ`, khoảng trắng full-width `\u3000`).

---

# CẤU TRÚC FILE SPEC ĐẦU RA (MARKDOWN)

```markdown
# Đặc tả chức năng: <Tên chức năng / Màn hình>

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `<URL đầy đủ>`
- **URL Route & Query Params:** `<VD: /search?k=...&srt=...>`
- **Site & Role khảo sát:** `<VD: Photo-AC — Guest (Chưa đăng nhập)>`
- **Mục đích chức năng:** Mô tả ngắn gọn màn hình/tính năng này giải quyết bài toán gì.
- **Đối tượng sử dụng (User Role):** Các vai trò được phép truy cập và ghi chú nếu có sự khác biệt hành vi giữa các role.

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
- **Happy Path:** Từng bước thao tác chuẩn từ lúc mở trang đến khi hoàn tất.
- **Các trạng thái giao diện:**
  - *Initial / Empty State:* Hiển thị mặc định ban đầu khi mới vào trang hoặc khi không có dữ liệu.
  - *Loading State:* Hiệu ứng tải dữ liệu (spinner, skeleton...).
  - *Validation / Error State:* Các thông báo lỗi cụ thể khi nhập sai/thiếu hoặc lỗi hệ thống.
  - *Success State:* Phản hồi sau khi thao tác thành công (Toast, Redirect, Modal, cập nhật danh sách...).
  - *Feature Gate / Permission State (nếu có):* Popover/Modal chặn hoặc yêu cầu đăng nhập/nâng cấp theo Role.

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
- **API / Endpoint chính của hệ thống:** `<Method> <Endpoint> — Mục đích` (nếu có; bỏ qua third-party tracking/analytics).
- **Console / Network bất thường:** Ghi nhận lỗi JS/HTTP ảnh hưởng trực tiếp đến chức năng (nếu sạch ghi `Không ghi nhận lỗi nghiệp vụ`).
- **Lưu ý giao diện & Tương tác đặc biệt (nếu có):** Ghi nhận về modal xác nhận nhiều bước, iframe, popup quảng cáo, đếm ngược, phím tắt/IME hoặc element động.

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
Liệt kê các kịch bản cốt lõi theo chuẩn **Given - When - Then** (bao gồm Happy Path, Validation/Error Case, và Edge Case / Phân quyền):
- **AC-01 (<Tên kịch bản>):**
  - **Given:** ...
  - **When:** ...
  - **Then:** ...
```
