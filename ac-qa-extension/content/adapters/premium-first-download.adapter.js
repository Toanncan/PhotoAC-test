(() => {
  'use strict';

  const root = globalThis;
  root.AcQaHelper = root.AcQaHelper || {};

  const {
    FLOW_STATUS,
    FIRST_DOWNLOAD_PLAN_CODE,
    getSiteConfig,
  } = root.AcQaHelper.defaults;

  const {
    isVisible,
    sleep,
    waitFor,
    setCheckedSafe,
    clickSafe,
    dismissCommonModals,
    detectSessionStatus,
  } = root.AcQaHelper.dom;

  function isOnAllowedDetailPage(siteCfg) {
    const fd = siteCfg.firstDownload;
    if (siteCfg.siteKey === 'photo') {
      return location.pathname === fd.detailPath || location.pathname === `${fd.detailPath}/`;
    }
    if (location.pathname !== '/main/detail.php') return false;
    const params = new URLSearchParams(location.search);
    return params.get('id') === fd.materialId;
  }

  function isModalShown(modalEl) {
    if (!modalEl) return false;
    const hasShowClass = modalEl.classList.contains('show') || modalEl.classList.contains('in');
    return hasShowClass && isVisible(modalEl);
  }

  function findVisibleModalDownloadButton() {
    const candidates = [...document.querySelectorAll('#timerModal .modal-ads-button-dl')];
    return candidates.find((el) => {
      if (!isVisible(el)) return false;
      if (el.classList.contains('disabled')) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }) || null;
  }

  async function handleDetailPage(ctx, siteCfg) {
    const { flow, shouldAbort, updateStep, updateFlow, finish } = ctx;
    const fd = siteCfg.firstDownload;

    // Wait for page interactive elements to attach
    await waitFor(
      () =>
        document.querySelector(
          'button.js-timerModal, .free-button-dl, #user-info-dropdown, a[href*="profile"]'
        ),
      { timeoutMs: 8000, shouldAbort }
    );
    if (shouldAbort()) return;

    const session = detectSessionStatus();
    if (!session.loggedIn) {
      await finish(
        FLOW_STATUS.ERROR,
        'Bạn chưa đăng nhập. Vui lòng tự đăng nhập tài khoản trước rồi bấm chạy lại.'
      );
      return;
    }
    if (session.role === 'premium' || session.role === 'paused') {
      await finish(
        FLOW_STATUS.ERROR,
        `Tài khoản hiện đang là ${session.label}. Hãy hủy gói trước nếu muốn đăng ký gói mới.`
      );
      return;
    }

    // Verify material belongs to ACworks
    const acworksLink = document.querySelector(fd.acworksLinkSelector);
    if (!acworksLink) {
      await finish(
        FLOW_STATUS.ERROR,
        `Không xác minh được tác phẩm ID ${fd.materialId} thuộc creator ACworks.`
      );
      return;
    }

    dismissCommonModals();
    await sleep(200, shouldAbort);
    if (shouldAbort()) return;

    // Fail fast if account is no longer eligible for First Download offer
    const firstModal = document.getElementById('firstDownloadedModal');
    if (!firstModal) {
      await finish(
        FLOW_STATUS.ERROR,
        'Tài khoản này không có ưu đãi First Download (đã từng tải trước đó). Vui lòng dùng tài khoản Free User mới chưa từng download.'
      );
      return;
    }

    // Ensure free download size/format radio is selected on main form ('j' for Illust, 's' for Photo)
    const freeSizeRadio = document.querySelector(
      `input[name="free_input_type"][value="${fd.sizeRadioValue}"]`
    );
    if (freeSizeRadio) {
      setCheckedSafe(freeSizeRadio, true);
    }

    const timerBtn = document.querySelector('button.js-timerModal');
    const directFreeDlBtn = document.querySelector('.free-button-dl');

    if (isVisible(timerBtn)) {
      await updateStep(`Bước 1: Mở hộp thoại tải tác phẩm ACworks (${fd.materialId})...`);
      clickSafe(timerBtn);

      await updateStep('Bước 1: Đang chờ đếm ngược quảng cáo hoàn tất (~20 giây)...');
      const readyDlBtn = await waitFor(() => findVisibleModalDownloadButton(), {
        timeoutMs: 45_000,
        intervalMs: 300,
        shouldAbort,
      });
      if (shouldAbort()) return;

      if (!readyDlBtn) {
        await finish(
          FLOW_STATUS.ERROR,
          'Hết thời gian chờ nút ダウンロード trong #timerModal. Vui lòng thử lại.'
        );
        return;
      }

      // Select target size/format inside the active download container inside #timerModal
      const dlScope =
        readyDlBtn.closest('#timer-modal-download-area, #video-timer-modal-download-area') ||
        document.getElementById('timerModal');
      const modalSizeRadio = dlScope
        ? dlScope.querySelector(`input[name="modal_ads_input_type"][value="${fd.sizeRadioValue}"]`)
        : null;
      if (modalSizeRadio) {
        setCheckedSafe(modalSizeRadio, true);
        await sleep(150, shouldAbort);
        if (shouldAbort()) return;
      }

      await updateStep(`Bước 1: Đang tải tác phẩm ACworks ${fd.materialId}...`);
      clickSafe(readyDlBtn);
    } else if (isVisible(directFreeDlBtn) && !directFreeDlBtn.classList.contains('disabled')) {
      await updateStep(`Bước 1: Đang tải tác phẩm ACworks ${fd.materialId}...`);
      clickSafe(directFreeDlBtn);
    } else {
      await finish(
        FLOW_STATUS.ERROR,
        `Không tìm thấy nút ダウンロード hợp lệ trên trang ${fd.detailPath}.`
      );
      return;
    }

    // Wait for #firstDownloadedModal to appear after download trigger
    await updateStep('Bước 2: Đang chờ modal ưu đãi First Download (#firstDownloadedModal)...');
    const shownModal = await waitFor(
      () => {
        const modal = document.getElementById('firstDownloadedModal');
        return isModalShown(modal) ? modal : null;
      },
      { timeoutMs: 20_000, intervalMs: 200, shouldAbort }
    );
    if (shouldAbort()) return;

    if (!shownModal) {
      const fallbackModal = document.getElementById('eachDownloadedModal');
      if (isModalShown(fallbackModal)) {
        await finish(
          FLOW_STATUS.ERROR,
          'Site hiển thị #eachDownloadedModal thay vì #firstDownloadedModal (tài khoản không còn lượt First Download).'
        );
        return;
      }
      await finish(
        FLOW_STATUS.ERROR,
        'Không thấy hiển thị #firstDownloadedModal sau khi bấm tải xuống.'
      );
      return;
    }

    const couponForm = shownModal.querySelector('form#coupon_form');
    const couponLink = couponForm ? couponForm.querySelector('a') : null;
    if (!couponForm) {
      await finish(
        FLOW_STATUS.ERROR,
        'Không tìm thấy form#coupon_form trong #firstDownloadedModal.'
      );
      return;
    }

    // Persist checkout stage before submitting POST -> 302 redirect to campaign page with f_dl_coupon=...
    await updateFlow({
      stage: 'checkout',
      status: FLOW_STATUS.RUNNING,
      config: {
        ...flow.config,
        planCode: FIRST_DOWNLOAD_PLAN_CODE,
      },
      message: 'Bước 2: Đang kích hoạt ưu đãi First Download (-50%) sang trang đăng ký...',
    });
    await sleep(200, shouldAbort);
    if (shouldAbort()) return;

    if (couponLink) {
      clickSafe(couponLink);
    } else {
      couponForm.submit();
    }

    // Safety fallback if inline onclick did not trigger form submission
    await sleep(1200, shouldAbort);
    if (!shouldAbort() && isOnAllowedDetailPage(siteCfg) && document.getElementById('coupon_form')) {
      couponForm.submit();
    }
  }

  async function run(ctx) {
    const { flow } = ctx;
    const path = location.pathname;
    const siteCfg = getSiteConfig();

    // Stage 2 (checkout): delegate to standard registerAdapter
    if (
      flow.stage === 'checkout' ||
      ((path.startsWith('/main/premium/') || path.startsWith('/premium/')) &&
        location.search.includes('f_dl_coupon='))
    ) {
      await root.AcQaHelper.registerAdapter.run(ctx);
      return;
    }

    // Stage 1: enforce navigation to the single allowed ACworks material
    if (!isOnAllowedDetailPage(siteCfg)) {
      const session = detectSessionStatus();
      if (!session.loggedIn) {
        await ctx.finish(
          FLOW_STATUS.ERROR,
          'Bạn chưa đăng nhập. Vui lòng tự đăng nhập tài khoản trước rồi bấm chạy lại.'
        );
        return;
      }
      if (session.role === 'premium' || session.role === 'paused') {
        await ctx.finish(
          FLOW_STATUS.ERROR,
          `Tài khoản hiện đang là ${session.label}. Hãy hủy gói trước nếu muốn đăng ký gói mới.`
        );
        return;
      }

      await ctx.updateStep(
        `Đang chuyển hướng tới tác phẩm ACworks (${siteCfg.firstDownload.detailPath})...`
      );
      window.location.href = siteCfg.firstDownload.detailPath;
      return;
    }

    await handleDetailPage(ctx, siteCfg);
  }

  root.AcQaHelper.firstDownloadAdapter = { run };
})();
