# MV3 Architecture Patterns & DOM Cookbook (Chrome QA Extension)

Tài liệu kỹ thuật chi tiết được đúc kết từ thực chiến xây dựng Chrome QA Extension (Manifest V3, Zero-Build). Đọc tài liệu này ở **Bước 4** của [`../SKILL.md`](../SKILL.md) khi thiết kế, lập trình hoặc debug extension.

---

## 1. Zero-Build Namespace & Classic Service Worker

Để team QA chỉ cần `Load unpacked` mà không phải cài Node.js hay chạy bundler:

- **Namespace dùng chung:** Mỗi file JS bọc trong IIFE `(() => { 'use strict'; ... })();` và gắn module lên `globalThis.<AppNamespace>`:
  - `shared/defaults.js` ➔ `globalThis.<AppNamespace>.defaults`
  - `content/dom-helpers.js` ➔ `globalThis.<AppNamespace>.dom`
  - `content/hud.js` ➔ `globalThis.<AppNamespace>.hud`
  - `content/adapters/<flow>.adapter.js` ➔ `globalThis.<AppNamespace>.<flow>Adapter`
- **Classic Service Worker (`background.js`):** Không đặt `"type": "module"` trong `manifest.json`; dùng `importScripts('shared/defaults.js');` ở dòng đầu để chia sẻ 1 Single Source of Truth với Content Scripts và Popup.
- **Bẫy MV3 `onMessage` Listener (CRITICAL):**
  - **KHÔNG khai báo listener là `async (message, sender, sendResponse) => { ... }`** vì hàm `async` trả về `Promise`, không phải literal `true` — Chrome sẽ đóng kênh `sendResponse` ngay lập tức!
  - Mẫu đúng cho handler bất đồng bộ (`background.js`):
    ```js
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      (async () => {
        try {
          // ... await chrome.storage / chrome.tabs ...
          sendResponse({ ok: true });
        } catch (err) {
          sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
        }
      })();
      return true;
    });
    ```
  - Với handler đồng bộ (`runner.js`), gọi `sendResponse(...)` ngay và trả `return false;`.
- **Gửi broadcast khi Popup đang đóng:** Mọi lời gọi `chrome.runtime.sendMessage({ type: 'FLOW_FINISHED', ... })` từ `background.js` bắt buộc nối `.catch(() => {})` để tránh lỗi `Receiving end does not exist` khi không có Popup nào đang mở.

---

## 2. Per-Tab Multi-Page State Machine & Stale-State Defense

Mọi luồng nhiều trang (redirect sau POST, wizard qua nhiều URL, combo nhiều chặng) phải lưu trạng thái độc lập theo từng tab:

1. **Key theo `String(tabId)`** trong `chrome.storage.local` (`activeFlows[String(tabId)]`) để mở nhiều tab Staging chạy song song không đè trạng thái nhau.
2. **TTL Auto-Expire (`FLOW_TTL_MS = 10 * 60 * 1000`):** Mỗi lần `getActiveFlows()` đọc storage, tự động xóa mọi flow quá hạn để tránh trạng thái cũ bất ngờ chạy lại khi QA quay lại tab sau nhiều giờ.
3. **Dọn sạch khi đóng tab:** Đăng ký `chrome.tabs.onRemoved.addListener(...)` xóa `flows[String(tabId)]`.
4. **Chống Stale Update bằng `flowId`:** Mỗi flow có `id` duy nhất (`flow_<timestamp>_<rand>`). Trong `UPDATE_MY_FLOW` và `FINISH_MY_FLOW`, chỉ ghi/xóa nếu `existing.id === message.flowId` (trả `{ ok: false, stale: true }` nếu đã bị hủy hoặc thay thế).
5. **Fallback khi Content Script chưa attach:** Khi QA vừa reload extension mà chưa F5 tab Staging đang mở, `chrome.tabs.sendMessage(tabId, { type: 'RUN_ACTIVE_FLOW', ... })` sẽ lỗi. Trong `background.js`, bắt lỗi an toàn (`sendToTabSafe`) và gọi `await chrome.tabs.reload(tabId)` để tab tự tải lại và auto-resume qua `GET_MY_FLOW`.
6. **Concurrency Lock & Abort Guard (`runner.js`):**
   - Giữ `currentFlowId`, `aborted`, `isExecuting` trong closure của `runner.js`.
   - Hàm `shouldAbort = () => aborted || currentFlowId !== flow.id` bắt buộc truyền vào mọi `sleep(ms, shouldAbort)` và `waitFor(predicate, { shouldAbort })`, và kiểm tra lại ngay sau mọi `await` trước khi click/submit.
   - Bọc handler trong `try ... catch ... finally { isExecuting = false; }`, báo lỗi rõ ra HUD qua `finish(FLOW_STATUS.ERROR, ...)` thay vì im lặng treo flow.
7. **Post-Complete Redirect (`stage: 'completed_redirect'`):**
   - Khi trang hoàn tất (`/complete`) không hiển thị rõ trạng thái tài khoản mới, đừng gọi `finish()` rồi mới chuyển trang (HUD xanh sẽ biến mất sau reload).
   - Thay vào đó: gọi `updateFlow({ stage: 'completed_redirect', status: FLOW_STATUS.RUNNING, completedMessage, message: ... })` rồi điều hướng sang trang Profile; khi `runner.js` tự nạp lại tại trang Profile mới gọi `finish(FLOW_STATUS.COMPLETED, flow.completedMessage)`.

---

## 3. Human-in-the-Loop Pause & Resume (CAPTCHA / 2FA / Native Confirm)

- **Nguyên tắc tuyệt đối:** Không bao giờ giải, vượt hoặc can thiệp vào iframe CAPTCHA / anti-bot.
- **Mẫu Pause & Auto-Resume:**
  1. Trước khi mở modal xác thực, adapter điền đủ form và bấm submit như thao tác bình thường.
  2. Chờ đồng thời 2 nhánh kết quả qua `waitFor`: (a) modal CAPTCHA xuất hiện ➔ `waiting_captcha`, hoặc (b) thông báo lỗi validate form ➔ `finish(ERROR, ...)`.
  3. Khi gặp CAPTCHA: gọi `updateFlow({ status: FLOW_STATUS.WAITING_CAPTCHA, message: 'Tạm dừng: Vui lòng hoàn tất xác thực — Extension sẽ tự chạy tiếp sau khi chuyển trang.' })` và `return` (KHÔNG gọi `finish()`).
  4. Ngay khi user hoàn tất xác thực và trang điều hướng sang bước kế tiếp (`confirm`), `runner.js` tự thức dậy ở `document_idle` qua `GET_MY_FLOW` và chạy tiếp phần còn lại.
- **Native Browser Dialog (`confirm()` / `alert()`):** Không override hàm native của trang một cách thiếu kiểm soát; hiển thị hướng dẫn rõ trên HUD ngay trước khi click nút kích hoạt dialog để QA tự xác nhận.

---

## 4. MV3 DOM Helper Cookbook (8 Bẫy Thực Chiến)

Tập trung toàn bộ thao tác DOM an toàn vào `content/dom-helpers.js` — cấm viết rời rạc trong từng adapter:

### 4.1 Chống lỗi MV3 CSP khi click `<a href="javascript:void(0);">`
Gọi `.click()` trực tiếp lên link có `href="javascript:void(0);"` dễ gây cảnh báo/lỗi MV3 CSP. Xử lý chuẩn trong `clickSafe(el)`:
```js
const anchor = el.closest ? el.closest('a[href]') : null;
const rawHref = anchor ? (anchor.getAttribute('href') || '').trim() : '';
if (/^javascript:\s*(?:void\s*\(\s*0\s*\))?\s*;?$/i.test(rawHref) && anchor) {
  anchor.addEventListener('click', (ev) => ev.preventDefault(), { once: true });
}
el.click();
```
Cách này chặn điều hướng `javascript:` nhưng vẫn giữ nguyên `onclick` inline và sự kiện bubbling (jQuery/framework).

### 4.2 Điền Input tương thích cả Vanilla/jQuery lẫn React/Vue (`setInputValue`)
Dùng native prototype setter (`HTMLInputElement.prototype` / `HTMLTextAreaElement.prototype`) rồi phát tuần tự `input` ➔ `change` ➔ tùy chọn `keyup` *(bắt buộc cho các field có listener autofill/tách chuỗi như mã bưu điện)* ➔ `blur`.

### 4.3 Chọn `<select>` 2 vòng chống dính Placeholder (`setSelectValue`)
- **Pass 1:** Tìm chính xác theo `opt.value === target`.
- **Pass 2:** Chỉ fallback so sánh text khi `opt.value !== '' && opt.text.trim() === target`.
- Tránh lỗi kinh điển khi `option[0]` có `value=""` nhưng text ví dụ lại trùng tên giá trị cần chọn.

### 4.4 Checkbox / Radio Idempotent (`setCheckedSafe`)
Chỉ gọi `el.click()` khi `Boolean(el.checked) !== Boolean(shouldBeChecked)` để tránh lỗi **double-toggle** (bỏ tick nhầm checkbox đã được check sẵn). Nếu sau click trạng thái vẫn lệch, gán trực tiếp `el.checked` và dispatch `change`.

### 4.5 Kiểm tra hiển thị thực tế (`isVisible`)
Kiểm tra đồng thời: class ẩn phổ biến (`display_none`, `d-none`), `getComputedStyle(el)` (`display !== 'none'`, `visibility !== 'hidden'`, `opacity !== '0'`) và `el.offsetParent !== null || style.position === 'fixed'`. Khi cần nút thực sự click được trong modal, kiểm tra thêm `!el.classList.contains('disabled')` và `getBoundingClientRect().width > 0`.

### 4.6 Wizard Client-Side & Thứ Tự Kiểm Tra Step
- Với trang wizard nhiều bước ẩn/hiện bằng CSS trong cùng 1 URL, dùng vòng lặp có giới hạn (`for (let tick = 0; tick < maxTicks; tick += 1)`) kiểm tra section đang hiển thị thay vì chuỗi `sleep` cứng.
- **Bẫy thứ tự DOM:** Nếu site mở step con/overlay nhưng **không ẩn step nền phía sau**, bắt buộc đặt điều kiện kiểm tra **step con TRƯỚC step nền** để tránh vòng lặp vô hạn.
- **Khảo sát động (`data-required`):** Bỏ qua câu hỏi hoặc nhánh follow-up đang có class ẩn (`display_none` / `d-none`), ưu tiên chọn phương án hợp lệ đầu tiên không yêu cầu nhập thêm ô text tự do (tránh kẹt validation "Khác").

### 4.7 Blocking Modal Dismissal (Trước & Sau Click) + Fail-Fast Pre-Condition
- Viết helper `dismissCommonModals()` (kèm đặt flag `localStorage` nếu site hỗ trợ tắt banner toàn cục) và gọi **cả trước khi thao tác lẫn ngay sau click mở form** (nhiều site chỉ kích hoạt modal ngữ cảnh ở cú click đầu tiên — nếu vừa đóng modal xong thì click lại nút mục tiêu).
- **Fail-Fast đầu flow:** Ngay khi vào adapter, xác minh điều kiện tiên quyết (đã đăng nhập chưa, đúng vai trò chưa, đã ở trạng thái đích sẵn chưa, có đủ DOM điều kiện như modal ưu đãi không) và kết thúc sạch (`COMPLETED` hoặc `ERROR` có hướng dẫn rõ) thay vì chờ timeout hay lặp vô hạn.

### 4.8 Đồng Bộ Hidden/Derived Fields & Form Submit Fallback
- Sau khi chọn thẻ gói, ngày/tháng hết hạn hoặc điền trường kích hoạt autofill, kiểm tra lại các input `hidden` / `readonly` phái sinh (vd: mã gói ẩn, chuỗi `MM/YYYY` tổng hợp, trường người phụ trách copy từ người đại diện) và điền bù nếu script trang chưa kịp đồng bộ.
- Với link kích hoạt submit form bằng handler inline, thêm fallback sau `~1200ms`: nếu chưa abort, vẫn đứng ở trang cũ và form còn tồn tại thì gọi trực tiếp `form.submit()`.

---

## 5. Shadow DOM Floating HUD & Popup Realtime Sync

### 5.1 Shadow DOM HUD (`content/hud.js`)
- Mount một host cố định (`position: fixed; bottom: 18px; right: 18px; z-index: 2147483647`) và dùng `host.attachShadow({ mode: 'open' })` để CSS của trang không phá vỡ HUD và ngược lại.
- Hiển thị tối thiểu: Tiêu đề flow, Badge trạng thái phân màu (`running`, `waiting_captcha`, `completed`, `stopped`, `error`), mô tả bước hiện tại, nút **Dừng ngay** (khi active) và nút **Đóng** (khi kết thúc).
- Tự ẩn sau thời gian ngắn cho trạng thái kết thúc (`completed`/`stopped`: ~4s, `error`: ~8s) và tạm hoãn đếm ngược khi user hover chuột (`mouseenter`/`mouseleave`).

### 5.2 Popup UI & Đồng Bộ 3 Kênh (`popup/popup.js`)
- **Đồng bộ realtime khi Popup vẫn đang mở:** Kết hợp đủ 3 listener:
  1. `chrome.storage.onChanged` (theo dõi `activeFlows` cho `currentState.tabId`).
  2. `chrome.runtime.onMessage` (nhận sự kiện `FLOW_FINISHED` do `background.js` phát ra).
  3. `chrome.tabs.onUpdated` (`changeInfo.status === 'complete'` để cập nhật lại badge phiên/role ngay khi trang đích tải xong).
- **Ghi nhớ lựa chọn UI (`LAST_UI_STATE`):** Khôi phục lựa chọn gần nhất của QA khi mở lại Popup.
- **Validate không tự ý đảo lựa chọn:** Khi QA chọn tổ hợp không hợp lệ (vd: gói không hỗ trợ phương thức thanh toán tương ứng), hiển thị cảnh báo ngay trên Popup và chặn chạy — **KHÔNG âm thầm tự đổi radio** gây nhầm lẫn cho QA.
- **Phát hiện phiên trên trang checkout tối giản (`detectSessionStatus`):** Nhiều trang thanh toán lược bỏ header chứa dropdown tài khoản — luôn có nhánh fallback nhận diện form checkout / trang complete để không báo nhầm "Chưa đăng nhập".

---

## 6. Cross-Site Adapter & Tab Data Test

- **Tách cấu hình theo site (`SITE_CONFIGS`):** Gom toàn bộ đường dẫn khác nhau giữa các site (profile path, checkout path, detail path, selector đặc thù) vào `SITE_CONFIGS` trong `shared/defaults.js`; adapter chỉ đọc `getSiteConfig()` thay vì lặp `if (host.includes(...))` khắp nơi.
- **Tab Data Test (`DEFAULT_SETTINGS`):**
  - Pre-fill bộ dữ liệu sandbox Staging mặc định để cài xong là chạy được ngay.
  - Hợp nhất an toàn qua `mergeSettings(stored)` (bảo vệ tương thích ngược khi phiên bản mới bổ sung thêm field cấu hình).
  - Cung cấp đủ 2 nút: **Lưu cấu hình** (`SAVE_SETTINGS`) và **Khôi phục mặc định** (`RESET_SETTINGS`).

---

## 7. Troubleshooting 3 Ngữ Cảnh DevTools MV3

Mỗi tầng trong Chrome Extension MV3 chạy ở 1 DevTools riêng biệt — kiểm tra đúng chỗ khi debug:

| Tầng cần debug | Cách mở DevTools | Lỗi thường gặp |
|---|---|---|
| **Service Worker (`background.js`)** | `chrome://extensions` ➔ bật *Developer mode* ➔ bấm **Inspect views: service worker** | Quên `return true` trong `onMessage` async; quên `.catch(() => {})` khi gửi `FLOW_FINISHED`; sai đường dẫn `importScripts`. |
| **Content Scripts (`runner.js`, `adapters/*`, `hud.js`)** | Mở DevTools (`F12`) trực tiếp trên tab Staging | Sai thứ tự load `manifest.json`; lỗi MV3 CSP khi click `javascript:void(0)`; selector thay đổi hoặc modal che nút. |
| **Popup (`popup.html`, `popup.js`)** | Chuột phải biểu tượng extension trên thanh công cụ Chrome ➔ **Inspect popup** | `tabId` rỗng; `pageStatus` trả `null` do tab Staging mở trước khi reload extension (cần F5 hoặc để `background.js` tự reload). |

> **Lưu ý bắt buộc khi test cục bộ:** Sau mọi thay đổi ở `manifest.json`, `background.js` hoặc `shared/defaults.js`, luôn bấm nút **Reload** trên thẻ extension tại `chrome://extensions` trước khi kiểm thử lại.
