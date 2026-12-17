(() => {
  'use strict';

  const root = globalThis;
  const { FLOW_TYPES, FLOW_STATUS, isAllowedStagingUrl, getProfilePath } = root.AcQaHelper.defaults;
  const { detectSessionStatus, sleep } = root.AcQaHelper.dom;
  const hud = root.AcQaHelper.hud;

  let currentFlowId = null;
  let aborted = false;
  let isExecuting = false;

  async function stopCurrentFlow() {
    aborted = true;
    currentFlowId = null;
    try {
      await chrome.runtime.sendMessage({ type: 'STOP_FLOW' });
    } catch (_) {
      // Ignore disconnect errors
    }
    hud.show({
      title: 'Premium Helper',
      status: FLOW_STATUS.STOPPED,
      message: 'Đã dừng luồng theo yêu cầu của bạn.',
    });
  }

  async function executeFlow(flow, settings) {
    if (!flow || !isAllowedStagingUrl(window.location.href)) return;
    if (isExecuting && currentFlowId === flow.id) return;

    isExecuting = true;
    aborted = false;
    currentFlowId = flow.id;

    const shouldAbort = () => aborted || currentFlowId !== flow.id;

    const updateFlow = async (patch) => {
      if (shouldAbort()) return;
      const merged = { ...flow, ...patch };
      Object.assign(flow, patch);
      hud.show({
        title: merged.title,
        status: merged.status || FLOW_STATUS.RUNNING,
        message: merged.message || '',
        onStop: stopCurrentFlow,
      });
      try {
        await chrome.runtime.sendMessage({
          type: 'UPDATE_MY_FLOW',
          flowId: flow.id,
          patch,
        });
      } catch (_) {
        // Ignore transient runtime errors during page unload
      }
    };

    const updateStep = async (message) => {
      await updateFlow({ status: FLOW_STATUS.RUNNING, message });
    };

    const finish = async (status, message) => {
      if (aborted && status !== FLOW_STATUS.STOPPED) return;
      hud.show({
        title: flow.title,
        status,
        message,
        onStop: stopCurrentFlow,
      });
      currentFlowId = null;
      isExecuting = false;
      try {
        await chrome.runtime.sendMessage({
          type: 'FINISH_MY_FLOW',
          flowId: flow.id,
          title: flow.title,
          status,
          message,
        });
      } catch (_) {
        // Ignore
      }
    };

    const completeAndRedirectToProfile = async (completedMessage) => {
      await updateFlow({
        stage: 'completed_redirect',
        status: FLOW_STATUS.RUNNING,
        message: `${completedMessage} Đang chuyển về trang hồ sơ...`,
        completedMessage,
      });
      await sleep(300, shouldAbort);
      if (shouldAbort()) return;
      window.location.href = getProfilePath();
    };

    hud.show({
      title: flow.title,
      status: flow.status || FLOW_STATUS.RUNNING,
      message: flow.message || 'Đang xử lý...',
      onStop: stopCurrentFlow,
    });

    const ctx = {
      flow,
      settings,
      shouldAbort,
      updateFlow,
      updateStep,
      finish,
      completeAndRedirectToProfile,
    };

    try {
      if (flow.stage === 'completed_redirect') {
        const profilePath = getProfilePath();
        if (location.pathname.includes('/user/profile')) {
          await finish(FLOW_STATUS.COMPLETED, flow.completedMessage || 'Hoàn tất.');
          return;
        }
        await updateStep('Đang chuyển về trang hồ sơ...');
        window.location.href = profilePath;
        return;
      }

      if (flow.flowType === FLOW_TYPES.REGISTER_PREMIUM) {
        await root.AcQaHelper.registerAdapter.run(ctx);
      } else if (flow.flowType === FLOW_TYPES.FIRST_DOWNLOAD_PREMIUM) {
        await root.AcQaHelper.firstDownloadAdapter.run(ctx);
      } else if (
        flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM ||
        flow.flowType === FLOW_TYPES.CANCEL_PREMIUM ||
        flow.flowType === FLOW_TYPES.PAUSE_PREMIUM
      ) {
        await root.AcQaHelper.leaveAdapter.run(ctx);
      } else {
        await finish(FLOW_STATUS.ERROR, `Không hỗ trợ flowType: ${flow.flowType}`);
      }
    } catch (err) {
      await finish(FLOW_STATUS.ERROR, `Lỗi thực thi: ${err && err.message ? err.message : String(err)}`);
    } finally {
      isExecuting = false;
    }
  }

  // Listen to messages from Popup / Background
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const type = message && message.type;

    if (type === 'GET_PAGE_STATUS') {
      sendResponse(detectSessionStatus());
      return false;
    }

    if (type === 'RUN_ACTIVE_FLOW') {
      sendResponse({ ok: true });
      executeFlow(message.flow, message.settings);
      return false;
    }

    if (type === 'FLOW_STOPPED') {
      aborted = true;
      currentFlowId = null;
      hud.show({
        title: 'Premium Helper',
        status: FLOW_STATUS.STOPPED,
        message: 'Luồng đã được dừng.',
      });
      sendResponse({ ok: true });
      return false;
    }

    return false;
  });

  // Auto-resume active flow for this tab after full page navigations
  (async () => {
    if (!isAllowedStagingUrl(window.location.href)) return;
    try {
      const res = await chrome.runtime.sendMessage({ type: 'GET_MY_FLOW' });
      if (res && res.ok && res.flow) {
        await executeFlow(res.flow, res.settings);
      }
    } catch (_) {
      // Service worker may not have an active flow
    }
  })();
})();
