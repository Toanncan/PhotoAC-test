# Checklist Khảo Sát Chi Tiết Theo Loại Component (`v2.2` — Reference)

> Tra cứu nhanh khi gặp loại thành phần tương ứng trên trình duyệt (chỉ nạp khi cần; chỉ ghi vào Spec những gì áp dụng và quan sát được, bỏ qua dòng không áp dụng).

---

## 1. Component Cơ Bản
| Loại field | Cần kiểm tra / ghi nhận |
|---|---|
| Text / Textarea | `required` (dấu `*` vs chặn thực tế), `maxlength`/`minlength`, placeholder, `trim` khoảng trắng đầu-cuối & toàn khoảng trắng (kể cả full-width `\u3000`), quy tắc đếm CJK/full-width (`1` hay `2` ký tự) & có auto-convert full-width ➔ half-width không, ký tự đặc biệt/HTML, bộ đếm & text gợi ý động nguyên văn, `Enter`/IME |
| Number | `min`/`max`/`step`, nhập chữ, số âm / `0` / thập phân, dấu phân cách hàng nghìn, số full-width (`１２３` có tự đổi sang `123` hay bị từ chối) |
| Date / Time | Định dạng hiển thị, `min`/`max`, quá khứ/tương lai, múi giờ, nhập tay hay chỉ chọn picker |
| File upload | `accept`, giới hạn dung lượng/số lượng, file sai định dạng, hiển thị tên/preview, xóa/đổi file, tiến trình tải lên |
| Select / Dropdown | Toàn bộ options dạng `Label (value)` (>10 options tách khối dưới bảng `§4.1`, cấm `...`), giá trị mặc định, option `disabled`, phụ thuộc field khác (cascading) |
| Checkbox / Radio | Mặc định, bắt buộc chọn, loại trừ lẫn nhau, hiệu ứng ẩn/hiện field khác, kiểm tra bẫy `label[for]` che `<input>` (Bootstrap `custom-control`) |
| Button / CTA | Điều kiện enable/disable, trạng thái loading khi xử lý, double-click, hành vi kích hoạt / điều hướng (ghi gọn ở `§4.1` & chi tiết ở `§A`) |
| Link | URL đích, cùng tab hay `target="_blank"`, link ngoài, điều kiện hiển thị |
| Table / List | Cột, Kiểu dữ liệu, Format, Sort (`Y`/`N`), Default sort, Filter/Search, Pagination/Page size, Empty state (0 dữ liệu & tìm không có kết quả) |
| Modal / Dialog / Popover | Trigger mở, đủ 4 cơ chế đóng (`×` / `Cancel` / click backdrop / phím `ESC`), đóng rồi mở lại có **giữ hay reset** dữ liệu form, phân biệt Bootstrap Modal vs Native `window.alert()`/`window.confirm()` (ghi nguyên văn text), kiểm tra `iframe` bên trong |
| Form Error Presentation | Báo đồng loạt mọi lỗi hay dừng ở lỗi đầu tiên, có auto-scroll/focus tới field lỗi không, có bật modal tổng hợp lỗi (vd `#modal-error`) hay tô màu nền vùng lỗi không, hành vi `recover` khi sửa lại hợp lệ |

---

## 2. Component Nâng Cao
| Loại component | Cần kiểm tra / ghi nhận |
|---|---|
| Rich Text Editor | Danh sách toolbar (bold/italic/link/image/list), paste từ Word/HTML ngoài, giới hạn ký tự (tính text thuần hay cả thẻ HTML), sanitize thẻ `<script>` |
| Autocomplete / Typeahead | Số ký tự tối thiểu kích hoạt gợi ý, độ trễ debounce, chọn bằng bàn phím (`↑`/`↓`/`Enter`), nhập tự do không có trong gợi ý có cho lưu không, trạng thái không tìm thấy |
| Date-range Picker | Ràng buộc `Start <= End`, khoảng thời gian tối đa (VD: tối đa 90 ngày), preset nhanh (7 ngày/30 ngày), hành vi khi chỉ chọn 1 đầu |
| Drag & Drop | Vùng thả hợp lệ (upload file hoặc kéo đổi thứ tự item), giới hạn số item/file, hành vi thả sai vùng/sai định dạng, có lưu thứ tự sau reload không |
| Infinite Scroll | Số item mỗi batch tải thêm, chỉ báo loading ở cuối danh sách, điểm dừng hết dữ liệu (end-of-list), hành vi giữ vị trí khi Back từ trang chi tiết |
| Tab / Accordion | Tab mặc định, chuyển tab có đổi URL hash/query không, có tải dữ liệu lazy theo tab không, dữ liệu form ở tab cũ có giữ khi chuyển tab không, cho mở nhiều accordion cùng lúc hay chỉ 1 |
| Chart / Biểu đồ | Loại biểu đồ, trục X/Y & đơn vị, tooltip khi hover, bật/tắt legend, bộ lọc thời gian tác động lên chart, trạng thái không có dữ liệu (`0`) |
| Trường tính toán (Calculated Field) | **Bắt buộc ghi rõ công thức tính**, quy tắc làm tròn (lên/xuống/tới đơn vị tiền tệ), thời điểm cập nhật lại (realtime vs sau submit), và **1 ví dụ cụ thể `input → output`** *(dùng số liệu giả, không chép dữ liệu runtime thật)* |
| Automation Interaction Traps (ghi `§B.1`) | Bắt buộc phát hiện và ghi chú: `label[for]` che `<input>` (Bootstrap `custom-control`), hidden input cần sự kiện `keyup`/`change` (như `jpostal`), wrapper widget (`Select2`, `jQuery Tag Editor`), `iframe`, overlay `pointer-events: none` / `bg-opacity`, native `alert`/`confirm` |

---

## 3. Hành Vi Theo Thời Gian & Đồng Thời (Time-based & Concurrency)
| Cơ chế | Cần kiểm tra / ghi nhận |
|---|---|
| Countdown / Timer | Thời lượng đếm ngược, trạng thái nút/CTA trước và sau khi về `0`, hành vi khi F5 hoặc chuyển tab trình duyệt (tạm dừng hay chạy tiếp theo server) |
| Polling | Chu kỳ gọi lại (giây), endpoint polling (ghi `§B.2`), điều kiện dừng polling (khi đổi trạng thái hoặc rời trang) |
| Auto-refresh | Tần suất làm mới tự động, có giữ bộ lọc/vị trí cuộn hiện tại khi làm mới không |
| Debounce Search | Độ trễ (ms) sau khi ngừng gõ mới gọi request, có hủy request cũ nếu gõ tiếp nhanh không |
| Multi-tab / Concurrency | Mở cùng 1 bản ghi/giỏ hàng ở 2 tab và sửa/submit song song: bản ghi sau ghi đè (last-write-wins) hay báo xung đột (`409` / khóa lạc quan); nếu không kiểm chứng được ➔ ghi `AS-xx` |

---

## 4. Export / Download File & Transactional Email (ghi vào `§F.1`)
Khi màn hình có nút xuất file (CSV, Excel, PDF) hoặc gửi Email cần đối soát, kiểm tra và ghi nhận đủ 4 thông tin:
1. **Quy tắc đặt tên file / Subject email:** Pattern tên file tải về (VD: `receipt_no_<id>.pdf`, `report_YYYYMMDD.csv`) hoặc Subject nguyên văn của email.
2. **Cấu trúc cột / vùng nội dung chính:** Danh sách tên cột gốc theo đúng thứ tự (CSV/Excel), các vùng dữ liệu bắt buộc (PDF), hoặc các trường giá trị bắt buộc khớp (mã đơn, số tiền, kỳ hạn trong Email).
3. **Encoding & Delimiter (với CSV/Text):** `UTF-8` (có BOM hay không) hay `Shift-JIS` (thường gặp ở hệ thống Nhật), ký tự ngăn cách `,` hay tab.
4. **Định dạng ngày / số & Scope xuất:** Format ngày (`YYYY-MM-DD`, `YYYY/MM/DD`), xuất toàn bộ dữ liệu theo bộ lọc hiện tại hay chỉ trang đang xem; hành vi khi `0` kết quả (disable nút hay xuất file rỗng chỉ có header).

---

## 5. Search / Filter Toolbar & Query Params (ghi vào `§1.3`, `§4.1`, `§4.2`, `§5`)
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Thanh tìm kiếm & Sticky Header | Tìm từ khóa đơn / nhiều từ khóa (AND/OR), khoảng trắng full-width, nút xóa nhanh (Reset), hành vi hiện/ẩn Sticky Search khi cuộn |
| Bộ lọc (Toolbar / Detailed Filter) | Danh sách filter & giá trị query param (`§1.3`), chip/badge filter đang chọn, xóa từng badge vs Reset tất cả, quy tắc loại trừ lẫn nhau (Mutual exclusion) |
| Bảo toàn trạng thái qua Sort & Pagination | Đổi trang (`page=2`) có giữ nguyên bộ lọc & tiêu chí sắp xếp không; đổi bộ lọc có tự reset về trang `1` không; hành vi khi truyền param rác/biên trên URL |
| Giới hạn tìm kiếm & Feature Gate theo Role | Giới hạn lượt/ngày, modal hết lượt theo từng Role, tùy chọn sort/số lượng hiển thị bị khóa theo gói, hành vi click item kết quả (QuickView vs mở trang chi tiết) |
| Empty state & Tìm kiếm nâng cao | Kết quả `0` bản ghi, từ khóa gợi ý / tìm bằng ảnh / bộ lọc đặc thù theo từng site (đối chiếu `project_profile.md §8.5` và Feature Catalog) |

---

## 6. Pricing, Checkout & Subscription (ghi vào `§1.1`, `§5`, `§A`, `§F`)
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Ma trận gói & Giá (`§F.2`) | Danh sách gói/chu kỳ, giá gốc vs giá khuyến mãi/Time Sale, quy tắc áp dụng thuế & làm tròn, giá kỳ đầu vs giá gia hạn kỳ sau, chiết khấu theo số lượng (nếu có) |
| Ràng buộc Phương thức thanh toán × Gói | Phương thức nào bị ẩn/khóa với gói nào, điều kiện mở form thanh toán theo Role/trạng thái gói hiện tại, modal chặn đăng ký trùng |
| Trình tự Checkout nhiều bước | Lưu dữ liệu giữa các bước (`Campaign ➔ Confirm ➔ Complete`), hành vi nút `Back` / bỏ dở giữa chừng, khảo sát bắt buộc ở màn xác nhận, chống double-submit |
| Modal ngữ cảnh & Cổng bảo mật | Modal theo timezone/khu vực (và khóa nhớ `localStorage`/`cookie`), CAPTCHA/3DS, nhánh chờ duyệt vs kích hoạt tức thì |
| Hậu thanh toán (`§2`, `§A`, `§F.1`) | Thay đổi quyền/Header/Profile, bản ghi hóa đơn/biên nhận phát sinh, nội dung email xác nhận (`OUT-xx`); trên Staging chạy hoàn tất **sau khi user xác nhận từng lần** |

---

## 7. Download & Quota Matrix (ghi vào `§D` với mã `DL-xx`; tuân thủ quy tắc cô lập dữ liệu ở `project_profile.md §8`)
Với mỗi Role áp dụng (khai báo trong `project_profile.md §2`) ghi nhận:
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Định dạng / Biến thể tải về | Nút/kích thước/định dạng nào hiện, enable/disable, kết quả (tải ngay / qua bước trung gian-quảng cáo / redirect login-signup), tên file & kích thước/độ phân giải |
| Hạn mức (Quota) | Giới hạn theo ngày/định dạng, hiển thị bộ đếm còn lại, thông báo khi hết hạn mức (không đốt hạn mức tài khoản dùng chung ➔ chưa kiểm chứng được ghi `AS-xx`) |
| Tải hàng loạt & Tính năng bổ trợ | Hành vi theo Role, tooltip/popup chặn nguyên văn, công cụ liên kết hoặc lưu tài nguyên (chi tiết theo từng site xem `project_profile.md §8.5`) |
| Mua bản quyền bổ sung / Thanh toán | Popover/modal theo Role; chạy hoàn tất trên Staging **sau khi user xác nhận từng lần** (nêu gói/số tiền/thẻ test); ghi kết quả, email/hóa đơn, thay đổi quyền vào `§2`/`§A`/`§F` |
| Lịch sử tải về | Bản ghi sinh ra sau khi tải, thứ tự sắp xếp, thông tin hiển thị |
| Xác minh dữ liệu mục tiêu | Đối chiếu định danh/link tác giả mục tiêu theo `project_profile.md §8.1` trước khi kích hoạt thao tác tải |

---

## 8. Content / Item CRUD Lifecycle (ghi vào `§E` với mã `OP-xx`; tài khoản test do user cấp)
| Hạng mục | Cần kiểm tra / ghi nhận |
|---|---|
| Upload / Tạo mới | `accept`, định dạng/magic header/hệ màu/dung lượng/kích thước ảnh tối đa-tối thiểu, số file tối đa, metadata & thứ tự validation, tiến trình loading, trạng thái sau khi tạo |
| Danh sách quản lý | Cột (`§4.2`), bộ lọc trạng thái, sort, phân trang, tập nút hành động theo từng trạng thái (chuyển tiếp trạng thái chi tiết ghi ở `§C`, không lặp lại ở `§E`) |
| Edit (Chỉnh sửa) | Điều kiện hiển thị nút sửa, trường nào sửa được vs chỉ đọc theo từng chế độ/trạng thái (`§1.3`), kết quả lưu & hiệu ứng lên trạng thái duyệt |
| Delete (Xóa) | Nhánh xóa trực tiếp vs xóa qua modal yêu cầu/xác nhận (theo trạng thái/thời hạn), thông báo xác nhận nguyên văn, kết quả danh sách & bộ đếm sau xóa |
| Dữ liệu thử & Dọn dẹp | Đọc ngưỡng từ chính màn upload trước khi dùng bộ file chuẩn (`project_profile.md §8.3`); tuân thủ phạm vi dữ liệu được phép thao tác trong `project_profile.md §8.2`; ghi bản ghi đã tạo/sửa/xóa vào `§2` |
