# Giao Thức Trích Xuất DOM Read-Only & Đối Soát Phần Tử (`v2.2` — Reference)

> Nạp ở **Bước 1 (Pass 1 — Read-Only Inventory)** khi khảo sát bằng Playwright MCP. Mục tiêu: thu thập **100% thành phần tương tác, thuộc tính HTML, danh sách option đầy đủ, modal ẩn và bẫy tương tác UI** mà không đoán mò và không bỏ sót phần tử ở cuối trang dài.

---

## 1. Quy Trình 4 Động Tác Bắt Buộc Trong Pass 1 (Thứ Tự Chuẩn)

1. **Chuẩn hóa viewport & đợi ổn định:** `browser_navigate(url)` ➔ `browser_resize(width=1920, height=1080)` ➔ đợi hết spinner/skeleton/loading overlay.
2. **Thu cấu trúc ngữ nghĩa (Semantic Tree):** Gọi `browser_snapshot` để lấy `role`, `accessible name`, thứ tự vùng hiển thị từ trên xuống dưới (làm nguồn chính cho cột `Semantic Locator ưu tiên` trong `§B.1`).
3. **Chạy Snippet DOM Probe Read-Only (bên dưới) qua `browser_evaluate`:** Thu toàn bộ thuộc tính HTML mà `browser_snapshot` không thấy (`required`, `maxlength`, `min`, `max`, `pattern`, `accept`, `disabled`, `readonly`, `name`, `id`, `target`, toàn bộ `<option>` `value + text`, hidden modals, label-intercept, widget wrapper, `localStorage` keys).
4. **Quét toàn chiều cao trang + Console/Network:** Cuộn từ đầu ➔ giữa ➔ cuối trang (`window.scrollTo`) để phát hiện **Sticky Header**, **Lazy-loaded blocks** (như Group Sites), **Pagination**, sau đó đọc `browser_console_messages` và `browser_network_requests`.

---

## 2. Snippet `browser_evaluate` Chuẩn Hóa (100% Read-Only, Không Ghi Dữ Liệu)

Chạy hàm ẩn danh sau trong `browser_evaluate` *(tuyệt đối không click, không submit, không đổi giá trị input)*:

```javascript
() => {
  const isVisible = (el) => {
    const s = window.getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // Scope ưu tiên vùng nội dung chính; fallback document.body
  const root = document.querySelector('main, #main, .main-content, #contents, .contents') || document.body;

  const controls = [...root.querySelectorAll('input, textarea, select, button, a[href]')].map((el) => {
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute('type') || '').toLowerCase();
    const id = el.id || null;
    const name = el.getAttribute('name') || null;
    const labelEl = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : el.closest('label');
    const style = window.getComputedStyle(el);

    // Phát hiện bẫy Bootstrap custom-control / overlay che input
    let trap = [];
    if (labelEl && (type === 'checkbox' || type === 'radio') && (el.classList.contains('custom-control-input') || style.opacity === '0')) {
      trap.push('label-intercept');
    }
    if (el.classList.contains('select2-hidden-accessible')) trap.push('select2-widget');
    if (el.nextElementSibling?.classList?.contains('tag-editor')) trap.push('tag-editor-widget');
    if (style.pointerEvents === 'none') trap.push('pointer-events-none');

    const item = {
      tag,
      type: type || null,
      id,
      name,
      role: el.getAttribute('role') || null,
      ariaLabel: el.getAttribute('aria-label') || null,
      labelText: labelEl ? labelEl.innerText.trim().slice(0, 120) : null,
      text: (tag === 'button' || tag === 'a') ? el.innerText.trim().slice(0, 120) : null,
      placeholder: el.getAttribute('placeholder') || null,
      href: tag === 'a' ? el.getAttribute('href') : null,
      target: tag === 'a' ? (el.getAttribute('target') || null) : null,
      visible: isVisible(el),
      required: el.hasAttribute('required') || null,
      disabled: el.disabled || null,
      readonly: el.readOnly || null,
      maxlength: el.getAttribute('maxlength') || null,
      minlength: el.getAttribute('minlength') || null,
      min: el.getAttribute('min') || null,
      max: el.getAttribute('max') || null,
      pattern: el.getAttribute('pattern') || null,
      accept: el.getAttribute('accept') || null,
      multiple: el.multiple || null,
      checked: (type === 'checkbox' || type === 'radio') ? el.checked : null,
      trap: trap.length ? trap : null,
    };

    if (tag === 'select') {
      item.optionsCount = el.options.length;
      item.options = [...el.options].map((o) => ({
        value: o.value,
        text: o.text.trim(),
        disabled: o.disabled || undefined,
        selected: o.selected || undefined,
      }));
    }
    return item;
  });

  const modals = [...document.querySelectorAll('.modal, [role="dialog"], [id*="Modal"], [id*="modal"]')].map((m) => ({
    id: m.id || null,
    className: m.className || null,
    visible: isVisible(m),
    heading: m.querySelector('h1,h2,h3,h4,h5,.modal-title')?.innerText?.trim() || null,
    hasIframe: Boolean(m.querySelector('iframe')),
  }));

  const overlaysOrIframes = {
    iframes: [...document.querySelectorAll('iframe')].map((f) => ({ id: f.id || null, src: f.getAttribute('src')?.slice(0, 100) || null, visible: isVisible(f) })),
    recaptcha: Boolean(document.querySelector('.g-recaptcha, [id*="recaptcha"], iframe[src*="recaptcha"]')),
    adSlots: document.querySelectorAll('ins.adsbygoogle, [id*="google_ads"], iframe[src*="doubleclick"]').length,
  };

  return {
    url: window.location.href,
    title: document.title,
    h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.trim()),
    breadcrumbs: [...document.querySelectorAll('.breadcrumb, nav[aria-label*="breadcrumb"]')].map((b) => b.innerText.trim()),
    counts: {
      totalControls: controls.length,
      visibleControls: controls.filter((c) => c.visible).length,
      hiddenInputs: controls.filter((c) => c.tag === 'input' && c.type === 'hidden').length,
      modals: modals.length,
    },
    controls,
    modals,
    overlaysOrIframes,
    localStorageKeys: Object.keys(window.localStorage || {}),
  };
}
```

> **Lưu ý an toàn:** Không bao giờ đọc giá trị `document.cookie`, giá trị `localStorage` chứa token/session, hoặc `value` của các ô mật khẩu / thông tin cá nhân thật; snippet trên chỉ lấy **tên key** `localStorageKeys` và metadata cấu trúc DOM.

---

## 3. Đối Soát Phần Tử (Element Accounting — Chống Bỏ Sót Cuối Trang)

Trước khi chuyển từ Pass 1 sang Pass 2 (và trước khi xuất Spec), agent bắt buộc tự đối soát nhanh:

1. **Phân loại toàn bộ `visibleControls` từ kết quả DOM Probe:**
   - Nhóm vào `§4.1` (từng `FLD-xx`, hoặc 1 `FLD` đại diện cho nhóm lặp có cùng quy tắc như Radio Group / Checkbox Group / Repeatable Row — ghi rõ tổng số option/item).
   - Các link điều hướng/quảng cáo/Header-Footer dùng chung không thuộc nghiệp vụ màn hình ➔ ghi rõ lý do loại trừ vào `Ngoài phạm vi` ở `§1`.
2. **Rà soát các `modals` ẩn sẵn trên DOM:**
   - Nếu là modal nghiệp vụ của màn hình ➔ đưa vào kế hoạch kích hoạt ở Pass 2.
   - Nếu không kích hoạt được trong phiên khảo sát (thiếu điều kiện dữ liệu/trạng thái) ➔ gắn **`[DOM-only]`** + **`AS-xx`**; nếu đã kích hoạt đúng điều kiện UI mà không chạy (dead code/bug selector) ➔ gắn **`[OBS-xx]` (`OBS-Anomaly`)**.
3. **Rà soát `overlaysOrIframes` cho mục `Testability & Blockers` (`§2`):**
   - `adSlots > 0` ➔ ghi nhận cần `enableAdBlocker(page)` cho Guest/Free.
   - `recaptcha === true` ➔ ghi nhận cổng bảo mật CAPTCHA (Manual-Only cho bước vượt CAPTCHA).
   - `hasIframe === true` ➔ ghi chú cần `frameLocator` trong `§B.1`.
   - `trap` có `label-intercept` / `select2-widget` / `tag-editor-widget` / `pointer-events-none` ➔ ghi trực tiếp vào cột `Widget / Interaction Trap` của `§B.1`.
4. **Kiểm tra chéo trước khi chốt Spec:** Mọi control tương tác cốt lõi trên vùng chính phải có **100% ánh xạ vào `§4.1`** và (với Tier 1 / màn có kế hoạch Automation) có dòng tương ứng trong **`§B.1`** — tuyệt đối không cắt xén phần tử ở nửa dưới trang.
