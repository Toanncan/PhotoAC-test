# Đặc tả chức năng: Đăng ký & Hủy tùy chọn Ẩn quảng cáo (No-Ads Option)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:**
  - Landing đăng ký No-Ads: `https://test-toan.ac-illust.com/main/premium/noads_campaign.php`
  - Trang xác nhận đăng ký trả phí (từ `noads_campaign.php`): `https://test-toan.ac-illust.com/main/premium/noads.php`
  - Trang xác nhận dùng thử miễn phí 1 tháng (từ `complete.php`): `https://test-toan.ac-illust.com/main/premium/trial_noads_confirm.php`
  - Trang hoàn tất đăng ký No-Ads: `https://test-toan.ac-illust.com/main/premium/noads_complete.php`
  - Trang hủy riêng tùy chọn No-Ads: `https://test-toan.ac-illust.com/user/premium/cancel/noads/`
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — Khảo sát trực tiếp trên **Guest**, **Free User**, và **Premium User (Cá nhân)** (trước và sau khi đăng ký No-Ads).
- **Mục đích chức năng:** Cho phép **Premium User (Cá nhân)** đăng ký thêm gói tùy chọn **`広告非表示サービス` / `広告非表示オプション`** để ẩn toàn bộ quảng cáo bên thứ 3 trên 4 site (`イラストAC`, `写真AC`, `シルエットAC`, `動画AC`), giúp tăng tốc độ tải trang (~1.8 lần) và giảm lưu lượng mạng; đồng thời cho phép hủy riêng tùy chọn này mà không làm mất quyền lợi Premium chính.
- **Màn hình liên kết:**
  - [`illust-ac-premium-register-spec.md`](./illust-ac-premium-register-spec.md) (`/main/premium/complete.php`) — Gợi ý đăng ký dùng thử 1 tháng miễn phí (`/main/premium/trial_noads_confirm.php`) ngay sau khi lên Premium.
  - [`illust-ac-user-profile-spec.md`](./illust-ac-user-profile-spec.md) (`/user/profile.php`) — Hiển thị trạng thái `未加入` / `加入済み` và link hủy `広告非表示オプションを終了する`.
  - [`illust-ac-premium-leave-spec.md`](./illust-ac-premium-leave-spec.md) (`/user/premium/b/leave.php`) — Lưu ý khi hủy gói Premium chính thì tùy chọn No-Ads cũng bị hủy theo.
- **Đối tượng sử dụng (User Role):**

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Free User | Premium User (Cá nhân — Chưa đăng ký No-Ads) | Premium User (Đã đăng ký No-Ads) / Doanh nghiệp |
|---|---|---|---|---|
| **Truy cập `/main/premium/noads_campaign.php` & bấm `広告非表示サービスに参加する`** | Xem được landing; khi bấm `広告非表示サービスに参加する` không chuyển sang trang xác nhận `noads.php` (giữ nguyên trang) | Xem được landing; khi bấm `広告非表示サービスに参加する` **chuyển hướng về `/main/premium/campaign.php`** (yêu cầu nâng cấp Premium trước) | ✅ Chuyển sang trang xác nhận `/main/premium/noads.php` (hiển thị sẵn thẻ/phương thức thanh toán của gói Premium) | Premium Cá nhân đã đăng ký: Header ẩn nút `広告を非表示にする`, `profile.php` đổi sang `加入済み`.<br>Gói Doanh nghiệp: được tặng sẵn miễn phí |
| **Truy cập `/main/premium/trial_noads_confirm.php`** | `[Assumption / Cần xác nhận với PO/Dev: Yêu cầu đăng nhập / nâng cấp Premium]` | `[Assumption / Cần xác nhận với PO/Dev: Chuyển hướng về campaign.php]` | ✅ Hiển thị xác nhận dùng thử 1 tháng miễn phí (`最初の1ヶ月無料`) và nút `広告非表示オプションに参加する` ➔ `/main/premium/noads_complete.php` | `[Assumption / Cần xác nhận với PO/Dev]` |
| **Truy cập `/user/premium/cancel/noads/`** | `[Assumption / Cần xác nhận với PO/Dev: Redirect SSO Login]` | `[Assumption / Cần xác nhận với PO/Dev: Redirect profile.php]` | `[Assumption / Cần xác nhận với PO/Dev]` | ✅ Hiển thị trang `広告非表示オプション解約` với nút `広告非表示オプションを解約する` (`POST /user/premium/cancel/noads/confirm.php`) |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)

### 2.1. Happy Path A — Đăng ký No-Ads từ `complete.php` (Trial 1 tháng miễn phí)
1. Ngay sau khi đăng ký Premium thành công tại `/main/premium/complete.php`, người dùng bấm CTA **`広告非表示オプションの無料トライアル`**.
2. Hệ thống mở **`/main/premium/trial_noads_confirm.php`** (`申し込み内容のご確認`):
   - `申し込み内容`: `広告非表示オプション`
   - `価格`: `最初の1ヶ月無料` ➔ sau 1 tháng dùng thử thu phí pro-rata đến ngày gia hạn gói Premium (`2027年01月06日 2,354円（税込2,589円）※初回のみ`)
   - `支払い方法`: Kế thừa thẻ đã đăng ký của gói Premium (`クレジットカード払い（一括）VISA 下3桁 111`, `有効期限 01/2032`, `1年に1回2,830円（税込）の引き落とし`)
   - `契約期間`: `毎年更新 2027/01/06 からプレミアム会員サービスの更新日に合わせて、1年ごとに自動更新`
3. Người dùng bấm **`広告非表示オプションに参加する`**.
4. Hệ thống chuyển sang **`/main/premium/noads_complete.php`** (`広告非表示オプション登録完了`), hiển thị `お申し込みありがとうございました。快適なプレミアム会員オプションをどうぞお楽しみください。` và nút `トップページへ`.
5. Nút `広告を非表示にする` trên Header biến mất và mục `広告非表示サービス` trên `/user/profile.php` cập nhật thành `加入済み（<ngày hết trial>まで0円）`.

### 2.2. Happy Path B — Đăng ký No-Ads từ Header / Profile (`noads_campaign.php` ➔ `noads.php`)
1. Premium User bấm `広告を非表示にする` trên Header hoặc `広告非表示サービスで高速表示する` trên `/user/profile.php`.
2. Hệ thống mở `/main/premium/noads_campaign.php` (bảng tóm tắt giá theo 4 chu kỳ: Tháng `297円`, Năm `2,830円`, 2 năm `5,340円`, 3 năm `7,010円`).
3. Người dùng bấm **`広告非表示サービスに参加する`** (`POST /main/premium/noads.php`).
4. Màn hình `/main/premium/noads.php` hiển thị xác nhận thanh toán kế thừa thẻ/phương thức hiện tại và bấm **`広告非表示サービスに参加する`** (`#apply-to-noads` ➔ `POST /main/ajax/premium/noads.php`).

### 2.3. Happy Path C — Hủy riêng No-Ads (`/user/premium/cancel/noads/`)
1. Từ `/user/profile.php` (link `広告非表示オプションを終了する`) hoặc từ lưu ý trên `/user/premium/b/leave.php` (link `こちら`), mở `/user/premium/cancel/noads/`.
2. Màn hình **`広告非表示オプション解約`** giải thích rõ việc hủy chỉ tắt No-Ads, vẫn giữ nguyên gói Premium chính, quảng cáo sẽ hiển thị lại.
3. Bấm **`広告非表示オプションを解約する`** (`POST /user/premium/cancel/noads/confirm.php`) hoặc **`＜戻る`** quay về `/user/profile.php`. `[Assumption / Cần xác nhận với PO/Dev: Màn hình sau bước /user/premium/cancel/noads/confirm.php chưa submit hoàn tất trực tiếp để bảo toàn luồng test leave.php kế tiếp]`

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Bảng giá & Thông tin dịch vụ trên `/main/premium/noads_campaign.php`
| STT | Thành phần / Mục thông tin | Nội dung hiển thị nguyên bản trên UI | Ghi chú nghiệp vụ |
|---|---|---|---|
| 1 | **対象サイト** | `イラストAC、写真AC、シルエットAC、動画AC` | Không bao gồm quảng cáo nội bộ của AC Works (`※ACワークスが配信する自社サービス広告は含まれません。`). |
| 2 | **販売価格（通常料金）** | - `毎月更新プラン`: `270円（税込297円）/ 月`<br>- `毎年更新プラン`: `2,573円（税込2,830円）/ 年`<br>- `2年更新プラン`: `4,855円（税込5,340円）/ 2年`<br>- `3年更新プラン`: `6,373円（税込7,010円）/ 3年` | Kỳ đầu tính theo tỷ lệ ngày còn lại (`日割り請求`) cho đến ngày gia hạn gói Premium chính; từ kỳ sau thu đủ giá chuẩn. |
| 3 | **契約期間 & お支払い方法** | `プレミアム会員サービス支払いプラン契約期間に準じる` / `プレミアム会員サービスお支払い方法に準じる` | Đồng bộ ngày gia hạn và thẻ/phương thức thanh toán với gói Premium chính (không cần nhập lại thẻ). |
| 4 | **Nút CTA (`noads_campaign.php`)** | `input[type="submit"][value="広告非表示サービスに参加する"]` | Submit POST tới `https://test-toan.ac-illust.com/main/premium/noads.php` (nếu là Free User sẽ bị redirect sang `/main/premium/campaign.php`). |

### 3.2. Màn hình Xác nhận (`noads.php` / `trial_noads_confirm.php`) & Hủy (`/user/premium/cancel/noads/`)
| STT | Màn hình | Thành phần / Selector | Nhãn gốc & Hành vi |
|---|---|---|---|
| 1 | `/main/premium/noads.php` | Form `#apply-to-noads` + Button `広告非表示サービスに参加する` | Hiển thị giá năm `2,830円（税込）／年`, thẻ hiện tại (`VISA 下3桁 111`), ngày tự động gia hạn. Submit tới `/main/ajax/premium/noads.php`. |
| 2 | `/main/premium/trial_noads_confirm.php` | Button `広告非表示オプションに参加する` + Link `戻る` | Hiển thị `最初の1ヶ月無料`, mức thu pro-rata sau khi kết thúc trial (`2,354円（税込2,589円）※初回のみ`) và quy tắc miễn phí nếu hủy trong 31 ngày đầu. |
| 3 | `/main/premium/noads_complete.php` | Heading `広告非表示オプション登録完了` + Link `トップページへ` | Xác nhận kích hoạt No-Ads thành công. |
| 4 | `/user/premium/cancel/noads/` | Form `action="/user/premium/cancel/noads/confirm.php"` + Button `広告非表示オプションを解約する` + Link `＜戻る` + Link `こちら` (`/user/premium/b/leave.php`) | Hủy riêng No-Ads và giữ gói Premium chính. |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Điều kiện tiên quyết (Prerequisite):** Chỉ tài khoản **Premium User** mới được phép kích hoạt No-Ads (`Free User` bấm tham gia sẽ bị chuyển hướng về `/main/premium/campaign.php`).
- **Đồng bộ ngày gia hạn (Pro-rata Alignment):** Ngày gia hạn của No-Ads tự động khớp với ngày gia hạn của gói Premium chính; do đó lần thu phí đầu tiên sau trial (hoặc khi đăng ký giữa kỳ) được tính theo số ngày còn lại của chu kỳ hiện tại (`日割り計算`).
- **Quy tắc dùng thử 31 ngày (`trial_noads_confirm.php`):** Nếu hủy trong vòng **31 ngày** kể từ ngày đăng ký (bao gồm ngày đăng ký), người dùng không bị tính phí (`月額料金は発生しません`). Sau thời gian miễn phí, không hỗ trợ hoàn tiền/hủy ngang tính theo ngày.
- **Liên kết hủy theo gói chính (Cascade Cancellation):** Khi hủy gói Premium chính tại `/user/premium/b/leave.php`, tùy chọn No-Ads sẽ **tự động bị hủy theo**. Ngược lại, hủy tại `/user/premium/cancel/noads/` chỉ tắt No-Ads và giữ nguyên gói Premium.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính:**
  - `POST /main/premium/noads.php` — Chuyển từ landing `noads_campaign.php` sang màn hình xác nhận (hoặc redirect `campaign.php` nếu là Free User).
  - `POST /main/ajax/premium/noads.php` — Thực hiện đăng ký No-Ads (`#apply-to-noads`).
  - `POST /user/premium/cancel/noads/confirm.php` — Xác nhận hủy riêng tùy chọn No-Ads.
- **Console / Network bất thường:** Không ghi nhận lỗi JS/HTTP nghiệp vụ.
- **Lưu ý khác:** Trên màn hình `noads.php` và `trial_noads_confirm.php`, phần che số thẻ hiển thị là `下3桁 111` (3 chữ số cuối, khác `下４桁 1111` trên `confirm.php` của gói Premium chính).

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Chặn Free User đăng ký No-Ads):**
  - **Given:** Tài khoản `Free User` truy cập `/main/premium/noads_campaign.php`.
  - **When:** Bấm nút `広告非表示サービスに参加する`.
  - **Then:** Hệ thống từ chối vào bước xác nhận và chuyển hướng về `/main/premium/campaign.php` để đăng ký Premium trước.
- **AC-02 (Premium User đăng ký Trial 1 tháng miễn phí thành công):**
  - **Given:** `Premium User` vừa đăng ký gói `毎年更新プラン` và truy cập `/main/premium/trial_noads_confirm.php`.
  - **When:** Kiểm tra thông tin `最初の1ヶ月無料` + ngày tính phí sau trial và bấm `広告非表示オプションに参加する`.
  - **Then:** Chuyển tới `/main/premium/noads_complete.php` (`広告非表示オプション登録完了`), nút `広告を非表示にする` trên Header biến mất và `/user/profile.php` cập nhật mục `広告非表示サービス` thành `加入済み（<ngày>まで0円）` kèm link `広告非表示オプションを終了する`.
- **AC-03 (Hủy riêng No-Ads giữ nguyên gói Premium):**
  - **Given:** `Premium User` đã kích hoạt No-Ads truy cập `/user/premium/cancel/noads/`.
  - **When:** Xác nhận `広告非表示オプションを解約する` (`POST /user/premium/cancel/noads/confirm.php`).
  - **Then:** Chỉ tắt tùy chọn No-Ads, gói Premium chính vẫn duy trì hiệu lực. `[Assumption / Cần xác nhận với PO/Dev: Màn hình xác nhận/hoàn tất sau /user/premium/cancel/noads/confirm.php chưa submit trực tiếp]`
- **AC-04 (Đăng ký No-Ads trả phí trực tiếp từ Header / Profile qua `noads_campaign.php` ➔ `noads.php`):**
  - **Given:** `Premium User` (chưa bật No-Ads) bấm `広告を非表示にする` trên Header hoặc `広告非表示サービスで高速表示する` trên `/user/profile.php`.
  - **When:** Kiểm tra bảng giá 4 chu kỳ trên `/main/premium/noads_campaign.php`, bấm `広告非表示サービスに参加する` ➔ kiểm tra thông tin thẻ kế thừa & số tiền trên `/main/premium/noads.php` và bấm xác nhận (`#apply-to-noads`).
  - **Then:** Hệ thống gửi `POST /main/ajax/premium/noads.php` kích hoạt dịch vụ No-Ads đồng bộ kỳ hạn với gói Premium chính.
- **AC-05 (Hành vi với Guest tại `noads_campaign.php`):**
  - **Given:** Người dùng chưa đăng nhập (`Guest`) truy cập `/main/premium/noads_campaign.php`.
  - **When:** Bấm nút `広告非表示サービスに参加する`.
  - **Then:** Không chuyển sang trang xác nhận `/main/premium/noads.php` (giữ nguyên trang landing).
