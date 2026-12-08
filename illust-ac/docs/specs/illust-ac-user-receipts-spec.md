# Đặc tả chức năng: Phát hành & Tải hóa đơn PDF (User Receipts)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/user/receipts.php`
- **URL Route & Query Params:** `/user/receipts.php` (hóa đơn biên nhận `領収書の発行`; không redirect sang `/user/receipts` như Photo-AC) và `/user/invoices.php` (trang phát hành giấy báo thanh toán `請求書の発行　※Paid決済のみ` liên kết từ banner trên `receipts.php` khi có giao dịch Paid).
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — Khảo sát trực tiếp trên **Guest**, **Free User** (chưa có lịch sử mua hàng), và **Premium User** (sau khi thanh toán gói `毎年更新プラン` qua cả **Thẻ tín dụng** và **Paid**).
- **Mục đích chức năng:** Cho phép hội viên đã phát sinh giao dịch thanh toán lưu thông tin người nhận hóa đơn (`宛名`: `会社名`, `担当者名`), chọn kỳ/đơn hàng cần xuất (`対象`) và tải về hóa đơn điện tử định dạng **PDF** đáp ứng chuẩn hóa đơn Nhật Bản (`適格簡易請求書` có `登録番号`), đồng thời điều hướng người dùng **Paid** tới `/user/invoices.php` khi cần `請求書`.
- **Màn hình liên kết:**
  - [`illust-ac-premium-register-spec.md`](./illust-ac-premium-register-spec.md) (`/main/premium/confirm.php` ➔ `/main/premium/complete.php`) — Giao dịch thanh toán thành công gói Cá nhân tạo ra bản ghi hóa đơn (`outid`) hiển thị tại đây.
  - [`illust-ac-premium-business-spec.md`](./illust-ac-premium-business-spec.md) (`/main/premium/business.php`) — Gói Doanh nghiệp thanh toán bằng Thẻ tín dụng cũng xuất hóa đơn tại đây.
  - [`illust-ac-user-profile-spec.md`](./illust-ac-user-profile-spec.md) (`/user/profile.php`) — Hiển thị chu kỳ hiệu lực hiện tại của gói hội viên tương ứng với hóa đơn mới nhất.
  - [`illust-ac-premium-leave-spec.md`](./illust-ac-premium-leave-spec.md) (`/user/premium/b/leave.php`) — Sau khi hủy gói quay về Free User, các hóa đơn lịch sử đã thanh toán **vẫn được giữ lại** tại đây.
- **Đối tượng sử dụng (User Role):**

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Free User (Chưa có giao dịch) | Free User (Đã từng thanh toán / Sau khi hủy Premium) | Premium User (Thanh toán Thẻ tín dụng) | Creator |
|---|---|---|---|---|---|
| **Truy cập `/user/receipts.php`** | Chuyển hướng sang trang đăng nhập SSO `https://test-accounts.ac-illust.com/login?serviceURL=...` | ✅ Truy cập được trang `領収書の発行`, hiển thị Empty State: `購入履歴はありません。` (không render form/bảng xuất hóa đơn) | ✅ Vẫn giữ nguyên lịch sử giao dịch cũ trong `対象` (`#outid_0`) và tải lại được file PDF bình thường | ✅ Truy cập đầy đủ form `宛名`, danh sách radio `対象` và nút `ダウンロード` xuất file PDF | `[Assumption / Cần xác nhận với PO/Dev: Hành vi nếu tài khoản chỉ đăng ký Creator]` |
| **Thanh toán qua Paid (`銀行振込/口座振替登録/コンビニ支払い`)** | N/A | N/A | N/A | *(Kiểm chứng thực tế trên staging):* Vẫn hiển thị bản ghi giao dịch trong `対象` & form xuất PDF `領収書の発行`, đồng thời hiển thị thêm banner **`Paid決済をご利用で、 インボイス制度対応の請求書が必要な場合はこちら`** trỏ tới **`/user/invoices.php`** (`請求書の発行　※Paid決済のみ`) | N/A |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)

### 2.1. Happy Path (Lưu 宛名 & Tải hóa đơn PDF)
1. Người dùng đã có lịch sử thanh toán truy cập `https://test-toan.ac-illust.com/user/receipts.php` (hoặc bấm mục **`領収書発行`** trên menu MyPage bên trái).
2. Hệ thống hiển thị tiêu đề **`領収書の発行`**, form **`宛名`** (`会社名`, `担当者名`), danh sách các giao dịch **`対象`** (radio đầu tiên `#outid_0` được chọn sẵn) và nút **`ダウンロード`**.
3. Người dùng nhập tên công ty vào **`会社名`** (`#companyname`) và/hoặc tên người phụ trách vào **`担当者名`** (`#username`).
4. Bấm nút **`宛名保存`** (`#saveusername`).
5. Hệ thống gửi AJAX `POST /main/ajax/save_username.php` và bật native JS `alert`: **`宛名を保存しました。`**; người dùng bấm OK để đóng alert.
6. *(Kiểm tra bền vững)* Tải lại trang `/user/receipts.php`: giá trị `会社名` và `担当者名` vừa lưu vẫn hiển thị sẵn trong ô nhập.
7. Chọn radio giao dịch cần xuất trong mục **`対象`** (`#outid_0`, `#outid_1`...).
8. Bấm nút **`ダウンロード`** (`#download`).
9. Hệ thống gửi `POST /user/receipts.php` và trình duyệt tải về file PDF có tên theo mẫu **`ac_receipt_no_<9-chữ-số-outid>.pdf`** (ví dụ: `ac_receipt_no_001913524.pdf`).

### 2.2. Các trạng thái giao diện (UI States)
- **Empty State (Free User / Chưa có lịch sử mua hàng):**
  - Hiển thị tiêu đề `<h1>`: **`領収書の発行`**.
  - Hiển thị thông báo duy nhất: **`購入履歴はありません。`**.
  - Ẩn hoàn toàn bảng `宛名` (`#companyname`, `#username`, `#saveusername`), danh sách `対象` và nút `ダウンロード`.
- **Loaded State (Có ít nhất 1 giao dịch):**
  - Form `#receipt_form` (`method="post"`) hiển thị bảng 2 hàng (`宛名` và `対象`) và nút `ダウンロード` ở dưới, kèm ghi chú `※下記の領収書もインボイス制度対応の 「適格簡易請求書」の要件を満たす書式となっております。`.
  - Radio đầu tiên `#outid_0` mặc định ở trạng thái `checked=true`.
  - *Trạng thái bổ sung khi người dùng có giao dịch Paid:* Phía trên bảng xuất hiện thêm thông báo **`Paid決済をご利用で、 インボイス制度対応の請求書が必要な場合はこちら`** kèm link `こちら` trỏ sang **`/user/invoices.php`** (`請求書の発行　※Paid決済のみ`, lưu ý `※お支払いの際は、Paid発行の請求書内容に従ってください。`, cùng cấu trúc `宛名` / `対象` / `ダウンロード`).
- **Validation / Error State:**
  - Khi cả 2 ô `#companyname` và `#username` đều **trống** mà bấm **`宛名保存`** (`#saveusername`): hệ thống chặn gửi request và bật native JS `alert`: **`宛名を入力してください。`**.
  - `[Assumption / Cần xác nhận với PO/Dev: Hành vi khi chỉ nhập 1 trong 2 ô (chỉ 会社名 hoặc chỉ 担当者名) thì phần in trên PDF chỉ hiện dòng đã nhập tương ứng với 御中 / 様; chưa kiểm chứng trường hợp submit khi toàn bộ khoảng trắng hoặc bỏ chọn mọi radio.]`
- **Help Modal State (`#helperModal`):**
  - Khi bấm icon dấu hỏi `?` màu đỏ (`a[data-target="#helperModal"]`) bên cạnh nút `宛名保存`, hệ thống mở Bootstrap Modal `#helperModal` nhúng trang hướng dẫn `https://help.freebie-ac.jp/detail/202` qua `<iframe>`.
- **Success State:**
  - Lưu `宛名` thành công: bật native JS `alert`: **`宛名を保存しました。`**, dữ liệu được lưu vào tài khoản người dùng qua reload trang.
  - Tải PDF thành công: trả về file PDF chuẩn (1 trang, ví dụ ~61.7 KB) chứa đầy đủ thông tin công ty phát hành, `宛名`, chi tiết đơn hàng, thuế suất 10%, `取引ID` và `契約期間`.

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Form Quản lý & Tải hóa đơn (`#receipt_form`)
| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **領収書の発行** | Heading (`h1`) | - | Luôn hiển thị | Tiêu đề chính của màn hình (lưu ý trên Illust-AC có trợ từ `の`: `領収書の発行`). |
| 2 | **会社名** (`#companyname`, `name="companyname"`) | Text Input | N (ít nhất 1 trong 2 ô khi lưu 宛名) | Trống (hoặc giá trị đã lưu trước đó) | `maxlength="200"`. Giá trị sẽ in kèm hậu tố `御中` trên file PDF (vd: `AC Works　御中`). |
| 3 | **担当者名** (`#username`, `name="username"`) | Text Input | N (ít nhất 1 trong 2 ô khi lưu 宛名) | Trống (hoặc giá trị đã lưu trước đó) | `maxlength="200"`. Giá trị sẽ in kèm hậu tố `様` trên file PDF (vd: `QA team 様`). |
| 4 | **宛名保存** (`#saveusername`) | Button (`type="button"`) | - | `enabled` | Nếu cả `#companyname` và `#username` trống ➔ `alert("宛名を入力してください。")`. Nếu có dữ liệu ➔ gọi `POST /main/ajax/save_username.php` và bật `alert("宛名を保存しました。")`. |
| 5 | **Icon hướng dẫn (`?`)** (`a[data-target="#helperModal"]`) | Link mở Modal | - | - | Mở `#helperModal` tải iframe `https://help.freebie-ac.jp/detail/202`. |
| 6 | **対象** (`#outid_<index>`, `name="outid"`) | Radio Group | Y | `#outid_0` mặc định `checked=true` | `value` là ID giao dịch (vd `"1913524"`). Nhãn hiển thị theo định dạng: `ACプレミアム会員サービス 毎年更新2026年12月07日〜2027年12月06日（自動更新）`. |
| 7 | **ダウンロード** (`#download`, `name="submit"`) | Submit Input (`type="submit"`) | - | `enabled` | Gửi `POST /user/receipts.php` để sinh và tải trực tiếp file PDF về máy. |

### 3.2. Cấu trúc nội dung File PDF Hóa đơn (Kiểm chứng thực tế từ `ac_receipt_no_001913524.pdf`)
| Vùng thông tin trên PDF | Nội dung thực tế quan sát được | Nguồn đối chiếu dữ liệu |
|---|---|---|
| **Thông tin phát hành** | `2026年12月07日 発行` / `No. 001913524` / `領収書` | Ngày xuất hóa đơn & số `outid` đệm 0 đủ 9 chữ số (`001913524`) |
| **Đơn vị phát hành (Issuer)** | `ACワークス株式会社` / `〒550-0001 大阪市西区土佐堀1丁目5-11 KDX土佐堀ビル5F` / `登録番号： T7010401164444` / `TEL：06-6447-2020` / `info@acworks.co.jp` | Thông tin pháp nhân cố định của AC Works (chuẩn Invoice Nhật Bản) |
| **Người nhận (宛名)** | `<会社名>　御中`<br>`<担当者名> 様` | Lấy từ `#companyname` và `#username` tại form `宛名` |
| **Bảng chi tiết (明細)** | `No. 1` \| `日付: 2026/12/07` \| `商品名／品目: ACプレミアム会員サービス 毎年更新プラン` \| `数量: 1` \| `単位: 式` \| `単価（税抜）: ¥13,746` \| `税率: 10%` \| `金額（税抜）: ¥13,746` | Khớp với đơn hàng đã thanh toán |
| **Tổng cộng & Thuế** | `領収金額　¥15,121（税込）` / `小 計 ¥13,746` / `消費税 ¥1,375` / `合 計 ¥15,121` / `10%対象 ¥1,375 / ¥13,746` | Khớp **chính xác 100%** với số tiền thực trả tại `/main/premium/confirm.php` và Email xác nhận |
| **Ghi chú (`（備考）`)** | `取引ID: PRM-015826b1665bc0bc25`<br>`契約期間: 2026年12月07日〜2027年12月06日（自動更新）` | Khớp `注文ID` trong Email xác nhận và kỳ hạn trên `/user/profile.php` |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Điều kiện hiển thị lịch sử hóa đơn:** Các giao dịch đã đăng ký thành công qua **Thẻ tín dụng** và **Paid** đều xuất hiện trong danh sách `対象` (`#outid_*`) tại `/user/receipts.php`. Tài khoản chưa từng giao dịch luôn thấy trạng thái `購入履歴はありません。`. Nếu người dùng đã thanh toán trước đó rồi **hủy gói Premium** (`/user/premium/b/leave.php`), bản ghi giao dịch cũ vẫn được giữ lại để xuất/tải lại hóa đơn PDF. Với phương thức Paid, người dùng có thêm trang chuyên biệt `/user/invoices.php` (`請求書の発行　※Paid決済のみ`) kèm hướng dẫn thanh toán theo hóa đơn do Paid phát hành.
- **Quy tắc số tiền trên PDF (First Payment vs Renewal):** Hóa đơn PDF phản ánh **số tiền thực tế đã thu ở giao dịch đó** (bao gồm giảm giá 20% Time Sale kỳ đầu: `¥13,746` chưa thuế / `¥15,121` gồm thuế 10%), khác với mức giá gia hạn chuẩn hiển thị trên `/user/profile.php` (`¥17,182` / `¥18,900`).
- **Tách biệt lưu `宛名` và tải PDF:** Người dùng có thể lưu trước `会社名` / `担当者名` qua nút `宛名保存` (AJAX) để tái sử dụng cho nhiều lần tải; khi bấm `ダウンロード`, hệ thống dùng dữ liệu hiện tại trong form `#receipt_form` kết hợp với `outid` đang chọn để tạo PDF.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính phục vụ màn hình:**
  - `GET /user/receipts.php` — Nạp danh sách giao dịch và giá trị `宛名` đã lưu.
  - `POST /main/ajax/save_username.php` — Lưu `companyname` và `username` vào hồ sơ xuất hóa đơn.
  - `POST /user/receipts.php` — Sinh và stream file PDF (`Content-Disposition` gợi ý tên `ac_receipt_no_<9-digits>.pdf`).
- **Console / Network bất thường:** Không ghi nhận lỗi JS/HTTP nghiệp vụ trên màn hình này.
- **Lưu ý tương tác đặc biệt:**
  - Nút `宛名保存` (`#saveusername`) sử dụng **native JS `alert()`** cho cả thông báo thiếu dữ liệu (`宛名を入力してください。`) và thông báo lưu thành công (`宛名を保存しました。`).
  - Khác biệt selector so với Photo-AC cần lưu ý: heading trên Illust-AC là `領収書の発行` (có `の`), và nút tải PDF dùng `input[type="submit"]#download` thay vì `#form_send`.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Chuyển hướng với Guest):**
  - **Given:** Người dùng chưa đăng nhập (`Guest`).
  - **When:** Truy cập `https://test-toan.ac-illust.com/user/receipts.php`.
  - **Then:** Điều hướng sang trang đăng nhập SSO `https://test-accounts.ac-illust.com/login?serviceURL=...`.
- **AC-02 (Empty State với Free User chưa từng mua hàng):**
  - **Given:** Tài khoản `Free User` chưa có lịch sử thanh toán.
  - **When:** Truy cập `/user/receipts.php`.
  - **Then:** Hiển thị heading `領収書の発行` và dòng `購入履歴はありません。`; không hiển thị form `#receipt_form` hay nút tải PDF.
- **AC-03 (Validation lưu 宛名 trống):**
  - **Given:** `Premium User` đang ở `/user/receipts.php` với 2 ô `#companyname` và `#username` đều trống.
  - **When:** Bấm nút `宛名保存` (`#saveusername`).
  - **Then:** Hiển thị JS `alert` với nội dung `宛名を入力してください。` và không gửi request lưu.
- **AC-04 (Lưu 宛名 bền vững & Tải PDF khớp dữ liệu giao dịch):**
  - **Given:** `Premium User` vừa hoàn tất thanh toán gói `毎年更新プラン` với giá thực trả `15,121円（税込）`.
  - **When:** Nhập `会社名` và `担当者名`, bấm `宛名保存` (`alert: 宛名を保存しました。`), reload trang, chọn `#outid_0` và bấm `ダウンロード`.
  - **Then:** Giá trị `会社名` / `担当者名` vẫn giữ nguyên sau reload; tải về thành công file `ac_receipt_no_<9-digits>.pdf` (1 trang) chứa đúng tên công ty (`御中`), tên người phụ trách (`様`), tên gói `ACプレミアム会員サービス 毎年更新プラン`, số tiền `¥15,121（税込）` (`¥13,746`税抜 + thuế `¥1,375`), `取引ID` và `契約期間` khớp với màn hình Confirm và Email xác nhận.
- **AC-05 (Bảo toàn lịch sử hóa đơn sau khi hủy gói Premium):**
  - **Given:** Tài khoản từng thanh toán Premium bằng Thẻ tín dụng và vừa hoàn tất hủy gói tại `/user/premium/b/leave.php` (đã trở về `無料会員`).
  - **When:** Truy cập `/user/receipts.php`.
  - **Then:** Giao dịch đã thanh toán trước đó vẫn hiển thị đầy đủ trong `対象` (`#outid_0`) cùng form `宛名` và vẫn tải được file PDF bình thường.
- **AC-06 (Mở Modal hướng dẫn `#helperModal` & Quy tắc phương thức Paid):**
  - **Given:** Người dùng đã phát sinh giao dịch Paid (hoặc Thẻ tín dụng) đang ở `/user/receipts.php`.
  - **When:** Bấm icon dấu hỏi `?` (`a[data-target="#helperModal"]`) hoặc bấm link `こちら` trong thông báo Paid (`Paid決済をご利用で、 インボイス制度対応の請求書が必要な場合はこちら`).
  - **Then:** Icon `?` mở modal `#helperModal` tải nội dung `https://help.freebie-ac.jp/detail/202`; với giao dịch Paid, `/user/receipts.php` vẫn hiển thị giao dịch trong `対象` và link `こちら` điều hướng sang `/user/invoices.php` (`請求書の発行　※Paid決済のみ`).
