# Sign-Off Checklist — Chrome QA Extension (12 Tiêu Chí)

Bắt buộc kiểm định đầy đủ 12 tiêu chí dưới đây trước khi bàn giao extension mới, thêm flow/site mới hoặc review PR chỉnh sửa thư mục `*qa-extension/**`. Mọi mục thuộc **Nhóm A** thất bại đều là **BLOCKER** (cấm bàn giao).

---

## Nhóm A — An Toàn & Chính Sách (Blocker)

- [ ] **1. Production Guardrail 3 Lớp & Least Privilege:** `manifest.json` cấm `<all_urls>` / `https://*/*` (chỉ khai báo domain hệ thống); khóa Staging-only đồng thời ở `shared/defaults.js`, `background.js` (`START_FLOW`) và `content/runner.js` (`executeFlow` + auto-resume). Mở trang Production phải chặn cứng và vô hiệu hóa mọi nút chạy.
- [ ] **2. Không Vượt CAPTCHA / Anti-Bot:** Tuyệt đối không giải, bypass hay can thiệp CAPTCHA/2FA; khi gặp xác thực phải chuyển HUD sang trạng thái chờ (`waiting_captcha` / `waiting_user`) và chỉ tự chạy tiếp sau khi user hoàn tất.
- [ ] **3. Không Lưu / Hardcode Credential Thật:** Extension không tự động đăng nhập bằng mật khẩu user thật và không lưu token/cookie/API key nhạy cảm trong mã nguồn hay `DEFAULT_SETTINGS`.
- [ ] **4. Cô Lập Dữ Liệu Test:** Tuân thủ tuyệt đối ranh giới dữ liệu test khai báo trong `.agent/rules/project_profile.md` (xác minh đúng tài khoản/tài nguyên test trước khi thực hiện thao tác thay đổi dữ liệu hoặc tải xuống).

## Nhóm B — Kiến Trúc & Ổn Định MV3

- [ ] **5. Zero-Build & Manifest Load Order:** Chạy trực tiếp bằng `Load unpacked` (trừ khi có yêu cầu bundler riêng); `permissions` tối giản (`storage`, `tabs`); `content/runner.js` đứng cuối mảng `content_scripts[0].js`.
- [ ] **6. Per-Tab State, TTL & MV3 Messaging An Toàn:** Lưu flow theo `String(tabId)` kèm `FLOW_TTL_MS`, dọn ở `tabs.onRemoved`, khớp `flowId`, fallback `tabs.reload()` khi content script chưa attach; `onMessage` async dùng IIFE + `return true` và mọi broadcast tới Popup có `.catch(() => {})`.
- [ ] **7. Emergency Stop & Abort Guard:** Có nút **Dừng / Dừng ngay** đồng bộ trên cả Popup và HUD; truyền `shouldAbort()` vào mọi `sleep()` / `waitFor()` và dừng ngay lập tức không chạy bước tiếp theo khi user hủy.

## Nhóm C — Tương Thích DOM & Trải Nghiệm QA

- [ ] **8. MV3 DOM Helpers & Fail-Fast:** Tái sử dụng `content/dom-helpers.js` (CSP-safe click, native input setter, 2-pass select, safe checkbox, dismiss modal trước/sau click) và kiểm tra điều kiện tiên quyết fail-fast ở đầu flow.
- [ ] **9. Shadow DOM HUD & Popup Realtime Sync:** HUD dùng Shadow DOM độc lập CSS (`z-index` tối đa), hỗ trợ `completed_redirect` nếu cần về Profile trước khi báo hoàn tất; Popup đồng bộ 3 kênh (`storage.onChanged`, `FLOW_FINISHED`, `tabs.onUpdated`), lưu `LAST_UI_STATE` và chỉ cảnh báo (không tự đổi lựa chọn) khi tổ hợp không hợp lệ.
- [ ] **10. Cross-Site & Tài Liệu Đồng Bộ:** Đường dẫn/selector đặc thù từng site tập trung tại `SITE_CONFIGS`; tab **Data Test** hỗ trợ `mergeSettings()` + khôi phục mặc định; `README.md` phản ánh đúng danh sách flow, domain hỗ trợ và hướng dẫn cài đặt.

## Nhóm D — Kiểm Chứng Kỹ Thuật

- [ ] **11. Syntax & Manifest Hợp Lệ (Đa Nền Tảng):** Lệnh Node kiểm tra JSON `manifest.json` và `node --check` pass 0 lỗi trên 100% file `.js`; đủ icon và đúng đường dẫn file thực tế.
- [ ] **12. Sạch Debug & Clean Workspace:** Không còn `console.log` / `debugger` thừa, không còn file tạm ngoài thư mục extension; đã liệt kê rõ kịch bản smoke test Staging + chặn Production cho QA xác nhận.

---

## Mẫu Tóm Tắt Sign-Off Khi Bàn Giao

```markdown
### Sign-Off Chrome QA Extension
- **Phạm vi thay đổi:** `<danh sách file>`
- **Syntax & Manifest:** `PASS` (`manifest.json` hợp lệ, `node --check` 0 lỗi)
- **Checklist 12 tiêu chí:** `<12/12 PASS hoặc liệt kê mục N/A / FAIL>`
- **Smoke Test đề xuất trên Chrome (`chrome://extensions` ➔ Reload):**
  1. Mở Production ➔ xác nhận badge chặn cứng & nút hành động disabled.
  2. Mở Staging ➔ chạy luồng chính & kiểm tra nút **Dừng ngay** trên HUD.
```
