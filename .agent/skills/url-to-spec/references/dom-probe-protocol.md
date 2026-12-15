# Giao Thức Trích Xuất DOM Read-Only & Đối Soát Phần Tử (`v2.3` — Reference)

> Nạp ở **Bước 1 (Pass 1 — Read-Only Inventory)** khi khảo sát bằng Playwright MCP. Mục tiêu: thu thập **100% thành phần tương tác (kể cả trong Bootstrap Modal ngoài `<main>` và non-native controls), thông báo tĩnh (`※...`), cấu trúc card/row lặp (`SCOPE`), trường chỉ đọc trong modal, đầy đủ option của Radio/Select (bắt lệch `id`/`value`), bẫy tương tác UI và lỗi DOM thụ động** mà không đoán mò và không bỏ sót nửa dưới trang.

---

## 1. Quy Trình 4 Động Tác Bắt Buộc Trong Pass 1 (Thứ Tự Chuẩn)

1. **Chuẩn hóa viewport & đợi ổn định:** `browser_navigate(url)` ➔ `browser_resize(width=1920, height=1080)` ➔ đợi hết spinner/skeleton/loading overlay.
2. **Thu cấu trúc ngữ nghĩa (Semantic Tree):** Gọi `browser_snapshot` để lấy `role`, `accessible name`, thứ tự vùng hiển thị từ trên xuống dưới (nguồn chính cho `Semantic Locator ưu tiên` trong `_dom/<slug>-dom.md`).
3. **Chạy Snippet DOM Probe Read-Only (bên dưới) qua `browser_evaluate`:** Thu toàn bộ thuộc tính HTML/Form, `staticNotices` (`※...`), `repeatingCardHints` (card/row lặp), `modalReadOnlyFields` (nhãn chỉ đọc trong modal), `radioCheckboxGroups` (đầy đủ `name`/`value`/`id`/`label` + lệch `id`/`value`), `<select>` options, hidden modals, widget traps và khối `anomalies` thụ động (`duplicateIds`, `brokenImages`, `deadLinks`, `requiredMarkMismatches`).
4. **Quét toàn chiều cao trang + Iframe + Console/Network:**
   - Cuộn từ đầu ➔ giữa ➔ cuối trang (`window.scrollTo`) để phát hiện **Sticky Header**, **Lazy-loaded blocks**, **Pagination**.
   - Nếu có iframe nghiệp vụ: `sameOrigin: true` ➔ probe trực tiếp; `sameOrigin: false` ➔ thu Semantic Tree qua `browser_snapshot` hoặc ghi giới hạn cross-origin (`AS-xx`) và `frameLocator` vào `_dom/<slug>-dom.md`.
   - Đọc `browser_console_messages` và `browser_network_requests` để ghi nhận JS exception và HTTP `4xx`/`5xx` nghiệp vụ.

---

## 2. Snippet `browser_evaluate` Chuẩn Hóa (100% Read-Only, Không Ghi Dữ Liệu)

Chạy hàm ẩn danh sau trong `browser_evaluate` *(tuyệt đối không click, không submit, không đọc cookie/password/PII)*:

```javascript
() => {
  const isBoxVisible = (el) => {
    if (!el) return false;
    const s = window.getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // Scope: vùng nội dung chính + toàn bộ Modal/Dialog (kể cả khi Bootstrap append dưới <body>)
  const mainRoot = document.querySelector('main, #main, .main-content, #contents, .contents') || document.body;
  const modalNodes = [...document.querySelectorAll('.modal, [role="dialog"], [id*="Modal"], [id*="modal"]')];
  const scanRoots = mainRoot === document.body ? [document.body] : [mainRoot, ...modalNodes];

  const CONTROL_SELECTOR = [
    'input',
    'textarea',
    'select',
    'button',
    'a[href]',
    'a[onclick]',
    '[role="button"]',
    '[role="tab"]',
    '[role="checkbox"]',
    '[role="radio"]',
    '[role="combobox"]',
    '[data-toggle]',
    '[data-bs-toggle]',
    '[contenteditable="true"]',
    'div[onclick]',
    'span[onclick]',
    'li[onclick]',
  ].join(', ');

  const seenEls = new Set();
  const controlEls = [];
  for (const r of scanRoots) {
    for (const el of r.querySelectorAll(CONTROL_SELECTOR)) {
      if (!seenEls.has(el)) {
        seenEls.add(el);
        controlEls.push(el);
      }
    }
  }

  const REQUIRED_MARK_REGEX = /[*＊※]|必須|required/i;

  const controls = controlEls.map((el) => {
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute('type') || '').toLowerCase();
    const id = el.id || null;
    const name = el.getAttribute('name') || null;
    const value = (type === 'radio' || type === 'checkbox') ? (el.getAttribute('value') ?? '') : null;
    const labelEl = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : el.closest('label');
    const style = window.getComputedStyle(el);
    const inModalEl = el.closest('.modal, [role="dialog"], [id*="Modal"], [id*="modal"]');

    const trap = [];
    const isCustomToggle =
      Boolean(labelEl) &&
      (type === 'checkbox' || type === 'radio') &&
      (el.classList.contains('custom-control-input') || style.opacity === '0');
    if (isCustomToggle) trap.push('label-intercept');
    if (el.classList.contains('select2-hidden-accessible')) trap.push('select2-widget');
    if (el.nextElementSibling?.classList?.contains('tag-editor')) trap.push('tag-editor-widget');
    if (style.pointerEvents === 'none') trap.push('pointer-events-none');
    if (el.hasAttribute('onclick') && !['button', 'a', 'input'].includes(tag)) trap.push('non-native-onclick');
    if (el.getAttribute('contenteditable') === 'true') trap.push('contenteditable');

    const ownVisible = isBoxVisible(el);
    const labelVisible = isCustomToggle ? isBoxVisible(labelEl) : false;
    const visible = ownVisible || labelVisible;

    const labelText = labelEl ? labelEl.innerText.trim().slice(0, 120) : null;
    const containerText = el.closest('tr, .form-group, .form-row, dl, li')?.querySelector('th, dt, label, .required, .badge')?.innerText?.trim()?.slice(0, 120) || null;
    const labelHasRequiredMark = Boolean(
      (labelText && REQUIRED_MARK_REGEX.test(labelText)) ||
      (containerText && REQUIRED_MARK_REGEX.test(containerText)),
    );

    const item = {
      tag,
      type: type || null,
      id,
      name,
      value,
      inModal: inModalEl ? (inModalEl.id || inModalEl.className || 'modal') : null,
      role: el.getAttribute('role') || null,
      ariaLabel: el.getAttribute('aria-label') || null,
      ariaDescribedBy: el.getAttribute('aria-describedby') || null,
      ariaInvalid: el.getAttribute('aria-invalid') || null,
      tooltip: el.getAttribute('title') || el.getAttribute('data-original-title') || null,
      labelText,
      labelHasRequiredMark: (tag === 'input' || tag === 'textarea' || tag === 'select') ? labelHasRequiredMark : null,
      text: !['input', 'textarea', 'select'].includes(tag) ? (el.innerText || '').trim().slice(0, 120) : null,
      placeholder: el.getAttribute('placeholder') || null,
      href: tag === 'a' ? el.getAttribute('href') : null,
      target: tag === 'a' ? (el.getAttribute('target') || null) : null,
      onclick: el.hasAttribute('onclick') ? el.getAttribute('onclick').slice(0, 80) : null,
      dataToggle: el.getAttribute('data-toggle') || el.getAttribute('data-bs-toggle') || null,
      visible,
      visibleViaLabel: (!ownVisible && labelVisible) || null,
      required: el.hasAttribute('required') || null,
      disabled: el.disabled || el.getAttribute('aria-disabled') === 'true' || null,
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

  // 1. Radio / Checkbox Groups inventory (bắt đầy đủ value + id & phát hiện id/value mismatch)
  const radioGroupsMap = new Map();
  for (const c of controls) {
    if (c.tag === 'input' && (c.type === 'radio' || c.type === 'checkbox') && c.name) {
      const key = `${c.inModal || 'main'}::${c.type}::${c.name}`;
      if (!radioGroupsMap.has(key)) radioGroupsMap.set(key, []);
      radioGroupsMap.get(key).push({
        id: c.id,
        value: c.value,
        labelText: c.labelText,
        checked: c.checked,
        idValueMismatch: Boolean(c.id && c.value && c.id !== c.value && !c.id.endsWith(`-${c.value}`)),
      });
    }
  }
  const radioCheckboxGroups = [...radioGroupsMap.entries()].map(([group, options]) => ({ group, count: options.length, options }));

  // 2. Static Policy Notices & Important Hints (không bỏ sót các dòng ※ / 注意 / alert tĩnh)
  const noticeSeen = new Set();
  const staticNotices = [];
  for (const el of mainRoot.querySelectorAll('.alert, .notice, .caution, p, li, small')) {
    if (!isBoxVisible(el) || el.closest('.modal')) continue;
    const text = (el.innerText || '').trim().replace(/\s+/g, ' ');
    if (!text || text.length > 260) continue;
    if (/^[※＊]|ご注意|注意|停止して|更新され|上限|制限/.test(text) || el.classList.contains('alert')) {
      if (!noticeSeen.has(text)) {
        noticeSeen.add(text);
        staticNotices.push({
          tag: el.tagName.toLowerCase(),
          className: (el.className || '').toString().slice(0, 80) || null,
          text,
        });
      }
    }
  }

  // 3. Repeating Card / List Row Container Hints (cho SCOPE-01 / LIST-ITEM trong -dom.md)
  const classSigCounts = new Map();
  for (const el of mainRoot.querySelectorAll('article, tr, li, div.card, div[class*="item"], div[class*="list"], div[class*="row"], div[class*="box"]')) {
    if (!isBoxVisible(el) || el.closest('.modal')) continue;
    const classes = [...el.classList].filter((cls) => cls && !/^(show|active|open|error|col-\S+)$/.test(cls)).slice(0, 4);
    if (classes.length === 0 && el.tagName !== 'TR') continue;
    const sig = `${el.tagName.toLowerCase()}${classes.length ? '.' + classes.join('.') : ''}`;
    const hasInteractiveChild = Boolean(el.querySelector('a, button, input, table'));
    if (!hasInteractiveChild) continue;
    classSigCounts.set(sig, (classSigCounts.get(sig) || 0) + 1);
  }
  const repeatingCardHints = [...classSigCounts.entries()]
    .filter(([, count]) => count >= 2 && count <= 250)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([selector, count]) => ({ selector, count }));

  // 4. Modal Read-Only Display Fields (nhãn tiếng Nhật & container đối chiếu trong modal)
  const modalReadOnlyFields = modalNodes.map((m) => {
    const pairs = [];
    for (const row of m.querySelectorAll('tr, .form-group, .row, dl')) {
      const lbl = row.querySelector('th, dt, label, .font-weight-bold, strong');
      const valEl = row.querySelector('td, dd, span[id], p[id], div[id], img[id]');
      if (lbl && valEl && !row.querySelector('input:not([type="hidden"]), textarea, select')) {
        pairs.push({
          label: (lbl.innerText || '').trim().slice(0, 80),
          targetTag: valEl.tagName.toLowerCase(),
          targetId: valEl.id || null,
          targetClass: (valEl.className || '').toString().slice(0, 60) || null,
        });
      }
    }
    return {
      modalId: m.id || m.className || 'modal',
      heading: m.querySelector('h1,h2,h3,h4,h5,.modal-title')?.innerText?.trim() || null,
      readOnlyPairs: pairs,
    };
  });

  const forms = [...document.querySelectorAll('form')].map((f) => ({
    id: f.id || null,
    name: f.getAttribute('name') || null,
    action: f.getAttribute('action') || null,
    method: (f.getAttribute('method') || 'get').toUpperCase(),
    enctype: f.getAttribute('enctype') || null,
    novalidate: f.hasAttribute('novalidate') || null,
    visible: isBoxVisible(f),
  }));

  const modals = modalNodes.map((m) => ({
    id: m.id || null,
    className: m.className || null,
    visible: isBoxVisible(m),
    heading: m.querySelector('h1,h2,h3,h4,h5,.modal-title')?.innerText?.trim() || null,
    hasIframe: Boolean(m.querySelector('iframe')),
  }));

  const overlaysOrIframes = {
    iframes: [...document.querySelectorAll('iframe')].map((f) => ({
      id: f.id || null,
      src: f.getAttribute('src')?.slice(0, 120) || null,
      visible: isBoxVisible(f),
      sameOrigin: (() => {
        try {
          return Boolean(f.contentDocument);
        } catch {
          return false;
        }
      })(),
    })),
    recaptcha: Boolean(document.querySelector('.g-recaptcha, [id*="recaptcha"], iframe[src*="recaptcha"]')),
    adSlots: document.querySelectorAll('ins.adsbygoogle, [id*="google_ads"], iframe[src*="doubleclick"]').length,
  };

  // Passive DOM Anomaly Detection
  const idCounts = new Map();
  for (const el of document.querySelectorAll('[id]')) {
    if (!el.id) continue;
    idCounts.set(el.id, (idCounts.get(el.id) || 0) + 1);
  }
  const duplicateIds = [...idCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([id, count]) => ({ id, count }));

  const brokenImages = [...mainRoot.querySelectorAll('img')]
    .filter((img) => isBoxVisible(img) && img.complete && img.naturalWidth === 0)
    .map((img) => ({ alt: (img.alt || '').slice(0, 60), src: (img.getAttribute('src') || '').slice(0, 120) }));

  const deadLinks = controls
    .filter((c) => c.tag === 'a' && c.visible && (!c.href || c.href === '#') && !c.onclick && !c.dataToggle && !c.role)
    .map((c) => ({ id: c.id, text: c.text, href: c.href }));

  const requiredMarkMismatches = controls
    .filter((c) => c.visible && c.type !== 'hidden' && ((c.labelHasRequiredMark && !c.required) || (!c.labelHasRequiredMark && c.required)))
    .map((c) => ({ id: c.id, name: c.name, labelText: c.labelText, labelHasRequiredMark: c.labelHasRequiredMark, htmlRequired: Boolean(c.required) }));

  return {
    url: window.location.href,
    title: document.title,
    h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.trim()),
    breadcrumbs: [...document.querySelectorAll('.breadcrumb, nav[aria-label*="breadcrumb"]')].map((b) => b.innerText.trim()),
    counts: {
      totalControls: controls.length,
      visibleControls: controls.filter((c) => c.visible).length,
      modalControls: controls.filter((c) => Boolean(c.inModal)).length,
      hiddenInputs: controls.filter((c) => c.tag === 'input' && c.type === 'hidden').length,
      forms: forms.length,
      modals: modals.length,
      staticNotices: staticNotices.length,
    },
    staticNotices,
    repeatingCardHints,
    modalReadOnlyFields,
    radioCheckboxGroups,
    forms,
    controls,
    modals,
    overlaysOrIframes,
    anomalies: {
      duplicateIds,
      brokenImages,
      deadLinks,
      requiredMarkMismatches,
    },
    localStorageKeys: Object.keys(window.localStorage || {}),
  };
}
```

> **Lưu ý an toàn:** Không bao giờ đọc `document.cookie`, giá trị token/session trong `localStorage`, hay `value` của mật khẩu / PII thật.

---

## 3. Đối Soát Phần Tử (Element Accounting), Size Budget & Triage Anomaly

Trước khi sang Pass 2 (và trước khi xuất Spec):

1. **Đánh giá Size Budget & Quyết định Hub/Slice ngay sau Pass 1:**
   - Đếm số **Atomic FLDs** dự kiến sau khi loại trừ Header/Footer/Ads:
     - `≤ 35 FLD` và không có modal/drawer độc lập `≥ 12 FLD` ➔ **1 Screen Spec** (`<slug>-spec.md`) + `_dom/<slug>-dom.md` (nếu Tier 1 / làm Automation).
     - `> 35 FLD` hoặc có cụm/modal/panel độc lập `≥ 12 FLD` ➔ tách **Hub Spec** (`<slug>-spec.md`) + **Feature Slice(s)** (`<slug>--<slice>-spec.md`) kèm `_dom/` tương ứng.
2. **Phân loại toàn bộ `visibleControls`, `modalControls`, `staticNotices` & `modalReadOnlyFields`:**
   - Áp dụng **`1 Atomic Control = 1 FLD`** (không gộp Input+Button, Button+External Link, hay cụm 3–4 nút khác chức năng).
   - Mọi dòng lưu ý chính sách quan trọng trong `staticNotices` (`※...`, banner hệ thống) đưa nguyên văn vào `§1`.
   - Mọi nhãn chỉ đọc đối chiếu trong `modalReadOnlyFields` đưa vào `§4.2` (và selector tương ứng vào `_dom/<slug>-dom.md`).
   - Toàn bộ option trong `radioCheckboxGroups` ghi đủ `Label (value)` ở `§4.1` và đủ 100% `id`/`value` trong `_dom/<slug>-dom.md` (đặc biệt lưu ý mọi mục có `idValueMismatch: true`).
3. **Rà soát khối `anomalies` & `overlaysOrIframes`:**
   - `duplicateIds`, `brokenImages`, `deadLinks`, `requiredMarkMismatches` ➔ đưa vào kế hoạch kiểm chứng Pass 2; tách **`1 OBS = 1 vấn đề độc lập`**.
   - `adSlots`, `recaptcha`, `iframes`, `trap` ➔ ghi `§2` (`Testability & Blockers`) và `_dom/<slug>-dom.md`.

---

## 4. Kiểm Chứng Tính Duy Nhất Locator (`Locator Uniqueness Check` Cho `_dom/<slug>-dom.md`)

Trước khi ghi selector vào `_dom/<slug>-dom.md`, kiểm chứng trực tiếp bằng `browser_evaluate` (read-only):
- **Control đơn cấp trang:** `document.querySelectorAll(css).length === 1` (tránh Playwright Strict Mode Violation).
- **Control lặp trong Card/Row:** Xác định trước `SCOPE-01` (`LIST-ITEM` container) đạt `document.querySelectorAll(cardCss).length === <số bản ghi trên trang>`, rồi xác nhận trong mỗi card con: `card.querySelectorAll(childCss).length <= 1`.
- **Hạn chế `force: true`:** Chỉ ghi chú `force: true` trong cột `Widget / Interaction Trap` khi đã chứng minh click/check thường bị chặn bởi overlay/`pointer-events` và nêu rõ nguyên nhân để tuân thủ chuẩn `playwright_coding_standards.md`.
