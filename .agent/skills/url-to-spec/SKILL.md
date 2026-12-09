---
name: url-to-spec
description: Khảo sát trực tiếp một URL trên trình duyệt Desktop (Playwright MCP / Browser Subagent), kiểm tra UI/validation và xuất Functional Specification chuẩn Markdown (docs/specs/) cho Dev và QA.
---

# MỤC TIÊU
Phân tích chính xác chức năng tại URL được cung cấp trên trình duyệt thực tế (Desktop `1920x1080`) và xuất ra file tài liệu đặc tả chức năng (**Functional Specification**) định dạng Markdown tại thư mục `docs/specs/` (theo cấu trúc khai báo trong `.agent/rules/project_profile.md §1`), bám sát thực tế hệ thống, phục vụ trực tiếp cho Dev, viết Test Case (`/spec-to-testcase`) và QA Automation.

> **Tiêu chuẩn chất lượng đầu ra:** Spec phải **đầy đủ thông tin** để Dev/Tester đọc xong hiểu và làm được ngay, đồng thời **không dư thừa** (mỗi dòng là sự thật quan sát được hoặc điểm cần xác nhận; không độn nội dung cho đủ khung).

> **Loại tài liệu:** Đây là **As-Is Spec** (khảo sát ngược từ UI thực tế), không phải requirement gốc từ PO.

> **Phân biệt phạm vi với `/requirements-analyzer`:**
> - Dùng **`/url-to-spec`** khi đầu vào là **URL màn hình đang chạy** cần khảo sát trực tiếp trên trình duyệt để viết Functional Spec.
> - Dùng **`/requirements-analyzer`** khi đầu vào là **Jira ticket / file `.doc`/`.md` / mockup**.

## Input Cần Thu Thập
| # | Input | Bắt buộc | Ví dụ |
|---|---|---|---|
| 1 | **URL cần khảo sát** | Có | `https://example.com/feature/page` |
| 2 | **Ứng dụng / Site & User Role** | Có | Đọc danh sách site & role từ `.agent/rules/project_profile.md §1–§2` (hoặc hỏi user nếu là dự án mới) |
| 3 | **Môi trường** | Khuyến khích | Mặc định hiện tại: `Staging`. Nếu là `Production` thì chỉ khảo sát đọc (xem ranh giới an toàn ở Mục 2) |
| 4 | **Phạm vi khảo sát** | Tùy chọn | 1 màn hình (Screen Spec) hay luồng dài ≥ 3 màn hình (Flow Spec `*-e2e-spec.md`); mặc định Desktop `1920x1080` |

*(Nếu thiếu URL hoặc chưa rõ Role cần khảo sát, hỏi người dùng trước khi bắt đầu.)*

---

# QUY TRÌNH THỰC HIỆN (BẮT BUỘC)

## 0. Đọc Project Profile, Feature Catalog & Spec hiện có trước khi khảo sát
- Đọc `.agent/rules/project_profile.md` (nếu có) để nắm: đường dẫn lưu `docs/specs/`, danh sách Role, lưu ý ngôn ngữ UI gốc và quy tắc an toàn nghiệp vụ của dự án.
- Kiểm tra xem trong `.agent/rules/features/` đã có file catalog của tính năng tương ứng chưa:
  - **Nếu ĐÃ CÓ:** Đọc nhanh để nắm bối cảnh (khác biệt giữa các site, Behavior Matrix theo Role, màn hình liên kết). Nếu thực tế trên trình duyệt khác catalog cũ (như tính năng tạm khóa), ghi chú rõ trong Spec.
  - **Nếu CHƯA CÓ:** Không dừng lại và không suy diễn; coi **giao diện thực tế tại URL là nguồn sự thật duy nhất (Single Source of Truth)**. Sau khi xuất Spec, có thể đề xuất tạo catalog mới từ `.agent/rules/features/_TEMPLATE.md` (chỉ điền phần đã kiểm chứng, để `"Cần verify"` cho phần chưa khảo sát).
- **Kiểm tra file Spec đích đã tồn tại chưa** để chọn chế độ (xem Mục 4 — *Chế độ Tạo mới / Cập nhật*).

## 1. Truy cập & Khảo sát trực quan (Ưu tiên Desktop)
- **Chọn công cụ trình duyệt phù hợp:**
  - Ưu tiên **Playwright MCP** khi cần kiểm tra sâu DOM snapshot, thuộc tính HTML, Network và Console. Khi dùng Playwright MCP, **bắt buộc** gọi `browser_resize(width=1920, height=1080)` ngay sau khi mở trang.
  - Dùng **Browser Subagent** khi cần người dùng đăng nhập thủ công trên trình duyệt hoặc thao tác đa bước phức tạp; trong prompt giao việc, **bắt buộc** yêu cầu trả về đầy đủ: URL sau redirect, toàn bộ text UI gốc, danh sách options của dropdown, thông báo validation, lỗi Console/Network (subagent không tự xuất file).
  - Với trang **SPA / tải dữ liệu bất đồng bộ**, chờ UI render xong (hết spinner/skeleton) trước khi chụp snapshot.
  - **Viewport:** Mặc định chỉ **Desktop (`1920x1080`)**; chỉ khảo sát thêm Mobile (`390x844`) khi người dùng yêu cầu rõ.
- **Xác định ngữ cảnh khảo sát:** Ghi nhận rõ **Ứng dụng / Site** và **User Role / Trạng thái đăng nhập** đang dùng.
- **Xử lý Auth & Cổng chặn:**
  - Nếu trang yêu cầu đăng nhập, hiển thị HTTP Basic Auth hoặc xuất hiện CAPTCHA / anti-bot gate, **dừng lại ngay** và thông báo người dùng đăng nhập/xử lý thủ công trên trình duyệt (headed) rồi mới tiếp tục; agent chỉ dùng session đó.
  - Tuyệt đối không đọc, sửa hoặc ghi đè `.auth/*.json` và không in thông tin nhạy cảm (credentials, token).
- **Xử lý Quảng cáo / Banner:** Đóng banner cookie/popup quảng cáo nếu che khuất; phân biệt rõ quảng cáo với modal/popover nghiệp vụ (Limit modal, Upgrade popover).

## 2. Tương tác thăm dò (Kiểm chứng tối đa, An toàn dữ liệu)
- **Giới hạn phạm vi (Scope Control):** Tập trung vào **vùng chức năng chính**; không lặp lại chi tiết Header/Footer dùng chung trừ khi có thành phần thay đổi theo chức năng. Nếu màn hình có nhiều Tab/Modal phức tạp, tách thành từng bảng riêng.
- **Khảo sát theo loại màn hình:**
  - *Form / Upload / CRUD:* Input, Select/Dropdown, Checkbox/Radio, Textarea, File Upload, CTA, modal xác nhận nhiều bước.
  - *Danh sách / Table / Grid / Dashboard:* Cột hiển thị (tên gốc, kiểu dữ liệu, có Sort không), Filter, tìm kiếm, phân trang/Infinite Scroll, `Empty state`.
  - *Chi tiết / Tải xuống / Thanh toán:* Thông tin hiển thị, Countdown, hành vi tải/export file, chuyển bước (Wizard).
- **Kiểm tra ràng buộc ẩn trên DOM & DOM Hook:**
  - Ghi nhận thuộc tính ảnh hưởng nghiệp vụ: `maxlength`, `minlength`, `min`, `max`, `pattern`, `accept`, `required`, `disabled`, `readonly`, `target="_blank"`.
  - Ghi **DOM Hook quan sát được** (`#id`, `name`, `role`, `data-testid`) vào cột `DOM Hook` của bảng Field. Chỉ ghi thuộc tính thực tế, **không** viết code/hướng dẫn automation.
- **Checklist khảo sát theo loại field** *(tra nhanh để mức phủ đồng đều giữa các lần chạy; chỉ ghi vào Spec những gì áp dụng và quan sát được, bỏ qua dòng không áp dụng)*:

  | Loại field | Cần kiểm tra / ghi nhận |
  |---|---|
  | Text / Textarea | `required`, `maxlength`/`minlength`, placeholder, khoảng trắng đầu-cuối & toàn khoảng trắng (kể cả full-width), ký tự đặc biệt/HTML, bộ đếm ký tự, `Enter`/IME (nếu có) |
  | Number | `min`/`max`/`step`, nhập chữ, số âm / `0` / thập phân, số full-width |
  | Date / Time | Định dạng hiển thị, `min`/`max`, quá khứ/tương lai, nhập tay hay chỉ chọn picker |
  | File upload | `accept`, giới hạn dung lượng/số lượng, file sai định dạng, hiển thị tên/preview, xóa/đổi file |
  | Select / Dropdown | Toàn bộ options, giá trị mặc định, option `disabled`, phụ thuộc field khác |
  | Checkbox / Radio | Mặc định, bắt buộc chọn, loại trừ lẫn nhau, hiệu ứng ẩn/hiện field khác |
  | Button / CTA | Điều kiện enable/disable, trạng thái loading khi xử lý, double-click, điều hướng |
  | Link | URL đích, cùng tab hay `target="_blank"`, link ngoài |
  | Table / List | Cột, Sort, Filter, phân trang & số item mặc định, `Empty state` |

- **Màn hình liên kết & Luồng đa màn hình (Cross-Screen Flow):**
  - **Mức 1 (2 màn hình liên kết cùng module, VD: Tạo ➔ Danh sách):** Không tạo file Flow Spec; ghi URL màn hình liên kết và dữ liệu cần đối chiếu (Post-condition / Data Continuity / Cleanup Route) trong mục **Overview** của từng Screen Spec.
  - **Mức 2 (≥ 3 màn hình hoặc xuyên module):** Khi người dùng yêu cầu, xuất thêm 1 Flow Spec rút gọn theo khung ở cuối file này (không lặp bảng Field/Validation của Screen Spec).
- **Kiểm tra phân tầng Validation & State động (giảm thiểu Assumption):**
  - Submit khi form trống, thiếu từng nhóm trường, nhập sai định dạng/quá giới hạn để phát hiện đủ các lớp validation (inline, toast, error modal, confirmation modal).
  - Chọn các giá trị/file phụ trợ để kiểm tra trường ẩn hiện động; mở dropdown/menu lấy đủ options và giá trị mặc định.
  - Kiểm tra `disabled`, `readonly`, `hover` tooltip, thông báo chặn theo phân quyền (Feature Gate).
  - Chỉ gắn `[AS-xx]` cho hành vi thực sự không thể kiểm chứng trên giao diện (VD: validate phía server, hành vi của role chưa có tài khoản).
- **An toàn dữ liệu khi khảo sát:**
  - **Staging (môi trường mặc định):** Được phép tạo/sửa/submit thử để kiểm chứng hành vi, **nhưng chỉ trên dữ liệu do team sở hữu**. **Cấm** thao tác (sửa/xóa/gửi yêu cầu xóa/thanh toán) lên dữ liệu thuộc user khác.
  - **Cách xác định "dữ liệu do team sở hữu"** (xét theo thứ tự):
    1. **Theo tài khoản (căn cứ chính):** Mọi dữ liệu nằm trong **tài khoản test của team** (tài khoản người dùng cung cấp session cho Role đang khảo sát) đều là dữ liệu team, kể cả dữ liệu có sẵn không có tiền tố. Agent **không** né dữ liệu có sẵn trong tài khoản này.
    2. **Theo tiền tố (cho dữ liệu mới tạo):** Dữ liệu mới do phiên khảo sát tạo phải dùng tiền tố nhận diện `qa_` (VD `qa_spec_20261209_title`); dữ liệu automation dùng tiền tố `auto_` (theo `test-data.ts`) cũng được coi là của team. Nếu field có giới hạn ký tự/định dạng không cho dùng tiền tố, ghi rõ trong Mục 2 của Spec.
    3. **Ngoài hai trường hợp trên** (dữ liệu của tài khoản khác, nội dung công khai của user thật) ➔ **không thao tác**, chỉ quan sát đọc và ghi `[AS-xx]` nếu cần.
  - Dữ liệu thử do phiên khảo sát tạo ra: ghi vào Mục 2 của Spec (loại dữ liệu đã dùng) và dọn dẹp nếu hệ thống cho phép; không để lại dữ liệu rác không cần thiết.
  - **Production:** Chỉ khảo sát đọc. **KHÔNG** xóa dữ liệu thật, thanh toán thật, gửi form tạo dữ liệu.
  - Tuân thủ thêm ranh giới nghiệp vụ trong `.agent/rules/project_profile.md §4`.
  - **Không ghi vào Spec:** credentials, token, email/thông tin cá nhân của user thật. Tài khoản test của team chỉ ghi bằng nhãn Role (VD `Account test Creator`), không ghi mật khẩu.

## 3. Ghi nhận kỹ thuật (Chỉ khi trực tiếp phục vụ UI/State)
- Kiểm tra **Network** và **Console** trong suốt quá trình tương tác. **Luôn ghi 1 dòng kết quả vào Mục 1 (Overview) của Spec** (để Tester biết là *đã kiểm tra* hay *chưa kiểm tra*); chi tiết chỉ ghi ở Phụ lục B khi có endpoint chính hoặc lỗi ảnh hưởng nghiệp vụ.
- Chỉ ghi **AJAX/POST endpoint chính phục vụ thao tác UI** và lỗi JS/HTTP ảnh hưởng nghiệp vụ. **KHÔNG** thành API Spec, **KHÔNG** liệt kê request từ third-party tracking/analytics/quảng cáo.
- Ghi **URL Route** và **Query Parameters** thay đổi khi Filter / Sort / Pagination.
- **Build/Version:** Chỉ ghi vào Document Control nếu **quan sát được** (version ở footer, response header...). Nếu không thấy ➔ ghi `Không xác định`. Không suy đoán.

## 4. Xuất file Spec Markdown & Dọn dẹp
- **Đường dẫn lưu file** *(theo `project_profile.md §1`)*:
  - Screen Spec: `<docs-dir>/specs/<site>-<module>-<screen>-spec.md` *(theo quy ước đặt tên các spec hiện có trong repo; không lặp tên Role trong tên file)*
  - Flow Spec (Mức 2): `<docs-dir>/specs/<ten-luong>-e2e-spec.md` ngay trong `docs/specs/` (không tạo thư mục `e2e/`).
- **Chế độ Tạo mới / Cập nhật (BẮT BUỘC đọc file hiện có trước khi ghi):**
  - **File chưa tồn tại:** Tạo mới theo Template v2 (`Spec version: 1.0`, `Trạng thái: Draft`).
  - **File đã có và là v2 (có `Template version: v2`):** Cập nhật tại chỗ theo **Quy tắc ID**, tăng `Spec version`, thêm dòng Changelog, đưa `Trạng thái` về `Draft`. Khảo sát thêm Role khác ➔ bổ sung vào Behavior Matrix, không ghi đè dữ liệu cũ.
  - **File đã có nhưng là spec cũ (không có `Template version`):** **Giữ nguyên cấu trúc cũ**, chỉ bổ sung phần khác biệt. **Không tự migrate sang v2** trừ khi người dùng yêu cầu rõ ràng.
- **Dọn dẹp file tạm:** Không để sót file trung gian ở thư mục gốc dự án; file tạm (kể cả file upload thử trong `.playwright-mcp/`) **xóa ngay sau khi hoàn tất**.
- **Self-review trước khi xuất (tất cả phải đúng):**
  1. Mục Core có đủ; mục Optional không áp dụng thì đã **bỏ hẳn** (không ghi `N/A`/để trống). Dòng không áp dụng trong Mục 2 cũng bỏ.
  2. Không còn **chú thích hướng dẫn của template** (dòng `*(...)*`, comment HTML `<!-- -->`, dòng ví dụ) trong file đầu ra.
  3. Mỗi `ST`/`FLD`/`BR`/`ERR`/`AC` có ID đúng quy tắc; mọi `Ref` trỏ tới ID đang tồn tại (không trỏ ID `Deprecated`).
  4. **Độ phủ AC:** mỗi `BR` và mỗi `ERR` (không `Deprecated`) có ít nhất **một** AC trỏ tới. (Một AC được gom nhiều ID cùng kịch bản; không tách AC riêng cho từng ERR nếu cùng một kịch bản.)
  5. Text thông báo nguyên văn chỉ nằm ở Message Catalog; quan hệ field/BR ↔ ERR chỉ ghi ở cột `Ref` của Catalog.
  6. Mọi điểm chưa kiểm chứng đã vào Open Issues (`AS-xx`); mọi hành vi quan sát được nhưng nghi chưa hợp lý đã vào Phụ lục C (`OBS-xx`).
  7. Mục 1 có dòng `Console/Network` ghi rõ kết quả kiểm tra.
  8. Text UI (tiếng Nhật…) giữ nguyên bản gốc, đã đối chiếu DOM thực tế; không có credentials/thông tin user thật; không có nội dung độn.
  9. `Trạng thái` = `Draft`.
- Trong câu trả lời cho người dùng: gắn link file đã tạo, tóm tắt điểm nổi bật & danh sách `AS-xx` / `OBS-xx`, đề xuất tạo Feature Catalog nếu là tính năng mới, và xuất **`🧹 Cleanup Summary`**.

### Mối Quan Hệ Với Skills Khác
- Sinh bộ Test Case bảng 9 cột từ Spec vừa tạo ➔ `/spec-to-testcase` (đọc được cả spec cũ và v2)
- Automate trực tiếp UI flow không qua Test Case ➔ `/ui-flow-to-automation`

---

# NGUYÊN TẮC VIẾT SPEC
- **Chỉ ghi nghiệp vụ & sự thật quan sát được:** Không chèn hướng dẫn viết code automation. Điểm suy luận/chưa kiểm chứng được đưa vào Open Issues.
- **Đủ mà không thừa:**
  - **Core bắt buộc** — luôn có. **Optional** — chỉ thêm khi áp dụng; không áp dụng thì **bỏ hẳn mục, không ghi `N/A`**.
  - Mỗi thông tin chỉ có **một nguồn duy nhất** (xem bảng *Nguồn duy nhất* bên dưới); nơi khác chỉ trỏ ID.
  - Không mô tả lại phần dùng chung (Header/Footer) hoặc suy diễn cho đủ khung.
- **Phân biệt `AS` và `OBS`:**
  - `AS-xx` (Assumption): hành vi **không kiểm chứng được** trên giao diện.
  - `OBS-xx` (Quan sát cần xác nhận): hành vi **đã quan sát được** nhưng có vẻ chưa hợp lý/không nhất quán. Dùng từ trung lập, **không kết luận là bug**; ghi: quan sát gì, ở đâu, vì sao cần xác nhận.
  - AC mô tả hành vi **đã quan sát** thì **được phép `Ref: OBS-xx`**; AC này sẽ bị `/spec-to-testcase` đánh `Auto: Blocked` cho đến khi OBS được xác nhận. Mô tả hành vi **mong đợi chưa quan sát được** thì dùng `Ref: AS-xx`.
- **Ngôn ngữ & Thuật ngữ:** Viết bằng **Tiếng Việt**, giữ nguyên thuật ngữ kỹ thuật tiếng Anh (`Validation`, `Edge case`, `Empty state`, `CTA`, `Tooltip`, `Feature Gate`). **Giữ nguyên 100% text UI gốc** (tên nút, label, placeholder, heading, thông báo, tiếng Nhật…), không cần dịch nghĩa hay lập bảng đối chiếu; tuân thủ `project_profile.md §3`.
- **Không copy chú thích của template vào file đầu ra:** mọi dòng `*(...)*`, `<...>`, comment HTML và khối "Ví dụ minh họa" chỉ để hướng dẫn, phải thay bằng nội dung thật hoặc xóa.

## Quy tắc ID (Template v2)
| Tiền tố | Dùng cho | Nơi định nghĩa |
|---|---|---|
| `ST-xx` | Trạng thái màn hình | Mục 3 |
| `FLD-xx` | Field / thành phần UI | Mục 4 |
| `BR-xx` | Business Rule | Mục 5 |
| `ERR-xx` | Thông báo / message (lỗi, toast, confirm, success) | Mục 6 |
| `AC-xx` | Tiêu chí nghiệm thu | Mục 7 |
| `AS-xx` | Điểm cần xác nhận (Assumption) | Mục 8 |
| `OBS-xx` | Quan sát cần xác nhận | Phụ lục C |
| `E2E-AC-xx` | Tiêu chí nghiệm thu của Flow Spec | Flow Spec Mục 4 |

- ID **ổn định**: mỗi ID gắn cố định với một nội dung; Test Case trỏ vào ID nên **không được đánh lại số**.
- Chỉ **thêm mới** ID ở cuối dãy; thứ tự dòng không cần liên tục.
- **Không tái sử dụng** ID đã xóa: giữ lại dòng, đánh dấu `Deprecated (v<x.y>, <lý do>)`.
- Thay đổi nhỏ (sửa text, bổ sung chi tiết) ➔ sửa tại chỗ, ghi Changelog. Nếu **ý nghĩa thay đổi hẳn** ➔ Deprecate ID cũ và tạo ID mới.
- `Ref` chỉ trỏ tới ID còn hiệu lực; khi Deprecate một ID, phải cập nhật mọi `Ref` đang trỏ tới nó.

## Nguồn duy nhất (Single Source of Truth)
| Thông tin | Chỉ ghi ở | Nơi khác |
|---|---|---|
| Text nguyên văn của thông báo (lỗi, toast, confirm, success) | **Mục 6 – Message Catalog** | Chỉ trỏ `ERR-xx` (States, AC) |
| **Quan hệ field/BR/state ↔ thông báo** | **Mục 6 – cột `Ref`** của Catalog | Bảng Field và BR **không** liệt kê lại `ERR-xx` |
| Ràng buộc cấp field (required, maxlength, format…) | **Mục 4 – bảng Field** | AC/BR chỉ trỏ `FLD-xx` |
| Quy tắc liên field / logic hệ thống / điều hướng | **Mục 5 – Business Rules** | AC chỉ trỏ `BR-xx` |
| Điểm chưa kiểm chứng | **Mục 8 – Open Issues** | Chỉ trỏ `[AS-xx]` |
| Kết quả kiểm tra Console/Network | **Mục 1 – dòng `Console/Network`** (chi tiết ở Phụ lục B nếu có) | — |

*(Label, heading, tên nút, placeholder là text UI tĩnh — ghi ở bảng Field, không thuộc Message Catalog.)*

## Vòng đời & Quy ước Document Control
- **Trạng thái tài liệu:** `Draft` ➔ `Reviewed` ➔ `Approved`.
  - `Draft`: Agent vừa sinh/cập nhật. **Agent chỉ được ghi `Draft`**; tuyệt đối không tự đặt `Reviewed`/`Approved`.
  - `Reviewed`: QA reviewer (người) đã rà và đối chiếu với UI thực tế. Ghi dạng `Reviewed (<mã QA>, YYYY-MM-DD)`.
  - `Approved`: PO/Dev đã xác nhận các `AS-xx`/`OBS-xx`. Ghi dạng `Approved (<mã người duyệt>, YYYY-MM-DD)`.
  - Cập nhật nội dung spec `Reviewed`/`Approved` ➔ trạng thái quay về `Draft` và ghi Changelog.
- **Người khảo sát:** Ghi nhãn `Agent` hoặc **mã nhân viên QA**; **không** ghi tên đầy đủ. Tương tự với `<mã QA>`/`<mã người duyệt>`.
- **Priority của AC** (đồng bộ với định nghĩa Priority của `/spec-to-testcase`):
  - `High`: Happy Path, chức năng chính, validation cốt lõi (`required`, chặn nghiệp vụ), phân quyền/Feature Gate.
  - `Medium`: Boundary, Filter/Sort/Pagination, Edge case, UI động (ẩn/hiện có điều kiện).
  - `Low`: Hiển thị trạng thái ban đầu, Tooltip, điều hướng phụ.

---

# CẤU TRÚC FILE SPEC ĐẦU RA — TEMPLATE v2 (MARKDOWN)

**Tầng Core** (bắt buộc, đánh số cố định 0–8) + **Tầng Optional** (Phụ lục A–C, chỉ thêm khi áp dụng, xóa hẳn nếu không áp dụng). **Không copy** dòng `*(...)*` và khối "Ví dụ minh họa" vào file thật.

```markdown
# Đặc tả chức năng: <Tên chức năng / Màn hình>

## 0. Thông tin tài liệu (Document Control)
- **Template version:** v2
- **Spec version:** 1.0
- **Ngày khảo sát:** YYYY-MM-DD
- **Người khảo sát:** Agent | <mã nhân viên QA>
- **Môi trường:** Staging (`<host>`)
- **Build/Version:** <chỉ ghi nếu quan sát được; nếu không: Không xác định>
- **Browser & Viewport:** Chromium, 1920x1080
- **Trạng thái:** Draft

| Spec version | Ngày | Thay đổi |
|---|---|---|
| 1.0 | YYYY-MM-DD | Khởi tạo |

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `<URL đầy đủ>`
- **URL Route & Query Params:** `<VD: /search?k=...&srt=...>`
- **Ứng dụng / Site & Role khảo sát:** `<VD: App/Site — Role>`
- **Mục đích chức năng:** <màn hình/tính năng giải quyết bài toán gì>
- **Đường vào (Entry point):** <menu/link dẫn tới màn hình>
- **Console/Network:** Đã kiểm tra — không ghi nhận lỗi nghiệp vụ | Đã kiểm tra — có ghi nhận (xem Phụ lục B) | Chưa kiểm tra
- **Màn hình liên kết** *(chỉ ghi nếu có)*: `<URL>` — <dữ liệu cần đối chiếu / Post-condition / Cleanup Route>
- **Chưa khảo sát được** *(chỉ ghi nếu có)*: <hành vi/Role chưa thử và lý do>
- **Behavior Matrix theo Role** *(chỉ khi hành vi khác nhau theo Role)*:

| Hành vi / Thành phần | Role 1 | Role 2 | Role 3 |
|---|---|---|---|

## 2. Điều kiện tiên quyết & Dữ liệu cần có (Preconditions & Test Data)
- **Tài khoản/Role cần có:** <nhãn Role, KHÔNG ghi credentials>
- **Trạng thái dữ liệu cần có:** <VD: cần tác phẩm ở trạng thái `審査中` đã quá thời hạn>  *(bỏ dòng nếu không áp dụng)*
- **Dữ liệu đã tạo khi khảo sát & cách dọn:** <loại dữ liệu, tiền tố `qa_`, cách dọn>  *(bỏ dòng nếu không áp dụng)*

## 3. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
- **Happy Path:** 1. ... 2. ...
- **Trạng thái giao diện** *(mỗi dòng MỘT trạng thái; chỉ ghi trạng thái thực sự tồn tại)*:

| ID | Trạng thái | Mô tả / Điều kiện xuất hiện |
|---|---|---|
| ST-01 | <Tên một trạng thái cụ thể> | ... |

## 4. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)
*(Tách bảng riêng nếu có nhiều Tab/Modal; với Table/List thêm bảng cột dữ liệu)*

| ID | Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Mặc định / Options | Quy tắc cấp field | DOM Hook |
|---|---|---|---|---|---|---|
| FLD-01 | ... | Input/Select/Button/Column... | Y | ... | <VD: maxlength=25> | `#id` / `name` |

## 5. Quy tắc nghiệp vụ (Business Rules)
*(Quy tắc liên field / logic hệ thống; rule cấp field nằm ở Mục 4)*

| ID | Quy tắc |
|---|---|
| BR-01 | Điều kiện ẩn/hiện, bật/tắt; Sort/Filter/Pagination/Countdown/Export; Điều hướng (cùng tab / `target="_blank"`)... *(trỏ `FLD-xx`)* |

## 6. Danh mục thông báo (Message Catalog)
*(Nguồn duy nhất của text nguyên văn và của quan hệ field/BR/state ↔ thông báo)*

| ID | Ref (FLD/BR/ST) | Điều kiện kích hoạt | Text nguyên văn | Loại (Inline/Toast/Modal/Confirm/Success) | Vị trí hiển thị |
|---|---|---|---|---|---|
| ERR-01 | FLD-xx | ... | `...` | Inline | ... |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
*(Given - When - Then; bao phủ Happy Path, từng Validation/Error, Phân quyền, Edge case có trong Spec; mỗi BR và ERR có ≥ 1 AC trỏ tới)*
- **AC-01 (<Tên kịch bản>)** — Priority: `High|Medium|Low` — Ref: `FLD-xx, BR-xx, ERR-xx, ST-xx`
  - **Given:** ...
  - **When:** ...
  - **Then:** ... *(thông báo trỏ `ERR-xx`, không chép lại text)*

## 8. Điểm cần xác nhận (Open Issues)
| ID | Nội dung chưa kiểm chứng | Ảnh hưởng tới | Trạng thái |
|---|---|---|---|
| AS-01 | ... | FLD-xx / BR-xx / AC-xx | Open |

## A. Event → System Response  *(Optional — chỉ khi có tương tác AJAX/động đáng kể)*
| Trigger | Phản hồi UI | Network | Giữ sau reload? |
|---|---|---|---|

## B. Ghi nhận kỹ thuật (Technical & Network Notes)  *(Optional — chỉ khi có endpoint chính/lỗi ảnh hưởng nghiệp vụ)*
- **Endpoint chính:** `<Method> <Endpoint>` — Mục đích *(bỏ qua third-party tracking)*
- **Console / Network bất thường:** ...
- **Lưu ý tương tác đặc biệt:** modal nhiều bước, iframe, widget JS (Select2/Tag Editor), IME...

## C. Quan sát cần xác nhận (OBS)  *(Optional — chỉ khi có hành vi quan sát được nhưng nghi chưa hợp lý)*
| ID | Quan sát (ở đâu, thế nào) | Vì sao cần xác nhận |
|---|---|---|
| OBS-01 | ... | ... |
```

## Ví dụ minh họa định dạng ID & Ref (chỉ để tham khảo — KHÔNG copy vào file thật)
```markdown
[Mục 4 — bảng Field]
| FLD-03 | 削除理由 | Textarea | Y | Trống | Bắt buộc nhập; `name="reason"` | `textarea[name="reason"]` |


[Mục 6 — Message Catalog]
| ERR-01 | FLD-03 | Bấm `申請` khi `削除理由` trống | `削除理由は必須です。` | Inline | Dưới textarea `削除理由` |


[Mục 7 — Acceptance Criteria]
- **AC-02 (Chặn gửi đơn xóa khi thiếu lý do)** — Priority: `High` — Ref: `FLD-03, ERR-01`
  - **Given:** Creator mở modal gửi đơn xóa, `削除理由` để trống.
  - **When:** Bấm `申請`.
  - **Then:** Hiển thị `ERR-01` dưới trường; request không được gửi.
```

## Khung Flow Spec (Mức 2 — ≥ 3 màn hình / nhiều module)
Dùng cùng quy tắc ID, Document Control và "không copy chú thích"; chỉ gồm các mục sau (không lặp bảng Field/Validation của Screen Spec):

```markdown
# Đặc tả luồng: <Tên luồng>

## 0. Thông tin tài liệu (Document Control)
*(giống Screen Spec; `Template version: v2`)*

## 1. Phạm vi luồng
- **Site & Role:** `<...>`   **Môi trường:** `Staging`
- **Screen Spec thành phần (theo thứ tự màn hình):** [<file-1>-spec.md](./<file-1>-spec.md), [<file-2>-spec.md](./<file-2>-spec.md), ...
- **Console/Network:** Đã kiểm tra — ... | Chưa kiểm tra
- **Dọn dẹp dữ liệu test (Cleanup Route):** <cách dọn sau luồng>

## 2. Sơ đồ chuyển màn hình
| Bước | Màn hình (URL) | Hành động kích hoạt | Màn hình kế tiếp |
|---|---|---|---|

## 3. Ma trận đồng bộ dữ liệu
| Dữ liệu | Nguồn (màn hình / `FLD-xx`) | Nơi hiển thị lại (màn hình / `FLD-xx`) | Quy tắc đối chiếu |
|---|---|---|---|

## 4. Tiêu chí nghiệm thu E2E
- **E2E-AC-01 (<Tên kịch bản>)** — Priority: `High|Medium|Low` — Ref: `<screen-spec-file>#FLD-xx, BR-xx`
  - **Given:** ... **When:** ... **Then:** ...

## 5. Điểm cần xác nhận (Open Issues)
| ID | Nội dung | Ảnh hưởng tới | Trạng thái |
|---|---|---|---|
| AS-01 | ... | E2E-AC-xx | Open |
```
