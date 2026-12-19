---
trigger: glob
globs: "**/*qa-extension/**"
description: Chốt chặn kỹ thuật và an toàn bắt buộc khi tạo hoặc chỉnh sửa Chrome QA Extension (Manifest V3, Zero-Build) — tách biệt khỏi quy chuẩn Playwright TypeScript.
---

# Chốt Chặn Chrome QA Extension (Manifest V3 — Zero-Build)

Áp dụng tự động cho mọi file trong `*qa-extension/**`. Đọc thông số dự án (Staging host allowlist, cô lập dữ liệu test, Blast Radius) tại `.agent/rules/project_profile.md`.

## 1. Phân Tách Phạm Vi Với Playwright & Code Review Guardian
- Thư mục `*qa-extension/**` là **Chrome Extension MV3 (Vanilla JS không build)** — **KHÔNG áp dụng** chuẩn riêng của Playwright (`BasePage`, `base.fixture`, `getByRole`, cấm `setTimeout`/`setInterval`) và **KHÔNG áp dụng** checklist TypeScript/regression của `/code-review-guardian`.
- Khi build mới, mở rộng hoặc review extension ➔ kích hoạt `.agent/skills/chrome-qa-extension/SKILL.md` và `references/qa-extension-checklist.md`. Vẫn giữ bất biến chung: giao tiếp/UI Tiếng Việt (giữ chuỗi UI gốc), code & comments 100% Tiếng Anh, an toàn dữ liệu và cleanup.

## 2. Chốt Chặn An Toàn Bắt Buộc (Blocker)
- **Production Guardrail 3 Lớp & Least Privilege:** Cấm `<all_urls>` / `https://*/*` trong `manifest.json`; bắt buộc xác thực Staging-only đồng thời ở `defaults.js`, `background.js` và `runner.js`; mở Production phải chặn cứng và khóa mọi nút chạy.
- **Không Vượt CAPTCHA / Anti-Bot:** Tuyệt đối không giải hoặc bypass CAPTCHA/2FA; chỉ chuyển HUD sang trạng thái tạm dừng và tự chạy tiếp sau khi user xác thực xong.
- **Không Lưu Credential Thật & Cô Lập Dữ Liệu Test:** Không tự đăng nhập bằng mật khẩu thật; dữ liệu mặc định chỉ dùng sandbox Staging công khai; tuân thủ ranh giới dữ liệu test tại `.agent/rules/project_profile.md`.

## 3. Bất Biến MV3 & Kiểm Chứng Nhanh
- **Zero-Build & State Machine:** Giữ Vanilla JS (IIFE + `globalThis.<AppNamespace>`) để cài trực tiếp qua `Load unpacked`; lưu flow theo `tabId` kèm TTL, `flowId`, `shouldAbort()`, nút **Dừng ngay** đồng bộ HUD/Popup và tái sử dụng `dom-helpers.js` (chi tiết kỹ thuật xem `.agent/skills/chrome-qa-extension/references/mv3-patterns.md`).
- **Kiểm chứng sau khi sửa:** Xác thực JSON `manifest.json`, chạy `node --check` mọi file `.js` đã sửa, đảm bảo sạch `console.log` debug và đồng bộ `README.md` nếu đổi flow/domain.
