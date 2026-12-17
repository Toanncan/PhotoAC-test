(() => {
  'use strict';

  const root = globalThis;
  root.AcQaHelper = root.AcQaHelper || {};

  const HOST_ID = 'ac-qa-helper-hud-host';
  const AUTO_HIDE_DELAY_MS = {
    completed: 4000,
    stopped: 4000,
    error: 8000,
  };

  let shadowRoot = null;
  let onStopCallback = null;
  let autoHideTimer = null;
  let removeTimer = null;
  let currentStatus = 'running';

  function clearHideTimers() {
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
      autoHideTimer = null;
    }
    if (removeTimer) {
      clearTimeout(removeTimer);
      removeTimer = null;
    }
  }

  function scheduleAutoHide(delayMs) {
    clearHideTimers();
    if (!delayMs) return;
    autoHideTimer = setTimeout(() => {
      const host = document.getElementById(HOST_ID);
      if (!host) return;
      host.style.opacity = '0';
      removeTimer = setTimeout(() => {
        hide();
      }, 300);
    }, delayMs);
  }

  function ensureHud() {
    let host = document.getElementById(HOST_ID);
    if (!host) {
      host = document.createElement('div');
      host.id = HOST_ID;
      host.style.cssText =
        'position:fixed;bottom:18px;right:18px;z-index:2147483647;font-family:sans-serif;transition:opacity 0.28s ease;opacity:1;';
      shadowRoot = host.attachShadow({ mode: 'open' });
      shadowRoot.innerHTML = `
        <style>
          .hud {
            width: 320px;
            background: #111827;
            color: #f9fafb;
            border-radius: 10px;
            box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
            border: 1px solid rgba(255, 255, 255, 0.14);
            overflow: hidden;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 12px;
          }
          .hud-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 11px;
            background: #1f2937;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          }
          .hud-title {
            font-weight: 700;
            font-size: 12px;
            color: #ffffff;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            max-width: 205px;
          }
          .hud-badge {
            font-size: 10px;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 999px;
            text-transform: uppercase;
            letter-spacing: 0.3px;
          }
          .status-running { background: #4f46e5; color: #fff; }
          .status-waiting_recaptcha { background: #f59e0b; color: #111827; }
          .status-completed { background: #16a34a; color: #fff; }
          .status-stopped { background: #6b7280; color: #fff; }
          .status-error { background: #dc2626; color: #fff; }
          .hud-body {
            padding: 10px 11px;
            line-height: 1.45;
            color: #e5e7eb;
          }
          .hud-actions {
            display: flex;
            justify-content: flex-end;
            gap: 6px;
            padding: 0 11px 10px;
          }
          .hud-btn {
            border: none;
            border-radius: 6px;
            padding: 5px 10px;
            font-size: 11px;
            font-weight: 700;
            cursor: pointer;
          }
          .hud-btn-stop { background: #dc2626; color: #fff; }
          .hud-btn-stop:hover { background: #b91c1c; }
          .hud-btn-close { background: #374151; color: #f3f4f6; }
          .hud-btn-close:hover { background: #4b5563; }
        </style>
        <div class="hud">
          <div class="hud-bar">
            <span class="hud-title" id="hud-title">Premium Helper</span>
            <span class="hud-badge status-running" id="hud-badge">Đang chạy</span>
          </div>
          <div class="hud-body" id="hud-msg">Đang khởi tạo...</div>
          <div class="hud-actions">
            <button class="hud-btn hud-btn-stop" id="hud-stop" type="button">Dừng ngay</button>
            <button class="hud-btn hud-btn-close" id="hud-close" type="button" style="display:none;">Đóng</button>
          </div>
        </div>
      `;
      document.documentElement.appendChild(host);

      shadowRoot.getElementById('hud-stop').addEventListener('click', () => {
        if (typeof onStopCallback === 'function') {
          onStopCallback();
        }
      });
      shadowRoot.getElementById('hud-close').addEventListener('click', () => {
        hide();
      });
      host.addEventListener('mouseenter', () => {
        clearHideTimers();
        host.style.opacity = '1';
      });
      host.addEventListener('mouseleave', () => {
        const delay = AUTO_HIDE_DELAY_MS[currentStatus];
        if (delay) {
          scheduleAutoHide(Math.min(delay, 2500));
        }
      });
    } else if (!shadowRoot) {
      shadowRoot = host.shadowRoot;
    }
    return shadowRoot;
  }

  const STATUS_LABELS = {
    running: 'Đang chạy',
    waiting_recaptcha: 'Chờ reCAPTCHA',
    completed: 'Hoàn tất',
    stopped: 'Đã dừng',
    error: 'Lỗi / Dừng',
  };

  function show({ title, status = 'running', message = '', onStop = null }) {
    clearHideTimers();
    currentStatus = status;

    const sr = ensureHud();
    const host = document.getElementById(HOST_ID);
    if (host) {
      host.style.opacity = '1';
    }
    if (onStop) onStopCallback = onStop;

    const titleEl = sr.getElementById('hud-title');
    const badgeEl = sr.getElementById('hud-badge');
    const msgEl = sr.getElementById('hud-msg');
    const stopBtn = sr.getElementById('hud-stop');
    const closeBtn = sr.getElementById('hud-close');

    if (title) titleEl.textContent = title;
    badgeEl.textContent = STATUS_LABELS[status] || status;
    badgeEl.className = `hud-badge status-${status}`;
    msgEl.textContent = message;

    const isActive = status === 'running' || status === 'waiting_recaptcha';
    stopBtn.style.display = isActive ? 'inline-block' : 'none';
    closeBtn.style.display = isActive ? 'none' : 'inline-block';

    if (!isActive && AUTO_HIDE_DELAY_MS[status]) {
      scheduleAutoHide(AUTO_HIDE_DELAY_MS[status]);
    }
  }

  function hide() {
    clearHideTimers();
    const host = document.getElementById(HOST_ID);
    if (host) host.remove();
    shadowRoot = null;
  }

  root.AcQaHelper.hud = { show, hide };
})();
