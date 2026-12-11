# Đặc tả chức năng: Quản lý danh sách tác phẩm đã đăng (Mẫu chuẩn v2.1)

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | SPEC-IAC-CREATOR-UPLOAD-LIST-SAMPLE |
| Template version | v2.1 |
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
| 1.0 | 2026-12-10 | QA01 | [content] Khởi tạo mẫu chuẩn vàng v2.1 | Draft |
| 1.0 | 2026-12-10 | QA02 | [review] Kiểm chứng mù đạt chuẩn | Reviewed |
| 1.0 | 2026-12-10 | QALEAD01 | [review] Xác nhận Baseline hệ thống hiện hành | Approved-Baseline |

## 1. Tổng quan chức năng (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `https://staging.ac-illust.example.com/creator/upload_lst.php` |
| URL Route & Query Params | `/creator/upload_lst.php?keywords=&sort=&limit=&narrow=&order=&page=` |
| Role khảo sát | Creator, Guest |
| Mục đích chức năng | Cho phép Creator tìm kiếm, lọc, xem trạng thái kiểm duyệt và gửi yêu cầu xóa tác phẩm đã đăng |
| Đường vào (Entry point) | Menu Creator bên trái ➔ `投稿イラスト一覧` |
| Console/Network | Đã kiểm tra — có ghi nhận bất thường nhẹ (xem Phụ lục B.2) |
| Ngoài phạm vi | Header/Footer dùng chung, luồng tạo nhóm `関連イラスト` đầy đủ |
| Chưa khảo sát được | Truy cập trực tiếp bằng tài khoản Downloader Free/Premium (AS-01) |

### 1.1 Truy cập & Phân quyền (Access & Behavior Matrix)
| Hành vi / Thành phần | Guest | Downloader Free | Downloader Premium | Creator |
|---|---|---|---|---|
| Truy cập trực tiếp URL | Redirect tới `/creator/?back_url=%2Fcreator%2Fupload_lst.php` | Chưa kiểm chứng (AS-01) | Chưa kiểm chứng (AS-01) | Truy cập đầy đủ màn hình `投稿イラスト一覧` |
| Thao tác `編集` / `削除` | Không truy cập được | Chưa kiểm chứng (AS-01) | Chưa kiểm chứng (AS-01) | Hiển thị theo trạng thái tác phẩm (`BR-01`) |

### 1.2 Màn hình liên kết
| Trigger (FLD) | Màn đích (Doc ID hoặc URL) | Cách mở | Data truyền / Điều kiện | Hành vi Back / Cancel |
|---|---|---|---|---|
| FLD-04 | `SPEC-IAC-CREATOR-UPLOAD` (`/creator/upload.php?mode=read&no=<id>`) | Cùng tab | Truyền `no=<id>`; chỉ bật khi tác phẩm ở `審査中` | Back về danh sách, mất trạng thái panel lọc chưa áp dụng |
| FLD-05 | `/main/detail.php?id=<id>` | Tab mới | Truyền `id=<id>` | Đóng tab mới quay lại danh sách giữ nguyên vị trí |

### 1.3 URL Query Parameters & Chế độ màn hình (Modes)
| Param / Mode | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên | Ảnh hưởng UI (FLD/ST) |
|---|---|---|---|---|
| `keywords` | Chuỗi tìm kiếm (tiêu đề, tag, `素材 ID` 8 chữ số) | Rỗng | Rỗng hiển thị toàn bộ danh sách; chuỗi không khớp trả `0件` (`ST-02`) | Điền lại vào `FLD-01` |
| `sort` / `order` | `releasedate`, `dlrank`, `exlrank` / `desc`, `asc` | `releasedate` / `desc` | Giá trị không hợp lệ fallback về mặc định, không lỗi 500 | Cập nhật thứ tự danh sách `FLD-09` |
| `limit` | `10`, `50`, `100`, `200` | `10` | `limit=0` hoặc chuỗi rác fallback về mặc định `10`, không crash | Cập nhật số mục/trang và thanh phân trang |
| `narrow` | Rỗng (tất cả), `disp`, `-disp_reviewed`, `-disp_reviewing` | Rỗng | Giá trị không hợp lệ fallback về tất cả hoặc `0件` an toàn | Cập nhật radio lọc trạng thái |
| `page` | Số nguyên dương `>= 1` | `1` | `page=0` fallback về trang `1`; `page=999` vượt tổng trang trả `ST-02` (`0件`) | Cập nhật trang đang chọn |

## 2. Điều kiện tiên quyết & Dữ liệu cần có (Preconditions & Test Data)
| Mục | Giá trị |
|---|---|
| Tài khoản/Role cần có | `Account test Creator` (đã kích hoạt quyền đăng tác phẩm); kiểm tra chặn Direct URL với `Guest` (`Downloader Free`/`Premium` chưa kiểm chứng — xem `AS-01`) |
| Trạng thái dữ liệu cần có | Có tác phẩm ở các trạng thái `審査中` (mới đăng & quá hạn), `公開`, `非公開`. Lưu ý dữ liệu thế hệ cũ (Legacy/Grandfathered Data): một số tác phẩm đăng trước năm 2020 không có file `PNG` vẫn phải hiển thị badge `PNG` màu xám không gây lỗi |
| Tài sản / File / Dữ liệu test cần chuẩn bị | Tối thiểu 11 tác phẩm để kiểm tra phân trang mặc định `10`/trang; 1 tác phẩm `審査中` mới đăng (`qa_...`) để thử xóa trực tiếp; 1 tác phẩm đã quá hạn/`公開` được phép thao tác để thử modal `ST-03` |
| Dữ liệu đã tạo/đổi khi khảo sát & cách dọn | Tạo tác phẩm thử tiền tố `qa_spec_20261210`; sau khảo sát xóa bằng link `削除` trực tiếp hoặc đánh dấu dọn trên Staging |
| Tác dụng phụ đã kích hoạt (email, thông báo, webhook) | Gửi đơn xóa qua modal `イラスト削除申請` kích hoạt email xác nhận gửi tới hòm thư tài khoản Creator (AS-02) |

## 3. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)
**Happy Path** *(Chi tiết nghiệm thu: AC-02)*:
1. Creator mở `/creator/upload_lst.php`, hệ thống hiển thị danh sách tác phẩm sắp xếp theo `登録日` giảm dần (`10` mục/trang).
2. Creator nhập từ khóa vào `FLD-01`, bấm `FLD-02` để lọc danh sách.
3. Với tác phẩm đã quá thời hạn xóa trực tiếp, Creator bấm `FLD-06` mở modal `イラスト削除申請`, nhập lý do vào `FLD-07` và bấm `FLD-08` để gửi yêu cầu xóa.

| ID | Trạng thái | Mô tả / Điều kiện xuất hiện |
|---|---|---|
| ST-01 | Initial State | Hiển thị heading `投稿イラスト一覧`, bộ đếm `<N>件`, ô tìm kiếm trống, sắp xếp mặc định `登録日` (`降順▼`), `10` mục/trang |
| ST-02 | Empty State | Khi lọc hoặc tìm kiếm ra `0件`: ẩn danh sách card và thanh phân trang, không có thông báo trống riêng `[OBS-01]` |
| ST-03 | Delete Request Modal Open | Mở modal `イラスト削除申請`, nạp thông tin tác phẩm cần xóa và textarea nhập lý do |
| ST-04 | Delete Request Submitted | Ẩn nội dung form trong modal, hiển thị `MSG-02` và khóa nút `FLD-06` của tác phẩm tương ứng |

### 3.1 Hành vi cấp trang (Page-level Behavior)
| Hành vi | Kết quả quan sát | Ref (AC/AS) |
|---|---|---|
| Reload (F5) | Ở trạng thái đọc: giữ nguyên tham số trên URL (`keywords`, `sort`, `limit`, `narrow`, `page`); đóng panel lọc nếu đang mở | AC-03 |
| Browser Back / Forward | Quay về bộ lọc/trang trước đó theo lịch sử query params | AC-03 |
| Double-click / Double-submit | Nút `FLD-08` (`申請`) chuyển `disabled` ngay khi bấm lần đầu, ngăn gửi trùng request | AC-04 |
| Session hết hạn | Chưa kiểm chứng thực tế trên Staging để tránh hủy phiên đăng nhập hiện tại | AS-03 |

## 4. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)
### 4.1 Thành phần / Trường
#### 4.1.1 Thanh tìm kiếm & Hành động trên mỗi tác phẩm
| ID | Label gốc trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc / Hành vi cấp field |
|---|---|---|---|---|---|
| FLD-01 | `タイトル、またはタグ、ID を入力してください。` | Text Input | N | Trống | `trim:N; on:submit; block-input:N`; không đặt `maxlength` trên HTML; nhấn `Enter` kích hoạt tìm kiếm |
| FLD-02 | Nút kính lúp tìm kiếm | Button | - | Enabled | Click gửi query `keywords` và đặt lại về `page=1` |
| FLD-03 | `ライセンス販売設定` (`販売する` / `販売しない`) | Checkbox | N | Theo trạng thái lưu của tác phẩm | Click đổi trạng thái ngay trên UI và gọi lưu bất đồng bộ |
| FLD-04 | `編集` | Link | - | Chỉ hiện khi `審査中` | Click điều hướng cùng tab sang màn hình sửa tác phẩm |
| FLD-05 | `公開ページ` | Link | - | Luôn hiện | Click mở trang chi tiết tác phẩm ở tab mới |
| FLD-06 | `削除` | Link | - | Luôn hiện | Click xóa trực tiếp nếu mới đăng; mở modal `ST-03` nếu đã quá thời hạn (`BR-01`) |

#### 4.1.2 Modal Yêu cầu xóa tác phẩm (`イラスト削除申請`)
| ID | Label gốc trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc / Hành vi cấp field |
|---|---|---|---|---|---|
| FLD-07 | `■イラストの削除理由をご入力ください。` | Textarea | Y | Trống | `len:1-500; trim:Y; on:submit; block-input:N; recover:input`; UI không đặt `maxlength`, nhưng Server cắt ở `500` ký tự `[OBS-02]` |
| FLD-08 | `申請` | Submit Button | - | Enabled | Click kích hoạt gửi đơn yêu cầu xóa (`§A`) |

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
| FLD-01 | Tìm kiếm tiêu đề / tag / ID | `qa_spec_sample`; ID `12345678`; `猫` | Từ khóa không tồn tại `zzzz_none_999`; chỉ khoảng trắng full-width `\u3000` | Trả về `ST-02` (`0件`), không lỗi hệ thống |
| FLD-07 | Bắt buộc & khoảng trắng | `qa_lý do xóa thử` (`1` ký tự trở lên) | Trống `""`; chỉ khoảng trắng `"   "` / `"\u3000"` | Chặn gửi, hiện `MSG-01` |
| FLD-07 | Độ dài biên (`len:1-500`) | `1` ký tự (`あ`); `500` ký tự | `501` ký tự | `1`/`500`: gửi thành công `MSG-02`; `501`: Server âm thầm cắt còn `500` ký tự (`[OBS-02]`) |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref (FLD/ST) |
|---|---|---|
| BR-01 | Tác phẩm `審査中` mới đăng trong ngưỡng cho phép hiển thị link `FLD-04` (`編集`) và link xóa trực tiếp ở `FLD-06`; tác phẩm đã quá thời hạn hoặc ở trạng thái `公開`/`非公開` ẩn `FLD-04` và bắt buộc mở modal `ST-03` khi bấm `FLD-06` | FLD-04, FLD-06, ST-03 |
| BR-02 | Bật/tắt `FLD-03` cập nhật trạng thái bán giấy phép thương mại ngay lập tức và bền vững sau khi reload trang | FLD-03 |
| BR-03 | Thứ tự kiểm tra modal xóa `ST-03`: khi bấm `FLD-08` (`申請`), kiểm tra bắt buộc `FLD-07` ở phía Client trước (nếu trống/chỉ khoảng trắng hiện `MSG-01` và không gửi request); chỉ khi hợp lệ mới khóa nút `disabled` và gửi `POST` lên Server | FLD-07, FLD-08, ST-03 |

## 6. Danh mục thông báo (Message Catalog)
| ID | Ref (FLD/BR/ST) | Điều kiện kích hoạt | Text nguyên văn | Loại | Nguồn (Client/Server) | Vị trí hiển thị |
|---|---|---|---|---|---|---|
| MSG-01 | FLD-07 | Bấm `FLD-08` (`申請`) khi `FLD-07` để trống hoặc chỉ chứa khoảng trắng | `削除理由は必須です。` | Inline | Client | Ngay dưới textarea `FLD-07` |
| MSG-02 | FLD-08, ST-04 | Gửi yêu cầu xóa tác phẩm thành công | `イラスト削除申請を受け付けました。` | Success | Server | Bên trong modal `イラスト削除申請` |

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

## A. Event → System Response
| Trigger (FLD) | Phản hồi UI | Network | Giữ sau reload? | Tác động dữ liệu / Quota / Email |
|---|---|---|---|---|
| FLD-03 | Đổi nhãn `販売する` ⇄ `販売しない` ngay lập tức | `POST /creator/ajax/set_sell_ex.php` (`200 OK`) | Có | Đổi cờ bán license của tác phẩm |
| FLD-06 | Với bài mới đăng: xóa trực tiếp và tải lại danh sách giảm `<N>件` (không mở confirm); với bài quá hạn: mở modal `ST-03` | `GET /creator/upload_lst.php?mode=del&no=<id>` (`302`/`200`) hoặc `GET /creator/theme_delrequest.php?no=<id>` (`200 OK`) | Có | Bài mới đăng bị xóa vĩnh viễn; bài quá hạn chưa đổi dữ liệu |
| FLD-08 | Khóa nút `申請` (`disabled`), ẩn nội dung form, hiện `MSG-02` (`ST-04`) và khóa nút `FLD-06` | `POST /creator/theme_delrequest.php` (`200 OK`) | Có | Tạo đơn yêu cầu xóa; email xác nhận gửi Creator (AS-02) |

## B. Ghi nhận kỹ thuật (Technical Notes)
### B.1 DOM Hooks
| FLD | DOM Hook bền vững | Ghi chú |
|---|---|---|
| FLD-01 | `#keywords` | Input tìm kiếm chính trên thanh công cụ |
| FLD-03 | `input[id^="ex-setting-"]` | Checkbox theo từng `id` tác phẩm |
| FLD-07 | `#delReqModal textarea[name="reason"]` | Textarea lý do trong modal xóa |
| FLD-08 | `#delReqModal button.ac-btn-danger` | Nút submit modal xóa |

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
