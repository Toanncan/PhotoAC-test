# Đặc tả chức năng: Đăng ký Gói Doanh nghiệp / Nhiều người dùng (Business Plan)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/main/premium/business.php`
- **URL Route & Query Params:**
  - Trang giới thiệu & đăng ký gói doanh nghiệp: `/main/premium/business.php` (hỗ trợ anchor `#regist-form` từ nút `お申し込みはこちら`).
  - Endpoint tạo báo giá PDF/online: `/main/premium/estimate.php` (POST).
  - Endpoint xác nhận đăng ký gói doanh nghiệp: `/main/premium/business/confirm.php` (POST).
  - Tài liệu PDF giới thiệu gói: `/pdf/ac_bussines.zip`.
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — Khảo sát trực tiếp trên **Guest** và **Premium User (Cá nhân)** (hiển thị form đăng ký đầy đủ).
- **Mục đích chức năng:** Cho phép doanh nghiệp, tổ chức hoặc nhóm từ **2 người trở lên** đăng ký gói **プレミアム会員法人プラン** theo chu kỳ năm, thanh toán gộp một lần cho toàn bộ thành viên với chiết khấu bậc số lượng (19%–29% OFF), miễn phí tùy chọn **広告非表示プラン**, và cho phép tài khoản đại diện (Owner) thêm/sửa/xóa thành viên sau khi đăng ký.
- **Màn hình liên kết:**
  - [`illust-ac-premium-register-spec.md`](./illust-ac-premium-register-spec.md) (`/main/premium/campaign.php`) — Gói Cá nhân (`個人プラン`), có nút `法人プラン（2名以上でお得！）はコチラ` và khối tính giá chuyển sang gói Doanh nghiệp khi chọn `2 名`.
  - [`illust-ac-user-receipts-spec.md`](./illust-ac-user-receipts-spec.md) (`/user/receipts.php`) — Phát hành hóa đơn nếu thanh toán bằng Thẻ tín dụng (nếu dùng Paid, hóa đơn do Paid phát hành).
- **Đối tượng sử dụng (User Role):**

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Free User | Premium User (Cá nhân) | Creator |
|---|---|---|---|---|
| **Truy cập `/main/premium/business.php`** | ✅ Xem được toàn bộ landing, bảng giá & form; có lưu ý `※事前の無料会員登録・ログインが必要です` dưới form báo giá | `[Assumption / Cần xác nhận với PO/Dev: Có hiển thị email đăng nhập ở form #premium-business-form tương tự tài khoản đã đăng nhập]` | ✅ Hiển thị form `#premium-business-form` điền sẵn email tài khoản đại diện (`Owner`) | `[Assumption / Cần xác nhận với PO/Dev]` |
| **Gửi đăng ký `#premium-business-form`** | Yêu cầu đăng nhập/tạo tài khoản miễn phí trước (`#login-modal` / SSO) `[Assumption / Cần xác nhận với PO/Dev]` | ✅ Gửi đăng ký trở thành Owner của gói Doanh nghiệp | `[Assumption / Cần xác nhận với PO/Dev: Có chặn khi tài khoản đang có gói cá nhân hoặc gói Design AC hay không; ghi nhận có modal #alertModalDesignAc trong DOM]` | `[Assumption / Cần xác nhận với PO/Dev]` |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)

### 2.1. Happy Path (Tạo báo giá & Đăng ký gói Doanh nghiệp)
1. Người dùng truy cập `/main/premium/business.php` (từ Sidebar, Footer hoặc nút `法人プラン（2名以上でお得！）はコチラ` trên `campaign.php`).
2. *(Tùy chọn — Tạo báo giá)* Nhập `会社名`, `担当者名` (`姓`/`名`), `ご利用人数` (`>= 2`) tại form báo giá đầu trang (hoặc mở `#business-plan-estimate-modal` từ FAQ `見積書発行フォーム`), bấm **`お見積書を作成する`** ➔ xác nhận tại `#business-plan-estimate-confirm-modal` và bấm **`発行`** (`POST /main/premium/estimate.php`).
3. Cuộn tới **`プレミアム会員法人プラン登録フォーム`** (`#regist-form` / `#premium-business-form`).
4. *(Tùy chọn)* Nếu đã có báo giá trước đó, tick `見積書の番号を入力する` để mở ô `#estimateNo` và nhập mã báo giá.
5. Nhập thông tin công ty & người đại diện (`会社名`, `会社名（フリガナ）`, `代表者名`, `代表者名（フリガナ）`), địa chỉ (`郵便番号`, `都道府県`, `市区町村`, `番地`, `建物名`), người phụ trách (`担当者名` hoặc tick `代表者名をコピーする`) và `電話番号`.
6. Nhập **`ご利用人数`** (`#memberNum`, tối thiểu `2`): hệ thống tự tra bậc chiết khấu và cập nhật công thức tổng tiền `単価（税込） × 人数 = 合計 円（税込）` và `#total_amount`.
7. Chọn phương thức thanh toán: **`クレジットカード`** (`#pay_by_credit_card`, mặc định) nhập số thẻ / hạn / CVV, hoặc **`銀行振込/口座振替登録`** (`#pay_by_direct_debit`, Paid).
8. Giữ/tick checkbox đồng ý điều khoản (`#policy-terms`), chọn câu hỏi `アンケート` (`#question_index_1`), bấm **`プレミアム会員サービスに参加する`**.
9. Hệ thống hiển thị modal xác nhận **`#business-plan-confirm-modal`** (`プレミアム会員法人プラン申込内容確認`), người dùng kiểm tra lại toàn bộ thông tin và bấm **`送信`** (`#registration-confirm`) để gửi `POST /main/premium/business/confirm.php`.

### 2.2. Các trạng thái giao diện (UI States)
- **Initial State:**
  - Hiển thị popup/banner nổi góc dưới (có nút `Close`): `法人プラン PDF資料 ダウンロード` ➔ `/pdf/ac_bussines.zip`.
  - Form `#premium-business-form` mặc định: `ご利用人数 = 2`, đơn giá `15,385円（税込）`, tổng `30,770円（税込）`; gói cố định **`●毎年更新プラン（1年に1度ご利用料金のお支払い）`**; phương thức mặc định **`クレジットカード`** (`#pay_by_credit_card`), các ô thẻ đang hiển thị; checkbox `#policy-terms` đã tick sẵn; ô `#estimateNo` đang ẩn.
- **Dynamic Pricing & Payment Toggle State:**
  - Khi thay đổi `#memberNum` (vd từ `2` lên `10`): đơn giá đổi từ `15,385` sang `15,193` và `#total_amount` cập nhật thành `151930` (`151,930円`).
  - Khi tích `見積書の番号を入力する`: ô `#estimateNo` hiển thị trên UI.
  - Khi chuyển `お支払い方法` sang **`銀行振込/口座振替登録`** (`#pay_by_direct_debit`): các trường thẻ tín dụng (`#cardNo`, `#expireMonth`, `#expireYear`, `#securityCode`) tự động ẩn đi.
- **Validation / Error State:**
  - Các trường bắt buộc của `#premium-business-form` gắn thuộc tính HTML5 `required` (khi bỏ trống và submit trình duyệt hiển thị tooltip validation gốc `"Please fill out this field."` / tiếng Nhật tương ứng).
  - `#memberNum` và `#estimate_num_of_member` có ràng buộc HTML `min="2"`.
- **Confirmation Modal State (`#business-plan-confirm-modal`):**
  - Mở trước khi gửi đơn chính thức, tóm tắt: Email, `会社名`, `会社名（フリガナ）`, `代表者名`, `住所`, `担当者名`, `電話番号`, `ご利用人数`, `合計 円（税込）`, `お支払い方法`, thông tin thẻ (nếu trả bằng thẻ) kèm nút **`送信`** (`#registration-confirm`).
  - `[Assumption / Cần xác nhận với PO/Dev: Màn hình kết quả sau khi bấm 送信 trên #business-plan-confirm-modal và giao diện quản lý/mời thành viên (メンバー招待) trong MyPage của tài khoản Owner chưa kiểm chứng thực tế để tránh tạo giao dịch doanh nghiệp thật.]`

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Bảng giá bậc số lượng (`法人プランは最大29%OFFでお得！` — Đơn giá 1 năm / 1 người, giá gốc `¥18,900`)
| Số lượng người (`人数`) | Tỷ lệ giảm (`割引率`) | Đơn giá sau giảm (`割引価格（税込）`) | Ghi chú |
|---|---|---|---|
| `2~9` | `19%OFF` | `¥15,385` | Mức khởi điểm tối thiểu 2 người (`30,770円`/2 người) |
| `10~19` | `20%OFF` | `¥15,193` | - |
| `20~29` | `21%OFF` | `¥15,001` | - |
| `30~39` | `22%OFF` | `¥14,808` | - |
| `40~49` | `23%OFF` | `¥14,616` | - |
| `50~59` | `24%OFF` | `¥14,424` | - |
| `60~69` | `25%OFF` | `¥14,232` | - |
| `70~79` | `26%OFF` | `¥14,040` | - |
| `80~89` | `27%OFF` | `¥13,846` | - |
| `90~99` | `28%OFF` | `¥13,654` | - |
| `100~` | `29%OFF` | `¥13,462` | Từ 100 người trở lên có thể yêu cầu báo giá riêng qua FAQ |

### 3.2. Form Đăng ký Gói Doanh nghiệp (`#premium-business-form`)
| STT | Tên trường / Label gốc trên UI | Loại | Bắt buộc (Y/N/-) | Giá trị mặc định / Options | Quy tắc kiểm tra (Validation) & Hành vi |
|---|---|---|---|---|---|
| 1 | **メールアドレス** | Read-only Text | - | Email tài khoản đang đăng nhập | Tài khoản đại diện (`Owner`) nhận hóa đơn gộp và quản lý danh sách member. |
| 2 | **会社名** (`#companyName`, `name="company"`) | Text Input | **Y** (`required`) | Placeholder: `ACワークス株式会社` | Với hộ kinh doanh cá thể, nhập tên cửa hàng/thương hiệu. |
| 3 | **見積書の番号を入力する** + `#estimateNo` (`name="estimate"`) | Toggle + Number Input | N | Ẩn mặc định; Placeholder: `12345` | Tick để hiện ô nhập mã báo giá đã tạo từ biểu mẫu báo giá. |
| 4 | **会社名（フリガナ）** (`#companyNameFuri`, `name="company_furi"`) | Text Input | **Y** (`required`) | Placeholder: `エーシーワークスカブシキガイシャ` | Tên công ty bằng Katakana. |
| 5 | **代表者名** (`name="name_sei"`, `name="name_mei"`) | 2 Text Inputs | **Y** (`required`) | Placeholders: `大阪`, `太郎` | Họ và tên người đại diện pháp nhân. |
| 6 | **代表者名（フリガナ）** (`name="name_sei_furi"`, `name="name_mei_furi"`) | 2 Text Inputs | **Y** (`required`) | Placeholders: `オオサカ`, `タロウ` | Furigana người đại diện. |
| 7 | **住所（郵便番号 / 都道府県 / 市区町村 / 番地 / 建物名）** (`#inputZip`, `#prefectureId`, `#city`, `#address`, `#address2`) | Text + Select + 3 Text | **Y** (`#address2` là N) | `#prefectureId` mặc định `大阪府` (gồm 47 tỉnh thành + `海外`) | `郵便番号` tự động chèn dấu `-` theo ghi chú UI. |
| 8 | **代表者名をコピーする** (`#copy_representative`) | Checkbox | N | `checked = false` | Tự sao chép họ tên & furigana từ `代表者名` sang `担当者名`. |
| 9 | **担当者名 & フリガナ** (`tantou_sei`, `tantou_mei`, `tantou_sei_furi`, `tantou_mei_furi`) | 4 Text Inputs | **Y** (`required`) | Placeholders: `東京`, `花子`, `トウキョウ`, `ハナコ` | Thông tin người phụ trách hợp đồng. |
| 10 | **電話番号** (`#tel`, `name="tel"`) | Text Input | **Y** (`required`) | Placeholder: `06-1234-5678` | Tự động chèn dấu `-` theo ghi chú UI. |
| 11 | **ご利用人数** (`#memberNum`, `name="member_num"`) | Number Input | **Y** (`required`) | Mặc định `"2"`, `min="2"` | Bao gồm cả tài khoản đại diện; tự động tính đơn giá × số người ➔ `#total_amount`. |
| 12 | **ご契約プラン** | Read-only Text | - | `●毎年更新プラン（1年に1度ご利用料金のお支払い）` | Gói doanh nghiệp chỉ có duy nhất chu kỳ gia hạn theo năm. |
| 13 | **お支払い方法** (`#pay_by_credit_card`, `#pay_by_direct_debit`, `name="payment_method"`) | 2 Radios | **Y** | Mặc định: `credit_card` (`クレジットカード`) | Chọn `direct_debit` (Paid) sẽ ẩn nhóm trường thẻ tín dụng. |
| 14 | **Thông tin Thẻ tín dụng** (`#cardNo`, `#expireMonth`, `#expireYear`, `#securityCode`) | Text + 2 Select + Text | **Y** (khi chọn Thẻ) | Tháng `01`–`12`; Năm `2026`–`2075`; CVV placeholder `123` | Ẩn khi chọn Paid. |
| 15 | **利用規約の同意** (`#policy-terms`, `name="term_policy"`) | Checkbox | **Y** (`required`) | `checked = true` | Link tới `/main/terms_premium.php` và `/main/privacy.php`. |
| 16 | **アンケート** (`#question_index_1`, `name="questions[3]"`) | Select | N (`required=false`) | Mặc định `""` + 10 options | Lý do đăng ký gói Premium. |
| 17 | **プレミアム会員サービスに参加する** | Submit Button | - | `enabled` | Mở `#business-plan-confirm-modal` để xác nhận trước khi gửi. |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Tặng miễn phí Ad-Free (`広告非表示プラン`):** Khác với gói Cá nhân (phải mua thêm `税込2,830円/năm`), toàn bộ thành viên trong gói Doanh nghiệp được tích hợp sẵn tính năng ẩn quảng cáo miễn phí.
- **Đặc quyền chia sẻ & quản trị:** Gói Doanh nghiệp mở khóa tính năng **コレクションの共有** (chia sẻ bộ sưu tập giữa thành viên) và **メンバー招待** (Owner thêm/thay đổi nhân sự bất kỳ lúc nào).
- **Quy tắc tính tiền theo bậc & tối thiểu 2 người:** Bắt buộc tối thiểu 2 tài khoản (bao gồm Owner), chỉ áp dụng thanh toán theo năm (`毎年更新プラン`), không hỗ trợ gói tháng (`毎月更新`) như gói Cá nhân.
- **Hóa đơn theo phương thức:** Thanh toán qua Thẻ tín dụng xuất hóa đơn tại MyPage; thanh toán qua Paid sử dụng hóa đơn do Paid phát hành.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính:**
  - `POST /main/premium/estimate.php` — Phát hành bảng báo giá (`business_plan_estimate_form`).
  - `POST /main/premium/business/confirm.php` — Gửi đăng ký gói Doanh nghiệp (`#premium-business-form`).
- **Console / Network bất thường:** Không ghi nhận lỗi nghiệp vụ JS/HTTP trên màn hình.
- **Lưu ý tương tác đặc biệt:**
  - Trên DOM tồn tại 2 phần tử cùng `id="business-plan-confirm-modal"` (div modal và thẻ `h4` tiêu đề bên trong).
  - Chặn spam bằng Google reCAPTCHA (`#modal-recaptcha-limit-card`) và kiểm tra xung đột gói Design AC (`#alertModalDesignAc`).

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Tính giá động theo số lượng người):**
  - **Given:** Người dùng truy cập `/main/premium/business.php`.
  - **When:** Thay đổi `ご利用人数` (`#memberNum`) từ `2` lên `10`.
  - **Then:** Đơn giá cập nhật theo bậc `10~19` (20% OFF = `15,193円`) và tổng tiền `#total_amount` tự tính thành `151,930円（税込）`.
- **AC-02 (Ẩn/hiện form Thẻ tín dụng theo phương thức thanh toán):**
  - **Given:** Form `#premium-business-form` đang chọn `クレジットカード` (hiển thị `#cardNo`, `#securityCode`).
  - **When:** Chọn radio `銀行振込/口座振替登録` (`#pay_by_direct_debit`).
  - **Then:** Các trường nhập thẻ tín dụng (`#cardNo`, `#expireMonth`, `#expireYear`, `#securityCode`) bị ẩn khỏi màn hình.
- **AC-03 (Validation bắt buộc trên form Doanh nghiệp):**
  - **Given:** Người dùng để trống các trường bắt buộc trên `#premium-business-form`.
  - **When:** Bấm `プレミアム会員サービスに参加する`.
  - **Then:** Trình duyệt chặn submit và hiển thị thông báo validation `required`, không mở `#business-plan-confirm-modal`.
- **AC-04 (Happy Path — Mở Modal xác nhận & Gửi đăng ký Doanh nghiệp qua Thẻ tín dụng hoặc Paid):**
  - **Given:** Người dùng đã đăng nhập, truy cập `/main/premium/business.php`.
  - **When:** Điền đầy đủ thông tin pháp nhân/người đại diện/địa chỉ/người phụ trách (hoặc tick `代表者名をコピーする`), chọn số lượng `>= 2`, chọn `クレジットカード` (nhập thẻ hợp lệ) hoặc `銀行振込/口座振替登録` (Paid), giữ tick `#policy-terms`, bấm `プレミアム会員サービスに参加する` ➔ kiểm tra `#business-plan-confirm-modal` và bấm `送信` (`#registration-confirm`).
  - **Then:** Gửi `POST /main/premium/business/confirm.php` để hoàn tất đăng ký gói Doanh nghiệp (`毎年更新プラン`), kích hoạt quyền Premium + miễn phí `広告非表示プラン` và cho phép quản lý thành viên. `[Assumption / Cần xác nhận với PO/Dev: Màn hình kết quả sau /main/premium/business/confirm.php và luồng mời thành viên chưa kiểm chứng trực tiếp]`
- **AC-05 (Phát hành Báo giá Doanh nghiệp `見積書` & Áp mã báo giá):**
  - **Given:** Người dùng ở `/main/premium/business.php` (hoặc mở `#business-plan-estimate-modal` từ FAQ `見積書発行フォーム`).
  - **When:** Nhập `会社名`, `担当者名` (`姓`/`名`), số người `>= 2`, bấm `お見積書を作成する` ➔ kiểm tra `#business-plan-estimate-confirm-modal` và bấm `発行` (`POST /main/premium/estimate.php`), sau đó tick `見積書の番号を入力する` tại `#premium-business-form`.
  - **Then:** Ô `#estimateNo` hiển thị để nhập số báo giá đã phát hành. `[Assumption / Cần xác nhận với PO/Dev: Định dạng kết quả/PDF báo giá trả về từ /main/premium/estimate.php]`
