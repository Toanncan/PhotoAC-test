# Đặc tả chức năng: Quản lý danh sách tác phẩm đã đăng (Mẫu chuẩn v2.2)

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | SPEC-IAC-CREATOR-UPLOAD-LIST-SAMPLE |
| Template version | v2.2 |
| Spec version | 1.0 |
| Loại Spec | As-Is (URL Survey) |
| Trạng thái | Approved-Baseline |
| Site & Locale | Illust-AC (`ja-JP`) |
| Môi trường & Host | Staging (`staging.ac-illust.example.com`) |
| Build/Version | Không xác định |
| Thiết bị / Browser / Viewport | Desktop — Chrome, 1920x1080 |
| Khảo sát (Người, ngày) | QA01, 2026-12-10 |
| Review (Người, ngày) | QA02, 2026-12-10 |
| Duyệt (Người, ngày) | QALEAD01, 2026-12-10 |
| Dev confirm (Người, ngày) | - |
| Tham chiếu requirement | Legacy Baseline (không có ticket gốc) |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | 2026-12-10 | QA01 | [content] Khởi tạo mẫu chuẩn vàng v2.2 | Draft |
| 1.0 | 2026-12-10 | QA02 | [review] Kiểm chứng mù đạt chuẩn | Reviewed |
| 1.0 | 2026-12-10 | QALEAD01 | [review] Xác nhận Baseline hệ thống hiện hành | Approved-Baseline |

## 1. Tổng quan chức năng (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `https://staging.ac-illust.example.com/creator/upload_lst.php` |
| URL Route & Query Params | `/creator/upload_lst.php?keywords=&sort=&limit=&narrow=&order=&page=` |
| Page Title / H1 & Header State | `<title>`: `投稿イラスト一覧｜イラストAC`; `<h1>`: `投稿イラスト一覧`; Header hiển thị tên tài khoản Creator đang đăng nhập và menu trái đang active tại `投稿イラスト一覧` |
| Role khảo sát | Creator, Guest |
| Điều kiện hệ thống lúc khảo sát (Survey Context) | Tài khoản Creator có tổng 12 tác phẩm (2 `審査中` gồm 1 bài mới đăng và 1 bài quá thời hạn, 10 `非公開` bị từ chối, 0 bài `公開`); không có banner campaign/feature flag đặc biệt trên màn hình này |
| Mục đích chức năng | Cho phép Creator tìm kiếm, lọc, xem trạng thái kiểm duyệt, bật/tắt giấy phép thương mại và gửi yêu cầu xóa tác phẩm đã đăng |
| Đường vào (Entry point) | Menu Creator bên trái ➔ `投稿イラスト一覧` |
| Console/Network | Đã kiểm tra — không phát sinh HTTP 5xx; ghi nhận tải bất đồng bộ Design AC ở Phụ lục B.2 |
| Ngoài phạm vi | Header/Footer dùng chung, luồng tạo nhóm `関連イラスト` đầy đủ |
| Chưa khảo sát được | Truy cập trực tiếp bằng tài khoản Downloader Free/Premium (`AS-01`); nhánh phản hồi lỗi server của `set_sell_ex.php` (`AS-04`) |

### 1.1 Truy cập & Phân quyền (Access & Behavior Matrix)
| Hành vi / Thành phần | Guest | Downloader Free | Downloader Premium | Creator |
|---|---|---|---|---|
| Truy cập trực tiếp URL | Redirect tới `/creator/?back_url=%2Fcreator%2Fupload_lst.php` | Chưa kiểm chứng (AS-01) | Chưa kiểm chứng (AS-01) | Truy cập đầy đủ màn hình `投稿イラスト一覧` |
| Thao tác `編集` / `削除` | Không truy cập được | Chưa kiểm chứng (AS-01) | Chưa kiểm chứng (AS-01) | Hiển thị theo trạng thái tác phẩm (`BR-01`) |

### 1.2 Màn hình liên kết
| Trigger (FLD) | Màn đích (Doc ID hoặc URL) | Cách mở | Data truyền / Điều kiện | Hành vi Back / Cancel |
|---|---|---|---|---|
| FLD-04 | `SPEC-IAC-CREATOR-UPLOAD` (`/creator/upload.php?mode=read&no=<id>`) | Cùng tab | Truyền `no=<id>`; chỉ bật khi tác phẩm ở `審査中` | Back về danh sách, đóng panel lọc nếu trước đó đang mở |
| FLD-05 | `/main/detail.php?id=<id>` | Tab mới | Truyền `id=<id>` | Đóng tab mới quay lại danh sách giữ nguyên vị trí |

### 1.3 URL Query Parameters & Chế độ màn hình (Modes)
| Param / Mode | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên | Ảnh hưởng UI (FLD/ST) |
|---|---|---|---|---|
| `keywords` | Chuỗi tìm kiếm (tiêu đề, tag, `素材 ID` 8 chữ số) | Rỗng | Rỗng hiển thị toàn bộ danh sách; chuỗi không khớp trả `0件` (`ST-02`) | Điền lại vào `FLD-01` |
| `sort` / `order` | `releasedate`, `dlrank`, `exlrank` / `desc`, `asc` | `releasedate` / `desc` | Giá trị không hợp lệ (`sort=invalid`) fallback về mặc định `releasedate`/`desc`, không lỗi 500 | Cập nhật thứ tự danh sách `FLD-09` |
| `limit` | `10`, `50`, `100`, `200` | `10` | `limit=0` và `limit=abc` fallback về mặc định `10`, không crash | Cập nhật số mục/trang và thanh phân trang |
| `narrow` | Rỗng (tất cả), `disp`, `-disp_reviewed`, `-disp_reviewing` | Rỗng | Giá trị không hợp lệ (`narrow=invalid`) trả về `0件` (`ST-02`), không lỗi 500 | Cập nhật danh sách và radio lọc trạng thái |
| `page` | Số nguyên dương `>= 1` | `1` | `page=0` fallback về trang `1`; `page=999` vượt tổng trang trả `ST-02` (`0件`) | Cập nhật trang đang chọn |

## 2. Điều kiện tiên quyết & Dữ liệu cần có (Preconditions & Test Data)
| Mục | Giá trị |
|---|---|
| Tài khoản/Role cần có | `Account test Creator` (đã kích hoạt quyền đăng tác phẩm); kiểm tra chặn Direct URL với `Guest` (`Downloader Free`/`Premium` chưa kiểm chứng — xem `AS-01`) |
| Trạng thái dữ liệu cần có | Có tác phẩm ở các trạng thái `審査中` (mới đăng & quá hạn), `公開`, `非公開`. Lưu ý dữ liệu thế hệ cũ (Legacy/Grandfathered Data): một số tác phẩm đăng trước năm 2020 không có file `PNG` vẫn phải hiển thị badge `PNG` màu xám không gây lỗi |
| Tài sản / File / Dữ liệu test cần chuẩn bị | Tối thiểu 11 tác phẩm để kiểm tra phân trang mặc định `10`/trang; 1 tác phẩm `審査中` mới đăng (`qa_...`) để thử xóa trực tiếp; 1 tác phẩm đã quá hạn/`公開` được phép thao tác để thử modal `ST-03` |
| Dữ liệu đã tạo/đổi khi khảo sát & cách dọn | Tạo tác phẩm thử tiền tố `qa_spec_20261210`; sau khảo sát xóa bằng link `削除` trực tiếp hoặc đánh dấu dọn trên Staging |
| Tác dụng phụ đã kích hoạt (email, thông báo, webhook) | Gửi đơn xóa qua modal `イラスト削除申請` kích hoạt email xác nhận gửi tới hòm thư tài khoản Creator (AS-02) |
| Lưu ý khả năng tự động hóa (Testability & Blockers) | Không có Google Vignette Ads và không có CAPTCHA với Role Creator; không cần mock API tìm kiếm; suite test có thao tác bật/tắt `FLD-03` hoặc xóa `FLD-06`/`FLD-08` cần chạy `mode: 'serial'` để tránh xung đột dữ liệu dùng chung; checkbox `FLD-03` dùng Bootstrap `custom-control` có `<label>` phủ lên `<input>` (xem `§B.1`) |

## 3. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
**Happy Path** *(Chi tiết nghiệm thu: AC-02)*:
1. Creator mở `/creator/upload_lst.php`, hệ thống hiển thị danh sách tác phẩm sắp xếp theo `登録日` giảm dần (`10` mục/trang).
2. Creator nhập từ khóa vào `FLD-01`, bấm `FLD-02` để lọc danh sách.
3. Với tác phẩm đã quá thời hạn xóa trực tiếp, Creator bấm `FLD-06` mở modal `イラスト削除申請`, nhập lý do vào `FLD-07` và bấm `FLD-08` để gửi yêu cầu xóa.

| ID | Trạng thái | Mô tả / Điều kiện xuất hiện |
|---|---|---|
| ST-01 | Initial State | Hiển thị heading `投稿イラスト一覧`, bộ đếm `<N>件`, ô tìm kiếm trống, sắp xếp mặc định `登録日` (`降順▼`), `10` mục/trang |
| ST-02 | Empty State | Khi lọc hoặc tìm kiếm ra `0件`: ẩn danh sách card và thanh phân trang, không có thông báo trống riêng `[OBS-01]` |
| ST-03 | Delete Request Modal Open | Mở modal `イラスト削除申請` khi bấm `FLD-06` trên bài quá hạn; nạp thông tin tác phẩm và textarea `FLD-07`. Đóng được bằng nút `×`, click backdrop hoặc phím `ESC` — đóng rồi mở lại sẽ xóa trắng nội dung đã nhập trong `FLD-07` |
| ST-04 | Delete Request Submitted | Sau khi bấm `FLD-08` hợp lệ: ẩn nội dung form trong modal, hiển thị `MSG-02` và khóa tương tác nút `FLD-06` của tác phẩm tương ứng |

### 3.1 Hành vi cấp trang (Page-level Behavior)
| Hành vi | Kết quả quan sát | Ref (AC/AS) |
|---|---|---|
| Reload (F5) | Ở trạng thái đọc: giữ nguyên tham số trên URL (`keywords`, `sort`, `limit`, `narrow`, `page`); đóng panel lọc nếu đang mở | AC-03 |
| Browser Back / Forward | Quay về bộ lọc/trang trước đó theo lịch sử query params | AC-03 |
| Double-click / Double-submit | Nút `FLD-08` (`申請`) chuyển `disabled` ngay khi bấm lần đầu, ngăn gửi trùng request | AC-04 |
| Session hết hạn | Chưa thử trên Staging để tránh hủy phiên đăng nhập hiện tại | AS-03 |

## 4. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)
**Bản đồ vùng UI (UI Region Map):**
- `4.1.1` Thanh tìm kiếm ở đầu trang (`FLD-01`–`FLD-02`) và nhóm nút/công tắc hành động nằm bên trái/dưới mỗi card tác phẩm (`FLD-03`–`FLD-06`).
- `4.1.2` Modal lớp phủ giữa màn hình `イラスト削除申請` (`FLD-07`–`FLD-08`), chỉ hiển thị khi mở `ST-03`.
- `4.2` Bảng metadata nằm bên phải mỗi card tác phẩm (`FLD-09`–`FLD-11`) và thanh phân trang dưới cùng.

### 4.1 Thành phần / Trường
#### 4.1.1 Thanh tìm kiếm & Hành động trên mỗi tác phẩm
*Vị trí & điều kiện hiển thị: Vùng trên cùng ngay dưới heading `投稿イラスト一覧` (`FLD-01`–`FLD-02`) và trong từng card tác phẩm (`FLD-03`–`FLD-06`, luôn hiển thị khi danh sách có ≥ 1 bản ghi).*

| ID | Label gốc trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc / Hành vi cấp field |
|---|---|---|---|---|---|
| FLD-01 | `タイトル、またはタグ、ID を入力してください。` *(Ô tìm kiếm tiêu đề, tag hoặc ID)* | Text Input | N | Trống | `trim:N; fullwidth:allow; on:submit; block-input:N`; không đặt `maxlength` trên HTML; nhấn `Enter` kích hoạt tìm kiếm |
| FLD-02 | Nút kính lúp tìm kiếm *(Search)* | Button | - | Enabled | Click gửi query `keywords` và đặt lại về `page=1` |
| FLD-03 | `ライセンス販売設定` (`販売する` / `販売しない`) *(Bật/tắt bán giấy phép thương mại)* | Checkbox | N | Theo trạng thái lưu của tác phẩm | Click đổi trạng thái ngay trên UI và gọi lưu bất đồng bộ (`§A`); nhánh báo lỗi server `MSG-03` chỉ đọc qua JS tĩnh `[DOM-only]` (AS-04) |
| FLD-04 | `編集` *(Chỉnh sửa)* | Link | - | Chỉ hiện khi `審査中` | Click điều hướng cùng tab sang màn hình sửa tác phẩm |
| FLD-05 | `公開ページ` *(Trang công khai)* | Link | - | Luôn hiện | Click mở trang chi tiết tác phẩm ở tab mới (`target="_blank"`) |
| FLD-06 | `削除` *(Xóa)* | Link | - | Luôn hiện | Click xóa trực tiếp nếu mới đăng; mở modal `ST-03` nếu đã quá thời hạn (`BR-01`) |

#### 4.1.2 Modal Yêu cầu xóa tác phẩm (`イラスト削除申請`)
*Vị trí & điều kiện hiển thị: Modal Bootstrap hiển thị giữa màn hình khi bấm `FLD-06` trên tác phẩm đã quá thời hạn xóa trực tiếp (`ST-03`).*

| ID | Label gốc trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc / Hành vi cấp field |
|---|---|---|---|---|---|
| FLD-07 | `■イラストの削除理由をご入力ください。` *(Lý do yêu cầu xóa)* | Textarea | Y | Trống | `len:1-500; trim:Y; fullwidth:allow; on:submit; block-input:N; recover:input`; đếm 1 ký tự full-width = 1; UI không đặt `maxlength`, nhưng Server cắt ở `500` ký tự `[OBS-02]` |
| FLD-08 | `申請` *(Gửi yêu cầu xóa)* | Submit Button | - | Enabled | Click kích hoạt validate client rồi gửi đơn yêu cầu xóa (`§A`) |

### 4.2 Cột dữ liệu
| ID | Tên cột gốc | Kiểu dữ liệu | Sort | Format | Ghi chú |
|---|---|---|---|---|---|
| FLD-09 | `投稿日` | Date | Y | `YYYY.MM.DD` | Sắp xếp qua tiêu chí `登録日` (`releasedate`) |
| FLD-10 | `素材 ID` | Integer | N | 8 chữ số nguyên | Dùng để tìm kiếm chính xác theo ID |
| FLD-11 | `タイトル` | Text | N | Chuỗi gốc tiếng Nhật | Hiển thị đầy đủ tiêu đề tác phẩm |

**Hành vi danh sách (List Controls):**
- **Default sort:** `登録日` giảm dần (`降順▼`, `releasedate` / `desc`)
- **Pagination / Page size:** Mặc định `10` mục/trang (tùy chọn `10` / `50` / `100` / `200`), hiện thanh phân trang khi tổng số > `limit`
- **Filter / Search:** Tìm theo `タイトル` / `タグ` / `素材 ID` (`FLD-01`); lọc theo trạng thái (`公開／非公開すべて`, `公開のみ`, `非公開のみ`, `再審査中のみ`)
- **Empty state:** Hiển thị bộ đếm `0件`, ẩn danh sách card và thanh phân trang (`ST-02`)

### 4.3 Test Data & Boundary (Dữ liệu kiểm thử gợi ý)
| FLD | Nhóm điều kiện | Giá trị hợp lệ (ví dụ giả) | Giá trị không hợp lệ / Biên (ví dụ giả) | Kết quả / Thông báo kỳ vọng (MSG/ST) |
|---|---|---|---|---|
| FLD-01 | Tìm kiếm tiêu đề / tag / ID | `qa_spec_sample`; ID `12345678`; `猫` | Từ khóa không tồn tại `zzzz_none_999`; chỉ khoảng trắng full-width `　` (`\u3000`) | Đã probe thực tế: cả 2 trường hợp đều trả về `ST-02` (`0件`), không lỗi hệ thống |
| FLD-07 | Bắt buộc & khoảng trắng | `qa_lý do xóa thử` (`1` ký tự trở lên) | Trống `""`; chỉ khoảng trắng `"   "` / `"\u3000"` | Chặn gửi, hiện `MSG-01` |
| FLD-07 | Độ dài biên (`len:1-500`) | `1` ký tự (`あ`); `500` ký tự | `501` ký tự | `1`/`500`: gửi thành công `MSG-02`; `501`: Server âm thầm cắt còn `500` ký tự (`[OBS-02]`) |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref (FLD/ST) |
|---|---|---|
| BR-01 | Tác phẩm `審査中` mới đăng trong ngưỡng cho phép hiển thị link `FLD-04` (`編集`) và link xóa trực tiếp ở `FLD-06`; tác phẩm đã quá thời hạn hoặc ở trạng thái `公開`/`非公開` ẩn `FLD-04` và bắt buộc mở modal `ST-03` khi bấm `FLD-06` | FLD-04, FLD-06, ST-03 |
| BR-02 | Bật/tắt `FLD-03` cập nhật trạng thái bán giấy phép thương mại ngay lập tức và bền vững sau khi reload trang | FLD-03 |
| BR-03 | **Validation Order & Error Presentation (`ST-03`):** Khi bấm `FLD-08` (`申請`), kiểm tra bắt buộc `FLD-07` ở phía Client trước (nếu trống/chỉ khoảng trắng hiện lỗi inline `MSG-01` ngay dưới textarea, không bật modal tổng hợp và không gửi request; sửa lại có ký tự thì lỗi tắt ngay theo `recover:input`); chỉ khi hợp lệ mới khóa nút `disabled` và gửi `POST` lên Server | FLD-07, FLD-08, ST-03 |

## 6. Danh mục thông báo (Message Catalog)
| ID | Ref (FLD/BR/ST) | Điều kiện kích hoạt | Text nguyên văn | Loại | Nguồn (Client/Server) | Vị trí hiển thị |
|---|---|---|---|---|---|---|
| MSG-01 | FLD-07 | Bấm `FLD-08` (`申請`) khi `FLD-07` để trống hoặc chỉ chứa khoảng trắng | `削除理由は必須です。` | Inline | Client | Ngay dưới textarea `FLD-07` |
| MSG-02 | FLD-08, ST-04 | Gửi yêu cầu xóa tác phẩm thành công | `イラスト削除申請を受け付けました。` | Success | Server | Bên trong modal `イラスト削除申請` |
| MSG-03 | FLD-03 | `[DOM-only]` (AS-04) Khi `POST /creator/ajax/set_sell_ex.php` trả `status === "error"` | `res.message` *(động từ server)* | Native | Server | Hộp thoại `window.alert()` |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Phân quyền truy cập URL với Guest)** — Loại: `Auth` — Priority: `High` — Ref: `ST-01`
  - **Given:** Người dùng ở trạng thái `Guest` chưa đăng nhập.
  - **When:** Truy cập trực tiếp `/creator/upload_lst.php`.
  - **Then:** Hệ thống chặn truy cập và chuyển hướng sang trang đăng nhập Creator kèm `back_url`.
- **AC-02 (Gửi yêu cầu xóa tác phẩm quá thời hạn thành công)** — Loại: `Happy Path` — Priority: `High` — Ref: `FLD-06, FLD-07, FLD-08, BR-01, ST-03, ST-04, MSG-02`
  - **Given:** Creator mở màn hình danh sách có tác phẩm đã quá thời hạn xóa trực tiếp.
  - **When:** Bấm `FLD-06` mở `ST-03`, nhập lý do hợp lệ vào `FLD-07` và bấm `FLD-08`.
  - **Then:** Modal chuyển sang `ST-04` hiển thị `MSG-02` và khóa tương tác nút `FLD-06` của tác phẩm đó.
- **AC-03 (Giữ nguyên bộ lọc khi Reload và quay lại bằng trình duyệt)** — Loại: `Resilience` — Priority: `Medium` — Ref: `FLD-01, FLD-02, ST-01`
  - **Given:** Creator đã tìm kiếm với từ khóa hợp lệ trên danh sách.
  - **When:** Nhấn `F5` tải lại trang ở trạng thái đọc, sau đó thao tác `Browser Back`.
  - **Then:** `F5` giữ nguyên kết quả tìm kiếm theo query params; `Browser Back` quay lại trạng thái danh sách trước đó.
- **AC-04 (Chống gửi trùng yêu cầu xóa khi Double-submit)** — Loại: `Resilience` — Priority: `Medium` — Ref: `FLD-08, ST-03, ST-04`
  - **Given:** Creator đã nhập lý do hợp lệ trên modal `ST-03`.
  - **When:** Click đúp liên tiếp vào nút `FLD-08`.
  - **Then:** Nút `FLD-08` bị khóa `disabled` sau lần bấm đầu tiên và chỉ gửi duy nhất 1 yêu cầu xóa.
- **AC-05 (Điều hướng sang màn hình chỉnh sửa từ tác phẩm đang chờ duyệt)** — Loại: `Cross-Screen` — Priority: `Medium` — Ref: `FLD-04, BR-01`
  - **Given:** Creator có tác phẩm ở trạng thái `審査中` trong danh sách.
  - **When:** Bấm link `FLD-04` (`編集`).
  - **Then:** Chuyển cùng tab sang `SPEC-IAC-CREATOR-UPLOAD` với đúng tham số `no=<id>` của tác phẩm.

## 8. Điểm cần xác nhận (Open Issues)
| ID | Loại | Nội dung | Vì sao cần xác nhận | Ảnh hưởng tới | Trạng thái |
|---|---|---|---|---|---|
| OBS-01 | OBS-Legacy | Khi lọc/tìm ra `0件` không hiển thị câu thông báo Empty State riêng mà chỉ hiện số `0件` và khoảng trắng | UX cũ nhưng chạy ổn định nhiều năm; đã chốt làm Regression Baseline ở `ST-02` | ST-02 | Resolved |
| OBS-02 | OBS-Anomaly | UI textarea lý do xóa không có `maxlength` cho nhập quá 500 ký tự nhưng Server âm thầm cắt chuỗi ở 500 ký tự mà không báo lỗi | UI và Server Code lệch nhau khi đối chiếu Hybrid; cần Dev xác nhận lỗi hay thêm validate | FLD-07 | Open |
| AS-01 | AS | Hành vi khi tài khoản Downloader thường (`Free`/`Premium`) truy cập trực tiếp `/creator/upload_lst.php` | Chưa có phiên Downloader để kiểm chứng trong đợt khảo sát này | 1.1 (Downloader Free, Premium) | Open |
| AS-02 | AS | Nội dung email xác nhận gửi tới Creator sau khi hoàn tất yêu cầu xóa | Chưa kiểm tra hòm thư Staging trong phiên khảo sát này | §2 (Email xác nhận) | Open |
| AS-03 | AS | Hành vi khi phiên đăng nhập Creator hết hạn giữa lúc đang mở modal xóa | Không ép hủy phiên để bảo toàn session khảo sát | 3.1 (Session hết hạn) | Open |
| AS-04 | AS | Nội dung `res.message` và điều kiện kích hoạt nhánh lỗi `status === "error"` của `set_sell_ex.php` (`MSG-03` `[DOM-only]`) | Chỉ thấy handler `alert(res.message)` trong JS tĩnh, chưa tạo được lỗi server ở runtime trên Staging | MSG-03 | Open |

## A. Event → System Response
| Trigger (FLD) | Phản hồi UI | Network | Giữ sau reload? | Tác động dữ liệu / Quota / Email |
|---|---|---|---|---|
| FLD-03 | Đổi nhãn `販売する` ⇄ `販売しない` ngay lập tức (nhánh lỗi `[DOM-only]` `MSG-03` xem `AS-04`) | `POST /creator/ajax/set_sell_ex.php` (`200 OK`) | Có | Đổi cờ bán license của tác phẩm |
| FLD-06 | Với bài mới đăng: xóa trực tiếp và tải lại danh sách giảm `<N>件` (không mở confirm); với bài quá hạn: mở modal `ST-03` | `GET /creator/upload_lst.php?mode=del&no=<id>` (`302`/`200`) hoặc `GET /creator/theme_delrequest.php?no=<id>` (`200 OK`) | Có | Bài mới đăng bị xóa vĩnh viễn; bài quá hạn chưa đổi dữ liệu |
| FLD-08 | Khóa nút `申請` (`disabled`), ẩn nội dung form, hiện `MSG-02` (`ST-04`) và khóa nút `FLD-06` | `POST /creator/theme_delrequest.php` (`200 OK`) | Có | Tạo đơn yêu cầu xóa; email xác nhận gửi Creator (AS-02) |

## B. Ghi nhận kỹ thuật (Technical Notes)
### B.1 DOM Hooks (Automation-Ready Discovery Snapshot)
| Ref (FLD/ST/MSG) | Semantic Locator ưu tiên | Stable CSS Fallback | Widget / Interaction Trap | Wait / Sync Signal |
|---|---|---|---|---|
| FLD-01 | `getByPlaceholder('タイトル、またはタグ、ID を入力してください。')` | `#keywords` | Không có | Sau `Enter`: đợi URL chứa `keywords=` và `domcontentloaded` |
| FLD-02 | `getByRole('button', { name: '検索' })` *(hoặc icon button cạnh `#keywords`)* | `#jq-search-form button[onclick*="updateRecords"]` | Nút chỉ chứa icon FontAwesome (không có text hiển thị) | Đợi URL cập nhật `keywords=` và trang tải xong |
| FLD-03 | `getByLabel('販売する')` / `getByLabel('販売しない')` *(scope theo item)* | `label[id^="ex-status-"]` / `input[id^="ex-setting-"]` | Bootstrap `custom-control`: `<label>` che `<input>`, cần click qua `<label>` | Đợi `POST /creator/ajax/set_sell_ex.php` trả `200 OK` và label đổi text |
| FLD-04 | `getByRole('link', { name: '編集' })` *(scope theo item)* | `a[href*="upload.php?mode=read&no="]` | Chỉ render trên bài `審査中` | Đợi URL chuyển sang `/creator/upload.php?mode=read&no=` |
| FLD-05 | `getByRole('link', { name: '公開ページ' })` *(scope theo item)* | `a[href*="/main/detail.php?id="]` | `target="_blank"` mở tab mới | Dùng `context.waitForEvent('page')` |
| FLD-06 | `getByRole('link', { name: '削除' })` *(scope theo item)* | `a[href*="?mode=del&no="]` hoặc `a.del-request[id^="del-id-"]` | Khác selector giữa bài mới (link xóa trực tiếp) và bài quá hạn (mở modal) | Bài mới: đợi URL reload; bài quá hạn: đợi `#delReqModal` visible + `GET theme_delrequest.php` `200 OK` |
| FLD-07 | `getByRole('textbox')` *(scope trong `#delReqModal`)* | `#delReqModal textarea[name="reason"]` | Nằm bên trong Bootstrap Modal đang ẩn mặc định | Đợi `#delReqModal` visible trước khi `fill()` |
| FLD-08 | `getByRole('button', { name: '申請' })` *(scope trong `#delReqModal`)* | `#delReqModal button.ac-btn-danger` | Chuyển `disabled` ngay sau lần click đầu | Đợi `POST /creator/theme_delrequest.php` `200 OK` và `#notify-success` visible |
| ST-02 | `getByText('0件')` | `.ac-pagination` *(hidden)* | Không có thông báo Empty State riêng (`[OBS-01]`) | Đợi số đếm hiển thị `0件` và danh sách card có `count() === 0` |
| ST-03 | `getByRole('dialog')` / `getByText('イラスト削除申請')` | `#delReqModal` | Bootstrap Modal kèm animation fade-in | Đợi `#delReqModal` visible và `#del-title` có text khác rỗng |
| ST-04 | `getByText('イラスト削除申請を受け付けました。')` | `#notify-success` | `#content-del` bị ẩn và `#del-id-<id>` nhận `pointer-events: none` | Đợi `#notify-success` visible |
| MSG-01 | `getByText('削除理由は必須です。')` | `#delReqModal small.text-danger[for="reason"]` | Render động bởi jQuery Validate | Đợi locator visible ngay sau click `FLD-08` (không có network request) |
| MSG-02 | `getByText('イラスト削除申請を受け付けました。')` | `#notify-success` | Hiển thị bên trong `#delReqModal` sau `POST` thành công | Đợi `POST /creator/theme_delrequest.php` `200 OK` |

### B.2 Endpoint & Hệ thống
| Loại | Nội dung |
|---|---|
| Endpoint chính | `POST /creator/ajax/set_sell_ex.php` — cập nhật bật/tắt giấy phép thương mại |
| Endpoint chính | `POST /creator/theme_delrequest.php` — gửi đơn yêu cầu xóa tác phẩm |
| Nguồn đối chiếu White-box | `controller/theme_delrequest.php` — xác nhận server cắt chuỗi lý do xóa ở 500 ký tự (`OBS-02`) |
| Console/Network bất thường | Không phát sinh lỗi HTTP 5xx; tải bất đồng bộ số liệu `デザインAC` trả `- DL` nếu chưa có thống kê |
| Lưu ý tương tác đặc biệt | Modal xóa sử dụng Bootstrap Modal kèm jQuery Validate phía client |

## C. Vòng đời trạng thái dữ liệu (Data State Lifecycle)
| Từ trạng thái | Sự kiện/Điều kiện | Sang trạng thái | Hành động cho phép (tại trạng thái đích) |
|---|---|---|---|
| Mới tải lên | Creator hoàn tất đăng tải tác phẩm mới | `審査中` (mới đăng) | `編集`, `削除` (trực tiếp), `公開ページ`, bật/tắt `ライセンス販売設定` |
| `審査中` (mới đăng) | Creator bấm `削除` trực tiếp | Đã xóa | Không còn trên danh sách (không có hành động) |
| `審査中` (quá thời hạn) | Bộ phận kiểm duyệt duyệt bài | `公開` | `削除` (qua modal), `公開ページ`, bật/tắt `ライセンス販売設定` |
| `審査中` | Bộ phận kiểm duyệt từ chối | `非公開` (bị từ chối) | `削除` (qua modal), xem `非公開理由`, `公開ページ` |
| `公開` | Creator gửi yêu cầu xóa qua modal (`ST-04`) | Chờ xử lý xóa | Khóa nút `削除`, vẫn xem `公開ページ` |

## E. Ma trận Thao tác Nội dung / Tác phẩm (Content / Item CRUD Matrix)
| ID | Thao tác (Upload / Edit / Delete) | Điều kiện & Ràng buộc file/dữ liệu | Trường cho phép sửa / Nhánh xử lý | Hiệu ứng phụ & Dọn dẹp |
|---|---|---|---|---|
| OP-01 | Upload *(khởi tạo ở màn liên kết)* | Theo màn `SPEC-IAC-CREATOR-UPLOAD` (đọc ngưỡng định dạng/dung lượng trực tiếp từ màn upload; tiêu đề `qa_...`) | Tạo mới bản ghi xuất hiện đầu danh sách ở trạng thái `審査中` (xem chuyển tiếp ở `§C`) | Tăng bộ đếm `<N>件`; dọn bằng `OP-03` sau khảo sát |
| OP-02 | Edit (Chỉnh sửa metadata) | Chỉ khả dụng qua `FLD-04` khi tác phẩm ở trạng thái `審査中` trong thời hạn (`BR-01`) | Điều hướng sang `SPEC-IAC-CREATOR-UPLOAD` (`?mode=read&no=<id>`); chỉ sửa metadata, không đổi file đã tải lên | Cập nhật đồng bộ lại bảng metadata trên danh sách |
| OP-03 | Delete (Xóa trực tiếp / Qua modal) | Bài `審査中` mới đăng xóa trực tiếp qua `FLD-06`; bài quá hạn hoặc `公開`/`非公開` bắt buộc đi qua modal `ST-03` (`FLD-07`, `FLD-08`) | Xóa trực tiếp gỡ ngay bản ghi không có confirm; xóa qua modal khóa nút `FLD-06` và chuyển chờ duyệt xóa (`§C`) | Xóa trực tiếp giảm `<N>件`; xóa qua modal gửi email xác nhận (AS-02) |
