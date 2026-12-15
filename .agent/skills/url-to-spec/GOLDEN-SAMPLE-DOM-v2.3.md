# DOM Companion: Quản lý danh sách tác phẩm đã đăng (Mẫu chuẩn v2.3)

| Mục | Giá trị |
|---|---|
| Spec tham chiếu | `SPEC-IAC-CREATOR-UPLOAD-LIST-SAMPLE` ([GOLDEN-SAMPLE-SPEC-v2.3.md](./GOLDEN-SAMPLE-SPEC-v2.3.md)) |
| URL Route | `/creator/upload_lst.php` |
| Cập nhật lần cuối | 2026-12-10 (QA01) |
| Vai trò tài liệu | Discovery Snapshot cho lần dựng Page Object đầu tiên — sau khi POM vận hành, **code POM là SSOT selector** |

## 1. Container & Scope Hooks
| ID | Vai trò vùng / Container | Locator ưu tiên | Stable CSS Fallback | Kiểm chứng Count / Ghi chú Scope |
|---|---|---|---|---|
| SCOPE-01 | `LIST-ITEM` — Thẻ từng tác phẩm trong danh sách | `page.locator('.illust-list-item')` | `div.illust-list-item` | `count === số bài/trang` (`10` ở trang 1, `0` ở `ST-02`); mọi `FLD-03`..`FLD-06` và `FLD-09`..`FLD-11` bắt buộc scope trong `SCOPE-01` |
| SCOPE-02 | Modal yêu cầu xóa `イラスト削除申請` | `page.locator('#delReqModal')` | `#delReqModal` | `count === 1`; mọi `FLD-07`, `FLD-08`, `MSG-01`, `MSG-02` scope trong `SCOPE-02` |

## 2. DOM Hooks & Assertion Targets (Automation-Ready)
| Ref (FLD/ST/MSG/SCOPE) | Semantic Locator ưu tiên | Stable CSS Fallback | Widget / Interaction Trap | Wait / Sync Signal |
|---|---|---|---|---|
| FLD-01 | `page.getByPlaceholder('タイトル、またはタグ、ID を入力してください。')` | `#keywords` | - | Sau `Enter`: URL chứa `keywords=` & `domcontentloaded` |
| FLD-02 | `page.locator('#jq-search-form button[onclick*="updateRecords"]')` | `#jq-search-form button[onclick*="updateRecords"]` | Nút chỉ chứa icon kính lúp không có text | URL cập nhật `keywords=` & trang tải xong |
| FLD-03 | `card.getByLabel(/販売する\|販売しない/)` *(scope `SCOPE-01`)* | `label[id^="ex-status-"]` / `input[id^="ex-setting-"]` | Bootstrap `custom-control`: `<label>` che `<input>` — click qua `<label>` | `POST /creator/ajax/set_sell_ex.php` `200 OK` & text label đổi |
| FLD-04 | `card.getByRole('link', { name: '編集' })` *(scope `SCOPE-01`)* | `a[href*="upload.php?mode=read&no="]` | Chỉ render trên bài `審査中` | URL chuyển sang `/creator/upload.php?mode=read&no=` |
| FLD-05 | `card.getByRole('link', { name: '公開ページ' })` *(scope `SCOPE-01`)* | `a[href*="/main/detail.php?id="]` | `target="_blank"` mở tab mới | `context.waitForEvent('page')` |
| FLD-06 | `card.getByRole('link', { name: '削除' })` *(scope `SCOPE-01`)* | `a[href*="?mode=del&no="]` / `a.del-request[id^="del-id-"]` | Khác selector giữa bài mới (link trực tiếp) và bài quá hạn (mở `SCOPE-02`) | Bài mới: URL reload; bài quá hạn: `GET theme_delrequest.php` `200` & `#delReqModal` visible |
| FLD-07 | `modal.getByRole('textbox')` *(scope `SCOPE-02`)* | `#delReqModal textarea[name="reason"]` | Nằm trong Bootstrap Modal ẩn mặc định | `#delReqModal` visible trước khi `fill()` |
| FLD-08 | `modal.getByRole('button', { name: '申請' })` *(scope `SCOPE-02`)* | `#delReqModal button.ac-btn-danger` | Khóa `disabled` trong lúc gửi | `POST /creator/theme_delrequest.php` `200` & `#notify-success` visible |
| FLD-09 | `card.locator('tr:has(th:text-is("投稿日")) td')` *(scope `SCOPE-01`)* | `table tr td` *(cột `投稿日`)* | Read-Only Assertion Hook để verify sort mặc định | Text khớp `/^\d{4}\.\d{2}\.\d{2}$/` |
| FLD-10 | `card.locator('tr:has(th:text-is("素材 ID")) td')` *(scope `SCOPE-01`)* | `table tr td` *(cột `素材 ID`)* | Read-Only Assertion Hook để lọc card theo ID | Text khớp `/^\d{8}$/` |
| FLD-11 | `card.locator('tr:has(th:text-is("タイトル")) td')` *(scope `SCOPE-01`)* | `table tr td`, `#delReqModal #del-title` | Read-Only Assertion Hook trên card và trong `SCOPE-02` | Text khác rỗng |
| ST-01 | `page.getByRole('heading', { level: 1, name: '投稿イラスト一覧' })` | `h1`, `p.ac-heading-2` | - | `h1` visible & `SCOPE-01` first visible |
| ST-02 | `page.getByText('0件', { exact: true })` | `p.ac-heading-2`, `ul.ac-pagination:empty` | Không có câu thông báo trống riêng (`[OBS-01]`) | `0件` visible & `SCOPE-01` `count() === 0` |
| ST-03 | `page.locator('#delReqModal')` | `#delReqModal` | Animation fade-in Bootstrap Modal | `#delReqModal` visible & `#del-title` có text |
| ST-04 | `page.locator('#delReqModal #notify-success')` | `#notify-success` | `#content-del` bị ẩn & `#del-id-<id>` nhận `pointer-events: none` | `#notify-success` visible |
| MSG-01 | `modal.getByText('削除理由は必須です。')` *(scope `SCOPE-02`)* | `#delReqModal small.text-danger` | Render động bởi jQuery Validate | Visible ngay sau click `FLD-08` (không có network) |
| MSG-02 | `modal.getByText('イラスト削除申請を受け付けました。')` *(scope `SCOPE-02`)* | `#delReqModal #notify-success` | Text tĩnh trên DOM, hiện sau response `POST 200` | Visible sau `POST /creator/theme_delrequest.php` `200` |

## 3. Technical Notes & Console/Network Anomalies
| Loại | Nội dung |
|---|---|
| Nguồn đối chiếu White-box | `controller/theme_delrequest.php` — xác nhận server cắt lý do xóa ở 500 ký tự (`OBS-02`) |
| Console/Network bất thường | Không có HTTP 5xx nghiệp vụ; `デザインAC` nạp bất đồng bộ trả `- DL` nếu chưa có số liệu |
| Lưu ý tương tác & Cross-Browser | Modal dùng Bootstrap Modal + jQuery Validate; mọi locator card phải scope theo `SCOPE-01` để tránh Strict Mode Violation |
