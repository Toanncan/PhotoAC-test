# Đặc tả chức năng: Quản lý & Danh sách tác phẩm đã đăng (Creator Upload List)

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | SPEC-IAC-CREATOR-UPLOAD-LIST |
| Template version | v2.4 |
| Spec version | 1.3 |
| Loại Spec | As-Is (URL Survey) |
| Screen Tier | Tier 1 (Core) |
| Trạng thái | Draft |
| Site / Môi trường / Viewport | Illust-AC (`ja-JP`) — Staging (`test-toan.ac-illust.com`) — Desktop Chrome 1920x1080 |
| Khảo sát / Tham chiếu | Antigravity AI, 2026-12-14 — Không có tài liệu requirement gốc |
| DOM Companion | [illust-ac-creator-upload-list-dom.md](./_dom/illust-ac-creator-upload-list-dom.md) |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | 2026-12-14 | Antigravity AI | [content] Khởi tạo đặc tả v2.4 (Tester-First Lean) & tách DOM Companion từ khảo sát Staging | Draft |
| 1.3 | 2026-12-14 | Antigravity AI | [content] Bổ sung nội dung 3 accordion thống kê, bảng ánh xạ query params `§1.3`, quy tắc modal `関連イラスト` & tách `AC-xx` đơn mục tiêu | Draft |

## 1. Tổng quan & Phân quyền (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `https://test-toan.ac-illust.com/creator/upload_lst.php` |
| URL Route | `/creator/upload_lst.php` |
| Tiêu đề / Header | `<title>`: `イラストACマイページ`; `<h1>`: `投稿イラスト一覧`; Header hiện `イラストレーター` + `<Tên Creator>さん`, menu trái active `投稿イラスト一覧` |
| Role khảo sát | `Guest`, `Creator` |
| Mục đích & Đường vào | Quản lý tác phẩm đã đăng (tìm, lọc, sắp xếp, xem thống kê, tải gốc, bản quyền, ảnh đại diện, nhóm `関連イラスト`, sửa/xóa); vào từ menu `投稿イラスト一覧` |
| Lưu ý nghiệp vụ | Thống kê đồng bộ `英語版サイト`/`デザインAC`, cập nhật nửa đêm `JST` (`AS-06`), chia theo định dạng từ `2018/01/01`; thumbnail mới có thể trễ vài giờ; xóa quá hạn chờ admin duyệt & gửi email (`AS-06`) |
| Ngoài phạm vi | Header/Footer chung, quảng cáo ngoài, chi tiết màn đích (`/creator/upload.php`, `/creator/theme.php`, `/main/detail.php`) |

### 1.1 Truy cập & Phân quyền (Access Matrix)
| Hành vi | Guest | Free / Premium User | Creator |
|---|---|---|---|
| Mở `/creator/upload_lst.php` | Redirect `/creator/?back_url=%2Fcreator%2Fupload_lst.php` (`ログイン`) | Chưa kiểm chứng (`AS-01`) | Truy cập đầy đủ (`編集`/`削除` theo Decision Table `§5`) |

### 1.2 Màn hình liên kết
| Trigger | Màn đích | Cách mở | Điều kiện / Khi quay lại |
|---|---|---|---|
| `関連イラストとは` (`FLD-04`) | `http://blog.acworks.co.jp/?p=3358` | Tab mới | Trang hướng dẫn nhóm liên kết |
| `編集` (`FLD-08`) | `./upload.php?mode=read&no=<id>` (`illust-ac-creator-upload-spec.md`) | Cùng tab | Chỉ hiện khi `審査中`; Back về danh sách |
| `公開ページ` / `非公開理由` (`FLD-10`) | `/main/detail.php?id=<id>` / `https://help.freebie-ac.jp/detail/28` | Tab mới | `公開ページ` luôn hiện; `非公開理由` chỉ hiện ở bài bị từ chối |
| `JPEG`/`AI`/`EPS`/`PNG` (`FLD-12`) | Tải file gốc `<id>.<ext>` (`JPEG` ➔ `<id>.jpg`) | Download | Chỉ bật ở định dạng đã nộp (nhãn đỏ); giữ trang, không tính lượt tải thương mại |
| Link trong popover `?` (`FLD-13`) | `/main/extra_license_terms.php` (`https://www.ac-illust.com/main/extra_license_terms.php`) | Tab mới | Điều khoản `商品化ライセンス利用規約` |

### 1.3 Tham số URL (Query Params)
| Param | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên |
|---|---|---|---|
| `keywords` | Tiêu đề, tag hoặc `素材 ID` 8 số | Rỗng | Không khớp hoặc toàn `\u3000` *(khoảng trắng full-width)* ➔ `0件` (`ST-03`); chứa `&`/`#` bị cắt cụt `[OBS-01]` |
| `sort` | 8 mã khớp `FLD-05`: `登録日` (`releasedate`), `ダウンロード数` (`dlrank`), `前日ダウンロード数` (`ystdlrank`), `英語版サイト・ダウンロード数` (`globaldlrank`), `英語版サイト・前日ダウンロード数` (`ystglobaldlrank`), `デザインAC・ダウンロード数` (`designdlrank`), `デザインAC・前日ダウンロード数` (`ystdesigndlrank`), `ライセンス販売の多い順` (`exlrank`). **Quy ước dấu `-`:** `登録日` ngược với 6 mục tải xuống (`desc`=`-releasedate`, `asc`=`releasedate`; 6 mục tải xuống: `desc`=`<mã>`, `asc`=`-<mã>`; `exlrank` luôn không dấu `-`) | `-releasedate` | Giá trị rác: không lỗi, giữ sắp xếp mặc định nhưng bỏ chọn mọi radio `ページ順` `[OBS-08]` |
| `order` | `desc` (`降順▼`), `asc` (`昇順▲`) | `desc` | Giá trị rác: không lỗi, giữ thứ tự mặc định nhưng nhãn nút đổi sang `昇順▲` `[OBS-08]` |
| `limit` | `10`, `50`, `100`, `200` | `10` | Giá trị rác hoặc `≤ 0`: fallback `10`/trang, bỏ chọn mọi radio `1ページあたり` `[OBS-08]` |
| `narrow` | `""` (`公開／非公開すべて`), `disp` (`公開のみ`), `-disp_reviewed` (`非公開のみ`), `-disp_reviewing` (`再審査中のみ`) | `""` | Giá trị rác: fallback tất cả, bỏ chọn mọi radio `状態` `[OBS-08]` |
| `page` | Số nguyên `1..N` | `1` | `0`/`-1`/`abc`: trang 1 (ẩn dòng `全<Total>件中...`); vượt tổng trang (VD `9999`): giữ `<N>件`, danh sách trống |

- **Giữ trạng thái lọc:** Đổi tìm kiếm/sắp xếp/lọc/đảo chiều đều giữ các bộ lọc còn lại và reset `page=1`; đặt ảnh đại diện (`FLD-11`) hoặc bấm `いいえ` (`FLD-15`) xóa hết query params.

## 2. Điều kiện dữ liệu kiểm thử (Preconditions)
| Mục | Giá trị |
|---|---|
| Tài khoản / Role | `Creator` đã login trên Staging (`test-toan.ac-illust.com`); phiên `Guest` (không cookie) |
| Dữ liệu chuẩn bị | `> 10` tác phẩm (để có phân trang `10`/trang): bài `審査中` mới đăng, bài quá hạn, bài bị từ chối (có/không có `再審査に関するヒント`), và bài `公開` (cần bổ sung cho `AS-02`/`AS-04`) |
| An toàn dữ liệu | **Không hoàn tác:** Gửi đơn xóa qua modal (`申請`) không hủy được trên UI — chỉ chạy trên data test Staging. Khi thử xóa trực tiếp, upload mới bài `qa_...` rồi xóa để giữ tổng `> 10`; khôi phục `販売する` & ảnh đại diện sau test |

## 3. Luồng sử dụng & Trạng thái màn hình
**Luồng chính (Happy Path):**
1. Mở `/creator/upload_lst.php`, xem tổng `<N>件`, danh sách thẻ tác phẩm (`10`/trang, mặc định `登録日` `降順▼`) và thanh phân trang.
2. Tìm kiếm theo tiêu đề/tag/`素材 ID`, hoặc mở `並べ替え` chọn sắp xếp/số mục/trạng thái và đảo chiều `降順▼`/`昇順▲`.
3. Trên từng thẻ tác phẩm: mở 4 accordion xem thống kê/tải file gốc, bật/tắt `ライセンス販売設定`, đặt ảnh đại diện Illustrator, quản lý nhóm `関連イラスト設定`, hoặc chuyển sang `編集`/`公開ページ`.
4. Xóa tác phẩm theo 2 nhánh: xác nhận banner 2 bước (`はい`/`いいえ`) với bài mới đăng, hoặc gửi lý do qua modal `イラスト削除申請` với bài quá hạn.

| ID | Trạng thái | Điều kiện & Hiển thị chính |
|---|---|---|
| ST-01 | Đã tải (Initial) | `投稿イラスト一覧`, `<N>件`, thanh công cụ (`並べ替え` đóng, `降順▼`), tối đa `limit` thẻ (4 accordion đóng), phân trang khi `Total > limit` |
| ST-02 | Đang tải (Loading) | `デザインAC前日ダウンロード` nạp bất đồng bộ từ `- DL`; modal nhóm hiện spinner lúc tìm; `申請` khóa tạm lúc gửi |
| ST-03 | Trống (`0件`) | Giữ từ khóa tìm, `0` thẻ, ẩn phân trang, không có câu trống riêng |
| ST-04 | Banner xóa trực tiếp | Bấm `削除` bài mới đăng: banner đỏ đầu trang kèm `MSG-16`, `はい`, `いいえ`, `×` |
| ST-05 | Lỗi trên Modal | Sai điều kiện ở modal xóa/nhóm: tô đỏ vùng lỗi, hiện `MSG-09`/`MSG-13` (nếu có) và chặn gửi |
| ST-06 | Xóa trực tiếp xong | Bấm `はい`: reload, bật `MSG-17`, gỡ bài & giảm `<N>件` đi `1` |
| ST-07 | Đã gửi đơn xóa | Bấm `申請` hợp lệ: ẩn form, hiện `MSG-14`, khóa `削除` (sau F5 ➔ `削除申請済`) |
| ST-08 | Lưu nhóm xong | `[DOM-only]` Hiện thông báo server trong modal, xóa phân trang lưới, tự reset form sau `3s` để tạo tiếp; đóng modal sẽ tải lại trang (`AS-04`) |

- **Reload (F5) / Back-Forward:** F5 giữ bộ lọc và thay đổi đã lưu (`ライセンス販売設定`, ảnh đại diện, `削除申請済`), đóng accordion & mất dữ liệu chưa lưu trên modal; Back/Forward khôi phục đúng trang (`AS-06`).

## 4. Thành phần giao diện & Quy tắc nhập liệu
**Bản đồ vùng UI:** `4.1.1` Thanh công cụ & Panel `並べ替え` (`FLD-01`–`07`) · `4.1.2` Thẻ tác phẩm (`FLD-08`–`14`) · `4.1.3` Banner xóa, Phân trang & Modal xóa (`FLD-15`–`18`) · `4.1.4` Modal tạo nhóm `関連イラスト` (`FLD-19`–`22`) · `4.2` Vùng chỉ đọc (`FLD-23`–`25`).

### 4.1 Thành phần tương tác

#### 4.1.1 Thanh công cụ & Panel bộ lọc `並べ替え`
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-01 | `タイトル、またはタグ、ID を入力してください。` + kính lúp | Text Input + Button | N | Trống | `Enter`/click kính lúp để tìm & về trang 1; không trim (toàn `\u3000` *(khoảng trắng full-width)* ➔ `0件`); UI không giới hạn độ dài; chứa `&`/`#` (VD `花&植物`, `花#植物`) bị cắt cụt `[OBS-01]` |
| FLD-02 | `並べ替え` *(Mở bộ lọc)* | Dropdown Toggle | - | Đóng | Mở/đóng panel lọc; đóng hoặc click ngoài mới áp dụng `FLD-06`/`FLD-07` (`BR-03`) |
| FLD-03 | `降順▼` / `昇順▲` *(Đảo chiều)* | Toggle Button | - | `降順▼` | Đảo chiều & reload ngay về trang 1; ở `ライセンス販売の多い順` đổi nhãn nhưng dữ liệu không đổi `[OBS-05]` |
| FLD-04 | `新しい関連イラストを追加する` + `関連イラストとは` | Button + Link | - | Enabled | Nút mở modal tạo nhóm sạch form (`4.1.4`); link mở hướng dẫn ở tab mới |
| FLD-05 | `ページ順` *(Sắp xếp)* | Radio Group (8) | - | Mặc định `登録日`. Options: `登録日`, `ダウンロード数`, `前日ダウンロード数`, `英語版サイト・ダウンロード数`, `英語版サイト・前日ダウンロード数`, `デザインAC・ダウンロード数`, `デザインAC・前日ダウンロード数`, `ライセンス販売の多い順` | Chọn radio bất kỳ reload **ngay lập tức** về trang 1; `ライセンス販売の多い順` tự ép `降順▼` `[OBS-08]` |
| FLD-06 | `1ページあたり` *(Số mục/trang)* | Radio Group (4) | - | Mặc định `10` (`10`, `50`, `100`, `200`) | Chỉ áp dụng khi đóng panel hoặc click ngoài (`BR-03`, `[OBS-08]`) |
| FLD-07 | `状態` *(Lọc trạng thái)* | Radio Group (4) | - | Mặc định `公開／非公開すべて` (`公開のみ`, `非公開のみ`, `再審査中のみ`) | Áp dụng khi đóng panel/click ngoài (`BR-03`, `[OBS-08]`). `非公開のみ` chỉ lọc bài bị từ chối; `再審査中のみ` chỉ lọc tái thẩm định (không gồm `審査中` lần đầu) |

#### 4.1.2 Hành động trên từng thẻ tác phẩm
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-08 | `編集` *(Chỉnh sửa)* | Link | - | Chỉ hiện khi `審査中` | Mở cùng tab sang màn sửa; ẩn ở bài bị từ chối & `公開` (`BR-01`, `AS-02`) |
| FLD-09 | `削除` / `削除申請済` | Action Link / Label | - | Theo trạng thái & hạn | Mới đăng: banner `ST-04`; quá hạn: modal xóa (ID không tồn tại không bật `MSG-15` `[OBS-04]`); sau gửi đơn & F5 ➔ nhãn tĩnh `削除申請済` (`BR-01`, `BR-02`) |
| FLD-10 | `公開ページ` & `非公開理由` | Links | - | `公開ページ` luôn hiện; `非公開理由` ở bài từ chối | Mở ở tab mới |
| FLD-11 | `イラストレーター一覧ページに使用` / `...使用中` | Action Link / Label | - | Mặc định `...に使用` | Cập nhật ảnh đại diện Illustrator, reload URL gốc (xóa lọc). Luôn tối đa `1` bài được chọn: chọn bài mới thì bài cũ tự quay về link `...に使用`; nhãn đỏ `...使用中` là nhãn tĩnh không click để hủy được |
| FLD-12 | 4 accordion: `総ダウンロード ▼`, `前日ダウンロード ▼`, `ライセンス販売 ▼`, `この素材をダウンロード ▼` | Accordions + Download | - | Đều đóng mặc định | Mở/đóng độc lập:<br>• `総ダウンロード` (`<N> DL`): 3 cột `JPEG`/`AI・EPS`/`PNG` (hover số `JPEG`/`PNG` hiện tooltip `イラストAC：<N>回` / `デザインAC：<N>回`)<br>• `前日ダウンロード` (`<N> DL`): 3 cột `JPEG`/`AI・EPS`/`PNG`<br>• `ライセンス販売` (`<N> 回`): 1 ô tổng lượt bán (`<N>`)<br>• `この素材をダウンロード`: 4 nhãn `JPEG`/`AI`/`EPS`/`PNG`; nhãn đỏ tải file gốc `<id>.<ext>` (`JPEG` ➔ `<id>.jpg`, không tính lượt tải thương mại; `AI`/`EPS`/`PNG` `[DOM-only]` `AS-05`), xám không click được |
| FLD-13 | `ライセンス販売設定` (`販売する`/`販売しない`) & `?` | Toggle + Popover | N | Theo trạng thái lưu | Mở thao tác trên mọi trạng thái bài đã quan sát (kể cả `審査中`, từ chối, `削除申請済`); click đổi nhãn tức thì & lưu sau F5 (`[DOM-only]` lỗi server bật `alert` `AS-05`). Hover `?` hiện `商品化ライセンス販売設定とは？`, giá `3,300円（税込）`, chia sẻ `2,000円分` & link `https://www.ac-illust.com/main/extra_license_terms.php` (rời chuột `300ms` ẩn) |
| FLD-14 | `関連イラスト設定` ➔ `関連イラストに追加する` | Dropdown | N | Ghi chú: `※ 設定しない場合は、DLページに自動で選択された関連画像を表示します` | `0` nhóm mở menu trắng thay vì `MSG-07` `[OBS-02]`; `[DOM-only]` tối đa `5` nhóm/bài (mỗi nhóm đã gán hiện thẻ tên + nút `削除`, bấm bật `MSG-08`; nhóm đạt `50` bài tự ẩn khỏi dropdown; lỗi server bật `alert` & reload) (`AS-04`) |

#### 4.1.3 Banner xóa trực tiếp, Phân trang & Modal `イラスト削除申請`
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-15 | Banner `ST-04`: `はい` / `いいえ` / `×` | Links + Close | - | Chỉ hiện ở `ST-04` | `はい` xóa vĩnh viễn (`ST-06`, `MSG-17`); `いいえ` hủy & reload URL gốc (xóa lọc); `×` ẩn banner |
| FLD-16 | Thanh phân trang | Pagination Bar | - | Hiện khi `Total > limit` | Nút trước (disabled trang 1), số trang (active trang hiện tại), nút sau (disabled trang cuối) & dòng `全<Total>件中<Start> - <End>件` |
| FLD-17 | `■イラストの削除理由をご入力ください。` *(Lý do xóa)* | Textarea | Y | Trống (dưới vùng đối chiếu tác phẩm) | Trim khoảng trắng half/full-width (`""`, `"   "`, `"　　　"` ➔ chặn & hiện `MSG-13`); tắt lỗi khi gõ lại; UI không đặt `maxlength` (server: `AS-05`); đóng/mở lại giữ lý do cũ `[OBS-09]` |
| FLD-18 | `申請` *(Gửi đơn xóa)* | Submit Button | - | Enabled (khóa lúc gửi) | Validate `FLD-17` ở Client; hợp lệ gửi đơn ➔ `ST-07` (`MSG-14`). Đóng modal: `×`, nền mờ hoặc `ESC` |

#### 4.1.4 Modal tạo nhóm `新しい関連イラストを追加する` *(đóng `×`/`閉じる`/nền mờ/`ESC`, mở lại xóa trắng)*
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-19 | `タイトル` *(Tiêu đề nhóm)* | Text Input | Y | Trống; bộ đếm `MSG-04` | `1–25` ký tự sau trim khi lưu (CJK = `1` ký tự); bộ đếm cập nhật khi nhả phím gõ tay (`25` ➔ `MSG-05`, `26` ➔ `MSG-06` chặn lưu); paste chuột / IME không cập nhật bộ đếm `[OBS-07]` |
| FLD-20 | `イラストを検索する` + `検索` + Dropdown sắp xếp | Input + Btn + Select (6) | Y | Mặc định `登録の新しい順` (`登録の古い順`, `ダウンロードの多い順`/`少ない順`, `前日ダウンロードの多い順`/`少ない順`) | **Chỉ tìm trong tác phẩm trạng thái `公開`** (`BR-05`). Trống bấm `検索` viền đỏ; trống đổi sort bật `MSG-09`; trả `0` bài gây lỗi JS trắng kết quả `[OBS-03]`; trim chưa thử (`AS-04`) |
| FLD-21 | Lưới chọn ảnh + `全選択`/`全解除` + `選択したイラストを一覧で見る` | Grid + Buttons | Y | `(0/50)` (`MSG-10`); chưa tìm hiện `MSG-12` | Chọn `1–50` bài (click ảnh để chọn/bỏ chọn); `0/50` viền đỏ khi lưu (`ST-05`); `[DOM-only]` `全選択`/`全解除`, `選択したイラストを一覧で見る` (`25`/trang, click ảnh gỡ ngay; bấm `検索` để quay lại lưới) & vượt `50` (`MSG-11`) (`AS-04`) |
| FLD-22 | `関連イラストに設定する` *(Lưu nhóm)* | Submit Button | - | Enabled | Kiểm tra đồng loạt `タイトル` & lưới ảnh, chỉ tô viền đỏ vùng lỗi (không bật alert, `BR-04`); `[DOM-only]` hợp lệ gửi lưu ➔ `ST-08` (`AS-04`) |

### 4.2 Dữ liệu hiển thị chỉ đọc
| ID | Vùng hiển thị | Kiểu / Format | Sort | Ghi chú |
|---|---|---|---|---|
| FLD-23 | Metadata thẻ tác phẩm | 7 dòng: `投稿日` (`YYYY.MM.DD`), `素材 ID` (8 số), `タイトル`, `投稿データ` (4 badge chỉ đọc `JPEG`/`AI`/`EPS`/`PNG` đỏ/xám), `タグ`, `カテゴリー`, `コメント` | Y | Chỉ `投稿日` sort được (`登録日`). `投稿データ` chỉ đọc (không click tải). Nút `▲` ở `タグ`/`コメント` chỉ hiện khi nội dung vượt 1 dòng (`> 24px`), click để mở rộng/thu gọn |
| FLD-24 | Thumbnail & 3 dòng thống kê cố định | Ảnh tĩnh; `英語版サイト前日ダウンロード` (`<N> DL`), `デザインAC前日ダウンロード` (`- DL` ➔ `<N> DL`), `NICE` (`<N> 回`) | N | Thumbnail không click được; 3 dòng nằm cố định cùng cột với 4 accordion `FLD-12` |
| FLD-25 | Vùng đối chiếu modal xóa | 7 trường nạp động: Ảnh thu nhỏ, Tiêu đề, Tên file, `投稿日 :`, `更新日 :`, `検索用ワード :`, `カテゴリー :` | N | Hiện phía trên ô lý do xóa trong modal `イラスト削除申請` |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref |
|---|---|---|
| BR-01 | **Hành động & cảnh báo theo Trạng thái × Thời hạn:** Xem Decision Table bên dưới; ngưỡng ngày chính xác chưa xác nhận (`AS-03`, quan sát: `10` ngày trực tiếp, `≥ 19` ngày qua modal). | `FLD-08`, `FLD-09`, `FLD-10` |
| BR-02 | **Bảo vệ xóa 2 bước & hậu gửi đơn:** Banner `ST-04` chỉ bật khi bấm `削除` từ danh sách (truy cập trực tiếp URL / ID sai không lỗi); xóa thật khi bấm `はい`. Gửi đơn modal khóa `削除` ngay & đổi thành `削除申請済` sau F5 (`AS-06`). | `FLD-09`, `FLD-15`, `FLD-18`, `ST-04`, `ST-06`, `ST-07` |
| BR-03 | **Tải lại bất đối xứng của `並べ替え`:** Chọn radio `ページ順` reload ngay về trang 1; chọn `1ページあたり` hoặc `状態` chỉ áp dụng khi đóng panel hoặc click ngoài (cho phép kết hợp nhiều điều kiện cùng lúc). | `FLD-02`, `FLD-05`, `FLD-06`, `FLD-07` |
| BR-04 | **Thứ tự kiểm tra & hiển thị lỗi 2 Modal:** Modal tạo nhóm kiểm tra **đồng loạt** `タイトル` + lưới ảnh và tô viền đỏ mọi vùng lỗi (không bật alert); Modal xóa kiểm tra ô lý do ở Client và hiện `MSG-13` dưới ô nhập. | `FLD-17`, `FLD-18`, `FLD-19`, `FLD-21`, `FLD-22`, `ST-05` |
| BR-05 | **Phạm vi dữ liệu & quyền thao tác trên thẻ:** Modal tạo nhóm `関連イラスト` **chỉ tìm được bài trạng thái `公開`** (`AS-04`); toggle `ライセンス販売設定` thao tác được trên mọi trạng thái bài đã quan sát; ảnh đại diện Illustrator luôn chỉ chọn duy nhất `1` bài (`...使用中`). | `FLD-11`, `FLD-13`, `FLD-14`, `FLD-20`, `FLD-21` |

**Decision Table — Hành động, Cảnh báo & Vòng đời tác phẩm (`BR-01`, `BR-02`):**
| Trạng thái | Thời hạn | Cảnh báo | `編集` | `削除` | `非公開理由` | Sau thao tác xóa |
|---|---|---|---|---|---|---|
| `審査中` | Trong hạn *(≤10 ngày)* | `MSG-01` | Hiện | Xóa trực tiếp (`ST-04`) | Ẩn | Bấm `はい` ➔ Gỡ bài (`ST-06`) |
| `審査中` | Quá hạn *(≥19 ngày)* | `MSG-01` | Hiện | Modal xóa | Ẩn | Gửi đơn ➔ `削除申請済` (`ST-07`) |
| Bị từ chối | Quá hạn *(≥19 ngày)* | `MSG-02` *(+ `MSG-03`)* | Ẩn | Modal xóa | Hiện | Gửi đơn ➔ `削除申請済` (`ST-07`) |
| `公開` `[DOM-only]` (`AS-02`) | Quá hạn | Ẩn | Ẩn | Modal xóa | Ẩn | Gửi đơn ➔ `削除申請済` (`ST-07`) |
| `削除申請済` | Sau gửi đơn | Giữ theo trạng thái gốc | Giữ theo trạng thái gốc | Nhãn tĩnh `削除申請済` | Giữ theo trạng thái gốc | Admin duyệt ➔ Gỡ & email (`AS-06`) |

*(Lưu ý: `公開ページ` và toggle `ライセンス販売設定` hiển thị & thao tác được ở tất cả các trạng thái đã quan sát.)*

## 6. Danh mục thông báo (Message Catalog)
| ID | Điều kiện hiển thị | Text nguyên văn | Loại (Nguồn) | Vị trí |
|---|---|---|---|---|
| MSG-01 | Tác phẩm đang chờ duyệt (`審査中`) | `現在、この作品は「審査中」ため、非公開となっております。` | Inline (Server) | Hộp đỏ cuối thẻ |
| MSG-02 | Bài bị từ chối (`その他の理由` / `データに不備がある` / `わいせつ、暴力、その他公序良俗に反する内容を含んでいる`) | `現在、この作品は「<Lý do>」ため、非公開となっております。非公開理由 公開をご希望の場合は、新規ご投稿お願いします。` | Inline (Server) | Hộp đỏ cuối thẻ |
| MSG-03 | Bài bị từ chối có ghi chú kiểm duyệt | `再審査に関するヒント：<Nội dung>` | Inline (Server) | Dưới `MSG-02` |
| MSG-04 | `タイトル` (`FLD-19`) trống | `タイトルが未入力です。（最大25文字）` | Inline (Client) | Cạnh `タイトル` |
| MSG-05 | `タイトル` có `1–25` ký tự | `ただいま<N>文字です。` | Inline (Client) | Cạnh `タイトル` |
| MSG-06 | `タイトル` có `> 25` ký tự | `文字数が超過しています。(<N>文字)` | Inline (Client) | Cạnh `タイトル` |
| MSG-07 | `[DOM-only]` `[OBS-02]` *(Kỳ vọng — hiện chưa bật)* Bấm `関連イラストに追加する` khi `0` nhóm | `新しい関連イラストを追加してください。` | Native (Client) | Alert (không bật do `OBS-02`) |
| MSG-08 | `[DOM-only]` Gỡ nhóm `関連イラスト` (`AS-04`) | `削除してもよろしいでしょうか？` | Confirm (Client) | Confirm dialog |
| MSG-09 | Đổi sort modal nhóm khi ô tìm rỗng | `キーワードの入力は必須です` | Toast (Client) | Popover cạnh ô tìm |
| MSG-10 | Hướng dẫn số lượng chọn trong modal nhóm | `設定するイラストを1枚から50枚まで選択してください。 (<N>/50)` | Inline (Client) | Trên lưới ảnh |
| MSG-11 | `[DOM-only]` Chọn vượt `50` bài (`AS-04`) | `これ以上選択できません。` | Inline (Client) | Hộp đỏ lưới ảnh |
| MSG-12 | Vùng kết quả modal nhóm lúc chưa tìm | `イラスト検索でイラストが表示します。` | Inline (Server) | Vùng kết quả |
| MSG-13 | Bấm `申請` khi lý do xóa trống/khoảng trắng | `削除理由は必須です。` | Inline (Client) | Dưới ô lý do |
| MSG-14 | Gửi đơn xóa qua modal thành công | `イラスト削除申請を受け付けました。` | Success (Server) | Trong modal xóa |
| MSG-15 | `[DOM-only]` `[OBS-04]` *(Kỳ vọng — hiện chưa bật)* Mở modal xóa ID không tồn tại | `登録に失敗しました。` | Native (Server) | Alert (không bật do `OBS-04`) |
| MSG-16 | Bấm `削除` trực tiếp bài mới đăng | `画像No<id>を削除します。よろしいですか？` | Confirm (Server) | Banner đỏ đầu trang |
| MSG-17 | Bấm `はい` hoàn tất xóa trực tiếp | `削除しました。` | Native (Server) | Alert sau redirect |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
| ID | Kịch bản kiểm thử (`Given → When → Then`) | Loại | Priority | Ref |
|---|---|---|---|---|
| AC-01 | **Given** `Guest` ➔ **When** mở `/creator/upload_lst.php` ➔ **Then** chuyển về trang login Creator kèm `back_url` | Auth | High | `ST-01` |
| AC-02 | **Given** `> 10` bài ➔ **When** xem trang 1, sang trang `2` rồi Back/Forward ➔ **Then** trang 1 hiện `10` bài mới nhất (`全<Total>件中1 - 10件`), trang 2 `?page=2`, Back/Forward khôi phục đúng | Happy Path | High | `ST-01`, `FLD-16`, `FLD-23` |
| AC-03 | **Given** trang danh sách ➔ **When** tìm `素材 ID` tồn tại + F5, rồi tìm từ khóa không khớp / toàn khoảng trắng full-width ➔ **Then** tìm ID trả `1件` giữ sau F5; không khớp ra `0件` (`ST-03`) | Happy Path | High | `FLD-01`, `ST-01`, `ST-03` |
| AC-04 | **Given** trang danh sách ➔ **When** mở `並べ替え` chọn `ダウンロード数`, rồi bấm `降順▼` ➔ **Then** chọn `ダウンロード数` reload ngay về trang 1; bấm `降順▼` đổi sang `昇順▲` và cập nhật đúng `sort`/`order` | Happy Path | High | `FLD-02`, `FLD-03`, `FLD-05`, `BR-03` |
| AC-05 | **Given** bài đã nộp `JPEG` ➔ **When** mở 4 accordion & bấm tải `JPEG` ➔ **Then** mở/đóng độc lập, hiện đúng bảng số liệu/tooltip, tải `<id>.jpg` thành công, nhãn xám không click được | Happy Path | High | `FLD-12`, `FLD-24` |
| AC-06 | **Given** trang danh sách ➔ **When** hover `?` và toggle `ライセンス販売設定` (`販売する` ⇄ `販売しない`) + F5 ➔ **Then** popover hiện `3,300円（税込）`, `2,000円分` & link điều khoản; trạng thái toggle giữ nguyên sau F5 | Happy Path | High | `FLD-13`, `BR-05` |
| AC-07 | **Given** bài mới đăng trong hạn ➔ **When** bấm `削除` ➔ `いいえ`, rồi `削除` ➔ `はい` ➔ **Then** hiện `MSG-16`; `いいえ` hủy giữ nguyên; `はい` xóa vĩnh viễn, bật `MSG-17` & giảm `<N>件` đi `1` | Happy Path | High | `FLD-09`, `FLD-15`, `ST-04`, `ST-06`, `BR-02`, `MSG-16`, `MSG-17` |
| AC-08 | **Given** bài quá hạn ➔ **When** mở modal `イラスト削除申請`, đối chiếu 7 trường thông tin tác phẩm, gửi lý do hợp lệ rồi F5 ➔ **Then** hiện `MSG-14`, khóa `削除` & đổi thành `削除申請済` sau F5 | Happy Path | High | `FLD-09`, `FLD-17`, `FLD-18`, `FLD-25`, `ST-07`, `BR-02`, `MSG-14` |
| AC-09 | **Given** modal `イラスト削除申請` đang mở ➔ **When** bấm `申請` khi lý do trống hoặc toàn khoảng trắng (half/full-width), rồi gõ lý do hợp lệ ➔ **Then** chặn gửi, hiện `MSG-13` dưới ô nhập và tự tắt lỗi khi gõ lại | Edge | Medium | `FLD-17`, `FLD-18`, `ST-05`, `BR-04`, `MSG-13` |
| AC-10 | **Given** 2 modal đang mở ➔ **When** đóng qua `×`, `閉じる`, nền mờ, `ESC` và mở lại modal `新しい関連イラストを追加する` ➔ **Then** cả 2 đóng đúng; modal tạo nhóm xóa trắng dữ liệu cũ khi mở lại | State | Medium | `FLD-04`, `FLD-18`, `FLD-19` |
| AC-11 | **Given** Creator đã login ➔ **When** mở URL với `page=0`/`9999`, `limit=abc`, `sort=invalid`, `narrow=invalid` ➔ **Then** không lỗi; `page=0` về trang 1, `9999` danh sách trống giữ `<N>件`, param rác fallback mặc định (`[OBS-08]`) | Resilience | Medium | `FLD-05`, `FLD-06`, `FLD-07`, `FLD-16`, `ST-01` |
| AC-12 | **Given** trang danh sách ➔ **When** mở `並べ替え`, chọn `50` ở `1ページあたり` và `非公開のみ` ở `状態` rồi click ngoài panel ➔ **Then** không reload sớm khi đang chọn; sau click ngoài reload áp dụng đồng thời cả `limit=50` và `narrow=-disp_reviewed` | Happy Path | High | `FLD-02`, `FLD-06`, `FLD-07`, `BR-03` |
| AC-13 | **Given** trang danh sách có bài chưa là ảnh đại diện ➔ **When** bấm `イラストレーター一覧ページに使用` trên bài mới ➔ **Then** reload URL gốc, bài vừa chọn đổi sang nhãn tĩnh đỏ `...使用中` và bài cũ quay về link `...に使用` | Happy Path | Medium | `FLD-11`, `BR-05` |
| AC-14 | **Given** modal `新しい関連イラストを追加する` ➔ **When** nhập tiêu đề `0`/`25`/`26` ký tự, bấm `検索`/đổi sort khi ô tìm trống, và bấm `関連イラストに設定する` khi tiêu đề sai & `0/50` ảnh ➔ **Then** bộ đếm hiện đúng `MSG-04`/`05`/`06`, tìm trống viền đỏ, đổi sort bật `MSG-09`, bấm lưu tô đỏ đồng loạt cả 2 vùng | Edge | Medium | `FLD-19`, `FLD-20`, `FLD-21`, `FLD-22`, `ST-05`, `BR-04`, `MSG-04`, `MSG-05`, `MSG-06`, `MSG-09`, `MSG-10`, `MSG-12` |
| AC-15 | **Given** danh sách có bài `審査中` và bài bị từ chối ➔ **When** quan sát thẻ tác phẩm ➔ **Then** bài `審査中` hiện `MSG-01` + `編集`; bài bị từ chối hiện `MSG-02` (+ `MSG-03` nếu có) + `非公開理由` và ẩn `編集` | State | High | `FLD-08`, `FLD-09`, `FLD-10`, `FLD-23`, `BR-01`, `MSG-01`, `MSG-02`, `MSG-03` |
| AC-16 | **Given** trang danh sách ➔ **When** bấm `編集`, `公開ページ`, `非公開理由`, `関連イラストとは` và link điều khoản trong popover `?` ➔ **Then** `編集` mở cùng tab sang màn sửa; các link còn lại mở đúng trang đích ở tab mới | Cross-Screen | Low | `FLD-04`, `FLD-08`, `FLD-10`, `FLD-13` |

## 8. Bug nghi ngờ & Điểm cần xác nhận (Open Issues)
*(Chi tiết kỹ thuật cho Dev & DOM Hygiene `TECH-01`/`TECH-02` — tách từ mã cũ `OBS-06` khi chuyển sang v2.4 — xem tại [DOM Companion](./_dom/illust-ac-creator-upload-list-dom.md).)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
| OBS-01 | OBS-Anomaly | **Thực tế:** Tìm từ khóa có `&`/`#` bị cắt cụt và `#` mất bộ lọc sau nó — **Kỳ vọng:** Giữ đủ từ khóa & bộ lọc. | `FLD-01 (nhánh ký tự &/#)` | Medium | Open |
| OBS-02 | OBS-Anomaly | **Thực tế:** `0` nhóm bấm `関連イラストに追加する` mở menu trắng — **Kỳ vọng:** Bật `MSG-07`, không mở menu rỗng. | `FLD-14`, `MSG-07` | Medium | Open |
| OBS-03 | OBS-Anomaly | **Thực tế:** Tìm modal nhóm ra `0` bài lỗi JS trắng kết quả — **Kỳ vọng:** Không lỗi JS, hiện trạng thái không có kết quả. | `FLD-20 (nhánh trả 0 bài)` | Medium | Open |
| OBS-04 | OBS-Anomaly | **Thực tế:** Mở modal xóa ID không tồn tại không bật `MSG-15` — **Kỳ vọng:** Báo lỗi `MSG-15`. | `FLD-09 (nhánh ID không tồn tại)`, `MSG-15` | Medium | Open |
| OBS-05 | OBS-Anomaly | **Thực tế:** Chọn `ライセンス販売の多い順` bấm `降順▼` đổi nhãn `昇順▲` nhưng dữ liệu không đổi — **Kỳ vọng:** Khóa nút hoặc đảo chiều đồng bộ. | `FLD-03 (chỉ khi chọn ライセンス販売の多い順)` | Medium | Open |
| OBS-07 | OBS-Anomaly | **Thực tế:** Paste chuột / IME vào `タイトル` modal nhóm không cập nhật bộ đếm — **Kỳ vọng:** Bộ đếm cập nhật ngay. | `FLD-19 (paste/IME)` | Low | Open |
| OBS-08 | OBS-Legacy | URL chứa `limit`/`sort`/`narrow` rác làm bỏ chọn radio; `order` rác đổi nhãn `昇順▲`. | `FLD-03`, `FLD-05`, `FLD-06`, `FLD-07`, `AC-11` | - | Open |
| OBS-09 | OBS-Anomaly | **Thực tế:** Đóng modal xóa rồi mở cho bài khác vẫn giữ lý do cũ — **Kỳ vọng:** Xóa trắng ô nhập khi đóng/mở lại. | `FLD-17 (giữ giá trị cũ)` | Low | Open |
| AS-01 | AS | Chưa kiểm chứng quyền truy cập của `Free` / `Premium User` (chưa có account Downloader đăng nhập được trên Staging `test-toan`). | `§1.1` | - | Open |
| AS-02 | AS | Chưa quan sát runtime thẻ bài `公開` (tài khoản khảo sát có `0` bài `公開`). | `FLD-08 (trạng thái 公開)`, `BR-01 (nhánh 公開)` | - | Open |
| AS-03 | AS | Chưa rõ hằng số ngày chuyển xóa trực tiếp ➔ modal (`10` ngày trực tiếp, `≥ 19` ngày modal) & bài bị từ chối trong hạn. | `FLD-09 (ngưỡng ngày)`, `BR-01 (ngưỡng ngày)` | - | Open |
| AS-04 | AS | Chưa verify runtime chọn `1–50` bài, `全選択`/`全解除`, vượt `50` (`MSG-11`), lưu nhóm (`ST-08`), trim ô tìm modal & gán/gỡ nhóm (`MSG-08`). | `ST-08`, `FLD-14 (khi có nhóm)`, `FLD-20 (trim)`, `FLD-21 (nhánh chọn 1–50 / 全選択 / vượt 50)`, `FLD-22 (nhánh gửi lưu)`, `BR-05 (nhánh 関連イラスト)`, `MSG-08`, `MSG-11` | - | Open |
| AS-05 | AS | Chưa verify runtime tải `AI`/`EPS`/`PNG`, alert lỗi API `ライセンス販売設定` và giới hạn độ dài server của `FLD-17`. | `FLD-12 (nhánh AI/EPS/PNG)`, `FLD-13 (nhánh lỗi API)`, `FLD-17 (giới hạn server)` | - | Open |
| AS-06 | AS | Chưa kiểm chứng cron nửa đêm `JST`, admin duyệt `削除申請済` & email, session timeout và double-submit server. | `§1`, `§3`, `BR-02 (admin duyệt & email)` | - | Open |
