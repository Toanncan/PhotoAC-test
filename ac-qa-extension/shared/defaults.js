(() => {
  'use strict';

  const root = globalThis;
  root.AcQaHelper = root.AcQaHelper || {};

  // Strictly allow Staging Illust-AC & Photo-AC hosts only (hard-block Production)
  const STAGING_ILLUST_HOST_REGEX = /^test-[a-z0-9-]+\.ac-illust\.com$/i;
  const STAGING_PHOTO_HOST_REGEX = /^test-[a-z0-9-]+\.photo-ac\.com$/i;
  const STAGING_HOST_REGEX = /^test-[a-z0-9-]+\.(ac-illust|photo-ac)\.com$/i;
  const AC_PRODUCTION_HOST_REGEX = /(^|\.)(ac-illust|photo-ac)\.com$/i;

  const ENV_KINDS = {
    ALLOWED_STAGING: 'allowed_staging',
    PRODUCTION: 'production',
    UNSUPPORTED: 'unsupported',
  };

  const FLOW_TYPES = {
    REGISTER_PREMIUM: 'register_premium',
    FIRST_DOWNLOAD_PREMIUM: 'first_download_premium',
    ONE_SITE_PREMIUM: 'one_site_premium',
    CANCEL_PREMIUM: 'cancel_premium',
    PAUSE_PREMIUM: 'pause_premium',
  };

  const SITE_CONFIGS = {
    illust: {
      siteKey: 'illust',
      label: 'Illust-AC',
      profilePath: '/user/profile.php',
      campaignPath: '/main/premium/campaign.php',
      premiumPathPrefixes: ['/main/premium/'],
      firstDownload: {
        materialId: '22663105',
        detailPath: '/main/detail.php?id=22663105',
        acworksLinkSelector: 'a[href*="profile.php?id=acworks" i]',
        sizeRadioValue: 'j',
      },
      leavePath: '/user/premium/b/leave.php',
    },
    photo: {
      siteKey: 'photo',
      label: 'Photo-AC',
      profilePath: '/user/profile/edit',
      campaignPath: '/premium/campaign',
      premiumPathPrefixes: ['/premium/', '/main/premium/'],
      firstDownload: {
        materialId: '1651238',
        detailPath: '/main/detail/1651238',
        acworksLinkSelector: 'a[href*="/profile/43626"]',
        sizeRadioValue: 's',
      },
      leavePath: '/user/premium/leave',
    },
  };

  const FIRST_DOWNLOAD_ILLUST_ID = SITE_CONFIGS.illust.firstDownload.materialId;
  const FIRST_DOWNLOAD_DETAIL_PATH = SITE_CONFIGS.illust.firstDownload.detailPath;
  const FIRST_DOWNLOAD_PLAN_CODE = '0000002';

  const FLOW_STATUS = {
    RUNNING: 'running',
    WAITING_RECAPTCHA: 'waiting_recaptcha',
    COMPLETED: 'completed',
    STOPPED: 'stopped',
    ERROR: 'error',
  };

  const PLANS = [
    { code: '0000001', label: '1 tháng (毎月更新)', shortLabel: '1 tháng', supportsPaid: false },
    { code: '0000002', label: '1 năm (毎年更新)', shortLabel: '1 năm', supportsPaid: true },
    { code: '0000003', label: '2 năm (2年更新)', shortLabel: '2 năm', supportsPaid: true },
    { code: '0000004', label: '3 năm (3年更新)', shortLabel: '3 năm', supportsPaid: true },
  ];

  const PAYMENT_METHODS = [
    { id: 'credit', label: 'Credit Card', enabled: true },
    { id: 'paid', label: 'Paid (銀行振込/口座振替)', enabled: true },
    { id: 'amazon', label: 'Amazon Pay (Tạm ngưng)', enabled: false },
  ];

  const ONE_SITE_TARGETS = [
    { id: 'illust', label: 'イラストAC限定 (Illust-AC)' },
    { id: 'photo', label: '写真AC限定 (Photo-AC)' },
  ];

  // Default Staging Sandbox presets (public test data for Staging only)
  const DEFAULT_SETTINGS = {
    card: {
      cardNo: '4111111111111111',
      expireMonth: '01',
      expireYear: '2032',
      securityCode: '123',
    },
    paid: {
      company: 'AC',
      companyFuri: 'AC',
      nameSei: 'Test',
      nameMei: 'Data',
      nameSeiFuri: 'Test',
      nameMeiFuri: 'Data',
      zipcode1: '5500001',
      prefecture: '大阪府',
      city: '大阪市西区',
      address: '土佐堀',
      address2: '大阪市西区 土佐堀',
      copyName: true,
      tellcode1: '12',
      tellcode2: '1212',
      tellcode3: '1212',
    },
  };

  const STORAGE_KEYS = {
    ACTIVE_FLOWS: 'acQaActiveFlows',
    SETTINGS: 'acQaSettings',
    LAST_UI_STATE: 'acQaLastUiState',
  };

  // Auto-expire running flows after 10 minutes so stale state never replays accidentally
  const FLOW_TTL_MS = 10 * 60 * 1000;

  function getSiteConfig(hostname) {
    const host = hostname || (typeof location !== 'undefined' ? location.hostname : '');
    if (/photo-ac\.com$/i.test(host)) {
      return SITE_CONFIGS.photo;
    }
    return SITE_CONFIGS.illust;
  }

  function classifyUrlEnvironment(urlString) {
    if (!urlString || typeof urlString !== 'string') {
      return {
        allowed: false,
        kind: ENV_KINDS.UNSUPPORTED,
        siteKey: null,
        badgeText: 'Không hỗ trợ',
        badgeClass: 'badge-neutral',
        alertClass: 'alert-neutral',
        title: 'Trang không được hỗ trợ',
        message: 'Vui lòng mở trang Staging được hỗ trợ (test-*.ac-illust.com hoặc test-*.photo-ac.com).',
      };
    }
    try {
      const parsed = new URL(urlString);
      const host = parsed.hostname || '';
      if (parsed.protocol === 'https:' && STAGING_ILLUST_HOST_REGEX.test(host)) {
        return {
          allowed: true,
          kind: ENV_KINDS.ALLOWED_STAGING,
          siteKey: 'illust',
          badgeText: 'Staging OK · Illust',
          badgeClass: 'badge-ok',
          alertClass: '',
          title: '',
          message: '',
        };
      }
      if (parsed.protocol === 'https:' && STAGING_PHOTO_HOST_REGEX.test(host)) {
        return {
          allowed: true,
          kind: ENV_KINDS.ALLOWED_STAGING,
          siteKey: 'photo',
          badgeText: 'Staging OK · Photo',
          badgeClass: 'badge-ok',
          alertClass: '',
          title: '',
          message: '',
        };
      }
      if (AC_PRODUCTION_HOST_REGEX.test(host)) {
        return {
          allowed: false,
          kind: ENV_KINDS.PRODUCTION,
          siteKey: null,
          badgeText: 'Chặn Production',
          badgeClass: 'badge-blocked',
          alertClass: 'alert-danger',
          title: 'Đã chặn môi trường Production',
          message: 'Extension chỉ hoạt động trên môi trường Staging để bảo vệ an toàn dữ liệu thật.',
        };
      }
    } catch (_) {
      // Fall through to unsupported
    }
    return {
      allowed: false,
      kind: ENV_KINDS.UNSUPPORTED,
      siteKey: null,
      badgeText: 'Không hỗ trợ',
      badgeClass: 'badge-neutral',
      alertClass: 'alert-neutral',
      title: 'Trang không được hỗ trợ',
      message: 'Vui lòng mở trang Staging được hỗ trợ (test-*.ac-illust.com hoặc test-*.photo-ac.com).',
    };
  }

  function isAllowedStagingUrl(urlString) {
    return classifyUrlEnvironment(urlString).allowed;
  }

  function validateRegisterCombination(planCode, paymentMethod, channel = 'normal') {
    if (paymentMethod === 'amazon') {
      return {
        valid: false,
        message: 'Phương thức Amazon Pay hiện đang tạm ngưng trên hệ thống. Vui lòng chọn Credit Card hoặc Paid.',
      };
    }
    if (channel === 'first_download' && planCode !== FIRST_DOWNLOAD_PLAN_CODE) {
      return {
        valid: false,
        message: 'Ưu đãi First Download chỉ áp dụng cho gói 1 năm (0000002).',
      };
    }
    if (planCode === '0000001' && paymentMethod === 'paid') {
      return {
        valid: false,
        message: 'Gói 1 tháng không hỗ trợ thanh toán Paid. Vui lòng chọn lại Credit Card hoặc chọn gói từ 1 năm trở lên.',
      };
    }
    const planExists = PLANS.some((p) => p.code === planCode);
    if (!planExists) {
      return { valid: false, message: 'Gói đăng ký không hợp lệ. Vui lòng chọn lại.' };
    }
    if (paymentMethod !== 'credit' && paymentMethod !== 'paid') {
      return { valid: false, message: 'Phương thức thanh toán không hợp lệ. Vui lòng chọn lại.' };
    }
    return { valid: true, message: '' };
  }

  function getProfilePath(hostname) {
    return getSiteConfig(hostname).profilePath;
  }

  function mergeSettings(stored) {
    const safe = stored && typeof stored === 'object' ? stored : {};
    return {
      card: { ...DEFAULT_SETTINGS.card, ...(safe.card || {}) },
      paid: { ...DEFAULT_SETTINGS.paid, ...(safe.paid || {}) },
    };
  }

  function getPlanLabel(planCode) {
    const found = PLANS.find((p) => p.code === planCode);
    return found ? found.shortLabel : planCode;
  }

  function getFlowTitle(flowType, config = {}) {
    switch (flowType) {
      case FLOW_TYPES.REGISTER_PREMIUM: {
        const plan = getPlanLabel(config.planCode || '0000002');
        const method = config.paymentMethod === 'paid' ? 'Paid' : 'Credit Card';
        return `Đăng ký Premium (${plan} · ${method})`;
      }
      case FLOW_TYPES.FIRST_DOWNLOAD_PREMIUM: {
        const method = config.paymentMethod === 'paid' ? 'Paid' : 'Credit Card';
        return `Đăng ký First Download (1 năm · ${method})`;
      }
      case FLOW_TYPES.ONE_SITE_PREMIUM: {
        const target = config.targetSite === 'photo' ? 'Photo-AC' : 'Illust-AC';
        return `Premium 1-Site (${target})`;
      }
      case FLOW_TYPES.CANCEL_PREMIUM:
        return 'Hủy Premium (解約)';
      case FLOW_TYPES.PAUSE_PREMIUM:
        return `Tạm nghỉ Premium (${config.pauseMonths || 1} tháng)`;
      default:
        return 'Premium Helper';
    }
  }

  root.AcQaHelper.defaults = {
    STAGING_HOST_REGEX,
    STAGING_ILLUST_HOST_REGEX,
    STAGING_PHOTO_HOST_REGEX,
    ENV_KINDS,
    FLOW_TYPES,
    FLOW_STATUS,
    SITE_CONFIGS,
    FIRST_DOWNLOAD_ILLUST_ID,
    FIRST_DOWNLOAD_DETAIL_PATH,
    FIRST_DOWNLOAD_PLAN_CODE,
    PLANS,
    PAYMENT_METHODS,
    ONE_SITE_TARGETS,
    DEFAULT_SETTINGS,
    STORAGE_KEYS,
    FLOW_TTL_MS,
    getSiteConfig,
    classifyUrlEnvironment,
    isAllowedStagingUrl,
    getProfilePath,
    validateRegisterCombination,
    mergeSettings,
    getPlanLabel,
    getFlowTitle,
  };
})();
