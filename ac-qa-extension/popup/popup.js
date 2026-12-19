(() => {
  'use strict';

  const {
    FLOW_TYPES,
    FIRST_DOWNLOAD_PLAN_CODE,
    STORAGE_KEYS,
    classifyUrlEnvironment,
    validateRegisterCombination,
  } = globalThis.AcQaHelper.defaults;

  let currentState = {
    tabId: null,
    url: '',
    isStaging: false,
    activeFlow: null,
    pageStatus: null,
    settings: null,
  };

  const els = {
    envBadge: document.getElementById('env-badge'),
    hostLabel: document.getElementById('host-label'),
    sessionBadge: document.getElementById('session-badge'),
    blockedBanner: document.getElementById('blocked-banner'),
    blockedTitle: document.getElementById('blocked-title'),
    blockedMsg: document.getElementById('blocked-msg'),
    activeFlowBanner: document.getElementById('active-flow-banner'),
    activeFlowTitle: document.getElementById('active-flow-title'),
    activeFlowMsg: document.getElementById('active-flow-msg'),
    btnStopFlow: document.getElementById('btn-stop-flow'),
    globalAlert: document.getElementById('global-alert'),
    registerValidationMsg: document.getElementById('register-validation-msg'),
    btnRunRegister: document.getElementById('btn-run-register'),
    btnRunOneSite: document.getElementById('btn-run-onesite'),
    btnRunCancel: document.getElementById('btn-run-cancel'),
    btnRunPause: document.getElementById('btn-run-pause'),
    pauseMonths: document.getElementById('pause-months'),
    // Settings inputs
    setCardNo: document.getElementById('set-card-no'),
    setExpMonth: document.getElementById('set-exp-month'),
    setExpYear: document.getElementById('set-exp-year'),
    setCvc: document.getElementById('set-cvc'),
    setCompany: document.getElementById('set-company'),
    setCompanyFuri: document.getElementById('set-company-furi'),
    setNameSei: document.getElementById('set-name-sei'),
    setNameMei: document.getElementById('set-name-mei'),
    setNameSeiFuri: document.getElementById('set-name-sei-furi'),
    setNameMeiFuri: document.getElementById('set-name-mei-furi'),
    setZipcode: document.getElementById('set-zipcode'),
    setPrefecture: document.getElementById('set-prefecture'),
    setCity: document.getElementById('set-city'),
    setAddress: document.getElementById('set-address'),
    setAddress2: document.getElementById('set-address2'),
    setTel1: document.getElementById('set-tel1'),
    setTel2: document.getElementById('set-tel2'),
    setTel3: document.getElementById('set-tel3'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    btnResetSettings: document.getElementById('btn-reset-settings'),
  };

  function showGlobalAlert(message, kind = 'danger') {
    els.globalAlert.textContent = message;
    els.globalAlert.className = `alert alert-${kind}`;
  }

  function clearGlobalAlert() {
    els.globalAlert.className = 'alert hidden';
    els.globalAlert.textContent = '';
  }

  function getSelectedRegisterChannel() {
    return document.querySelector('input[name="registerChannel"]:checked')?.value || 'normal';
  }

  function getSelectedPlanCode() {
    return document.querySelector('input[name="planCode"]:checked')?.value || '0000002';
  }

  function getSelectedPaymentMethod() {
    return document.querySelector('input[name="paymentMethod"]:checked')?.value || 'credit';
  }

  function getSelectedTargetSite() {
    return document.querySelector('input[name="targetSite"]:checked')?.value || 'illust';
  }

  function syncChannelUiState() {
    const channel = getSelectedRegisterChannel();
    const isFirstDownload = channel === 'first_download';

    document.querySelectorAll('input[name="planCode"]').forEach((radio) => {
      if (isFirstDownload) {
        if (radio.value === FIRST_DOWNLOAD_PLAN_CODE) {
          radio.checked = true;
          radio.disabled = false;
        } else {
          radio.disabled = true;
        }
      } else {
        radio.disabled = false;
      }
    });
  }

  // Validate selected Plan × Payment combination WITHOUT auto-switching radios
  function updateRegisterValidationUI() {
    const channel = getSelectedRegisterChannel();
    const planCode = getSelectedPlanCode();
    const paymentMethod = getSelectedPaymentMethod();
    const check = validateRegisterCombination(planCode, paymentMethod, channel);

    if (!check.valid) {
      els.registerValidationMsg.textContent = check.message;
      els.registerValidationMsg.classList.remove('hidden');
      return false;
    }

    els.registerValidationMsg.classList.add('hidden');
    els.registerValidationMsg.textContent = '';
    return true;
  }

  function saveLastUiSelection() {
    chrome.storage.local.set({
      [STORAGE_KEYS.LAST_UI_STATE]: {
        registerChannel: getSelectedRegisterChannel(),
        planCode: getSelectedPlanCode(),
        paymentMethod: getSelectedPaymentMethod(),
        targetSite: getSelectedTargetSite(),
        pauseMonths: els.pauseMonths.value,
      },
    });
  }

  async function restoreLastUiSelection() {
    const res = await chrome.storage.local.get(STORAGE_KEYS.LAST_UI_STATE);
    const ui = res[STORAGE_KEYS.LAST_UI_STATE];
    if (!ui) return;

    if (ui.registerChannel) {
      const radio = document.querySelector(`input[name="registerChannel"][value="${ui.registerChannel}"]`);
      if (radio) radio.checked = true;
    }
    if (ui.planCode) {
      const radio = document.querySelector(`input[name="planCode"][value="${ui.planCode}"]`);
      if (radio) radio.checked = true;
    }
    if (ui.paymentMethod && ui.paymentMethod !== 'amazon') {
      const radio = document.querySelector(`input[name="paymentMethod"][value="${ui.paymentMethod}"]`);
      if (radio && !radio.disabled) radio.checked = true;
    }
    if (ui.targetSite) {
      const radio = document.querySelector(`input[name="targetSite"][value="${ui.targetSite}"]`);
      if (radio) radio.checked = true;
    }
    if (ui.pauseMonths) {
      els.pauseMonths.value = ui.pauseMonths;
    }
    syncChannelUiState();
  }

  function populateSettingsForm(settings) {
    if (!settings) return;

    els.setCardNo.value = settings.card.cardNo || '';
    els.setExpMonth.value = settings.card.expireMonth || '';
    els.setExpYear.value = settings.card.expireYear || '';
    els.setCvc.value = settings.card.securityCode || '';

    els.setCompany.value = settings.paid.company || '';
    els.setCompanyFuri.value = settings.paid.companyFuri || '';
    els.setNameSei.value = settings.paid.nameSei || '';
    els.setNameMei.value = settings.paid.nameMei || '';
    els.setNameSeiFuri.value = settings.paid.nameSeiFuri || '';
    els.setNameMeiFuri.value = settings.paid.nameMeiFuri || '';
    els.setZipcode.value = settings.paid.zipcode1 || '';
    els.setPrefecture.value = settings.paid.prefecture || '';
    els.setCity.value = settings.paid.city || '';
    els.setAddress.value = settings.paid.address || '';
    els.setAddress2.value = settings.paid.address2 || '';
    els.setTel1.value = settings.paid.tellcode1 || '';
    els.setTel2.value = settings.paid.tellcode2 || '';
    els.setTel3.value = settings.paid.tellcode3 || '';
  }

  function readSettingsForm() {
    return {
      card: {
        cardNo: els.setCardNo.value.trim(),
        expireMonth: els.setExpMonth.value.trim().padStart(2, '0'),
        expireYear: els.setExpYear.value.trim(),
        securityCode: els.setCvc.value.trim(),
      },
      paid: {
        company: els.setCompany.value.trim(),
        companyFuri: els.setCompanyFuri.value.trim(),
        nameSei: els.setNameSei.value.trim(),
        nameMei: els.setNameMei.value.trim(),
        nameSeiFuri: els.setNameSeiFuri.value.trim(),
        nameMeiFuri: els.setNameMeiFuri.value.trim(),
        zipcode1: els.setZipcode.value.trim(),
        prefecture: els.setPrefecture.value.trim(),
        city: els.setCity.value.trim(),
        address: els.setAddress.value.trim(),
        address2: els.setAddress2.value.trim(),
        copyName: true,
        tellcode1: els.setTel1.value.trim(),
        tellcode2: els.setTel2.value.trim(),
        tellcode3: els.setTel3.value.trim(),
      },
    };
  }

  function renderState() {
    const { url, isStaging, activeFlow, pageStatus } = currentState;

    try {
      const parsed = new URL(url);
      els.hostLabel.textContent = parsed.hostname || url;
    } catch (_) {
      els.hostLabel.textContent = url || 'Tab không hợp lệ';
    }

    const envInfo = currentState.envInfo || classifyUrlEnvironment(url);

    els.envBadge.textContent = envInfo.badgeText;
    els.envBadge.className = `badge ${envInfo.badgeClass}`;

    if (envInfo.allowed) {
      els.blockedBanner.className = 'alert hidden';
    } else {
      els.blockedTitle.textContent = `${envInfo.title}: `;
      els.blockedMsg.textContent = envInfo.message;
      els.blockedBanner.className = `alert ${envInfo.alertClass || 'alert-neutral'}`;
    }

    if (!isStaging) {
      els.sessionBadge.classList.add('hidden');
    } else {
      els.sessionBadge.classList.remove('hidden');
      if (!pageStatus) {
        els.sessionBadge.textContent = 'Hãy F5 trang Staging';
      } else if (!pageStatus.loggedIn) {
        els.sessionBadge.textContent = 'Chưa đăng nhập';
      } else {
        els.sessionBadge.textContent = pageStatus.label || 'Đã đăng nhập';
      }
    }

    if (activeFlow) {
      els.activeFlowBanner.classList.remove('hidden');
      els.activeFlowTitle.textContent = activeFlow.title || 'Đang chạy luồng';
      els.activeFlowMsg.textContent = activeFlow.message || '';
    } else {
      els.activeFlowBanner.classList.add('hidden');
    }

    const disableActions = !isStaging;
    els.btnRunRegister.disabled = disableActions;
    els.btnRunOneSite.disabled = disableActions;
    els.btnRunCancel.disabled = disableActions;
    els.btnRunPause.disabled = disableActions;

    syncChannelUiState();
    updateRegisterValidationUI();
  }

  async function refreshTabState({ syncSettingsForm = true } = {}) {
    const res = await chrome.runtime.sendMessage({ type: 'GET_TAB_STATE' });
    if (!res || !res.ok) {
      showGlobalAlert(res?.error || 'Không thể đọc trạng thái tab hiện tại.', 'danger');
      return;
    }
    currentState = res;
    if (syncSettingsForm) {
      populateSettingsForm(res.settings);
    }
    renderState();
  }

  async function startFlow(flowType, config) {
    clearGlobalAlert();

    const envInfo = currentState.envInfo || classifyUrlEnvironment(currentState.url);
    if (!envInfo.allowed) {
      showGlobalAlert(`${envInfo.title}: ${envInfo.message}`, envInfo.alertClass === 'alert-danger' ? 'danger' : 'warning');
      return;
    }

    if (currentState.pageStatus && !currentState.pageStatus.loggedIn) {
      showGlobalAlert('Bạn chưa đăng nhập trên tab này. Vui lòng tự đăng nhập tài khoản trước khi chạy flow.', 'warning');
      return;
    }

    const res = await chrome.runtime.sendMessage({
      type: 'START_FLOW',
      tabId: currentState.tabId,
      flowType,
      config,
    });

    if (!res || !res.ok) {
      showGlobalAlert(res?.error || 'Không thể khởi chạy luồng.', 'danger');
      return;
    }

    currentState.activeFlow = res.flow;
    renderState();
    showGlobalAlert(`Đã khởi chạy: ${res.flow.title}. Xem tiến độ trên thanh nổi góc dưới trang.`, 'success');
  }

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const targetId = `tab-${btn.dataset.tab}`;
      document.getElementById(targetId)?.classList.add('active');
    });
  });

  // Plan, Channel & Payment selection listeners (validate & warn only — never auto-switch payment radios)
  document.querySelectorAll('input[name="registerChannel"]').forEach((input) => {
    input.addEventListener('change', () => {
      clearGlobalAlert();
      syncChannelUiState();
      updateRegisterValidationUI();
      saveLastUiSelection();
    });
  });

  document.querySelectorAll('input[name="planCode"], input[name="paymentMethod"]').forEach((input) => {
    input.addEventListener('change', () => {
      clearGlobalAlert();
      updateRegisterValidationUI();
      saveLastUiSelection();
    });
  });

  document.querySelectorAll('input[name="targetSite"]').forEach((input) => {
    input.addEventListener('change', saveLastUiSelection);
  });

  els.pauseMonths.addEventListener('change', saveLastUiSelection);

  // 1-Click Action Buttons
  els.btnRunRegister.addEventListener('click', async () => {
    const channel = getSelectedRegisterChannel();
    const planCode = channel === 'first_download' ? FIRST_DOWNLOAD_PLAN_CODE : getSelectedPlanCode();
    const paymentMethod = getSelectedPaymentMethod();
    const check = validateRegisterCombination(planCode, paymentMethod, channel);
    if (!check.valid) {
      els.registerValidationMsg.textContent = check.message;
      els.registerValidationMsg.classList.remove('hidden');
      return;
    }
    if (channel === 'first_download') {
      await startFlow(FLOW_TYPES.FIRST_DOWNLOAD_PREMIUM, { planCode, paymentMethod });
      return;
    }
    await startFlow(FLOW_TYPES.REGISTER_PREMIUM, { planCode, paymentMethod });
  });

  els.btnRunOneSite.addEventListener('click', async () => {
    const targetSite = getSelectedTargetSite();
    await startFlow(FLOW_TYPES.ONE_SITE_PREMIUM, {
      targetSite,
      planCode: '0000001',
      paymentMethod: 'credit',
    });
  });

  els.btnRunCancel.addEventListener('click', async () => {
    await startFlow(FLOW_TYPES.CANCEL_PREMIUM, {});
  });

  els.btnRunPause.addEventListener('click', async () => {
    const pauseMonths = Number(els.pauseMonths.value) || 1;
    await startFlow(FLOW_TYPES.PAUSE_PREMIUM, { pauseMonths });
  });

  els.btnStopFlow.addEventListener('click', async () => {
    if (!currentState.tabId) return;
    await chrome.runtime.sendMessage({ type: 'STOP_FLOW', tabId: currentState.tabId });
    currentState.activeFlow = null;
    renderState();
    showGlobalAlert('Đã dừng luồng đang chạy.', 'warning');
  });

  // Settings Save & Reset
  els.btnSaveSettings.addEventListener('click', async () => {
    const nextSettings = readSettingsForm();
    const res = await chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', settings: nextSettings });
    if (res && res.ok) {
      currentState.settings = res.settings;
      populateSettingsForm(res.settings);
      showGlobalAlert('Đã lưu cấu hình dữ liệu test vào trình duyệt.', 'success');
    } else {
      showGlobalAlert('Lưu cấu hình thất bại.', 'danger');
    }
  });

  els.btnResetSettings.addEventListener('click', async () => {
    const res = await chrome.runtime.sendMessage({ type: 'RESET_SETTINGS' });
    if (res && res.ok) {
      currentState.settings = res.settings;
      populateSettingsForm(res.settings);
      showGlobalAlert('Đã khôi phục bộ dữ liệu mặc định Staging.', 'success');
    }
  });

  // Realtime sync while Popup remains open
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes[STORAGE_KEYS.ACTIVE_FLOWS]) return;
    if (!currentState.tabId) return;

    const nextFlows = changes[STORAGE_KEYS.ACTIVE_FLOWS].newValue || {};
    const nextFlow = nextFlows[String(currentState.tabId)] || null;
    const hadFlow = Boolean(currentState.activeFlow);

    currentState.activeFlow = nextFlow;
    renderState();

    // When flow finishes or stops while Popup is open, refresh session badge & clear stale "Đã khởi chạy" alert
    if (hadFlow && !nextFlow) {
      if (els.globalAlert.textContent.startsWith('Đã khởi chạy:')) {
        clearGlobalAlert();
      }
      refreshTabState({ syncSettingsForm: false });
    }
  });

  chrome.runtime.onMessage.addListener((message) => {
    if (!message || message.type !== 'FLOW_FINISHED') return;
    if (currentState.tabId && message.tabId !== currentState.tabId) return;

    currentState.activeFlow = null;
    renderState();

    const kind =
      message.status === 'error'
        ? 'danger'
        : message.status === 'stopped' || message.status === 'paused_confirm'
          ? 'warning'
          : 'success';
    showGlobalAlert(message.message || 'Hoàn tất.', kind);

    refreshTabState({ syncSettingsForm: false });
  });

  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (tabId !== currentState.tabId) return;
    if (changeInfo.status === 'complete') {
      refreshTabState({ syncSettingsForm: false });
    }
  });

  // Init
  (async () => {
    await restoreLastUiSelection();
    await refreshTabState();
  })();
})();
