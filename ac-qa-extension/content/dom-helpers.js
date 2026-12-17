(() => {
  'use strict';

  const root = globalThis;
  root.AcQaHelper = root.AcQaHelper || {};

  function isVisible(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('display_none')) return false;
    const style = window.getComputedStyle(el);
    if (!style || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    return el.offsetParent !== null || style.position === 'fixed';
  }

  function sleep(ms, shouldAbort) {
    return new Promise((resolve) => {
      const start = Date.now();
      const timer = setInterval(() => {
        if ((shouldAbort && shouldAbort()) || Date.now() - start >= ms) {
          clearInterval(timer);
          resolve();
        }
      }, 50);
    });
  }

  async function waitFor(predicate, { timeoutMs = 10000, intervalMs = 150, shouldAbort = null } = {}) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (shouldAbort && shouldAbort()) return null;
      try {
        const result = predicate();
        if (result) return result;
      } catch (_) {
        // Ignore transient DOM query errors
      }
      await sleep(intervalMs, shouldAbort);
    }
    return null;
  }

  function setInputValue(el, value, { triggerKeyup = false } = {}) {
    if (!el) return false;
    const stringVal = value == null ? '' : String(value);
    const proto =
      el.tagName === 'TEXTAREA'
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor && descriptor.set) {
      descriptor.set.call(el, stringVal);
    } else {
      el.value = stringVal;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    if (triggerKeyup) {
      el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: '0' }));
    }
    el.dispatchEvent(new Event('blur', { bubbles: true }));
    return true;
  }

  function setSelectValue(el, value) {
    if (!el || el.tagName !== 'SELECT') return false;
    const target = String(value);
    const options = [...el.options];
    // Pass 1: exact value match (prevents placeholder option[0] with value="" and text="大阪府" from matching!)
    let matchedIndex = options.findIndex((opt) => opt.value === target);
    // Pass 2: fallback to non-empty option text match
    if (matchedIndex === -1) {
      matchedIndex = options.findIndex((opt) => opt.value !== '' && opt.text.trim() === target);
    }
    if (matchedIndex === -1) return false;
    el.selectedIndex = matchedIndex;
    el.value = el.options[matchedIndex].value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
    return true;
  }

  function setSelectFirstValidOption(el) {
    if (!el || el.tagName !== 'SELECT') return false;
    for (let i = 0; i < el.options.length; i += 1) {
      if (el.options[i].value && el.options[i].value.trim() !== '') {
        el.selectedIndex = i;
        el.value = el.options[i].value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  // Click ONLY when state differs (prevents double-toggle bug on checkboxes!)
  function setCheckedSafe(el, shouldBeChecked = true) {
    if (!el) return false;
    if (Boolean(el.checked) !== Boolean(shouldBeChecked)) {
      el.click();
    }
    if (Boolean(el.checked) !== Boolean(shouldBeChecked)) {
      el.checked = Boolean(shouldBeChecked);
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  }

  function clickSafe(el) {
    if (!el) return false;
    try {
      el.scrollIntoView({ behavior: 'instant', block: 'center' });
    } catch (_) {
      // Ignore scroll error
    }

    // Prevent MV3 CSP violation when clicking dummy <a href="javascript:void(0);"> links:
    // preventDefault() suppresses the javascript: URL navigation while keeping onclick & jQuery click bubbling intact.
    const anchor = el.closest ? el.closest('a[href]') : null;
    const rawHref = anchor ? (anchor.getAttribute('href') || '').trim() : '';
    const isNoopJsHref = /^javascript:\s*(?:void\s*\(\s*0\s*\))?\s*;?$/i.test(rawHref);
    if (isNoopJsHref && anchor) {
      anchor.addEventListener(
        'click',
        (ev) => {
          ev.preventDefault();
        },
        { once: true }
      );
    }

    el.click();
    return true;
  }

  function dismissCommonModals() {
    let dismissed = false;
    try {
      localStorage.setItem('hideModalGlobal', 'true');
    } catch (_) {
      // Ignore storage error
    }

    const globalBtn = document.querySelector('#alertModalGlobal .btn-hide-modal-global');
    if (isVisible(globalBtn)) {
      clickSafe(globalBtn);
      dismissed = true;
    }

    const timeSaleClose = document.querySelector('#time-sale-end-modal button.close');
    if (isVisible(timeSaleClose)) {
      clickSafe(timeSaleClose);
      dismissed = true;
    }

    const businessModalClose = document.querySelector('#businessModal button.close, #businessModal button[data-dismiss="modal"]');
    if (isVisible(businessModalClose)) {
      clickSafe(businessModalClose);
      dismissed = true;
    }

    return dismissed;
  }

  function detectSessionStatus() {
    const dropdowns = [...document.querySelectorAll('[id="user-info-dropdown"]')];
    const dropdown =
      dropdowns.find((el) => isVisible(el) && el.textContent.trim()) ||
      dropdowns.find((el) => el.textContent.trim()) ||
      dropdowns[0];

    if (dropdown) {
      const text = dropdown.textContent.replace(/\s+/g, ' ').trim();
      if (text.includes('無料会員')) {
        return { loggedIn: true, role: 'free', label: '無料会員 (Free)' };
      }
      if (text.includes('休会中')) {
        return { loggedIn: true, role: 'paused', label: 'プレミアム (休会中)' };
      }
      if (text.includes('プレミアム')) {
        return { loggedIn: true, role: 'premium', label: 'プレミアム会員' };
      }
      return { loggedIn: true, role: 'unknown', label: text.slice(0, 32) || 'Đã đăng nhập' };
    }

    const loginBtn = document.querySelector('#switch-sso-fixed');
    if (isVisible(loginBtn)) {
      return { loggedIn: false, role: 'guest', label: 'Chưa đăng nhập' };
    }

    // Checkout pages (/main/premium/* on Illust-AC, /premium/* on Photo-AC) use a simplified header without #user-info-dropdown
    if (location.pathname.startsWith('/main/premium/') || location.pathname.startsWith('/premium/')) {
      const hasCheckoutForm = Boolean(
        document.querySelector(
          '#premium-cc-form, #premium-paid-form, #credit-card-complete, #frmPaidComp, form[action*="complete_only_site"], form[action*="directdebit"], form[action*="confirm"]'
        )
      );
      const isCompletePage = /complete|reviewed/i.test(location.pathname);
      if (hasCheckoutForm || isCompletePage) {
        return { loggedIn: true, role: 'checkout', label: 'Trang Premium' };
      }
    }

    return { loggedIn: false, role: 'guest', label: 'Chưa đăng nhập' };
  }

  root.AcQaHelper.dom = {
    isVisible,
    sleep,
    waitFor,
    setInputValue,
    setSelectValue,
    setSelectFirstValidOption,
    setCheckedSafe,
    clickSafe,
    dismissCommonModals,
    detectSessionStatus,
  };
})();
