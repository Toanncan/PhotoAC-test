# Checklist Khảo Sát Chi Tiết Theo Loại Component (`v1.0` — Reference)

> Tra cứu nhanh khi gặp loại thành phần tương ứng trên trình duyệt (chỉ nạp khi cần; chỉ ghi vào Spec những gì áp dụng và quan sát được, bỏ qua dòng không áp dụng).

---

## 1. Component Cơ Bản
| Loại field | Cần kiểm tra / ghi nhận |
|---|---|
| Text / Textarea | Bắt buộc nhập (dấu `*` vs chặn thực tế), giới hạn ký tự trên UI vs server *(phân biệt UI không chặn vs đã kiểm chứng cắt chuỗi server)*, placeholder, cắt khoảng trắng đầu-cuối & toàn khoảng trắng (kể cả `\u3000`), quy tắc đếm CJK/full-width (`1` hay `2` ký tự) & tự đổi full-width ➔ half-width, ký tự đặc biệt/HTML, bộ đếm & text gợi ý động nguyên văn, `Enter`/IME |
| Number | `min`/`max`/`step`, nhập chữ, số âm / `0` / thập phân, dấu phân cách hàng nghìn, số full-width (`１２３` có tự đổi sang `123` hay bị từ chối) |
| Date / Time | Định dạng hiển thị, `min`/`max`, quá khứ/tương lai, múi giờ, nhập tay hay chỉ chọn picker |
| File upload | Định dạng cho phép, giới hạn dung lượng/số lượng, file sai định dạng/magic header, hiển thị tên/preview, xóa/đổi file, tiến trình tải lên |
| Select / Dropdown | Đủ 100% nhãn hiển thị nguyên văn ở `§4.1` (cấm cắt `...`/`v.v.`, đẩy bảng `value` lệch sang `_dom/`), giá trị mặc định, option bị khóa, phụ thuộc field khác (cascading) |
| Checkbox / Radio | Mặc định, đủ 100% nhãn hiển thị nguyên văn ở `§4.1`, đối chiếu `id` vs `value` (ghi bảng đầy đủ & chênh lệch vào `_dom/`), bắt buộc chọn, loại trừ lẫn nhau, hiệu ứng ẩn/hiện field khác, kiểm tra bẫy `label[for]` / `custom-control-input` che pointer-events |
| Button / CTA | Điều kiện bật/khóa, trạng thái đang xử lý (loading), double-click, hành vi kích hoạt / điều hướng (ghi gọn ở `§4.1`; chi tiết API/mutation & `Repeatability` ở `_dom/` Mục 3) |
| Link / Thumbnail | URL đích, cùng tab hay `target="_blank"`, link ngoài, điều kiện hiển thị; với ảnh thumbnail trên danh sách ghi rõ có click được không và mở đi đâu |
| Table / List / Card | Cột dữ liệu (`§4.2`), dòng chỉ đọc cố định ngoài accordion/card, Kiểu dữ liệu, Format, Sort (`Y`/`N`), Default sort, Filter/Search, Pagination/Page size, Empty state (`0` dữ liệu & tìm không có kết quả), và **Card/Row Container Scope (`SCOPE-01`)** trong `-dom.md` |
| Modal / Dialog / Popover | Trigger mở, đủ 4 cơ chế đóng (`×` / Cancel / click backdrop / phím `ESC`), đóng rồi mở lại **giữ hay reset** dữ liệu form, hành vi phím **`Enter` trong ô input bên trong Modal** (tránh submit nhầm form cha) & phân trang kết quả trong modal (nếu có), **label gốc của mọi trường chỉ đọc đối chiếu bên trong modal (`§4.2`)**, text link gốc trong popover, phân biệt Bootstrap Modal vs Native `window.alert()`/`window.confirm()`, kiểm tra `iframe` |
| Form Error Presentation | Báo đồng loạt mọi lỗi hay dừng ở lỗi đầu tiên, có auto-scroll/focus tới field lỗi không, có bật modal tổng hợp lỗi hay tô màu nền vùng lỗi không, hành vi `recover` khi sửa lại hợp lệ |

---

## 2. Component Nâng Cao
| Loại component | Cần kiểm tra / ghi nhận |
|---|---|
| Rich Text Editor | Danh sách toolbar, paste từ Word/HTML ngoài, giới hạn ký tự (text thuần hay cả thẻ HTML), sanitize thẻ `<script>` |
| Autocomplete / Typeahead | Số ký tự tối thiểu kích hoạt gợi ý, độ trễ debounce, chọn bằng bàn phím (`↑`/`↓`/`Enter`), nhập tự do không có trong gợi ý có cho lưu không, trạng thái không tìm thấy |
| Date-range Picker | Ràng buộc `Start <= End`, khoảng thời gian tối đa, preset nhanh, hành vi khi chỉ chọn 1 đầu |
| Drag & Drop | Vùng thả hợp lệ, giới hạn số item/file, hành vi thả sai vùng/sai định dạng, có lưu thứ tự sau reload không |
| Infinite Scroll | Số item mỗi batch tải thêm, chỉ báo loading, điểm dừng hết dữ liệu, hành vi giữ vị trí khi Back |
| Tab / Accordion | Tab mặc định, chuyển tab có đổi URL hash/query không, lazy load theo tab, dữ liệu form tab cũ có giữ không, cho mở nhiều accordion cùng lúc hay chỉ 1 |
| Chart / Biểu đồ | Loại biểu đồ, trục X/Y & đơn vị, tooltip khi hover, bật/tắt legend, bộ lọc thời gian, trạng thái `0` |
| Trường tính toán (Calculated Field) | **Bắt buộc ghi rõ công thức tính (`§C.2`)**, quy tắc làm tròn, thời điểm cập nhật lại, và **1 ví dụ giả `input → output`** |
| Automation Interaction Traps (ghi `_dom/<slug>-dom.md`) | Bắt buộc phát hiện và ghi chú: `label[for]` che `<input>` hoặc ngược lại `<input>` che `<label>`, hidden input cần `keyup`/`change`, wrapper widget (`Select2`, `jQuery Tag Editor`), `iframe`, overlay `pointer-events: none`, native `alert`/`confirm`, duplicate `id`, và **Card/Row Scope** |

---

## 3. Hành Vi Theo Thời Gian & Đồng Thời (Time-based & Concurrency)
| Cơ chế | Cần kiểm tra / ghi nhận |
|---|---|
| Countdown / Timer | Thời lượng đếm ngược, trạng thái nút trước và sau khi về `0`, hành vi khi F5 hoặc chuyển tab |
| Polling | Chu kỳ gọi lại (giây), endpoint polling (`_dom/` Mục 3), điều kiện dừng polling |
| Auto-refresh | Tần suất làm mới tự động, có giữ bộ lọc/vị trí cuộn hiện tại không |
| Debounce Search | Hành vi đợi ngừng gõ mới tìm, có hủy request cũ nếu gõ tiếp nhanh không *(thông số kỹ thuật `ms` ghi vào `_dom/` Mục 4, không đưa vào Business Spec)* |
| Multi-tab / Concurrency | Mở cùng 1 bản ghi/giỏ hàng ở 2 tab và sửa/submit song song: last-write-wins hay báo xung đột (`409`); chưa kiểm chứng ➔ ghi `AS-xx` |

---

## 4. Export / Download File & Transactional Email (ghi vào `§C.1`)
Khi màn hình có xuất file (CSV, Excel, PDF) hoặc gửi Email cần đối soát, kiểm tra đủ 4 thông tin:
1. **Quy tắc đặt tên file / Subject email:** Pattern tên file tải về hoặc Subject nguyên văn của email.
2. **Cấu trúc cột / vùng nội dung chính:** Tên cột gốc theo đúng thứ tự (CSV/Excel), vùng dữ liệu bắt buộc (PDF), hoặc trường giá trị bắt buộc khớp (Email).
3. **Encoding & Delimiter (CSV/Text):** `UTF-8` (BOM hay không) hay `Shift-JIS`, ký tự ngăn cách `,` hay tab.
4. **Định dạng ngày / số & Scope xuất:** Format ngày, xuất toàn bộ theo bộ lọc hay chỉ trang hiện tại; hành vi khi `0` kết quả.

---

## 5. Search / Filter Toolbar, Query Params & State Preservation (`§1.3`, `§4.1`, `§4.2`, `§5`)
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Thanh tìm kiếm & Sticky Header | Tìm từ khóa đơn / nhiều từ khóa (AND/OR), khoảng trắng full-width (`\u3000`), ký tự đặc biệt (`&`, `#`), nút xóa nhanh, Sticky Search khi cuộn |
| Bộ lọc (Toolbar / Panel) | Danh sách filter & giá trị query param (`§1.3`), thời điểm áp dụng (tức thì vs khi đóng panel), chip/badge filter đang chọn, loại trừ lẫn nhau |
| **State Preservation Matrix (Bắt buộc probe)** | Đổi từng điều khiển (`keywords`, `sort`, `order`, `limit`, `narrow`) khi đang ở `page=2` và đang có từ khóa/bộ lọc: **(1) có giữ nguyên các điều kiện khác không, (2) có reset về `page=1` không**; thao tác item (đổi ảnh đại diện, bấm `いいえ` hủy xóa) có giữ hay xóa query params hiện tại không |
| Giới hạn tìm kiếm & Feature Gate theo Role | Giới hạn lượt/ngày, modal hết lượt theo từng Role, tùy chọn sort/số lượng hiển thị bị khóa theo gói, click item (QuickView vs Detail) |
| Empty state & Tìm kiếm nâng cao | Kết quả `0` bản ghi, từ khóa gợi ý / tìm bằng ảnh / bộ lọc đặc thù theo từng site (đối chiếu `project_profile.md §8.5` sau Pass 2) |

---

## 6. Pricing, Checkout & Subscription (`§1.1`, `§5`, `§C`, `_dom/` Mục 3)
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Ma trận gói & Giá (`§C.2`) | Danh sách gói/chu kỳ, giá gốc vs khuyến mãi/Time Sale, quy tắc thuế & làm tròn, giá kỳ đầu vs gia hạn |
| Ràng buộc Phương thức thanh toán × Gói | Phương thức ẩn/khóa theo gói, điều kiện mở form theo Role/trạng thái gói hiện tại, modal chặn đăng ký trùng |
| Trình tự Checkout nhiều bước | Lưu dữ liệu giữa các bước (`Step 1 ➔ Confirm ➔ Complete`), hành vi `Back` / bỏ dở, khảo sát bắt buộc, chống double-submit |
| Modal ngữ cảnh & Cổng bảo mật | Modal theo timezone/khu vực (khóa `localStorage`/`cookie`), CAPTCHA/3DS, nhánh chờ duyệt vs kích hoạt tức thì |
| Hậu thanh toán (`§2`, `§C.1`, `_dom/` Mục 3) | Thay đổi quyền/Header/Profile, bản ghi hóa đơn, email xác nhận (`OUT-xx`); trên Staging chạy hoàn tất **sau khi user xác nhận từng lần** |

---

## 7. Download & Quota Matrix (`§B` — `DL-xx`; tuân thủ `project_profile.md §8`)
Với mỗi Role áp dụng ghi nhận:
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Định dạng / Biến thể tải về | Nút/kích thước/định dạng hiện/ẩn, enable/disable, kết quả (tải ngay / qua trung gian-quảng cáo / redirect login), tên file & kích thước |
| Hạn mức (Quota) | Giới hạn theo ngày/định dạng, bộ đếm còn lại, thông báo hết hạn mức (không đốt hạn mức tài khoản dùng chung ➔ ghi `AS-xx`) |
| Tải hàng loạt & Tính năng bổ trợ | Hành vi theo Role, tooltip/popup chặn nguyên văn, công cụ chỉnh sửa/tích hợp liên kết trong hệ sinh thái *(xem `project_profile.md §8` nếu có)* |
| Mua bản quyền bổ sung / Thanh toán | Popover/modal theo Role; chạy hoàn tất trên Staging **sau khi user xác nhận từng lần** |
| Lịch sử tải về & Xác minh đối tượng mẫu | Bản ghi sinh ra sau khi tải; đối chiếu định danh/link đối tượng mẫu theo `project_profile.md §8` trước khi kích hoạt tải |

---

## 8. Content / Item CRUD Lifecycle (`§1.3`, `§2`, `§4.1`, `§5`, `_dom/` Mục 3)
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Upload / Tạo mới (`§4.1`, `_dom/` Mục 3) | Định dạng/magic header/hệ màu/dung lượng/kích thước ảnh tối đa-tối thiểu, số file tối đa, metadata & thứ tự validation, tiến trình loading, trạng thái sau tạo |
| Danh sách & Quản lý (`§4.2`, `§5`, `§A`) | Cột (`§4.2`), bộ lọc trạng thái, sort, phân trang, **Decision Table `Trạng thái × Thời hạn ➔ Nút & Cảnh báo` (`§5`)**, vòng đời chuyển tiếp (`§A` chỉ giữ nếu Decision Table `§5` chưa phủ đủ) |
| Edit / Multi-Mode (`§1.3`, `§4.1`, `§5`) | Điều kiện hiển thị nút sửa; khi Create và Edit dùng chung 1 URL (VD `?mode=read`), khai báo tham số mode tại `§1.3`, giữ chung 1 Spec nếu trong Dual Size Budget và phân định khác biệt field ẩn/hiện, trường chỉ đọc (`§4.2`), nút submit/modal xác nhận bằng Decision Table `§5` |
| Delete (`§4.1`, `§5`, `_dom/` Mục 3) | Nhánh xóa trực tiếp vs xóa qua modal yêu cầu/xác nhận, thông báo nguyên văn (`§6`), kết quả danh sách & bộ đếm sau xóa |
| **Mutation Repeatability & Data Preservation (`§2`, `_dom/` Mục 3)** | Phân loại rõ tại `_dom/` Mục 3: `Reversible` (khôi phục sau khảo sát/test), `Self-Seeded` (tạo `qa_...` rồi xóa để giữ nguyên tổng bản ghi trên ngưỡng phân trang `limit`), hay `Irreversible-Depleting` (không hoàn tác & không tự tái tạo qua UI ➔ cảnh báo `Manual-Only` cho CI) |

---

## 9. Checklist Săn Bất Thường & Nghi Bug Chủ Động (Active Heuristic Bug Hunting — Pass 2.1b)
> Thực hiện an toàn trên Staging song song với Pass 2. Khi phát hiện nghi bug UI, **tuyệt đối không ghi thành kỳ vọng chuẩn** — gắn inline `[OBS-xx]` đúng vị trí phát sinh (cấm đưa vào `Then`/Kịch bản của `AC-xx`), ghi vào `§8` loại **`OBS-Anomaly`**, **`1 OBS = 1 vấn đề độc lập`**, viết ngắn `**Thực tế:** ... — **Kỳ vọng:** ...` cho Tester; chi tiết kỹ thuật cho Dev ánh xạ đúng mã `OBS-xx` tại **`_dom/` Mục 4**. Lỗi DOM Hygiene ẩn (trùng `id`, typo `<form>`) chỉ ghi `TECH-xx` tại **`_dom/` Mục 4**.

| Nhóm Heuristic Oracle | Cách kiểm tra chủ động an toàn trên Staging | Ví dụ nghi bug điển hình |
|---|---|---|
| **1. Self-Consistency** *(UI tự mâu thuẫn)* | Đối chiếu dấu `*`/`必須`, text hướng dẫn, placeholder, tooltip trên màn hình với hành vi chặn/tính toán thực tế; kiểm tra typo CJK (`口` vs `ロ`) | UI có dấu `必須` nhưng bỏ trống vẫn gửi lọt; nút đảo chiều đổi nhãn `昇順▲` nhưng thứ tự danh sách không đổi |
| **2. Math & Data Continuity** *(Số liệu & Xuyên màn)* | Kiểm tra phép tính trên UI (`税抜 + 消費税 = 税込`, chiết khấu %, bộ đếm `<N>件`) và đối chiếu giữa màn trước ➔ màn sau ➔ Email ➔ PDF | Giá Time Sale trang chọn gói lệch màn xác nhận; bộ đếm tổng không giảm sau khi xóa |
| **3. Save → Reload Round-Trip** *(Toàn vẹn sau lưu)* | Với form lưu dữ liệu `qa_`, nhập đúng biên `max`, khoảng trắng full-width `\u3000`, ký tự đặc biệt (`&`, `#`), CJK/HTML cơ bản, lưu rồi F5 Reload | Từ khóa chứa `&`/`#` bị cắt cụt khi tìm kiếm; Server âm thầm cắt chuỗi vượt giới hạn không báo lỗi |
| **4. Safe AuthZ & Param Tampering** *(Phân quyền & URL biên)* | Thử truy cập Direct URL theo các Role; thử query param rác (`page=0`, `limit=abc`, `sort=invalid`), **ID không tồn tại** (`no=99999999`), **ID sai trạng thái** hoặc **ID thuộc tài khoản test khác (Cross-account IDOR — chỉ đọc)** | Guest/Free truy cập lọt màn nội bộ; mở màn sửa/modal với ID của tài khoản khác vẫn đọc được dữ liệu; mở modal với ID không tồn tại nhưng không báo lỗi mà hiện form rỗng |
| **5. Silent Failure & DOM Hygiene** *(Sức khỏe kỹ thuật)* | Đối chiếu `anomalies` từ DOM Probe (`duplicateIds`, `brokenImages`, `deadLinks`) + Console/Network trong Pass 1 & Pass 2 | Tìm kiếm trả `0` kết quả làm lỗi trang trắng vùng kết quả (`OBS-Anomaly`); đóng modal không xóa trắng dữ liệu cũ (`OBS-Anomaly`); trùng `id="close"` giữa 2 modal (`TECH-xx` ở `_dom/` Mục 4) |
