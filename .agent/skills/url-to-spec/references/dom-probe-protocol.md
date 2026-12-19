# Giao Thức Trích Xuất DOM Read-Only & Đối Soát Phần Tử (`v1.0` — Reference)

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
   - *(Lưu ý Lazy Modal/Panel)* Với modal hoặc panel nạp nội dung động qua AJAX khi click trong Pass 2, chạy lại bước probe phạm vi nhỏ trên container đó sau khi nội dung tải xong.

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

  const getText = (el, maxLen = 120) => {
    if (!el) return null;
    const raw = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');
    return raw ? raw.slice(0, maxLen) : null;
  };

  // Scope: vùng nội dung chính + toàn bộ Modal/Dialog (kể cả thẻ <dialog> và khi Bootstrap append dưới <body>; lọc chỉ giữ container ngoài cùng)
  const MODAL_SELECTOR = 'dialog, .modal, [role="dialog"], div[id*="Modal"], div[id*="modal"], section[id*="Modal"], section[id*="modal"]';
  const mainRoot = document.querySelector('main, #main, .main-content, #contents, .contents') || document.body;
  const rawModalNodes = [...document.querySelectorAll(MODAL_SELECTOR)];
  const modalNodes = rawModalNodes.filter((n) => !rawModalNodes.some((o) => o !== n && o.contains(n)));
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

  const REQUIRED_MARK_REGEX = /[*＊]|※\s*必須|必須|\brequired\b/i;

  const controls = controlEls.map((el) => {
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute('type') || '').toLowerCase();
    const id = el.id || null;
    const name = el.getAttribute('name') || null;
    const value = (type === 'radio' || type === 'checkbox') ? (el.getAttribute('value') ?? '') : null;
    const labelEl = (id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : null) || el.closest('label');
    const style = window.getComputedStyle(el);
    const inModalEl = el.closest(MODAL_SELECTOR);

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

    const isDataInput =
      tag === 'textarea' ||
      tag === 'select' ||
      (tag === 'input' && !['hidden', 'submit', 'button', 'reset', 'image'].includes(type));
    const labelText = getText(labelEl, 120);
    const ddEl = el.closest('dd');
    const dlDtEl = ddEl && ddEl.previousElementSibling?.tagName === 'DT' ? ddEl.previousElementSibling : null;
    const containerText = getText(
      dlDtEl || el.closest('tr, .form-group, .form-row, li')?.querySelector('th, label, .required, .badge'),
      120,
    );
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
      labelHasRequiredMark: isDataInput ? labelHasRequiredMark : null,
      text: !['input', 'textarea', 'select'].includes(tag) ? getText(el, 120) : null,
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
    if (!isBoxVisible(el) || el.closest(MODAL_SELECTOR)) continue;
    const text = (el.innerText || '').trim().replace(/\s+/g, ' ');
    if (!text || text.length > 260) continue;
    if (/^[※＊]|ご注意|注意|停止して|更新され|上限|制限|\b(?:Note|Warning|Caution|Important)\s*:|Lưu ý\s*:|Chú ý\s*:/i.test(text) || el.classList.contains('alert')) {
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
    if (!isBoxVisible(el) || el.closest(MODAL_SELECTOR)) continue;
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

  // 4. Modal Read-Only Display Fields (nhãn hiển thị gốc & container đối chiếu trong modal, kể cả bảng 2 <td>)
  const modalReadOnlyFields = modalNodes.map((m) => {
    const pairs = [];
    for (const row of m.querySelectorAll('tr, .form-group, .row, dl')) {
      if (row.tagName !== 'TR' && row.querySelector('table')) continue;
      let lbl = row.querySelector('th, dt, label, .font-weight-bold, strong');
      let valEl = row.querySelector('td, dd, span[id], p[id], div[id], img[id]');
      if ((!lbl || !valEl || lbl === valEl || valEl.contains(lbl) || lbl.contains(valEl)) && row.tagName === 'TR' && row.cells.length >= 2) {
        lbl = row.cells[0];
        valEl = row.cells[1];
      }
      if (
        lbl &&
        valEl &&
        lbl !== valEl &&
        !lbl.contains(valEl) &&
        !valEl.contains(lbl) &&
        !row.querySelector('input:not([type="hidden"]), textarea, select')
      ) {
        pairs.push({
          label: getText(lbl, 80),
          targetTag: valEl.tagName.toLowerCase(),
          targetId: valEl.id || null,
          targetClass: (valEl.className || '').toString().slice(0, 60) || null,
        });
      }
    }
    return {
      modalId: m.id || m.className || 'modal',
      heading: getText(m.querySelector('h1,h2,h3,h4,h5,.modal-title'), 120),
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
    heading: getText(m.querySelector('h1,h2,h3,h4,h5,.modal-title'), 120),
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
    .filter((c) => c.visible && c.labelHasRequiredMark !== null && ((c.labelHasRequiredMark && !c.required) || (!c.labelHasRequiredMark && c.required)))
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

## 3. Đối Soát Phần Tử (Element Accounting) & Phân Tầng Sang Spec / `_dom/`

Trước khi sang Pass 2 (và trước khi xuất Spec), phân loại kết quả DOM Probe theo đúng quy tắc SSOT tại [vocabulary.md §1–§5](./vocabulary.md):

1. **Đánh giá Dual Size Budget & Quyết định Hub/Slice ngay sau Pass 1:**
   - Ước lượng số nhóm control tương tác (`Functional Control Grouping` ở `§4.1` sau khi loại trừ Header/Footer/Ads) theo ngưỡng `v1.0` (`≤ 280 dòng`, `≤ 38 KB`, `≤ 28 nhóm FLD`; modal/tab độc lập `< 10 nhóm FLD`) ➔ mặc định giữ **1 Screen Spec + 1 DOM Companion**, chỉ tách **Hub + Feature Slice** cho Mega-SPA thực sự vượt ngưỡng.
2. **Phân tầng dữ liệu `visibleControls`, `modalControls`, `staticNotices` & `modalReadOnlyFields`:**
   - **Business Spec (`<slug>-spec.md`):** Áp dụng **Functional Control Grouping** (chỉ nhóm control cùng hành động/bản chất, không Over-Grouping); tóm gọn ý nghiệp vụ của `staticNotices` vào `§1` (không chép disclaimer pháp lý dài); ghi đủ nhãn gốc `modalReadOnlyFields` ở `§4.2`; liệt kê đủ 100% **nhãn hiển thị** của `radioCheckboxGroups` / `<select>` ở `§4.1` (không lộ `value` HTML nội bộ).
   - **Technical & DOM Companion (`_dom/<slug>-dom.md`):** Tách đủ **100% locator atomic** cho từng nút/cell con (`FLD-01 (Input)`, `FLD-01 (Button)`...) cùng đầy đủ `id`/`value` của mọi option (đặc biệt các mục `idValueMismatch: true`).
3. **Phân loại khối `anomalies` & `overlaysOrIframes`:**
   - Lỗi người dùng nhìn thấy (`brokenImages`, `deadLinks`, `requiredMarkMismatches` gây sai UI) ➔ kiểm chứng Pass 2 và ghi `OBS-Anomaly` ở `§8` (chi tiết kỹ thuật ghi `_dom/` Mục 4).
   - Lỗi DOM Hygiene ẩn (`duplicateIds`, typo `<form>`) và thông số Automation (`adSlots`, `recaptcha`, `iframes`, `trap`) ➔ ghi trực tiếp vào **`_dom/<slug>-dom.md` Mục 4** (`TECH-xx` và `Automation Setup & Blockers`), **không** đưa vào `§2` hay `§8` của Spec nghiệp vụ.

---

## 4. Kiểm Chứng Tính Duy Nhất Locator (`Locator Uniqueness Check` Cho `_dom/<slug>-dom.md`)

Trước khi ghi selector vào `_dom/<slug>-dom.md`, kiểm chứng trực tiếp bằng `browser_evaluate` (read-only):
- **Control đơn cấp trang:** `document.querySelectorAll(css).length === 1` (tránh Playwright Strict Mode Violation).
- **Control lặp trong Card/Row:** Xác định trước `SCOPE-01` (`LIST-ITEM` container) đạt `document.querySelectorAll(cardCss).length === <số bản ghi trên trang>`, rồi xác nhận trong mỗi card con: `card.querySelectorAll(childCss).length <= 1`.
- **Hạn chế `force: true`:** Chỉ ghi chú `force: true` trong cột `Widget / Interaction Trap` khi đã chứng minh click/check thường bị chặn bởi overlay/`pointer-events` và nêu rõ nguyên nhân để tuân thủ chuẩn code Playwright *(xem `playwright_coding_standards.md` nếu dự án có)*.
