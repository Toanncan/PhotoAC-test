(() => {
  'use strict';

  const root = globalThis;
  root.AcQaHelper = root.AcQaHelper || {};

  const { FLOW_TYPES, FLOW_STATUS, getSiteConfig, getProfilePath } = root.AcQaHelper.defaults;
  const {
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
  } = root.AcQaHelper.dom;

  async function handleCampaignPage(ctx) {
    const { flow, settings, shouldAbort, updateStep, finish } = ctx;
    const planCode = flow.config.planCode || '0000002';
    const paymentMethod = flow.config.paymentMethod || 'credit';

    // Wait for page overlay to settle and plan cards to exist
    await waitFor(
      () => document.querySelector(`.register-premium-package-item[data-item-code="${planCode}"]`),
      { timeoutMs: 8000, shouldAbort }
    );
    if (shouldAbort()) return;

    dismissCommonModals();
    await sleep(250, shouldAbort);

    // Step 1: Select plan cycle
    await updateStep(`Bước 1: Đang chọn gói (${planCode})...`);
    const planItem = document.querySelector(`.register-premium-package-item[data-item-code="${planCode}"]`);
    if (!planItem) {
      await finish(FLOW_STATUS.ERROR, `Không tìm thấy thẻ gói data-item-code="${planCode}" trên trang.`);
      return;
    }

    const btnOption = planItem.querySelector('.btn-option-package');
    if (btnOption) {
      clickSafe(btnOption);
      await sleep(250, shouldAbort);
    } else if (!planItem.classList.contains('register-active')) {
      clickSafe(planItem);
      await sleep(250, shouldAbort);
    }

    // Verify hidden ItemCode updated
    const itemCodeInputs = document.querySelectorAll('input[name="ItemCode"]');
    itemCodeInputs.forEach((inp) => {
      if (inp.value !== planCode) {
        inp.value = planCode;
      }
    });

    if (paymentMethod === 'credit') {
      await handleCreditCardBranch(ctx);
      return;
    }

    if (paymentMethod === 'paid') {
      if (planCode === '0000001') {
        await finish(
          FLOW_STATUS.ERROR,
          'Gói 1 tháng không hỗ trợ thanh toán Paid. Vui lòng chọn lại Credit Card hoặc gói >= 1 năm.'
        );
        return;
      }
      await handlePaidBranch(ctx);
      return;
    }

    await finish(FLOW_STATUS.ERROR, `Phương thức thanh toán "${paymentMethod}" hiện chưa hỗ trợ.`);
  }

  async function checkBlockedAlertModals(ctx) {
    const { flow, updateFlow, finish } = ctx;
    const alertModal = document.querySelector('#alertModal');
    if (alertModal && (alertModal.classList.contains('in') || alertModal.classList.contains('show') || isVisible(alertModal))) {
      const msg = alertModal.innerText.replace(/\s+/g, ' ').trim();
      if (flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM) {
        await updateFlow({
          stage: 'switch_one_site',
          message: 'Tài khoản đã là Premium — chuyển thẳng sang bước chọn Premium 1-Site...',
        });
        window.location.href = getProfilePath();
        return true;
      }
      await finish(FLOW_STATUS.ERROR, `Site báo chặn đăng ký: ${msg.slice(0, 140)}`);
      return true;
    }

    const designModal = document.querySelector('#alertModalDesignAc');
    if (designModal && (designModal.classList.contains('in') || designModal.classList.contains('show') || isVisible(designModal))) {
      const msg = designModal.innerText.replace(/\s+/g, ' ').trim();
      await finish(FLOW_STATUS.ERROR, `Cảnh báo Design AC: ${msg.slice(0, 140)}`);
      return true;
    }

    return false;
  }

  async function handleCreditCardBranch(ctx) {
    const { settings, shouldAbort, updateStep, updateFlow, finish } = ctx;

    await updateStep('Bước 2: Mở form Thẻ tín dụng...');
    const ccLabel = document.querySelector('label[for="method-credit"]') || document.getElementById('method-credit');
    if (!ccLabel) {
      await finish(FLOW_STATUS.ERROR, 'Không tìm thấy tùy chọn クレジットカード支払い (#method-credit).');
      return;
    }
    clickSafe(ccLabel);
    await sleep(300, shouldAbort);

    // Dismiss global modal again if clicking payment triggered it
    if (dismissCommonModals()) {
      await sleep(250, shouldAbort);
      clickSafe(ccLabel);
    }

    const state = await waitFor(
      () => {
        if (isVisible(document.querySelector('#premium-cc-form'))) return 'form';
        const am = document.querySelector('#alertModal');
        if (am && (am.classList.contains('in') || am.classList.contains('show') || isVisible(am))) return 'alert';
        const dm = document.querySelector('#alertModalDesignAc');
        if (dm && (dm.classList.contains('in') || dm.classList.contains('show') || isVisible(dm))) return 'alert';
        return null;
      },
      { timeoutMs: 6000, shouldAbort }
    );
    if (shouldAbort()) return;

    if (state === 'alert') {
      await checkBlockedAlertModals(ctx);
      return;
    }
    if (state !== 'form') {
      await finish(
        FLOW_STATUS.ERROR,
        'Không mở được form nhập thẻ (#premium-cc-form). Hãy kiểm tra bạn đã đăng nhập đúng tài khoản Free User chưa.'
      );
      return;
    }

    await updateStep('Bước 2: Đang điền thông tin thẻ test GMO Staging...');
    const card = settings.card || {};
    setInputValue(document.getElementById('CardNo'), card.cardNo);
    setSelectValue(document.getElementById('expire_month'), card.expireMonth);
    setSelectValue(document.getElementById('expire_year'), card.expireYear);

    // Ensure readonly #expiredCombined stays synchronized with MM/YYYY for creditcard_exp validator
    const combined = document.getElementById('expiredCombined');
    if (combined) {
      const expected = `${String(card.expireMonth).padStart(2, '0')}/${card.expireYear}`;
      if (combined.value !== expected) {
        setInputValue(combined, expected);
      }
    }

    setInputValue(document.getElementById('SecurityCode'), card.securityCode);
    setCheckedSafe(document.getElementById('AgreeTerms'), true);

    await sleep(200, shouldAbort);
    if (shouldAbort()) return;

    await updateStep('Bước 2: Đang gửi form thẻ (mở xác thực reCAPTCHA)...');
    const submitBtn =
      document.querySelector('#premium-cc-form button[type="submit"]') ||
      document.querySelector('#premium-cc-form button.ac-btn-photo') ||
      document.querySelector('#premium-cc-form button:not([type="button"])');
    if (!submitBtn) {
      await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút submit trong #premium-cc-form.');
      return;
    }
    clickSafe(submitBtn);

    // Wait for either reCAPTCHA modal or validation error
    const outcome = await waitFor(
      () => {
        const recaptchaModal = document.getElementById('modal-recaptcha-limit-card');
        if (
          recaptchaModal &&
          (recaptchaModal.classList.contains('in') ||
            recaptchaModal.classList.contains('show') ||
            isVisible(recaptchaModal))
        ) {
          return 'recaptcha';
        }
        const invalidErr = document.querySelector('#premium-cc-form p.is-invalid, #premium-cc-form label.is-invalid');
        if (invalidErr && isVisible(invalidErr)) {
          return `error:${invalidErr.textContent.trim()}`;
        }
        return null;
      },
      { timeoutMs: 8000, shouldAbort }
    );
    if (shouldAbort()) return;

    if (outcome === 'recaptcha') {
      await updateFlow({
        status: FLOW_STATUS.WAITING_RECAPTCHA,
        message: 'Tạm dừng: Vui lòng tick xác thực reCAPTCHA — Extension sẽ tự chạy tiếp sang trang Confirm.',
      });
      return;
    }

    if (outcome && outcome.startsWith('error:')) {
      await finish(FLOW_STATUS.ERROR, `Lỗi validate thẻ: ${outcome.slice(6)}`);
    }
  }

  async function handlePaidBranch(ctx) {
    const { settings, shouldAbort, updateStep, finish } = ctx;

    await updateStep('Bước 2: Mở form thanh toán Paid...');
    const paidLabel =
      document.querySelector('label[for="premium-select-kouza"]') ||
      document.getElementById('premium-select-kouza');
    if (!paidLabel || !isVisible(paidLabel)) {
      await finish(
        FLOW_STATUS.ERROR,
        'Không tìm thấy tùy chọn Paid (#premium-select-kouza). Lưu ý gói 1 tháng không hỗ trợ Paid.'
      );
      return;
    }
    clickSafe(paidLabel);
    await sleep(300, shouldAbort);

    if (dismissCommonModals()) {
      await sleep(250, shouldAbort);
      clickSafe(paidLabel);
    }

    const state = await waitFor(
      () => {
        if (isVisible(document.querySelector('#premium-paid-form'))) return 'form';
        const am = document.querySelector('#alertModal');
        if (am && (am.classList.contains('in') || am.classList.contains('show') || isVisible(am))) return 'alert';
        const dm = document.querySelector('#alertModalDesignAc');
        if (dm && (dm.classList.contains('in') || dm.classList.contains('show') || isVisible(dm))) return 'alert';
        return null;
      },
      { timeoutMs: 6000, shouldAbort }
    );
    if (shouldAbort()) return;

    if (state === 'alert') {
      await checkBlockedAlertModals(ctx);
      return;
    }
    if (state !== 'form') {
      await finish(
        FLOW_STATUS.ERROR,
        'Không mở được form Paid (#premium-paid-form). Hãy kiểm tra trạng thái đăng nhập.'
      );
      return;
    }

    await updateStep('Bước 2: Đang điền thông tin công ty test Paid...');
    const p = settings.paid || {};
    const form = document.getElementById('premium-paid-form');

    setInputValue(form.querySelector('input[name="company"]'), p.company);
    setInputValue(form.querySelector('input[name="company_furi"]'), p.companyFuri);
    setInputValue(document.getElementById('name_sei'), p.nameSei);
    setInputValue(document.getElementById('name_mei'), p.nameMei);
    setInputValue(document.getElementById('name_sei_furi'), p.nameSeiFuri);
    setInputValue(document.getElementById('name_mei_furi'), p.nameMeiFuri);

    // Zipcode1 MUST fire keyup so hidden #zipcode2 gets populated (wait for jpostal before setting address fields)
    setInputValue(document.getElementById('zipcode1'), p.zipcode1, { triggerKeyup: true });
    await sleep(300, shouldAbort);
    const zip2 = form.querySelector('input[name="zipcode2"]');
    if (zip2 && !zip2.value && p.zipcode1) {
      zip2.value = p.zipcode1.length > 3 ? p.zipcode1.slice(3) : p.zipcode1;
    }

    setSelectValue(document.getElementById('prefecture'), p.prefecture);
    setInputValue(document.getElementById('city'), p.city);
    setInputValue(document.getElementById('address'), p.address);
    setInputValue(document.getElementById('address2'), p.address2);

    // Representative -> Contact person copy
    const copyCheckbox = document.getElementById('copyname');
    if (copyCheckbox && p.copyName !== false) {
      setCheckedSafe(copyCheckbox, true);
      await sleep(150, shouldAbort);
    }
    // Safety fallback if copyname listener did not populate tantou_* fields
    if (!document.getElementById('tantou_sei')?.value) {
      setInputValue(document.getElementById('tantou_sei'), p.nameSei);
      setInputValue(document.getElementById('tantou_mei'), p.nameMei);
      setInputValue(document.getElementById('tantou_sei_furi'), p.nameSeiFuri);
      setInputValue(document.getElementById('tantou_mei_furi'), p.nameMeiFuri);
    }

    setInputValue(document.getElementById('tellcode1'), p.tellcode1);
    setInputValue(document.getElementById('tellcode2'), p.tellcode2);
    setInputValue(document.getElementById('tellcode3'), p.tellcode3);

    setCheckedSafe(document.getElementById('AgreeNotice'), true);
    setCheckedSafe(document.getElementById('AgreeTermsPaid'), true);

    await sleep(200, shouldAbort);
    if (shouldAbort()) return;

    await updateStep('Bước 2: Đang submit form Paid sang trang Confirm...');
    const submitBtn =
      form.querySelector('button[type="submit"]') ||
      form.querySelector('button.ac-btn-photo') ||
      form.querySelector('button:not([type="button"])');
    if (!submitBtn) {
      await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút submit trong #premium-paid-form.');
      return;
    }
    clickSafe(submitBtn);
  }

  async function handleConfirmPage(ctx) {
    const { shouldAbort, updateStep, finish } = ctx;
    const path = location.pathname;
    const isPaidConfirm =
      path.includes('directdebit_confirm') || path.includes('directdebit/confirm');

    await updateStep('Bước 3: Đang điền khảo sát (アンケート) trên trang Confirm...');
    dismissCommonModals();
    await sleep(250, shouldAbort);
    if (shouldAbort()) return;

    const q1 = document.getElementById('question_index_1');
    const q2 = document.getElementById('question_index_2');
    if (q1) setSelectFirstValidOption(q1);
    if (q2) setSelectFirstValidOption(q2);

    await sleep(200, shouldAbort);
    if (shouldAbort()) return;

    dismissCommonModals();
    await sleep(200, shouldAbort);

    await updateStep('Bước 3: Đang bấm xác nhận đăng ký cuối cùng...');
    const submitBtn = isPaidConfirm
      ? document.querySelector('button[onclick*="sndPaidComp"]') ||
        document.querySelector('#frmPaidComp button[type="submit"], #frmPaidComp button.ac-btn-photo') ||
        document.querySelector('form[action*="directdebit"] button[type="submit"], form[action*="directdebit"] button.ac-btn-photo') ||
        [...document.querySelectorAll('button, a')].find(
          (el) => isVisible(el) && el.textContent.includes('プレミアム会員サービスに参加する')
        )
      : document.querySelector('#credit-card-complete button[type="submit"], #credit-card-complete button.ac-btn-photo') ||
        document.querySelector('form[action*="complete"] button[type="submit"], form[action*="complete"] button.ac-btn-photo') ||
        [...document.querySelectorAll('button')].find(
          (el) => isVisible(el) && el.textContent.includes('プレミアム会員サービスに参加する')
        );

    if (!submitBtn) {
      await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút xác nhận cuối cùng trên trang Confirm.');
      return;
    }

    clickSafe(submitBtn);
  }

  async function handleCompletePage(ctx) {
    const { flow, updateFlow, completeAndRedirectToProfile } = ctx;

    // If this was Stage 1 of the 2-stage One-Site Premium combo, continue seamlessly to Stage 2
    if (flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM && flow.stage === 'register_monthly') {
      await updateFlow({
        stage: 'switch_one_site',
        status: FLOW_STATUS.RUNNING,
        message: 'Hoàn tất Chặng 1 (Gói 1 tháng). Đang chuyển sang Chặng 2: Chọn Premium 1-Site...',
      });
      window.location.href = getProfilePath();
      return;
    }

    await completeAndRedirectToProfile('Đăng ký Premium thành công.');
  }

  async function run(ctx) {
    const path = location.pathname;
    const siteCfg = getSiteConfig();

    if (
      path.includes('/main/premium/complete.php') ||
      path === '/premium/complete' ||
      path.startsWith('/premium/complete/') ||
      path.includes('directdebit_complete') ||
      path.includes('directdebit_reviewed') ||
      path.includes('directdebit/complete') ||
      path.includes('directdebit/reviewed')
    ) {
      await handleCompletePage(ctx);
      return;
    }

    if (path.includes('directdebit_confirm') || path.includes('directdebit/confirm')) {
      await handleConfirmPage(ctx);
      return;
    }

    if (
      path.includes('/main/premium/confirm.php') ||
      path === '/premium/confirm' ||
      path.startsWith('/premium/confirm/')
    ) {
      // Only handle standard All-Sites confirm here (not 1-site confirm!)
      if (!document.querySelector('form[action*="complete_only_site"]')) {
        await handleConfirmPage(ctx);
        return;
      }
    }

    if (
      path.includes('/main/premium/campaign.php') ||
      path === '/premium/campaign' ||
      path === '/premium/campaign/'
    ) {
      await handleCampaignPage(ctx);
      return;
    }

    // Starting from another page on Staging -> check login & role first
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

    await ctx.updateStep(`Đang chuyển hướng sang trang đăng ký Premium (${siteCfg.campaignPath})...`);
    window.location.href = siteCfg.campaignPath;
  }

  root.AcQaHelper.registerAdapter = { run };
})();
