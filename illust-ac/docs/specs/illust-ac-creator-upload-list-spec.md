# Đặc tả chức năng: Quản lý & Danh sách tác phẩm đã đăng (Creator Upload List)

## 0. Thông tin tài liệu (Document Control)
| Mục | Giá trị |
|---|---|
| Mã tài liệu | SPEC-IAC-CREATOR-UPLOAD-LIST |
| Template version | v1.0 |
| Spec version | 1.0 |
| Loại Spec | As-Is (URL Survey) |
| Screen Tier | Tier 1 (Core) |
| Trạng thái | Draft |
| Site / Môi trường / Viewport | Illust-AC (`ja-JP`) — Staging (`test-toan.ac-illust.com`) — Desktop Chrome 1920x1080 |
| Khảo sát / Tham chiếu | Antigravity AI, 2026-12-19 — Không có tài liệu requirement gốc |
| DOM Companion | [illust-ac-creator-upload-list-dom.md](./_dom/illust-ac-creator-upload-list-dom.md) |

| Spec version | Ngày | Người | Thay đổi | Trạng thái sau thay đổi |
|---|---|---|---|---|
| 1.0 | 2026-12-19 | Antigravity AI | [content] Khởi tạo đặc tả chuẩn v1.0 (Tester-First Lean) & tách Technical/DOM Companion từ khảo sát Staging | Draft |

## 1. Tổng quan & Phân quyền (Overview)
| Mục | Giá trị |
|---|---|
| URL tham chiếu | `https://test-toan.ac-illust.com/creator/upload_lst.php` |
| URL Route | `/creator/upload_lst.php` |
| Tiêu đề / Header | Tab: `イラストACマイページ`; Tiêu đề trang: `投稿イラスト一覧`; Header hiện `イラストレーター` + `<Tên Creator>さん`, menu trái active `投稿イラスト一覧` |
| Role khảo sát | `Guest`, `Creator` |
| Mục đích & Đường vào | Quản lý tác phẩm đã đăng (tìm, lọc, sắp xếp, xem thống kê, tải gốc, bản quyền, ảnh đại diện, nhóm `関連イラスト`, sửa/xóa); vào từ menu `投稿イラスト一覧` |
| Lưu ý nghiệp vụ | Thống kê đồng bộ `英語版サイト`/`デザインAC`, cập nhật nửa đêm `JST` (`AS-08`), chia theo định dạng từ `2018/01/01`; thumbnail mới có thể trễ vài giờ; xóa quá hạn chờ admin duyệt & gửi email (`AS-09`) |
| Ngoài phạm vi | Header/Footer chung, quảng cáo ngoài, chi tiết màn đích (`/creator/upload.php`, `/main/detail.php`) |

### 1.1 Truy cập & Phân quyền (Access Matrix)
| Hành vi | Guest | Free / Premium User | Creator |
|---|---|---|---|
| Mở `/creator/upload_lst.php` | Redirect `/creator/?back_url=%2Fcreator%2Fupload_lst.php` (`ログイン`) | Chưa kiểm chứng (`AS-01`) | Truy cập đầy đủ (`編集`/`削除` theo `BR-01`) |

### 1.2 Màn hình liên kết
| Trigger | Màn đích | Cách mở | Điều kiện / Khi quay lại |
|---|---|---|---|
| `関連イラストとは` (`FLD-04`) | `http://blog.acworks.co.jp/?p=3358` | Tab mới | Trang hướng dẫn nhóm liên kết |
| `編集` (`FLD-08`) | `/creator/upload.php?mode=read&no=<id>` ([illust-ac-creator-upload-spec.md](./illust-ac-creator-upload-spec.md) *(Legacy Spec)*) | Cùng tab | Theo `BR-01`; Back quay về danh sách |
| `公開ページ` / `非公開理由` (`FLD-10`) | `/main/detail.php?id=<id>` / `https://help.freebie-ac.jp/detail/28` | Tab mới | `公開ページ` luôn hiện; `非公開理由` theo `BR-01` |
| Link điều khoản trong popover `?` (`FLD-14`) | `/main/extra_license_terms.php` | Tab mới | Điều khoản `商品化ライセンス利用規約` (text hiển thị trên popover: `https://www.ac-illust.com/main/extra_license_terms.php`) |

### 1.3 Tham số URL (Query Params)
| Param | Giá trị hợp lệ | Mặc định | Hành vi khi thiếu / sai / biên |
|---|---|---|---|
| `keywords` | Tiêu đề, tag hoặc `素材 ID` 8 số | Rỗng | Không khớp ➔ `0件` (`ST-03`); lỗi ký tự `&`/`#` `[OBS-01]` |
| `sort` | 8 mã khớp thứ tự `FLD-05`: `releasedate`, `dlrank`, `ystdlrank`, `globaldlrank`, `ystglobaldlrank`, `designdlrank`, `ystdesigndlrank`, `exlrank` (`登録日`: `desc=-releasedate`, `asc=releasedate`; 6 mục DL: `desc=<mã>`, `asc=-<mã>`; `exlrank`: luôn không dấu `-`) | `-releasedate` | Giá trị rác: giữ mặc định, bỏ chọn radio `ページ順` `[OBS-07]` |
| `order` | `desc` (`降順▼`), `asc` (`昇順▲`) | `desc` | Giá trị rác: giữ mặc định, nhãn nút đổi sang `昇順▲` `[OBS-07]` |
| `limit` | 4 mức ở `FLD-06` (`10`, `50`, `100`, `200`) | `10` | Giá trị rác hoặc `≤ 0`: giữ mặc định `10`, bỏ chọn radio `[OBS-07]` |
| `narrow` | 4 mã khớp thứ tự `FLD-07`: `""`, `disp`, `-disp_reviewed`, `-disp_reviewing` | `""` | Giá trị rác: giữ mặc định tất cả, bỏ chọn radio `[OBS-07]` |
| `page` | Số nguyên `1..N` | `1` | `0`/`-1`/`abc`: trang 1 (ẩn dòng `全<Total>件中...`); vượt tổng trang (VD `9999`): giữ `<N>件`, danh sách trống |

- **Giữ trạng thái lọc:** Đổi tìm kiếm/sắp xếp/số mục mỗi trang/lọc trạng thái/đảo chiều đều giữ các bộ lọc còn lại và đặt lại `page=1`; đặt ảnh đại diện (`FLD-11`) hoặc bấm `いいえ` (`FLD-16`) xóa hết query params.

## 2. Điều kiện dữ liệu kiểm thử (Preconditions)
| Mục | Giá trị |
|---|---|
| Tài khoản / Role | `Creator` đã đăng nhập trên Staging; phiên `Guest` (không cookie) |
| Dữ liệu chuẩn bị | `> 10` tác phẩm (để có phân trang `10`/trang): bài `審査中` mới đăng, bài quá hạn, bài bị từ chối (có/không có `再審査に関するヒント`), và bài `公開` (cần bổ sung cho `AS-02`/`AS-04`) |
| An toàn dữ liệu | **Không hoàn tác:** Gửi đơn xóa qua modal (`申請`) không hủy được trên UI — chỉ chạy trên data test Staging. Khi thử xóa trực tiếp, đăng mới bài `qa_...` rồi xóa để giữ tổng `> 10`; khôi phục `販売する` & ảnh đại diện sau test |

## 3. Luồng sử dụng & Trạng thái màn hình
**Luồng chính (Happy Path):**
1. Mở `/creator/upload_lst.php`, xem tổng `<N>件`, danh sách thẻ tác phẩm (`10`/trang, mặc định `登録日` `降順▼`) và thanh phân trang.
2. Tìm kiếm theo tiêu đề/tag/`素材 ID`, hoặc mở `並べ替え` chọn sắp xếp/số mục/trạng thái và đảo chiều `降順▼`/`昇順▲`.
3. Trên từng thẻ tác phẩm: mở 3 accordion thống kê, mở `この素材をダウンロード` tải file gốc, bật/tắt `ライセンス販売設定`, đặt ảnh đại diện Illustrator, quản lý nhóm `関連イラスト設定`, hoặc chuyển sang `編集`/`公開ページ`.
4. Xóa tác phẩm theo 2 nhánh: xác nhận banner 2 bước (`はい`/`いいえ`) với bài mới đăng, hoặc gửi lý do qua modal `イラスト削除申請` với bài quá hạn.

| ID | Trạng thái | Điều kiện & Hiển thị chính |
|---|---|---|
| ST-01 | Đã tải (Initial) | `投稿イラスト一覧`, `<N>件`, thanh công cụ (`並べ替え` đóng, `降順▼`), tối đa `limit` thẻ (4 accordion đóng), phân trang khi `Total > limit` |
| ST-02 | Đang tải (Loading) | `デザインAC前日ダウンロード` nạp bất đồng bộ từ `- DL`; modal nhóm hiện spinner lúc tìm; `申請` khóa tạm lúc gửi |
| ST-03 | Tìm kiếm / lọc không khớp (`0件`) | Giữ từ khóa tìm / bộ lọc đang chọn, `0` thẻ, ẩn phân trang, không có câu trống riêng |
| ST-04 | Banner xóa trực tiếp | Bấm `削除` bài mới đăng: banner đỏ đầu trang kèm `MSG-16`, `はい`, `いいえ`, `×` |
| ST-05 | Lỗi trên Modal | Sai điều kiện ở modal xóa/nhóm: tô đỏ vùng lỗi, hiện `MSG-09`/`MSG-13` (nếu có) và chặn gửi |
| ST-06 | Xóa trực tiếp xong | Bấm `はい`: tải lại trang, bật `MSG-17`, gỡ bài & giảm `<N>件` đi `1` |
| ST-07 | Đã gửi đơn xóa | Bấm `申請` hợp lệ: ẩn form, hiện `MSG-14`, khóa `削除` (sau F5 ➔ `削除申請済`) |
| ST-08 | Lưu nhóm xong | `[DOM-only]` Hiện thông báo thành công trong modal, tự làm trắng form sau 3 giây; đóng modal sẽ tải lại trang (`AS-04`) |

- **Reload (F5) / Back-Forward:** F5 giữ bộ lọc và thay đổi đã lưu (`ライセンス販売設定`, ảnh đại diện, `削除申請済`), đóng accordion & mất dữ liệu chưa lưu trên modal; Back/Forward khôi phục đúng trang.

## 4. Thành phần giao diện & Quy tắc nhập liệu
**Bản đồ vùng UI:** `4.1.1` Thanh công cụ & Panel `並べ替え` (`FLD-01`–`07`) · `4.1.2` Thẻ tác phẩm (`FLD-08`–`15`) · `4.1.3` Banner xóa, Phân trang & Modal xóa (`FLD-16`–`19`) · `4.1.4` Modal tạo nhóm `関連イラスト` (`FLD-20`–`23`) · `4.2` Vùng chỉ đọc (`FLD-24`–`26`).

### 4.1 Thành phần tương tác

#### 4.1.1 Thanh công cụ & Panel bộ lọc `並べ替え`
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-01 | `タイトル、またはタグ、ID を入力してください。` + kính lúp | Text Input + Button | N | Trống | Nhấn `Enter` hoặc bấm kính lúp để tìm & về trang 1; không tự cắt khoảng trắng đầu/cuối (toàn `\u3000` *(khoảng trắng full-width)* ➔ `0件`); UI không giới hạn số ký tự (phụ thuộc URL); chứa `&`/`#` (VD `花&植物`, `花#植物`) bị cắt cụt `[OBS-01]`; quy tắc tìm nhiều từ khóa & khớp hoa/thường (`AS-11`) |
| FLD-02 | `並べ替え` *(Mở bộ lọc)* | Dropdown Toggle | - | Đóng | Mở/đóng panel lọc (`BR-03`) |
| FLD-03 | `降順▼` / `昇順▲` *(Đảo chiều)* | Toggle Button | - | `降順▼` | Đảo chiều & tải lại ngay về trang 1; ở `ライセンス販売の多い順` đổi nhãn nhưng thứ tự danh sách không đổi `[OBS-05]` |
| FLD-04 | `新しい関連イラストを追加する` + `関連イラストとは` | Button + Link | - | Sẵn sàng | Nút mở modal tạo nhóm sạch form (`4.1.4`); link mở hướng dẫn ở tab mới |
| FLD-05 | `ページ順` *(Sắp xếp)* | Radio Group (8) | - | Mặc định `登録日`. Options: `登録日`, `ダウンロード数`, `前日ダウンロード数`, `英語版サイト・ダウンロード数`, `英語版サイト・前日ダウンロード数`, `デザインAC・ダウンロード数`, `デザインAC・前日ダウンロード数`, `ライセンス販売の多い順` | Chọn radio tải lại ngay về trang 1 (`BR-03`); `ライセンス販売の多い順` tự ép `降順▼` |
| FLD-06 | `1ページあたり` *(Số mục/trang)* | Radio Group (4) | - | Mặc định `10` (`10`, `50`, `100`, `200`) | Áp dụng khi đóng panel hoặc click ngoài (`BR-03`) |
| FLD-07 | `状態` *(Lọc trạng thái)* | Radio Group (4) | - | Mặc định `公開／非公開すべて` (`公開のみ`, `非公開のみ`, `再審査中のみ`) | Áp dụng khi đóng panel hoặc click ngoài (`BR-03`); `非公開のみ` chỉ lọc bài bị từ chối; `再審査中のみ` chỉ lọc tái thẩm định (không gồm `審査中` lần đầu) |

#### 4.1.2 Hành động trên từng thẻ tác phẩm
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-08 | `編集` *(Chỉnh sửa)* | Link | - | Theo `BR-01` | Mở cùng tab sang màn sửa (ẩn ở bài `公開` chưa kiểm chứng thực tế — `AS-02`) |
| FLD-09 | `削除` / `削除申請済` | Action Link / Label | - | Theo `BR-01` | Trong hạn: mở banner xóa (`ST-04`); quá hạn: mở modal xóa (`BR-02`); mở với ID không tồn tại hoặc bài vừa bị xóa không bật `MSG-15` `[OBS-04]` |
| FLD-10 | `公開ページ` & `非公開理由` | Links | - | `公開ページ` luôn hiện; `非公開理由` theo `BR-01` | Mở ở tab mới |
| FLD-11 | `イラストレーター一覧ページに使用` / `イラストレーター一覧ページに使用中` | Action Link / Label | - | Mặc định `イラストレーター一覧ページに使用` | Đặt ảnh đại diện Illustrator & tải lại URL gốc (xóa lọc). Luôn tối đa `1` bài được chọn (chọn bài mới tự trả bài cũ về link); nhãn đỏ `イラストレーター一覧ページに使用中` là tĩnh, không bấm hủy được |
| FLD-12 | 3 accordion thống kê: `総ダウンロード ▼`, `前日ダウンロード ▼`, `ライセンス販売 ▼` | Accordions | - | Đều đóng mặc định | Mở/đóng độc lập: 2 mục tải (`<N> DL`) hiện 3 cột `JPEG`/`AI・EPS`/`PNG` (riêng `総ダウンロード` di chuột vào `JPEG`/`PNG` hiện tooltip `イラストAC：<N>回` / `デザインAC：<N>回`); `ライセンス販売` (`<N> 回`) hiện 1 ô tổng `<N>` |
| FLD-13 | `この素材をダウンロード ▼` *(Tải file gốc)* | Accordion + Download | - | Đóng mặc định; 4 nhãn `JPEG`, `AI`, `EPS`, `PNG` | Mở/đóng độc lập; màu đỏ/xám 4 nhãn đồng bộ với `投稿データ` (`FLD-24`): nhãn đỏ (đã nộp) bấm tải file gốc `<id>.<ext>` (`JPEG` ➔ `<id>.jpg`, giữ nguyên trang, không tính lượt tải thương mại; `AI`/`EPS`/`PNG` `[DOM-only]` `AS-05`); nhãn xám (chưa nộp) không bấm được |
| FLD-14 | `ライセンス販売設定` (`販売する`/`販売しない`) & `?` | Toggle + Popover | N | Theo trạng thái lưu | Thao tác được trên mọi trạng thái bài đã quan sát; đổi nhãn tức thì & lưu sau F5 (`[DOM-only]` lỗi hệ thống bật hộp thoại cảnh báo `AS-06`). Di chuột `?` hiện `商品化ライセンス販売設定とは？`, giá `3,300円（税込）`, chia sẻ `2,000円分` & link điều khoản (`§1.2`); rời chuột tự ẩn |
| FLD-15 | `関連イラスト設定` ➔ `関連イラストに追加する` | Dropdown | N | Ghi chú: `※ 設定しない場合は、DLページに自動で選択された関連画像を表示します` | `0` nhóm bấm mở menu trắng thay vì bật `MSG-07` `[OBS-02]`; `[DOM-only]` tối đa `5` nhóm/bài (thẻ tên + nút `削除` bật `MSG-08`; nhóm đạt `50` bài tự ẩn; lỗi hệ thống bật cảnh báo & tải lại) (`AS-04`) |

#### 4.1.3 Banner xóa trực tiếp, Phân trang & Modal `イラスト削除申請`
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-16 | Banner xác nhận xóa trực tiếp (`ST-04`): `はい` / `いいえ` / `×` | Links + Close | - | Chỉ hiện ở `ST-04` | `はい` xóa vĩnh viễn (`ST-06`, `MSG-17`); `いいえ` hủy & tải lại URL gốc (xóa lọc); `×` ẩn banner |
| FLD-17 | Thanh phân trang | Pagination Bar | - | Hiện khi `Total > limit` | Nút trang trước (vô hiệu hóa ở trang 1), số trang (đánh dấu trang hiện tại), nút trang sau (vô hiệu hóa ở trang cuối) & dòng `全<Total>件中<Start> - <End>件` |
| FLD-18 | `■イラストの削除理由をご入力ください。` *(Lý do xóa)* | Textarea | Y | Trống (dưới vùng đối chiếu `FLD-26`) | Cắt khoảng trắng đầu/cuối dạng half/full-width (`""`, `"   "`, `"　　　"` ➔ chặn & hiện `MSG-13`); tự tắt lỗi khi gõ lại; UI không giới hạn số ký tự (giới hạn máy chủ: `AS-07`); đóng rồi mở lại cho bài khác vẫn giữ lý do cũ `[OBS-08]` |
| FLD-19 | `申請` *(Gửi đơn xóa)* | Submit Button | - | Sẵn sàng (khóa lúc gửi) | Kiểm tra `FLD-18` ở Client (`BR-04`); hợp lệ gửi đơn ➔ `ST-07` (`MSG-14`). Đóng modal: `×`, nền mờ hoặc `ESC` |

#### 4.1.4 Modal tạo nhóm `新しい関連イラストを追加する` *(đóng `×`/`閉じる`/nền mờ/`ESC`, mở lại xóa trắng)*
| ID | Tên trên UI | Loại | Bắt buộc | Mặc định / Options | Quy tắc & Hành vi |
|---|---|---|---|---|---|
| FLD-20 | `タイトル` *(Tiêu đề nhóm)* | Text Input | Y | Trống; bộ đếm `MSG-04` | `1–25` ký tự sau cắt khoảng trắng đầu/cuối khi lưu (CJK = `1` ký tự); đếm khi nhả phím gõ tay (`25` ➔ `MSG-05`, `26` ➔ `MSG-06` chặn lưu); dán chuột / nhập IME không cập nhật bộ đếm `[OBS-06]` |
| FLD-21 | `イラストを検索する` + `検索` + Dropdown sắp xếp | Input + Btn + Select (6) | Y | Mặc định `登録の新しい順`. Options: `登録の新しい順`, `登録の古い順`, `ダウンロードの多い順`, `ダウンロードの少ない順`, `前日ダウンロードの多い順`, `前日ダウンロードの少ない順` | Chỉ tìm bài `公開` (`BR-05`). Trống bấm `検索` tô viền đỏ; đổi sắp xếp khi có từ khóa tự động tìm lại ngay, khi trống bật `MSG-09`; trả `0` bài gây lỗi trang làm trắng vùng kết quả `[OBS-03]`; gõ `Enter` & cắt khoảng trắng đầu/cuối chưa thử (`AS-04`) |
| FLD-22 | Lưới chọn ảnh + `全選択`/`全解除` + `選択したイラストを一覧で見る` | Grid + Buttons | Y | `(0/50)` (`MSG-10`); chưa tìm hiện `MSG-12` | Chọn `1–50` bài (bấm chọn/bỏ); `0/50` tô viền đỏ khi lưu (`ST-05`); `[DOM-only]` `全選択`/`全解除`, xem danh sách đã chọn (`25`/trang, bấm gỡ ngay; bấm `検索` quay lại) & vượt `50` (`MSG-11`) (`AS-04`) |
| FLD-23 | `関連イラストに設定する` *(Lưu nhóm)* | Submit Button | - | Sẵn sàng | Kiểm tra đồng loạt `タイトル` & lưới ảnh (`BR-04`); `[DOM-only]` hợp lệ gửi lưu ➔ `ST-08` (`AS-04`) |

### 4.2 Dữ liệu hiển thị chỉ đọc
| ID | Vùng hiển thị | Kiểu / Format | Sort | Ghi chú |
|---|---|---|---|---|
| FLD-24 | Metadata thẻ tác phẩm | 7 dòng: `投稿日` (`YYYY.MM.DD`), `素材 ID` (8 số), `タイトル`, `投稿データ` (4 nhãn đỏ/xám `JPEG`/`AI`/`EPS`/`PNG`), `タグ`, `カテゴリー`, `コメント` | Y | Chỉ `投稿日` sắp xếp được (`FLD-05`). `投稿データ` chỉ đọc. Nút `▲` ở `タグ`/`コメント` chỉ hiện khi vượt 1 dòng, bấm mở rộng/thu gọn |
| FLD-25 | Thumbnail & 3 dòng thống kê cố định | Ảnh tĩnh; `英語版サイト前日ダウンロード` (`<N> DL`), `デザインAC前日ダウンロード` (`- DL` ➔ `<N> DL`), `NICE` (`<N> 回`) | N | Thumbnail không bấm được; 3 dòng nằm cố định cùng cột với 3 accordion thống kê `FLD-12` và accordion tải gốc `FLD-13` |
| FLD-26 | Vùng đối chiếu modal xóa | 7 thông tin tác phẩm chọn xóa: Ảnh thu nhỏ, Tiêu đề, Tên file (`(<jpeg_name> / <eps_name>)`), `投稿日 :` (`YYYY-MM-DD`), `更新日 :` (`YYYY-MM-DD`), `検索用ワード :`, `カテゴリー :` | N | Hiện phía trên ô lý do xóa trong modal `イラスト削除申請` (lưu ý định dạng ngày dùng dấu `-`, khác dấu `.` trên thẻ `FLD-24`) |

## 5. Quy tắc nghiệp vụ (Business Rules)
| ID | Quy tắc | Ref |
|---|---|---|
| BR-01 | **Hành động & cảnh báo theo Trạng thái × Thời hạn:** Xem Decision Table bên dưới; ngưỡng ngày chính xác chưa xác nhận (`AS-03`, quan sát: `10` ngày trực tiếp, `≥ 19` ngày qua modal). | `FLD-08`, `FLD-09`, `FLD-10` |
| BR-02 | **Bảo vệ xóa 2 bước & hậu gửi đơn:** Xóa trực tiếp chỉ mở banner `ST-04` khi bấm từ danh sách (không mở được qua URL trực tiếp) và chỉ xóa thật khi bấm `はい` (`ST-06`); gửi đơn qua modal khóa `削除` ngay, đổi sang `削除申請済` sau F5 (`ST-07`, `AS-09`) nhưng giữ nguyên xem & `ライセンス販売設定`. | `FLD-09`, `FLD-14`, `FLD-16`, `FLD-19`, `ST-04`, `ST-06`, `ST-07` |
| BR-03 | **Tải lại bất đối xứng của `並べ替え`:** Chọn radio `ページ順` tải lại ngay về trang 1; chọn `1ページあたり` hoặc `状態` chỉ áp dụng khi đóng panel hoặc click ngoài (cho phép kết hợp nhiều bộ lọc cùng lúc). | `FLD-02`, `FLD-05`, `FLD-06`, `FLD-07` |
| BR-04 | **Thứ tự kiểm tra & hiển thị lỗi 2 Modal:** Modal tạo nhóm kiểm tra **đồng loạt** `タイトル` + lưới ảnh và tô viền đỏ mọi vùng lỗi (không bật hộp thoại cảnh báo); Modal xóa kiểm tra ô lý do ở Client và hiện `MSG-13` dưới ô nhập. | `FLD-18`, `FLD-19`, `FLD-20`, `FLD-22`, `FLD-23`, `ST-05` |
| BR-05 | **Phạm vi tìm kiếm nhóm `関連イラスト`:** Modal tạo nhóm chỉ tìm và cho phép gán các tác phẩm trạng thái `公開` (`AS-04`). | `FLD-21`, `FLD-22` |

**Decision Table — Hành động, Cảnh báo & Vòng đời tác phẩm (`BR-01`, `BR-02`):**
| Trạng thái | Thời hạn | Cảnh báo | `編集` | `削除` | `非公開理由` | Sau thao tác xóa |
|---|---|---|---|---|---|---|
| `審査中` | Trong hạn *(≤10 ngày)* | `MSG-01` | Hiện | Xóa trực tiếp (`ST-04`) | Ẩn | Bấm `はい` ➔ Gỡ bài (`ST-06`) |
| `審査中` | Quá hạn *(≥19 ngày)* | `MSG-01` | Hiện | Modal xóa | Ẩn | Gửi đơn ➔ `削除申請済` (`ST-07`) |
| `再審査中` (`AS-10`) | Bất kỳ | Chưa xác nhận (`AS-10`) | Chưa xác nhận (`AS-10`) | Chưa xác nhận (`AS-10`) | Chưa xác nhận (`AS-10`) | Theo `AS-10` |
| Bị từ chối | Trong hạn *(≤10 ngày)* | `MSG-02` *(+ `MSG-03`)* | Ẩn | Chưa xác nhận (`AS-03`) | Hiện | Theo `AS-03` |
| Bị từ chối | Quá hạn *(≥19 ngày)* | `MSG-02` *(+ `MSG-03`)* | Ẩn | Modal xóa | Hiện | Gửi đơn ➔ `削除申請済` (`ST-07`) |
| `公開` `[DOM-only]` (`AS-02`) | Trong hạn *(≤10 ngày)* | Ẩn | Ẩn | Chưa xác nhận (`AS-02`, `AS-03`) | Ẩn | Theo `AS-02`, `AS-03` |
| `公開` `[DOM-only]` (`AS-02`) | Quá hạn | Ẩn | Ẩn | Modal xóa | Ẩn | Gửi đơn ➔ `削除申請済` (`ST-07`) |
| `削除申請済` | Sau gửi đơn | Giữ theo trạng thái gốc | Chưa xác nhận với bài `審査中` (`AS-09`) | Nhãn tĩnh `削除申請済` | Giữ theo trạng thái gốc | Admin duyệt ➔ Gỡ & email (`AS-09`) |

## 6. Danh mục thông báo (Message Catalog)
| ID | Điều kiện hiển thị | Text nguyên văn | Loại (Nguồn) | Vị trí |
|---|---|---|---|---|
| MSG-01 | Tác phẩm đang chờ duyệt (`審査中`) | `現在、この作品は「審査中」ため、非公開となっております。` | Inline (Server) | Hộp đỏ cuối thẻ |
| MSG-02 | Bài bị từ chối (`その他の理由` / `データに不備がある` / `わいせつ、暴力、その他公序良俗に反する内容を含んでいる`) | `現在、この作品は「<Lý do>」ため、非公開となっております。非公開理由 公開をご希望の場合は、新規ご投稿お願いします。` | Inline (Server) | Hộp đỏ cuối thẻ |
| MSG-03 | Bài bị từ chối có ghi chú kiểm duyệt | `再審査に関するヒント：<Nội dung>` | Inline (Server) | Dưới `MSG-02` |
| MSG-04 | `タイトル` (`FLD-20`) trống | `タイトルが未入力です。（最大25文字）` | Inline (Client) | Cạnh `タイトル` |
| MSG-05 | `タイトル` có `1–25` ký tự | `ただいま<N>文字です。` | Inline (Client) | Cạnh `タイトル` |
| MSG-06 | `タイトル` có `> 25` ký tự | `文字数が超過しています。(<N>文字)` | Inline (Client) | Cạnh `タイトル` |
| MSG-07 | `[DOM-only]` `[OBS-02]` *(Kỳ vọng — hiện chưa bật)* Bấm `関連イラストに追加する` khi `0` nhóm | `新しい関連イラストを追加してください。` | Native (Client) | Hộp thoại cảnh báo (không bật do `OBS-02`) |
| MSG-08 | `[DOM-only]` Gỡ nhóm `関連イラスト` (`AS-04`) | `削除してもよろしいでしょうか？` | Confirm (Client) | Hộp thoại xác nhận |
| MSG-09 | Đổi sắp xếp modal nhóm khi ô tìm rỗng | `キーワードの入力は必須です` | Toast (Client) | Popover cạnh ô tìm |
| MSG-10 | Hướng dẫn số lượng chọn trong modal nhóm | `設定するイラストを1枚から50枚まで選択してください。 (<N>/50)` | Inline (Client) | Trên lưới ảnh |
| MSG-11 | `[DOM-only]` Chọn vượt `50` bài (`AS-04`) | `これ以上選択できません。` | Inline (Client) | Hộp đỏ lưới ảnh |
| MSG-12 | Vùng kết quả modal nhóm lúc chưa tìm | `イラスト検索でイラストが表示します。` | Inline (Client) | Vùng kết quả |
| MSG-13 | Bấm `申請` khi lý do xóa trống/khoảng trắng | `削除理由は必須です。` | Inline (Client) | Dưới ô lý do |
| MSG-14 | Gửi đơn xóa qua modal thành công | `イラスト削除申請を受け付けました。` | Success (Server) | Trong modal xóa |
| MSG-15 | `[DOM-only]` `[OBS-04]` *(Kỳ vọng — hiện chưa bật)* Mở modal xóa với ID không tồn tại | `登録に失敗しました。` | Native (Server) | Hộp thoại cảnh báo (không bật do `OBS-04`) |
| MSG-16 | Bấm `削除` trực tiếp bài mới đăng | `画像No<id>を削除します。よろしいですか？` | Confirm (Server) | Banner đỏ đầu trang |
| MSG-17 | Bấm `はい` hoàn tất xóa trực tiếp | `削除しました。` | Native (Server) | Hộp thoại cảnh báo sau chuyển hướng |

## 7. Tiêu chí nghiệm thu (Acceptance Criteria)
| ID | Kịch bản kiểm thử (`Given → When → Then`) | Loại | Priority | Ref |
|---|---|---|---|---|
| AC-01 | **Given** `Guest` ➔ **When** mở `/creator/upload_lst.php` ➔ **Then** chuyển về trang login Creator kèm `back_url` | Auth | High | `ST-01` |
| AC-02 | **Given** `> 10` bài ➔ **When** xem trang 1, chuyển trang `2` rồi Back/Forward ➔ **Then** trang 1 hiện `10` bài mới nhất (`全<Total>件中1 - 10件`), trang 2 `?page=2`, Back/Forward khôi phục đúng | Happy Path | High | `ST-01`, `FLD-17`, `FLD-24` |
| AC-03 | **Given** danh sách có bài `審査中` và bài bị từ chối ➔ **When** xem thẻ tác phẩm ➔ **Then** `審査中` hiện `MSG-01` + `編集`; bài từ chối hiện `MSG-02` (+ `MSG-03` nếu có) + `非公開理由` và ẩn `編集` | State | High | `FLD-08`, `FLD-09`, `FLD-10`, `FLD-24`, `BR-01`, `MSG-01`, `MSG-02`, `MSG-03` |
| AC-04 | **Given** danh sách ➔ **When** tìm `素材 ID` tồn tại + F5, và tìm từ khóa không khớp / toàn khoảng trắng full-width ➔ **Then** ID trả `1件` giữ sau F5; không khớp ra `0件` (`ST-03`) | Happy Path | High | `FLD-01`, `ST-01`, `ST-03` |
| AC-05 | **Given** danh sách ➔ **When** chọn `ダウンロード数` trong `並べ替え`, rồi bấm `降順▼` ➔ **Then** chọn `ページ順` tải lại ngay về trang 1; đảo chiều đổi sang `昇順▲` và cập nhật `sort`/`order` | Happy Path | High | `FLD-02`, `FLD-03`, `FLD-05`, `BR-03` |
| AC-06 | **Given** danh sách đang có từ khóa tìm kiếm ở trang `2` ➔ **When** mở `並べ替え`, chọn `50` ở `1ページあたり` + `非公開のみ` ở `状態` rồi click ngoài ➔ **Then** không tải lại sớm; sau click ngoài áp dụng đồng thời cả `limit=50` và `narrow=-disp_reviewed`, giữ nguyên từ khóa và đặt lại về trang `1` | Happy Path | High | `FLD-01`, `FLD-02`, `FLD-06`, `FLD-07`, `FLD-17`, `BR-03` |
| AC-07 | **Given** bài đã nộp `JPEG` ➔ **When** mở 3 accordion thống kê, mở `この素材をダウンロード` và bấm tải `JPEG` ➔ **Then** mở/đóng độc lập, hiện đúng số liệu/tooltip, tải `<id>.jpg` thành công, nhãn xám không bấm được | Happy Path | High | `FLD-12`, `FLD-13`, `FLD-25` |
| AC-08 | **Given** danh sách ➔ **When** di chuột `?` và đổi `ライセンス販売設定` (`販売する` ⇄ `販売しない`) + F5 ➔ **Then** popover hiện đúng giá/chia sẻ/link điều khoản; trạng thái giữ nguyên sau F5 | Happy Path | High | `FLD-14` |
| AC-09 | **Given** danh sách có bài chưa là ảnh đại diện ➔ **When** bấm `イラストレーター一覧ページに使用` trên bài mới ➔ **Then** tải lại URL gốc, bài mới đổi sang nhãn tĩnh `イラストレーター一覧ページに使用中` và bài cũ quay về link | Happy Path | Medium | `FLD-11` |
| AC-10 | **Given** bài mới đăng trong hạn ➔ **When** bấm `削除` ➔ `いいえ`, rồi `削除` ➔ `はい` ➔ **Then** hiện `MSG-16`; `いいえ` hủy giữ nguyên; `はい` xóa vĩnh viễn, bật `MSG-17` & giảm `<N>件` đi `1` | Happy Path | High | `FLD-09`, `FLD-16`, `ST-04`, `ST-06`, `BR-02`, `MSG-16`, `MSG-17` |
| AC-11 | **Given** bài quá hạn ➔ **When** mở modal xóa, đối chiếu 7 thông tin tác phẩm, gửi lý do hợp lệ rồi F5 ➔ **Then** hiện `MSG-14`, khóa `削除` & đổi thành `削除申請済` sau F5 | Happy Path | High | `FLD-09`, `FLD-18`, `FLD-19`, `FLD-26`, `ST-07`, `BR-02`, `MSG-14` |
| AC-12 | **Given** modal `イラスト削除申請` đang mở ➔ **When** bấm `申請` với lý do trống/khoảng trắng rồi gõ lý do hợp lệ ➔ **Then** chặn gửi, hiện `MSG-13` và tự tắt lỗi khi gõ lại | Edge | Medium | `FLD-18`, `FLD-19`, `ST-05`, `BR-04`, `MSG-13` |
| AC-13 | **Given** modal tạo nhóm đang mở ➔ **When** nhập `タイトル` biên `0`/`25`/`26` ký tự, đổi sắp xếp lúc ô tìm trống, rồi bấm lưu khi thiếu dữ liệu ➔ **Then** bộ đếm đổi đúng `MSG-04`/`05`/`06`, sắp xếp trống bật `MSG-09`, bấm lưu tô đỏ đồng loạt cả 2 vùng | Edge | Medium | `FLD-20`, `FLD-21`, `FLD-22`, `FLD-23`, `ST-05`, `BR-04`, `MSG-04`, `MSG-05`, `MSG-06`, `MSG-09` |
| AC-14 | **Given** modal tạo nhóm đang có dữ liệu nháp ➔ **When** đóng modal rồi mở lại ➔ **Then** form được xóa trắng, khôi phục `MSG-04` và `MSG-12` | State | Medium | `FLD-04`, `FLD-20`, `MSG-04`, `MSG-12` |
| AC-15 | **Given** Creator đã đăng nhập ➔ **When** mở URL có `page`/`limit`/`sort`/`order`/`narrow` biên hoặc rác ➔ **Then** không lỗi; `page=0` về trang 1, vượt tổng trang trống giữ `<N>件`, tham số rác về mặc định (`[OBS-07]`) | Resilience | Medium | `FLD-03`, `FLD-05`, `FLD-06`, `FLD-07`, `FLD-17`, `ST-01` |

## 8. Bug nghi ngờ & Điểm cần xác nhận (Open Issues)
*(Ký hiệu: `OBS-Anomaly` = nghi bug UI · `OBS-Legacy` = hành vi cũ ổn định · `AS` = chưa kiểm chứng thực tế · `[DOM-only]` = mới đọc từ mã trang, chưa chạy thực tế. Chi tiết kỹ thuật Dev & `TECH-01`/`TECH-02` xem tại [DOM Companion](./_dom/illust-ac-creator-upload-list-dom.md).)*

| ID | Loại | Nội dung (Thực tế vs Kỳ vọng / Giả định) | Ảnh hưởng tới | Mức độ / Ticket | Trạng thái |
|---|---|---|---|---|---|
| OBS-01 | OBS-Anomaly | **Thực tế:** Tìm từ khóa có `&`/`#` bị cắt cụt và `#` mất bộ lọc đứng sau — **Kỳ vọng:** Giữ đủ từ khóa & bộ lọc. | `FLD-01 (nhánh ký tự &/#)` | Medium | Open |
| OBS-02 | OBS-Anomaly | **Thực tế:** `0` nhóm bấm `関連イラストに追加する` mở menu trắng — **Kỳ vọng:** Bật `MSG-07`, không mở menu rỗng. | `FLD-15 (nhánh 0 nhóm)`, `MSG-07` | Medium | Open |
| OBS-03 | OBS-Anomaly | **Thực tế:** Tìm modal nhóm ra `0` bài gây lỗi trang làm trắng vùng kết quả — **Kỳ vọng:** Không lỗi, hiện trạng thái không có kết quả. | `FLD-21 (nhánh trả 0 bài)` | Medium | Open |
| OBS-04 | OBS-Anomaly | **Thực tế:** Mở modal xóa với ID không tồn tại không bật `MSG-15` — **Kỳ vọng:** Báo lỗi `MSG-15`. | `FLD-09 (nhánh ID không tồn tại)`, `MSG-15` | Medium | Open |
| OBS-05 | OBS-Anomaly | **Thực tế:** Chọn `ライセンス販売の多い順` bấm `降順▼` đổi nhãn `昇順▲` nhưng thứ tự danh sách không đổi — **Kỳ vọng:** Khóa nút hoặc đảo chiều đồng bộ. | `FLD-03 (chỉ khi chọn ライセンス販売の多い順)` | Medium | Open |
| OBS-06 | OBS-Anomaly | **Thực tế:** Dán chuột / nhập IME vào `タイトル` modal nhóm không cập nhật bộ đếm — **Kỳ vọng:** Bộ đếm cập nhật ngay. | `FLD-20 (dán chuột/IME)` | Low | Open |
| OBS-07 | OBS-Legacy | URL chứa `limit`/`sort`/`narrow` rác làm bỏ chọn radio; `order` rác đổi nhãn `昇順▲`. | `§1.3`, `AC-15` | - | Open |
| OBS-08 | OBS-Anomaly | **Thực tế:** Đóng modal xóa rồi mở cho bài khác vẫn giữ lý do cũ — **Kỳ vọng:** Xóa trắng ô nhập khi đóng/mở lại. | `FLD-18 (giữ giá trị cũ)` | Low | Open |
| AS-01 | AS | Chưa kiểm chứng quyền truy cập `/creator/upload_lst.php` của `Free` / `Premium User` (chưa có tài khoản Downloader đăng nhập được trên Staging `test-toan`). | `§1.1` | - | Open |
| AS-02 | AS | Chưa quan sát thực tế thẻ bài trạng thái `公開` (cả trong hạn và quá hạn; tài khoản khảo sát có `0` bài `公開`). | `FLD-08 (trạng thái 公開)`, `BR-01 (nhánh 公開)` | - | Open |
| AS-03 | AS | Chưa rõ hằng số ngày chuyển xóa trực tiếp ➔ modal (`10` ngày trực tiếp, `≥ 19` ngày qua modal), nhánh bài bị từ chối trong hạn & bài `公開` trong hạn. | `FLD-09 (ngưỡng ngày)`, `BR-01 (ngưỡng ngày)` | - | Open |
| AS-04 | AS | Chưa kiểm chứng thực tế luồng nhóm `関連イラスト` khi có bài `公開`: chọn `1–50` bài, `全選択`/`全解除`, vượt `50` (`MSG-11`), lưu nhóm (`ST-08`), phím `Enter`/cắt khoảng trắng ô tìm modal & gán/gỡ nhóm (`MSG-08`). | `ST-08`, `FLD-15 (khi có nhóm)`, `FLD-21 (Enter/cắt khoảng trắng)`, `FLD-22 (chọn/bỏ/vượt 50)`, `FLD-23 (lưu)`, `BR-05 (nhánh 関連イラスト)`, `MSG-08`, `MSG-11` | - | Open |
| AS-05 | AS | Chưa kiểm chứng thực tế tải file gốc định dạng `AI`/`EPS`/`PNG` (tài khoản khảo sát chỉ có bài nộp `JPEG`). | `FLD-13 (nhánh AI/EPS/PNG)` | - | Open |
| AS-06 | AS | Chưa kiểm chứng thực tế thông báo cảnh báo từ hệ thống khi cập nhật `ライセンス販売設定` gặp lỗi. | `FLD-14 (nhánh lỗi hệ thống)` | - | Open |
| AS-07 | AS | Chưa xác nhận giới hạn độ dài ký tự phía máy chủ của ô lý do xóa. | `FLD-18 (giới hạn máy chủ)` | - | Open |
| AS-08 | AS | Chưa kiểm chứng lịch cập nhật thống kê lượt tải lúc nửa đêm `JST`. | `§1` | - | Open |
| AS-09 | AS | Chưa kiểm chứng quy trình admin duyệt đơn `削除申請済`, gửi email hậu xóa và trạng thái nút `編集` của bài `審査中` quá hạn sau khi đã gửi đơn xóa. | `BR-02 (admin duyệt, email & nút 編集)` | - | Open |
| AS-10 | AS | Chưa quan sát thực tế thẻ bài ở trạng thái tái thẩm định `再審査中` (tài khoản khảo sát có `0` bài `再審査中` — cảnh báo, nút `編集`/`削除`/`非公開理由`). | `FLD-07 (kết quả 再審査中のみ)`, `BR-01 (nhánh 再審査中)` | - | Open |
| AS-11 | AS | Chưa kiểm chứng quy tắc khớp khi tìm nhiều từ khóa (AND/OR, khớp chứa hay chính xác, phân biệt hoa/thường tiếng Anh) ở ô tìm kiếm danh sách. | `FLD-01 (nhánh nhiều từ khóa/khớp)` | - | Open |
