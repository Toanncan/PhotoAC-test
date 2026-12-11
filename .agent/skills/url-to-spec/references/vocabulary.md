# Từ Vựng Chuẩn & Quy Tắc Đặc Tả (`v2.2` — Reference)

> Tài liệu tham chiếu chuẩn cho `/url-to-spec`. Chỉ đọc khi cần tra cứu quy tắc phân loại, Enum, Hybrid DSL hoặc vòng đời trạng thái; **không** sao chép hướng dẫn này vào file Spec đầu ra.

---

## 1. Phân Tầng Rủi Ro Màn Hình (Screen Tiers)
| Tier | Tiêu chí chọn màn hình | Mức độ Spec áp dụng |
|---|---|---|
| **Tier 1 (Core)** | Liên quan doanh thu/thanh toán, lưu lượng cao, phức tạp (nhiều modal/tab/trạng thái), hay phát sinh bug Production hoặc hay sửa code | Full `v2.2` (Mức 1–2, kèm Flow Spec và các mục Optional/có điều kiện áp dụng như `§1.3`, `§4.3`, `§A`–`§F`, `§B.1` 5 cột phủ đủ interactive `FLD`/`ST`/`MSG`) |
| **Tier 2 (Phụ trợ)** | Màn hình cài đặt, quản lý phụ, form đơn giản, ít thay đổi | Mức 0 — ưu tiên Core (`§0`–`§8`) + `§4.3` (nếu có field nhập) + `§A` (nếu có submit/AJAX) + `§B.1` 5 cột (nếu có kế hoạch Automation); bỏ các mục Optional khác không áp dụng |
| **Tier 3 (Tĩnh)** | FAQ, điều khoản, trang thông báo đơn giản | **Không xuất Spec `v2.2`** — dừng lại đề xuất dùng Smoke checklist / kiểm tra HTTP 200 |

### 1.1 Ranh Giới `1 URL Route = 1 Screen Spec` (Đồng Bộ `1 Route = 1 Page Object`)
| Trường hợp màn hình | Quy cách tổ chức Spec |
|---|---|
| 1 URL cố định (không mode) | **1 Screen Spec** |
| Cùng 1 URL, đổi chế độ qua query param (`upload.php` vs `upload.php?mode=read&no=<id>`) hoặc Wizard nhiều bước trên cùng 1 URL | **1 Screen Spec** — ghi rõ tham số chuyển mode tại `§1.3` và tách cụm `4.1.x` |
| Nhiều URL route khác nhau trong 1 luồng (`campaign.php` ➔ `confirm.php` ➔ `complete.php`) | **Tách mỗi URL thành 1 Screen Spec riêng** + tổng hợp bằng Flow Spec (`FLOW-...`) ở Mức 2 |

---

## 2. Phân Định Core vs Optional & Quy Tắc Mục Rỗng
| Mục trong Spec | Phân loại | Điều kiện hiển thị / Bỏ mục |
|---|---|---|
| `§0`, `§1`, `§2`, `§3`, `§4.1`, `§5`, `§6`, `§7`, `§8` *(Flow Spec: `§0`–`§5`)* | **Core (Bắt buộc)** | Luôn có. Trong bảng `§2`, bỏ dòng không áp dụng. Với `§5`, `§6`, `§8` (hoặc Flow `§5`), nếu đã kiểm tra thực tế và không có mục nào ➔ ghi đúng **1 dòng khớp đủ số cột bảng** *(tuyệt đối không ghi `N/A`)*: `§5` (3 cột): `- \| Không có (đã rà soát) \| -`; `§6` (7 cột): `- \| - \| Không có (đã rà soát) \| - \| - \| - \| -`; `§8`/Flow `§5` (6 cột): `- \| - \| Không có (đã rà soát) \| - \| - \| -`. |
| `§1.1 Truy cập & Phân quyền` | **Bắt buộc có điều kiện** | **Bắt buộc** khi màn có ≥ 2 Role hoặc cần kiểm chứng chặn Direct URL (danh sách Role đọc từ `project_profile.md §2`) — mỗi Role một cột, ghi cả hành vi bị chặn; khi cùng 1 Role có hành vi khác biệt theo trạng thái tài khoản/dữ liệu thì tách cột phụ `Role (Sub-state)`; Role chưa kiểm chứng được ghi `(AS-xx)`. Bỏ hẳn nếu 1 Role công khai không phân quyền. |
| `§1.2 Màn hình liên kết` | **Optional** | Chỉ giữ khi có điều hướng/mở màn hình khác; màn hình độc lập ➔ bỏ hẳn. |
| `§1.3 URL Query Parameters & Modes` | **Optional** | Chỉ giữ khi màn hình có Query Params điều khiển lọc/sort/phân trang/deep-link hoặc chạy **nhiều chế độ (Multi-Mode)** trên cùng 1 URL (vd Create vs Edit). Bỏ hẳn nếu URL cố định không có param/mode. |
| `§3.1 Hành vi cấp trang` | **Optional** | Chỉ giữ cho màn hình có form/state tương tác và chỉ giữ các dòng áp dụng. |
| `§4.2 Cột dữ liệu` + `Hành vi danh sách` | **Optional** | Chỉ giữ khi màn hình có Table / List / Grid. |
| `§4.3 Test Data & Boundary` | **Bắt buộc có điều kiện** | **Bắt buộc** cho mọi `FLD` ở `§4.1` có ràng buộc (`required=Y`, `len:`, `range:`, `fmt:`, `ext:`, `max-size:`…) — dùng dữ liệu giả, không chép dữ liệu thật. Được tách nhiều dòng cho cùng 1 `FLD` khi có ≥ 2 `MSG` khác nhau hoặc là File Upload cần tách biên Định dạng / Dung lượng / Kích thước / Hệ màu. Màn chỉ đọc không có field nhập ➔ bỏ hẳn. |
| `§A. Event → System Response` | **Bắt buộc có điều kiện** | **Bắt buộc** khi màn hình có nút submit hoặc gọi AJAX/tương tác động; bỏ hẳn nếu màn hình chỉ đọc tĩnh. Cột cuối `Tác động dữ liệu / Quota / Email` bắt buộc điền (hoặc `Không có`). |
| `§B. Ghi nhận kỹ thuật` (`B.1`, `B.2`) | **Bắt buộc có điều kiện / Optional** | `§B.1` **bắt buộc đủ 5 cột** với màn Tier 1 và mọi màn có kế hoạch Automation (phủ toàn bộ interactive `FLD` cốt lõi + `ST-xx`/`MSG-xx` container); giữ tiểu mục nào có dữ liệu, bỏ tiểu mục trống. |
| `§C. Vòng đời trạng thái dữ liệu` | **Optional** | Chỉ giữ khi entity có ≥ 2 trạng thái chuyển tiếp. |
| `§D. Ma trận Tải xuống & Hạn mức` | **Bắt buộc có điều kiện** | **Bắt buộc** với màn có thao tác tải tài nguyên / phân bổ hạn mức theo Role hoặc định dạng/kích thước (chi tiết domain đọc từ `project_profile.md §8`); mỗi dòng gắn mã `DL-xx`. Bỏ hẳn nếu màn không có tải xuống. |
| `§E. Ma trận Thao tác Nội dung / Tác phẩm` | **Bắt buộc có điều kiện** | **Bắt buộc** với màn quản lý nội dung/tác phẩm có luồng Upload / Edit / Delete (chi tiết domain đọc từ `project_profile.md §8`); mỗi dòng gắn mã `OP-xx`. Không lặp bảng chuyển tiếp trạng thái của `§C`. Bỏ hẳn nếu không áp dụng. |
| `§F. Đặc tả Đầu ra Xuất file / Email / Bảng tính` | **Optional** | Giữ `F.1` (`OUT-xx`) khi màn hình xuất file có cấu trúc (PDF/CSV/Excel) hoặc gửi Email cần đối soát nội dung; giữ `F.2` (`CALC-xx`) khi có bảng giá/thuế/chiết khấu/trường tính toán. Bỏ tiểu mục hoặc cả mục `§F` nếu không áp dụng. |

---

## 3. Phân Tầng Nguồn Duy Nhất (Single Source of Truth — Chống Spec Drift)
| Thông tin | Nguồn duy nhất | Quy tắc tại nơi khác |
|---|---|---|
| URL Query Params, giá trị biên/rác & khác biệt Multi-Mode trên 1 URL | **`§1.3`** | `§1` chỉ ghi tóm tắt route; chi tiết từng param và mode nằm tại `§1.3` |
| Tóm tắt luồng chính nhìn nhanh (2–4 bước, không chứa assertion chi tiết) | **`§3` (Happy Path)** | Trỏ `Chi tiết nghiệm thu: AC-xx`; chi tiết kiểm chứng nằm ở `§7` |
| Validation, Boundary, Format, Timing (`on:*`), Recovery (`recover:*`), Default, Options & **tóm tắt hành vi kích hoạt cấp UI** của field/Button/Link | **`§4.1`** | **KHÔNG** lặp lại thành AC Given/When/Then ở `§7` và không ghi chi tiết Network/reload ở đây; `/spec-to-testcase` đọc thẳng từ `§4.1` |
| Cột bảng, Format, Sort, Default sort, Pagination, Filter/Search, Empty state | **`§4.2` + Hành vi danh sách** | `/spec-to-testcase` đọc thẳng từ `§4.2` |
| Dữ liệu kiểm thử gợi ý (hợp lệ / không hợp lệ / biên) ánh xạ 1-1 tới `MSG`/`ST` cho từng `FLD` | **`§4.3`** | Chỉ giá trị giả; **không** lặp rule gốc (rule nằm ở `§4.1`), tách nhiều dòng nếu 1 `FLD` có ≥ 2 `MSG` hoặc nhiều chiều biên |
| Quy tắc liên field, **Thứ tự ưu tiên validate (Validation Order)**, điều kiện ẩn/hiện, logic hệ thống, Decision Table mini, ngoại lệ đa locale | **`§5` (`BR-xx`)** | `§7` chỉ trỏ `BR-xx` khi thuộc kịch bản màn hình |
| Text thông báo nguyên văn, nguồn `Client`/`Server` & quan hệ `FLD/BR/ST ↔ thông báo` | **`§6` (`MSG-xx`, cột `Ref`)** | Nơi khác chỉ trỏ `MSG-xx`, không chép lại text; bảng `§4.1` và `§5` không liệt kê lại `MSG-xx` |
| Tiêu chí nghiệm thu cấp màn hình (`Happy Path`, `Auth`, `State`, `Resilience`, `Cross-Screen`, `Edge`) | **`§7` (`AC-xx`)** | Không lặp validation đơn lẻ của từng field đã có ở `§4.1` |
| Điểm mở & bất thường (`OBS-Legacy`, `OBS-Anomaly`, `AS`) | **`§8`** *(Flow Spec: **`§5`**)* | Gắn inline `[OBS-xx]` tại dòng tương ứng khi `Ảnh hưởng tới` trỏ vào ID cụ thể |
| **Phản hồi UI động, Network, trạng thái giữ sau reload & tác động dữ liệu/quota/email** của sự kiện tương tác/submit/AJAX | **`§A` (Event → System Response)** | Bắt buộc khi có nút submit hoặc gọi AJAX; không lặp lại chi tiết Network/loading trong `§4.1` |
| Chuyển tiếp trạng thái Entity & tập hành động cho phép tại trạng thái đích | **`§C`** | `§E` chỉ tham chiếu sang `§C`, không lặp lại bảng chuyển trạng thái |
| Ma trận Tải xuống & Hạn mức theo Role / Định dạng / Kích thước | **`§D` (`DL-xx`)** | Không lặp lại ở `§1.1`; `§1.1` chỉ tóm tắt quyền truy cập |
| Ma trận Thao tác Nội dung / Tác phẩm (ràng buộc Upload / quyền Edit / nhánh Delete / dọn dẹp) | **`§E` (`OP-xx`)** | Không lặp lại bảng chuyển tiếp trạng thái của `§C` |
| Cấu trúc File xuất (PDF/CSV/Excel), Email xác nhận & Bảng tính Giá/Thuế/Chiết khấu | **`§F` (`OUT-xx`, `CALC-xx`)** | Không nhét tự do vào `§5` hay `§4.1`; `§A` chỉ ghi tóm tắt sự kiện phát sinh rồi trỏ `OUT-xx`/`CALC-xx` |
| DOM Hooks, Semantic Locator ưu tiên, Interaction Trap & Wait/Sync Signal (Discovery Snapshot cho lần dựng POM đầu tiên) | **`§B.1`** *(5 cột)* | Không đưa selector vào `§4.1`; ưu tiên `getByRole > getByLabel > getByPlaceholder > getByText > getByTestId > css`; sau khi dựng POM, SSOT selector nằm ở code POM |

*(Label, heading, tên nút, placeholder là text UI tĩnh — ghi ở bảng `§4.1`, không thuộc `§6`. Với UI không phải tiếng Việt, dùng định dạng song ngữ gọn `` `Label gốc` *(Nghĩa ngắn)* `` để member dễ đọc mà vẫn giữ 100% text gốc trong backtick. Nếu Select/Checkbox/Radio có **> 10 options**, tách khối danh sách liệt kê đủ 100% cặp `Label (value)` ngay dưới bảng `§4.1` — cấm rút gọn bằng `...` hoặc `v.v.`.)*

---

## 4. Quy Tắc ID Bất Biến, `Doc ID` & Cú Pháp Tham Chiếu
- **Format `Doc ID` & Quy ước đặt tên file nhất quán (Slug mang nghĩa — không dùng số thứ tự thủ công; mã `{SITE}` & `{MODULE}` đọc từ `project_profile.md`):**
  - Screen Spec: `SPEC-{SITE}-{MODULE}-{SLUG}` ➔ file `<site>-<module>-<slug>-spec.md` (VD: `SPEC-APP-CONTENT-UPLOAD-LIST` ➔ `app-content-upload-list-spec.md`)
  - Shared Screen Spec (`docs/specs/_shared/`): `SPEC-{SITE}-SHARED-{SLUG}` ➔ file `_shared/<site>-shared-<slug>-spec.md` (VD: `SPEC-APP-SHARED-CONFIRM-MODAL`)
  - Flow Spec: `FLOW-{SITE}-{FLOWNAME}` ➔ file `<site>-<flowname>-e2e-spec.md` (VD: `FLOW-APP-SUBSCRIPTION-UPGRADE`)
  - *(Linter luôn dựng bảng ánh xạ động `Doc ID ➔ file path` trong bộ nhớ, không ép công thức map chuỗi cứng từ `Doc ID` sang tên file.)*
- **Tiền tố ID trong file:**
  - `ST-xx` (`§3`), `FLD-xx` (`§4.1` & `§4.2` — **đánh liên tục toàn file, tuyệt đối không reset**), `BR-xx` (`§5`), `MSG-xx` (`§6`), `AC-xx` (`§7`), `E2E-AC-xx` (Flow `§4`), `AS-xx` & `OBS-xx` (`§8` / Flow `§5`), `DL-xx` (`§D`), `OP-xx` (`§E`), `OUT-xx` (`§F.1`), `CALC-xx` (`§F.2`).
- **Tính bất biến:** Không đánh lại số ID cũ; chỉ thêm mới vào cuối dãy; ID bị bỏ giữ nguyên dòng và đánh dấu `Deprecated (v<x.y>, <lý do>)`. Nếu ý nghĩa đổi hẳn ➔ Deprecate ID cũ và tạo ID mới. `Ref` không được trỏ vào ID `Deprecated`.
- **Cú pháp tham chiếu & Nhãn nguồn bằng chứng thống nhất:**
  - `OBS-xx`: **bắt buộc dùng ngoặc vuông `[OBS-xx]`** khi gắn inline tại dòng `FLD`/`BR`/`MSG`/`AC`/`ST` tương ứng.
  - `AS-xx`: ghi trần **`AS-xx`** trong cột `Ref`/`Ảnh hưởng tới`, hoặc đặt trong ngoặc tròn **`(AS-xx)`** khi nhắc trong câu văn bản. **Không** gán `AS-xx` vào `Ref` của `AC-xx` đã kiểm chứng độc lập (gây block oan Automation).
  - **`[DOM-only]` (Nhãn ngoại lệ — chống nhầm Dead JS Code với Runtime):** Mặc định mọi dòng không gắn nhãn đều hiểu là đã **quan sát & kiểm chứng thực tế tại runtime** trên trình duyệt. **Chỉ gắn nhãn `[DOM-only]`** ngay tại dòng `ST`/`FLD`/`BR`/`MSG`/`§A` nào chỉ đọc được từ DOM ẩn hoặc script tĩnh mà **chưa kích hoạt thực tế ở runtime** — đồng thời bắt buộc đi kèm `AS-xx` (nếu thiếu điều kiện kích hoạt) hoặc `[OBS-xx]` `OBS-Anomaly` (nếu đã thử đúng điều kiện UI mà dead handler không chạy). Trong `/spec-to-testcase`, mọi TC phụ thuộc mục `[DOM-only]` bắt buộc đặt **`Auto: Blocked ([CL-xx], dom-only)`**.

---

## 5. Phân Loại 3 Nhãn Điểm Mở (`§8` / Flow `§5`)
| Loại | Định nghĩa | Yêu cầu gắn inline | Tác động tới `/spec-to-testcase` |
|---|---|---|---|
| `OBS-Legacy` | Hành vi cũ/UX chưa mượt nhưng chạy ổn định nhiều năm, chưa gây lỗi nghiệp vụ (VD: wording chưa thống nhất, reload mất filter) | Khuyến khích gắn `[OBS-xx]` | **Không block.** Chấp nhận làm Regression Baseline (`Auto: Yes`, kèm chú thích `OBS-xx (Baseline)`) |
| `OBS-Anomaly` | Nghi bug rõ ràng (HTTP 500, lỗi console nghiêm trọng, hở phân quyền, sai tính toán, dấu `*` lệch hành vi chặn thực tế, hoặc **UI lệch Server Code** khi chạy Hybrid) | **Bắt buộc** gắn `[OBS-xx]` nếu `Ảnh hưởng tới` trỏ vào ID cụ thể (`FLD`/`BR`/`MSG`/`AC`/`ST`) | Đánh `Auto: Blocked ([CL-xx], known-issue: OBS-xx)`. **Cấm** khóa bug vào bộ hồi quy tự động |
| `AS` | Logic ẩn không quan sát trực tiếp được qua UI (cron job, giới hạn gói cước, session timeout, nội dung email, rule backend chưa đọc code) | Ghi `(AS-xx)` trong văn bản hoặc `AS-xx` ở cột `Ref` | **Block cục bộ** đúng TC phụ thuộc `AS` đó; TC độc lập khác vẫn `Auto: Yes` |

---

## 6. Từ Vựng Chuẩn (Controlled Vocabulary / Enum)
- **Loại Spec (`§0`):** `As-Is (URL Survey)` | `To-Be (Requirement)` | `Flow (E2E)`
- **Vòng đời Trạng thái tài liệu (`§0` — 1 trục duy nhất):**
  - `Draft`: Agent hoặc QA vừa sinh/cập nhật *(Agent **chỉ được** đặt `Draft`)*.
  - `Reviewed`: QA Reviewer đã rà soát & verify mù theo `REVIEW-CHECKLIST.md`.
  - `Approved-Baseline`: QA Lead xác nhận Spec phản ánh đúng hệ thống đang chạy ➔ **đủ điều kiện sinh Test Case & Automation làm Regression Baseline**.
  - `Approved-Confirmed`: **Dev** đã xác nhận các điểm mở `§8` (không cần PO). Cột `Duyệt` = QA Lead, dòng `Dev confirm` ghi người/ngày Dev trả lời.
  - `Deprecated`: Màn hình/tính năng đã ngừng vận hành.
- **Quy tắc Tag Changelog & Tăng `Spec version` (`§0`):**
  - `[content]`, `[resolve]`, `[deprecate]` ➔ **tăng minor version** (`1.0` ➔ `1.1`) và đưa `Trạng thái` về **`Draft`**.
  - `[review]` ➔ **giữ nguyên `Spec version`** và nâng `Trạng thái` (`Draft` ➔ `Reviewed` ➔ `Approved-Baseline` / `Approved-Confirmed`).
  - `[tech]` ➔ chỉ sửa `§B.1` (`DOM Hooks`), **giữ nguyên `Spec version` và giữ nguyên trạng thái duyệt hiện hành**.
- **Cách mở (`§1.2`):** `Cùng tab` | `Tab mới` | `Modal` | `Redirect` | `Download`
- **Bắt buộc (`§4.1`):** `Y` | `N` | `-`
  - **Định nghĩa `Bắt buộc = Y`:** Căn cứ theo **thực tế hệ thống chặn khi bỏ trống**. Nếu UI có dấu `*` nhưng bỏ trống vẫn submit được, hoặc UI không có dấu `*` nhưng bỏ trống bị chặn ➔ ghi theo hành vi thực tế và gắn **`OBS-Anomaly`** ở `§8`.
- **Sort (`§4.2`):** `Y` | `N`
- **Loại thông báo (`§6`):** `Inline` | `Toast` | `Modal` | `Confirm` | `Success` | `Native`
  - *(Dùng **`Native`** cho HTML5 validation bubble mặc định của trình duyệt và `window.alert()`; dùng **`Confirm`** cho hộp thoại xác nhận `window.confirm()` hoặc modal xác nhận 2 nút.)*
- **Nguồn thông báo (`§6`):** `Client` | `Server` *(xác định trực tiếp qua tab Network khi kích hoạt thông báo: không gửi request = `Client`, có request/response từ server = `Server`; chỉ ghi `Client/Server` khi cùng 1 message kích hoạt ở cả hai tầng)*.
- **Loại AC (`§7`):** `Happy Path` | `Auth` | `State` | `Resilience` | `Cross-Screen` | `Edge`
- **Priority AC (`§7` — đồng bộ `/spec-to-testcase`):**
  - `High`: Happy Path, chức năng chính, phân quyền/Feature Gate, chặn nghiệp vụ cốt lõi.
  - `Medium`: State phức tạp, Resilience, Cross-Screen, Edge case quan trọng.
  - `Low`: Hiển thị trạng thái ban đầu, Tooltip, điều hướng phụ.
- **Trạng thái Điểm mở (`§8` / Flow `§5`):**
  - `Open`: Chưa có câu trả lời xác nhận.
  - `Confirmed`: Dev đã trả lời xác nhận, **nhưng chưa cập nhật lại vào `§4.1`/`§5`/`§6`/`§7`** *(vẫn giữ block ở `/spec-to-testcase`)*.
  - `Resolved`: Đã cập nhật xong vào nội dung Spec tương ứng ➔ **mở khóa `Auto: Blocked` khi chạy lại delta**.
  - `Won't Fix`: Dev chốt không sửa *(giữ `Auto: Blocked (known-issue: OBS-xx, Won't Fix)`; chỉ mở `Auto: Yes` nếu QA Lead chuyển loại sang `OBS-Legacy`)*.

---

## 7. Hybrid DSL Cho Cột `Quy tắc / Hành vi cấp field` (`§4.1`)
Dùng bộ từ khóa gọn cho ràng buộc phổ biến kết hợp mô tả tiếng Việt ngắn cho rule phức tạp và hành vi kích hoạt của Button/Link (không ép DSL cứng gây khó đọc):
- **Ràng buộc giá trị:** `len:min-max` (VD: `len:1-25`), `range:min-max` (VD: `range:1-50`), `min-count:N`, `max-count:N` (VD: số tag/category/item chọn), `fmt:email|url|date|int|decimal`, `trim:Y|N`, `fullwidth:allow|convert|reject`, `forbid-chars:...`, `ext:jpg,png,eps`, `max-size:10MB`, `readonly`, `disabled`.
- **Thời điểm & hành vi validate (bắt buộc ghi khi có validation; chỉ ghi khi đã probe thực tế, chưa thử ghi `AS-xx`):** `on:change|input|blur|submit`, `block-input:Y|N` *(có chặn nhập vượt ngưỡng không)*, `clear-on-err:Y|N` *(có tự xóa input/file khi sai không)*, `recover:input|blur|submit` *(sửa lại đúng thì lỗi tắt ngay hay sau lần submit kế tiếp)*.
- Ví dụ field nhập liệu: `len:1-25; trim:Y; on:input+submit; block-input:N; recover:input; đếm cả ký tự full-width, vượt 25 đổi bộ đếm sang cảnh báo`.
- Ví dụ file upload: `ext:jpg; max-size:10MB; on:change+submit; clear-on-err:Y; vượt 10MB bật cảnh báo ngay lúc chọn và xóa file`.
- Ví dụ Button/Link: `Click gọi lưu cấu hình và khóa nút trong lúc chờ phản hồi` hoặc `Điều hướng cùng tab sang màn sửa; chỉ hiển thị khi bản ghi ở trạng thái cho phép sửa`.
