# Đặc tả chức năng: Hủy gói Premium & Tạm nghỉ gói (Leave Premium)

## 1. Tổng quan chức năng (Overview)
- **URL tham chiếu:** `https://test-toan.ac-illust.com/user/premium/b/leave.php`
- **URL Route & Query Params:**
  - Luồng hủy gói (Wizard 4 bước trên cùng trang): `/user/premium/b/leave.php` (khi truy cập từ `profile.php` tự gắn `?token_downgrade=<token>`).
  - Form hoàn tất hủy gói: `POST /user/premium/leave_complete.php` (`#frm-leave-complete`).
  - Form đăng ký tạm nghỉ gói (`休会制度`): `POST /user/pause_complete.php` (`#form-pause`).
  - Liên kết hủy riêng No-Ads: `/user/premium/cancel/noads/`.
- **Site & Role khảo sát:** `Illust-AC` (`test-toan.ac-illust.com`) — Khảo sát trực tiếp trên **Guest**, **Free User**, và **Premium User (Cá nhân, đã kèm No-Ads)** thực hiện full luồng hủy gói và kiểm chứng hậu điều kiện tại `/user/profile.php` và `/user/receipts.php`.
- **Mục đích chức năng:** Cho phép Premium User thực hiện hủy tư cách thành viên trả phí (hoặc lựa chọn **休会制度** tạm nghỉ tối đa 6 tháng mà không bị tăng giá khi quay lại), thu thập khảo sát lý do hủy bắt buộc trước khi xác nhận hạ cấp tài khoản về **Free User** ngay lập tức.
- **Màn hình liên kết:**
  - [`illust-ac-user-profile-spec.md`](./illust-ac-user-profile-spec.md) (`/user/profile.php`) — Điểm vào qua link `解約：会員資格を終了する`; sau khi hủy xong, `会員種別` trở về `無料会員（プレミアム会員に登録する ）`.
  - [`illust-ac-premium-noads-spec.md`](./illust-ac-premium-noads-spec.md) (`/user/premium/cancel/noads/`) — Cho phép hủy riêng No-Ads thay vì hủy cả Premium.
  - [`illust-ac-user-receipts-spec.md`](./illust-ac-user-receipts-spec.md) (`/user/receipts.php`) — Lịch sử hóa đơn của giao dịch cũ **vẫn được giữ lại** sau khi tài khoản đã hủy Premium.
- **Đối tượng sử dụng (User Role):**

| Hành vi / Thành phần | Guest (Chưa đăng nhập) | Free User | Premium User (Cá nhân) | Creator |
|---|---|---|---|---|
| **Truy cập `/user/premium/b/leave.php`** | Chuyển hướng sang SSO Login `https://test-accounts.ac-illust.com/login?serviceURL=...` | Bị chuyển hướng về `/user/profile.php` | ✅ Truy cập đầy đủ luồng hủy 4 bước | `[Assumption / Cần xác nhận với PO/Dev]` |
| **Sau khi hoàn tất hủy (`/user/premium/leave_complete.php`)** | N/A | N/A | Tài khoản **trở về `無料会員` ngay lập tức** (Header, Sidebar, `profile.php`), đồng thời **tự động hủy luôn `広告非表示サービス`** nếu đang bật; lịch sử hóa đơn cũ tại `/user/receipts.php` vẫn còn | N/A |

---

## 2. Luồng người dùng & Trạng thái màn hình (User Flow & UI States)

### 2.1. Happy Path (Luồng hủy 4 bước trên `/user/premium/b/leave.php`)
1. **Bước 1 — Cảnh báo giữ chân & Quyền lợi sẽ mất (Retention Page):**
   - Hiển thị số ngày còn lại (`あと <N> 日 残っています。`), cảnh báo **`本日解約されますと即時無料会員に戻ります。`** (mất quyền Premium ngay lập tức, không hoàn tiền phần ngày còn lại, và tự động hủy luôn `広告非表示サービス` nếu có — kèm link `/user/premium/cancel/noads/`).
   - Liệt kê **12 quyền lợi sẽ mất** (chờ 15s khi tải, mất tải hàng loạt, mất lịch sử tải, giới hạn 9 ảnh/ngày, 4 lượt tìm kiếm/ngày, mất ảnh Premium, mất quà tặng, hạ cấp mailmaga, mất quyền toàn site chị em gồm VIP Design AC, giới hạn 5 bookmark, tái gia nhập giá cao hơn, mất quyền mua Extra License) + thông tin từ thiện + `AC写真AIラボ`.
   - Người dùng bấm **`解約手続きを進める`**. *(Lưu ý quan sát thực tế: Khi truy cập lại `/user/premium/b/leave.php` không có `token_downgrade` hoặc từ một số trạng thái, màn hình có thể mở thẳng **Bước 2 — Khảo sát**).*
2. **Bước 2 — Khảo sát lý do hủy (`解約理由のアンケート`):**
   - Hoàn thành toàn bộ các câu hỏi bắt buộc (`*`): đánh giá mức độ hài lòng (1–5), 8 câu hỏi sử dụng, chọn 1 lý do chính (`解約する理由で、最も当てはまる理由を1つ選択してください。`) và câu hỏi nhánh đi kèm lý do đó, khả năng tái gia nhập, điểm NPS (0–10), và (tùy chọn) góp ý tự do.
   - Bấm **`解約内容を確認する`**.
3. **Bước 3 — Đề xuất & Đăng ký Tạm nghỉ gói (`休会制度のご案内` ➔ `休会制度の申請`):**
   - **Bước 3A (`休会制度のご案内`):** Hệ thống giới thiệu chế độ **休会制度** (tạm nghỉ tối đa **6 tháng** không mất phí, giữ nguyên đơn giá cũ khi mở lại; phải đăng ký trước giờ thu phí tiếp theo tối thiểu **24 giờ**). Người dùng có thể bấm **`休会制度を利用する`** (`nextStepPauseForm()`), bấm **`＜戻る`**, hoặc bấm **`解約手続きを進める`** (`nextStepConfirm('leave_step_pause_guide')`) để sang Bước 4.
   - **Bước 3B (`休会制度の申請` — `#form-pause`):** Chọn thời hạn tạm nghỉ tại dropdown **`休会申請期間：`** (`select[name="pause_duration_option"]`: `1ヶ月` đến `6ヶ月`, hiển thị kèm ngày kết thúc cụ thể vd `1ヶ月（〜2027年01月07日）`), bấm **`休会制度の申請をする`** ➔ xác nhận hộp thoại native `confirm`: **`休会申請しますがよろしいですか？（この操作は取り消しできません）`** ➔ gửi `POST /user/pause_complete.php`.
   - **Hoàn tất tạm nghỉ (`/user/pause_complete.php`):** Hiển thị heading `休会のご申請` / `休会申請完了のお知らせ` (`プレミアム会員休会の受付が完了いたしました。` + link `プロフィール編集`), Header đổi sang **`プレミアム会員（休会中）`**, `/user/profile.php` hiển thị **`休会有効期限：<ngày>まで`** (lùi ngày `自動更新` tương ứng số tháng nghỉ) và link `解約` đổi thành **`会員資格を再開/終了する`**.
   - **Màn hình khi đang `休会中` (`/user/premium/b/leave.php`):** Khi quay lại từ `会員資格を再開/終了する`, màn hình hiển thị heading **`プレミアム会員サービス再開/解約`**, thông báo `現在お客様は、プレミアム会員サービス休会制度をご利用中です。`, `休会有効期限`, cùng nút **`プレミアムサービスを再開する`** (`backToPremium()` — bật confirm `プレミアムサービスを再開してもよろしいでしょうか？`), `＜戻る`, và `解約手続きを進める`.
4. **Bước 4 — Xác nhận cuối cùng (`解約内容の確認`) & Hoàn tất (`leave_complete.php`):**
   - Hiển thị bảng tóm tắt: `解約理由`, `商品` (`イラストAC プレミアム会員サービス`), `解約時期` (`本日から解約となります。`), `メールアドレス`.
   - Người dùng bấm **`解約する`** (`submitCancelForm()` ➔ `POST /user/premium/leave_complete.php`) (hoặc bấm `やっぱり続ける` / `＜戻る` để hủy bỏ thao tác).
   - Chuyển sang **`/user/premium/leave_complete.php`** (`会員退会申請　完了` — `退会手続きが完了しました`), Header và toàn bộ giao diện quay về **`無料会員`**.

### 2.2. Các trạng thái giao diện (UI States)
- **Validation / Error State (Bước 2 — Khảo sát `#premium-cancel-form`):**
  - Khi bấm `解約内容を確認する` mà bỏ sót bất kỳ câu hỏi bắt buộc (`*`) nào: hệ thống chặn chuyển bước và hiển thị thông báo đỏ **`この項目は必須です。`** ngay dưới từng câu hỏi bị thiếu (`.show-error`, `.premium-cancel-survey-error`).
  - Các câu hỏi nhánh (`questions[30]`–`questions[40]`) và ô text ghi chú phụ (`notes[...]`) mặc định ở trạng thái **`disabled`**, chỉ được kích hoạt (`enabled`) và hiển thị động khi người dùng chọn lý do chính (`#reason1`, `#reason2`, `#reason3`...) hoặc chọn mục `"その他"` tương ứng.
- **Validation / Error State (Bước 3B — Form Tạm nghỉ `#form-pause`):**
  - Khi để mặc định `--選択する--` (`value="default"`) ở `select[name="pause_duration_option"]` và bấm `休会制度の申請をする`: hệ thống chặn submit và hiển thị inline error **`正しく選んでください。`**.
- **Success State:**
  - *Hủy gói (`/user/premium/leave_complete.php`):* Heading `会員退会申請　完了`, thông điệp `退会手続きが完了しました`, nút **`トップページへ`** và dòng `引き続き無料会員としてACワークスのサービスをお楽しみください🎵`.
  - *Tạm nghỉ gói (`/user/pause_complete.php`):* Heading `休会のご申請`, tiêu đề con `休会申請完了のお知らせ`, thông điệp `プレミアム会員休会の受付が完了いたしました。` và link `プロフィール編集` (`../user/profile.php`); Header chuyển sang **`プレミアム会員（休会中）`**.

---

## 3. Đặc tả thành phần & Trường dữ liệu (UI & Field Specifications)

### 3.1. Các bước & Điều khiển chính trong luồng `/user/premium/b/leave.php`
| STT | Bước | Thành phần / Selector | Nhãn gốc & Chức năng |
|---|---|---|---|
| 1 | Bước 1 (Retention) | Link `こちら` | `/user/premium/cancel/noads/` — Hủy riêng No-Ads. |
| 2 | Bước 1 (Retention) | Link `もう少し検討してみる` / `＜戻る` | Quay về `/user/` hoặc `/user/profile.php`. |
| 3 | Bước 1 (Retention) | Button `解約手続きを進める` | Chuyển sang Bước 2 (`解約理由のアンケート`). |
| 4 | Bước 2 (Survey) | `input[name="service_rating"]` (`#service_rating1`..`5`) | **Y** (`*`) — Mức độ hài lòng (1: `不満` ➔ 5: `満足`). |
| 5 | Bước 2 (Survey) | Câu 1–8 (`questions[21]`..`questions[28]`) | **Y** (`*`) — Câu 1, 2, 4, 5, 6, 7, 8 là Radio; Câu 3 (`questions[23][question_id][]`) là Checkbox (chọn tối thiểu 1). Chọn `"その他"` sẽ mở khóa ô text `notes[...]` tương ứng. |
| 6 | Bước 2 (Survey) | Lý do hủy chính (`name="reason_option"`, `#reason1`..`#reason13`) | **Y** (`*`) — 10 lựa chọn lý do chính (vd `#reason2`: `料金が高額だと感じたため`). Chọn mỗi lý do sẽ mở câu hỏi phụ bắt buộc tương ứng (`questions[30]`..`questions[40]`). |
| 7 | Bước 2 (Survey) | Tái gia nhập (`questions[29]`) & NPS (`0`–`10`) & Ý kiến (`textarea`) | Hai câu đánh giá là **Y** (`*`), ô góp ý tự do là **N** (`（任意）`). |
| 8 | Bước 2 (Survey) | Button `解約内容を確認する` / Link `＜戻る` | Validate khảo sát ➔ chuyển sang Bước 3 (`休会制度のご案内`). |
| 9 | Bước 3A (Pause Offer) | Button `休会制度を利用する` | Mở Bước 3B (`#form-pause` — `休会制度の申請`). |
| 10 | Bước 3B (Pause Form) | `select[name="pause_duration_option"]` & Button `休会制度の申請をする` | **Y** — Options: `default` (`--選択する--`), `1`..`6` (`1ヶ月`..`6ヶ月` kèm ngày hết hạn). Bỏ trống báo `正しく選んでください。`. Bấm submit bật confirm `休会申請しますがよろしいですか？（この操作は取り消しできません）` ➔ `POST /user/pause_complete.php`. Kèm nút `解約手続きを進める` và `＜戻る` (`nextStepPause()`). |
| 11 | Trạng thái `休会中` | Button `プレミアムサービスを再開する` | Hiển thị khi user đang `休会中` truy cập `/user/premium/b/leave.php` (`プレミアム会員サービス再開/解約`). Gọi `backToPremium()` với confirm `プレミアムサービスを再開してもよろしいでしょうか？`. |
| 12 | Bước 3A (Pause Offer) | Button `解約手続きを進める` | Gọi `nextStepConfirm('leave_step_pause_guide')` ➔ chuyển sang Bước 4 (`解約内容の確認`). |
| 13 | Bước 4 (Confirm) | Link `解約する` (`submitCancelForm()`) | Gửi `#frm-leave-complete` ➔ `POST /user/premium/leave_complete.php`. |
| 14 | Bước 4 (Confirm) | Link `やっぱり続ける` / `＜戻る` | Hủy bỏ việc rời gói hoặc quay lại bước trước (`backFromConfirm()`). |

---

## 4. Quy tắc nghiệp vụ (Business Rules)
- **Hiệu lực hủy ngay lập tức (Immediate Downgrade):** Khác với một số dịch vụ cho dùng đến hết chu kỳ, Illust-AC hạ cấp tài khoản về `無料会員` **ngay tại thời điểm bấm `解約する`** (`本日から解約となります。`) và không hoàn tiền cho số ngày còn lại.
- **Hủy dây chuyền No-Ads:** Nếu tài khoản đang bật `広告非表示サービス`, việc hủy gói Premium chính sẽ tự động hủy luôn gói No-Ads.
- **Bảo toàn dữ liệu lịch sử hóa đơn:** Sau khi hủy về `無料会員`, các giao dịch cũ đã thanh toán trước đó **vẫn tồn tại tại `/user/receipts.php`** và vẫn tải lại PDF bình thường.
- **Quy tắc Tạm nghỉ (`休会制度` — Kiểm chứng thực tế):** Tạm nghỉ từ **1 đến 6 tháng**, không phát sinh cước trong thời gian nghỉ, tự động lùi ngày `自動更新` tương ứng số tháng nghỉ và giữ nguyên mức giá cũ khi khôi phục (cần thực hiện trước thời điểm gia hạn tối thiểu **24 giờ**). Trong thời gian `休会中`, người dùng có thể hủy hoặc khôi phục bất kỳ lúc nào qua `プロフィール編集` ➔ `解約：会員資格を再開/終了する`; sau khi hết hạn tạm nghỉ, gói sẽ tự động gia hạn trở lại.

---

## 5. Ghi nhận kỹ thuật (Technical & Network Notes)
- **Endpoint chính:**
  - `GET /user/premium/b/leave.php?token_downgrade=<token>` — Nạp wizard hủy gói.
  - `POST /user/premium/leave_complete.php` — Xác nhận hủy gói chính thức (`#frm-leave-complete`).
  - `POST /user/pause_complete.php` — Xác nhận tạm nghỉ gói (`#form-pause`).
- **Console / Network bất thường:** Không ghi nhận lỗi JS/HTTP nghiệp vụ trong suốt luồng 4 bước tới `leave_complete.php`.
- **Lưu ý tương tác đặc biệt:** Các bước 1 ➔ 2 ➔ 3 ➔ 4 chuyển đổi client-side trên cùng DOM của `/user/premium/b/leave.php` (chỉ có Bước 4 submit POST sang `leave_complete.php`); các sub-question phụ và ô `"その他"` ở trạng thái `disabled` khi chưa chọn radio cha.

---

## 6. Tiêu chí nghiệm thu (Acceptance Criteria)
- **AC-01 (Phân quyền truy cập theo Role):**
  - **Given:** Người dùng là `Guest` hoặc `Free User`.
  - **When:** Truy cập trực tiếp `/user/premium/b/leave.php`.
  - **Then:** `Guest` bị chuyển hướng tới trang đăng nhập SSO; `Free User` bị chuyển hướng về `/user/profile.php`.
- **AC-02 (Validation khảo sát bắt buộc ở Bước 2):**
  - **Given:** `Premium User` đang ở màn hình `解約理由のアンケート` trên `/user/premium/b/leave.php`.
  - **When:** Bỏ trống các câu hỏi bắt buộc và bấm `解約内容を確認する`.
  - **Then:** Hệ thống chặn chuyển sang Bước 3 và hiển thị `この項目は必須です。` dưới từng câu thiếu; chọn lý do chính (vd `#reason2`) phải mở khóa đúng câu hỏi nhánh tương ứng.
- **AC-03 (Hủy gói thành công — Hạ cấp tức thì & giữ lịch sử hóa đơn):**
  - **Given:** `Premium User` (đang có hoặc không có No-Ads) hoàn tất khảo sát, bỏ qua đề xuất `休会制度` và ở màn hình `解約内容の確認`.
  - **When:** Bấm `解約する`.
  - **Then:** Chuyển tới `/user/premium/leave_complete.php` (`退会手続きが完了しました`), Header và `/user/profile.php` lập tức chuyển về `無料会員` (đồng thời hủy luôn No-Ads nếu có), nhưng `/user/receipts.php` vẫn giữ nguyên và tải được hóa đơn PDF của giao dịch trước đó.
- **AC-04 (Lựa chọn Tạm nghỉ gói — `休会制度を利用する` & Trạng thái `休会中`):**
  - **Given:** `Premium User` hoàn tất Bước 2 và đang ở Bước 3A (`休会制度のご案内`).
  - **When:** Bấm `休会制度を利用する` ➔ thử bấm `休会制度の申請をする` khi để mặc định `--選択する--` ➔ chọn `1ヶ月` (`value="1"`) và bấm `休会制度の申請をする` ➔ xác nhận hộp thoại `confirm` (`休会申請しますがよろしいですか？（この操作は取り消しできません）`).
  - **Then:**
    1. Khi chưa chọn thời hạn, hệ thống chặn submit và hiển thị inline `正しく選んでください。`.
    2. Sau khi chọn `1ヶ月` và xác nhận `confirm`, gửi `POST /user/pause_complete.php` và hiển thị `休会申請完了のお知らせ`; Header đổi thành `プレミアム会員（休会中）`.
    3. Trên `/user/profile.php`, hiển thị thêm dòng `休会有効期限：<ngày>まで`, ngày `自動更新` được lùi thêm đúng 1 tháng, và link `解約` đổi thành `会員資格を再開/終了する`.
    4. Khi mở lại `/user/premium/b/leave.php`, hiển thị màn hình `プレミアム会員サービス再開/解約` với nút `プレミアムサービスを再開する` (bật confirm `プレミアムサービスを再開してもよろしいでしょうか？`) và `解約手続きを進める`.
- **AC-05 (Hủy thao tác giữa chừng — Back / Retention CTA):**
  - **Given:** `Premium User` đang ở bất kỳ bước nào trên `/user/premium/b/leave.php`.
  - **When:** Bấm `もう少し検討してみる`, `＜戻る`, hoặc `やっぱり続ける` ở Bước 4.
  - **Then:** Không gửi request hủy gói, tài khoản vẫn giữ nguyên trạng thái Premium và quay về bước trước hoặc `/user/` / `/user/profile.php`.
