---
name: chrome-qa-extension
description: Xây dựng, mở rộng và bảo trì Chrome Extension (Manifest V3, Zero-Build) hỗ trợ QA tự động hóa 1-click các luồng lặp lại trên môi trường Staging (multi-page state machine, human-in-the-loop CAPTCHA, Shadow DOM HUD và chốt chặn Production 3 lớp). Dùng khi tạo QA extension mới, thêm flow/site mới hoặc review/debug extension.
---

# Chrome QA Extension Builder & Maintainer (Manifest V3 — Zero-Build)

Skill chuyên biệt giúp thiết kế mới, mở rộng luồng/site, gỡ lỗi và kiểm định **Chrome Extension nội bộ hỗ trợ QA (Manifest V3, không cần bước build)** để tự động hóa 1-click các thao tác lặp lại trên môi trường **Staging**.

> **Áp dụng đa dự án:** Thông số đặc thù dự án (danh sách sites, Staging allowlist, quy tắc cô lập dữ liệu test, phân tầng extension) luôn đọc từ `.agent/rules/project_profile.md` *(nếu dự án có)*. Không hardcode domain, tài khoản hay dữ liệu định danh vào lớp Core.

---

## 1. Khi Nào Dùng Chrome QA Extension vs Playwright Automation?

| Nhu cầu | Công cụ phù hợp | Lý do |
|---|---|---|
| Setup trạng thái tài khoản / điền form dài 1-click ngay trên trình duyệt thật của Manual QA (không mở terminal, không cần Node.js) | **Chrome QA Extension (`/chrome-qa-extension`)** | Cài trong 30 giây (`Load unpacked`), chạy trực tiếp trên phiên đăng nhập hiện có của QA. |
| Luồng có bước **Human-in-the-loop** (CAPTCHA, 2FA, native browser `confirm()`, SSO thủ công) | **Chrome QA Extension (`/chrome-qa-extension`)** | Tự tạm dừng chờ QA xác nhận tay rồi tự chạy tiếp sau khi chuyển trang, không vượt chốt bảo mật. |
| Bộ hồi quy tự động đa trình duyệt, CI/CD, đối soát Allure/HTML report | **Playwright TypeScript (`/testcase-to-automation`, `/ui-flow-to-automation`)** | Cô lập môi trường, assertions đầy đủ, tích hợp CI/CD & Local Test Portal. |

---

## 2. Kiến Trúc Chuẩn Zero-Build MV3 (7 Thành Phần)

Mặc định dùng **Vanilla JS (IIFE + `globalThis.<AppNamespace>`)** đặt trong thư mục `<app>-qa-extension/` để đội QA có thể `Load unpacked` chạy ngay không cần bundler *(chỉ thêm bước build khi user yêu cầu rõ)*:

```text
<app>-qa-extension/
├── manifest.json                   # MV3; minimal permissions (storage, tabs); narrow host_permissions (cấm <all_urls>)
├── background.js                   # Classic Service Worker (importScripts defaults.js, per-tab state + TTL, message router)
├── shared/
│   └── defaults.js                 # Single Source of Truth (Staging guard, SITE_CONFIGS, FLOW_TYPES, validators, sandbox defaults)
├── content/
│   ├── dom-helpers.js              # DOM helpers chuẩn MV3 (CSP-safe click, native input setter, 2-pass select, safe checkbox, waitFor)
│   ├── hud.js                      # Floating Shadow DOM HUD + Emergency Stop + auto-hide
│   ├── runner.js                   # Content orchestrator (auto-resume sau reload, abort guard, adapter dispatch)
│   └── adapters/
│       └── <flow-group>.adapter.js # 1 nhóm luồng = 1 adapter (multi-page state machine)
├── popup/
│   ├── popup.html                  # 2 tabs chuẩn: Run (1-click actions) & Data Test (pre-filled + editable + reset)
│   ├── popup.css                   # UI gọn (~380px), phân tách màu trạng thái rõ ràng
│   └── popup.js                    # Realtime sync 3 kênh (storage.onChanged + FLOW_FINISHED + tabs.onUpdated)
├── icons/                          # icon16.png, icon48.png, icon128.png
└── README.md                       # Hướng dẫn cài đặt 30 giây, mô tả từng flow, cấu hình Data Test & cảnh báo Staging
```

**Hợp đồng thứ tự nạp bắt buộc trong `manifest.json` (`content_scripts[0].js`):**
`shared/defaults.js` ➔ `content/dom-helpers.js` ➔ `content/hud.js` ➔ `content/adapters/*.adapter.js` ➔ `content/runner.js` *(file `runner.js` luôn đứng cuối cùng trước khi auto-resume).*

---

## 3. Quy Trình Thực Thi 5 Bước (Build Mới Hoặc Mở Rộng Flow / Site)

### Bước 1 — Đọc Project Profile & Chốt Phạm Vi
1. Đọc `.agent/rules/project_profile.md` *(nếu có)* để lấy danh sách sites, Staging host allowlist, quy tắc cô lập dữ liệu test và phân tầng Blast Radius của extension.
2. Xác định rõ danh sách **Flows**, **Sites hỗ trợ**, tổ hợp hợp lệ/không hợp lệ và các điểm **Human-in-the-loop** (CAPTCHA, 2FA, native `confirm()`).
3. **CHECKPOINT (khi build extension mới hoàn toàn):** Tóm tắt tên extension, thư mục `<app>-qa-extension/`, Staging allowlist và danh sách flows chờ user duyệt trước khi sinh hàng loạt file. *(Nếu mở rộng/sửa extension hiện có: đọc `manifest.json`, `background.js`, `shared/defaults.js`, `content/runner.js` và adapter liên quan rồi đi tiếp Bước 2.)*

### Bước 2 — Khảo Sát DOM Thực Tế (Zero-Guessing)
- **TUYỆT ĐỐI KHÔNG đoán mò selector hay URL route.**
- Ưu tiên tái sử dụng `_dom/*-dom.md` đã khảo sát *(nếu có)*; nếu chưa có hoặc UI đã thay đổi, mở trình duyệt Desktop (`1920x1080`, luôn gọi `browser_resize(1920, 1080)` sau `browser_navigate`) qua Playwright MCP để xác minh trực tiếp trên Staging:
  - URL routes, query params và redirect sau POST qua từng bước.
  - Form selectors, hidden/derived fields, validation error selectors và modal cản trở (kể cả modal bung sau click).
  - Điểm khác biệt DOM/route giữa các site và thứ tự step trên wizard client-side.

### Bước 3 — Thiết Kế State Machine & Chốt Chặn An Toàn
1. **Production Guardrail 3 lớp & Least Privilege (BẮT BUỘC):**
   - **Tầng 1 (`manifest.json`):** Cấm `<all_urls>` / `https://*/*`; chỉ khai báo phạm vi domain hệ thống *(wildcard domain nếu cần nhận diện Production để hiện banner đỏ "Chặn Production", hoặc khóa cứng Staging host)*.
   - **Tầng 2 (`background.js`):** Xác thực `classifyUrlEnvironment(tab.url).allowed` trong `START_FLOW` trước khi ghi storage.
   - **Tầng 3 (`content/runner.js`):** Xác thực lại `isAllowedStagingUrl(window.location.href)` tại cả `executeFlow()` và IIFE auto-resume.
2. **State Machine xuyên reload:** Khai báo tập trung `SITE_CONFIGS`, `FLOW_TYPES`, `FLOW_STATUS` (`running`, `waiting_captcha` / `waiting_user`, `completed`, `stopped`, `error`), `stage` transitions (gồm cả `completed_redirect` nếu cần quay về Profile trước khi báo hoàn tất) và `validate...()` tại `shared/defaults.js`.

### Bước 4 — Triển Khai Theo Chuẩn MV3
> **Bắt buộc đọc [`./references/mv3-patterns.md`](./references/mv3-patterns.md)** trước khi viết hoặc sửa `background.js`, `dom-helpers.js`, `hud.js`, `runner.js`, `adapters/*.adapter.js` hoặc `popup.js` *(gồm cả mục §7 Troubleshooting 3 ngữ cảnh DevTools MV3 khi debug)*.

- **Ngôn ngữ & Chính sách:** Code/comments 100% Tiếng Anh; Popup/HUD/README Tiếng Việt (giữ nguyên chuỗi UI gốc của site). Không vượt CAPTCHA, không lưu/tự điền credential user thật; `DEFAULT_SETTINGS` chỉ chứa dữ liệu sandbox Staging công khai có tab **Data Test** chỉnh sửa & khôi phục mặc định.
- **Đồng bộ hệ thống:** Khi thêm adapter/site/flow mới, cập nhật đồng bộ `manifest.json`, `shared/defaults.js`, `content/runner.js`, `popup/popup.html`, `popup/popup.js` và `README.md`.

### Bước 5 — Kiểm Định Kỹ Thuật & Bàn Giao
1. **Kiểm tra cú pháp đa nền tảng (macOS / Windows / Linux):**
   ```bash
   node -e "const fs=require('fs'),p=require('path'),cp=require('child_process'),d='<ext-dir>'; JSON.parse(fs.readFileSync(p.join(d,'manifest.json'),'utf8')); const walk=r=>fs.readdirSync(r,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p.join(r,e.name)):e.name.endsWith('.js')?[p.join(r,e.name)]:[]); walk(d).forEach(f=>cp.execFileSync(process.execPath,['--check',f])); console.log('MV3 manifest & JS syntax OK');"
   ```
2. **Chấm đủ 12 tiêu chí Sign-Off** tại [`./references/qa-extension-checklist.md`](./references/qa-extension-checklist.md) (mọi Blocker Nhóm A phải `PASS`).
3. **Hướng dẫn Smoke Test thủ công** sau khi bấm **Reload** tại `chrome://extensions`:
   - Mở trang Production ➔ xác nhận chặn cứng & khóa toàn bộ nút chạy.
   - Mở Staging chưa đăng nhập ➔ xác nhận báo nhắc đăng nhập, không chạy mù.
   - Chạy luồng chính + kiểm thử bấm **Dừng ngay** trên HUD giữa chừng để xác nhận hủy sạch state.
4. Xuất báo cáo gọn theo mẫu trong `qa-extension-checklist.md` kèm **`🧹 Cleanup Summary`**.
