importScripts('shared/defaults.js');

const {
  FLOW_TYPES,
  FLOW_STATUS,
  FIRST_DOWNLOAD_PLAN_CODE,
  STORAGE_KEYS,
  FLOW_TTL_MS,
  classifyUrlEnvironment,
  validateRegisterCombination,
  mergeSettings,
  getFlowTitle,
} = globalThis.AcQaHelper.defaults;

async function getActiveFlows() {
  const res = await chrome.storage.local.get(STORAGE_KEYS.ACTIVE_FLOWS);
  const flows = res[STORAGE_KEYS.ACTIVE_FLOWS] || {};
  const now = Date.now();
  let pruned = false;

  for (const [tabKey, flow] of Object.entries(flows)) {
    if (!flow || !flow.startedAt || now - flow.startedAt > FLOW_TTL_MS) {
      delete flows[tabKey];
      pruned = true;
    }
  }

  if (pruned) {
    await chrome.storage.local.set({ [STORAGE_KEYS.ACTIVE_FLOWS]: flows });
  }
  return flows;
}

async function saveActiveFlows(flows) {
  await chrome.storage.local.set({ [STORAGE_KEYS.ACTIVE_FLOWS]: flows });
}

async function getSettings() {
  const res = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  return mergeSettings(res[STORAGE_KEYS.SETTINGS]);
}

async function sendToTabSafe(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (_) {
    return null;
  }
}

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const flows = await getActiveFlows();
  if (flows[String(tabId)]) {
    delete flows[String(tabId)];
    await saveActiveFlows(flows);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      const type = message && message.type;

      if (type === 'GET_TAB_STATE') {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!activeTab) {
          sendResponse({ ok: false, error: 'Không tìm thấy tab đang mở.' });
          return;
        }
        const url = activeTab.url || '';
        const envInfo = classifyUrlEnvironment(url);
        const isStaging = envInfo.allowed;
        const flows = await getActiveFlows();
        const activeFlow = flows[String(activeTab.id)] || null;
        const settings = await getSettings();

        let pageStatus = null;
        if (isStaging) {
          pageStatus = await sendToTabSafe(activeTab.id, { type: 'GET_PAGE_STATUS' });
        }

        sendResponse({
          ok: true,
          tabId: activeTab.id,
          url,
          isStaging,
          envInfo,
          activeFlow,
          pageStatus,
          settings,
        });
        return;
      }

      if (type === 'START_FLOW') {
        const { tabId, flowType, config = {} } = message;
        const tab = await chrome.tabs.get(tabId);
        const envInfo = classifyUrlEnvironment(tab ? tab.url || '' : '');
        if (!tab || !envInfo.allowed) {
          sendResponse({
            ok: false,
            error: `${envInfo.title}: ${envInfo.message}`,
          });
          return;
        }

        let normalizedConfig = { ...config };
        if (flowType === FLOW_TYPES.REGISTER_PREMIUM) {
          const check = validateRegisterCombination(normalizedConfig.planCode, normalizedConfig.paymentMethod, 'normal');
          if (!check.valid) {
            sendResponse({ ok: false, error: check.message });
            return;
          }
        } else if (flowType === FLOW_TYPES.FIRST_DOWNLOAD_PREMIUM) {
          normalizedConfig = {
            ...normalizedConfig,
            planCode: FIRST_DOWNLOAD_PLAN_CODE,
          };
          const check = validateRegisterCombination(
            normalizedConfig.planCode,
            normalizedConfig.paymentMethod,
            'first_download'
          );
          if (!check.valid) {
            sendResponse({ ok: false, error: check.message });
            return;
          }
        }

        const settings = await getSettings();
        const now = Date.now();
        const initialStage =
          flowType === FLOW_TYPES.ONE_SITE_PREMIUM
            ? 'init'
            : flowType === FLOW_TYPES.FIRST_DOWNLOAD_PREMIUM
              ? 'download_offer'
              : 'main';
        const flow = {
          id: `flow_${now}_${Math.random().toString(36).slice(2, 7)}`,
          tabId,
          flowType,
          title: getFlowTitle(flowType, normalizedConfig),
          stage: initialStage,
          config: normalizedConfig,
          status: FLOW_STATUS.RUNNING,
          message: 'Đang khởi chạy luồng...',
          startedAt: now,
          updatedAt: now,
        };

        const flows = await getActiveFlows();
        flows[String(tabId)] = flow;
        await saveActiveFlows(flows);

        const ping = await sendToTabSafe(tabId, {
          type: 'RUN_ACTIVE_FLOW',
          flow,
          settings,
        });

        // If content script was not yet ready (e.g., tab opened before extension reload), reload tab so content script picks up activeFlow
        if (!ping || !ping.ok) {
          await chrome.tabs.reload(tabId);
        }

        sendResponse({ ok: true, flow });
        return;
      }

      if (type === 'STOP_FLOW') {
        const targetTabId = message.tabId || (sender.tab && sender.tab.id);
        if (!targetTabId) {
          sendResponse({ ok: false, error: 'Thiếu tabId.' });
          return;
        }
        const flows = await getActiveFlows();
        delete flows[String(targetTabId)];
        await saveActiveFlows(flows);

        await sendToTabSafe(targetTabId, { type: 'FLOW_STOPPED' });
        sendResponse({ ok: true });
        return;
      }

      if (type === 'GET_MY_FLOW') {
        const tabId = sender.tab && sender.tab.id;
        if (!tabId) {
          sendResponse({ ok: false });
          return;
        }
        const flows = await getActiveFlows();
        const settings = await getSettings();
        sendResponse({
          ok: true,
          tabId,
          flow: flows[String(tabId)] || null,
          settings,
        });
        return;
      }

      if (type === 'UPDATE_MY_FLOW') {
        const tabId = sender.tab && sender.tab.id;
        if (!tabId) {
          sendResponse({ ok: false });
          return;
        }
        const flows = await getActiveFlows();
        const existing = flows[String(tabId)];
        if (!existing || (message.flowId && existing.id !== message.flowId)) {
          sendResponse({ ok: false, stale: true });
          return;
        }
        const updated = {
          ...existing,
          ...(message.patch || {}),
          updatedAt: Date.now(),
        };
        flows[String(tabId)] = updated;
        await saveActiveFlows(flows);
        sendResponse({ ok: true, flow: updated });
        return;
      }

      if (type === 'FINISH_MY_FLOW') {
        const tabId = sender.tab && sender.tab.id;
        if (!tabId) {
          sendResponse({ ok: false });
          return;
        }
        const flows = await getActiveFlows();
        const existing = flows[String(tabId)];
        if (existing && (!message.flowId || existing.id === message.flowId)) {
          delete flows[String(tabId)];
          await saveActiveFlows(flows);
        }
        // Notify any currently open Popup so it hides the running banner & refreshes session badge immediately
        chrome.runtime
          .sendMessage({
            type: 'FLOW_FINISHED',
            tabId,
            flowId: message.flowId || (existing && existing.id) || null,
            title: message.title || (existing && existing.title) || '',
            status: message.status || FLOW_STATUS.COMPLETED,
            message: message.message || 'Hoàn tất.',
          })
          .catch(() => {});
        sendResponse({ ok: true });
        return;
      }

      if (type === 'SAVE_SETTINGS') {
        const merged = mergeSettings(message.settings);
        await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: merged });
        sendResponse({ ok: true, settings: merged });
        return;
      }

      if (type === 'RESET_SETTINGS') {
        const defaults = mergeSettings({});
        await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: defaults });
        sendResponse({ ok: true, settings: defaults });
        return;
      }

      sendResponse({ ok: false, error: `Unknown message type: ${type}` });
    } catch (err) {
      sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
    }
  })();

  return true;
});
