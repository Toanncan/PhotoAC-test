(() => {
  'use strict';

  const root = globalThis;
  root.AcQaHelper = root.AcQaHelper || {};

  const { FLOW_TYPES, FLOW_STATUS, getSiteConfig, getProfilePath } = root.AcQaHelper.defaults;
  const {
    isVisible,
    sleep,
    waitFor,
    setSelectValue,
    setCheckedSafe,
    clickSafe,
    dismissCommonModals,
    detectSessionStatus,
  } = root.AcQaHelper.dom;

  async function fillCancelSurvey(shouldAbort) {
    // 1. Satisfaction rating = 3
    const ratingEl =
      document.querySelector('#leave-extend input[name="service_rating"][value="3"]') ||
      document.querySelector('#leave-extend input[name="service_rating"]');
    setCheckedSafe(ratingEl, true);

    // 2. Main reason = 2 (unlocks dynamic followup sub-question)
    const reasonEl =
      document.querySelector('#leave-extend input[name="reason_option"][value="2"]') ||
      document.querySelector('#leave-extend input[name="reason_option"]');
    setCheckedSafe(reasonEl, true);

    await sleep(200, shouldAbort);

    // 3. Fill every visible required question (pick first enabled option so "その他" text note is never required)
    const questions = document.querySelectorAll('#leave-extend .premium-cancel-survey-question[data-required="1"]');
    for (const q of questions) {
      if (q.classList.contains('display_none') || q.classList.contains('d-none')) continue;
      const followup = q.closest('.premium-cancel-reason-followup');
      if (followup && (followup.classList.contains('display_none') || followup.classList.contains('d-none'))) {
        continue;
      }

      const opt = q.querySelector('.premium-cancel-survey-option:not(:disabled)');
      if (opt) {
        setCheckedSafe(opt, true);
      }
    }
  }

  async function handleOneSiteConfirmPage(ctx) {
    const { shouldAbort, updateStep, finish } = ctx;
    dismissCommonModals();
    await sleep(200, shouldAbort);
    if (shouldAbort()) return;

    await updateStep('Đang bấm xác nhận bắt đầu gói Premium 1-Site...');
    const submitBtn = document.querySelector(
      'form[action*="complete_only_site"] button[type="submit"], form[action*="complete_only_site"] button.ac-btn-photo'
    );
    if (!submitBtn) {
      await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút xác nhận trên trang Confirm 1-Site.');
      return;
    }
    clickSafe(submitBtn);
  }

  function findLeaveLink() {
    return (
      document.querySelector('a[href*="/user/premium/b/leave.php"]') ||
      document.querySelector('a[href*="/user/premium/leave"]') ||
      document.querySelector('a[href*="/premium/leave"]') ||
      [...document.querySelectorAll('a[href*="leave"]')].find(
        (el) => /解約|休会/.test(el.textContent || '')
      ) ||
      null
    );
  }

  async function handleProfilePage(ctx) {
    const { flow, shouldAbort, updateStep, updateFlow, finish } = ctx;
    const siteCfg = getSiteConfig();

    await waitFor(
      () => document.querySelector('#user-info-dropdown') || findLeaveLink(),
      {
        timeoutMs: 6000,
        shouldAbort,
      }
    );
    if (shouldAbort()) return;

    const leaveLink = findLeaveLink();

    if (!leaveLink) {
      // Account is currently Free User (無料会員)
      if (flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM) {
        await updateFlow({
          stage: 'register_monthly',
          status: FLOW_STATUS.RUNNING,
          message: 'Tài khoản đang là 無料会員 — bắt đầu Chặng 1: Đăng ký gói 1 tháng Credit Card...',
        });
        window.location.href = siteCfg.campaignPath;
        return;
      }

      await finish(
        FLOW_STATUS.ERROR,
        'Tài khoản hiện đang là 無料会員 (chưa có gói Premium để hủy/tạm nghỉ).'
      );
      return;
    }

    // If already on the requested 1-site plan, warn cleanly instead of looping
    if (flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM) {
      const targetSite = flow.config.targetSite || 'illust';
      const bodyText = document.body.innerText || '';
      const alreadyTarget =
        (targetSite === 'illust' && bodyText.includes('イラストAC限定プラン会員')) ||
        (targetSite === 'photo' && bodyText.includes('写真AC限定プラン会員'));
      if (alreadyTarget) {
        await finish(
          FLOW_STATUS.COMPLETED,
          `Tài khoản hiện đã ở gói ${targetSite === 'photo' ? '写真AC限定' : 'イラストAC限定'} sẵn rồi.`
        );
        return;
      }
    }

    await updateStep(`Đang mở trang quản lý hủy gói (${leaveLink.getAttribute('href') || 'leave'})...`);
    clickSafe(leaveLink);
  }

  async function handleLeaveWizardPage(ctx) {
    const { flow, shouldAbort, updateStep, finish } = ctx;
    const isOneSiteFlow = flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM;
    const isPauseFlow = flow.flowType === FLOW_TYPES.PAUSE_PREMIUM;
    const targetSite = flow.config.targetSite || 'illust';

    // Drive client-side steps sequentially based on whichever step section is currently visible
    for (let tick = 0; tick < 16; tick += 1) {
      if (shouldAbort()) return;

      // 1. Entry Retention Step (Illust: .leave_step_entry | Photo: .leave_step_default)
      const entryStep = document.querySelector('.leave_step_entry, .leave_step_default');
      if (isVisible(entryStep)) {
        await updateStep('Bước 1 (leave): Bấm tiếp tục thủ tục hủy...');
        const proceedBtn =
          entryStep.querySelector('button[onclick*="nextStepMonthlyOffer"]') ||
          entryStep.querySelector('button[onclick*="nextStepSurvey"]') ||
          entryStep.querySelector('button[onclick*="nextStep3_01"]') ||
          entryStep.querySelector('button[onclick*="nextStepDowngrade"]') ||
          entryStep.querySelector('button[onclick*="nextStepIllustCollection"]') ||
          entryStep.querySelector('button[onclick*="nextStepPhotoCollection"]') ||
          [...entryStep.querySelectorAll('button, a')].find(
            (el) => isVisible(el) && el.textContent.includes('解約手続きを進める')
          );

        if (!proceedBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút "解約手続きを進める" ở Bước 1.');
          return;
        }
        clickSafe(proceedBtn);
        await sleep(350, shouldAbort);
        continue;
      }

      // 2. Collection selection steps (if account has > 5 bookmarks)
      const colStep =
        document.querySelector('.leave-collection-illust:not(.display_none):not(.d-none)') ||
        document.querySelector('.leave-collection-photo:not(.display_none):not(.d-none)') ||
        document.querySelector('.leave_step_collection_illust:not(.d-none)') ||
        document.querySelector('.leave_step_collection_photo:not(.d-none)');
      if (isVisible(colStep)) {
        const proceedCol = colStep.querySelector(
          'a[href*="clickAddCollectionLeave"], a[onclick*="clickAddCollectionLeave"], button[onclick*="clickAddCollectionLeave"]'
        );
        if (proceedCol) {
          await updateStep('Đang vượt qua bước chọn bộ sưu tập...');
          clickSafe(proceedCol);
          await sleep(350, shouldAbort);
          continue;
        }
      }

      // 3. Monthly Downgrade Offer (¥1,386 plan) -> proceed to One-Site
      const downgradeStep = document.querySelector('.leave_step_downgrade, .leave_step_downgrade_monthly');
      if (isVisible(downgradeStep)) {
        await updateStep('Đang qua màn ưu đãi ¥1,386 để tới tùy chọn Premium 1-Site...');
        const nextBtn =
          downgradeStep.querySelector('button[onclick*="nextStepFromOffer"]') ||
          downgradeStep.querySelector('button[onclick*="nextStep"]');
        if (!nextBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút tiếp tục trên màn giảm giá tháng.');
          return;
        }
        clickSafe(nextBtn);
        await sleep(350, shouldAbort);
        continue;
      }

      // 4. One-Site Premium Offer (Illust: .leave_step_onesite | Photo: .leave_step_premium_one_site)
      const onesiteStep = document.querySelector('.leave_step_onesite, .leave_step_premium_one_site');
      if (isVisible(onesiteStep)) {
        if (isOneSiteFlow) {
          await updateStep(
            `Đang chọn gói ${targetSite === 'photo' ? '写真AC限定 (Photo-AC)' : 'イラストAC限定 (Illust-AC)'} 1-Site...`
          );
          const targetForm = [...onesiteStep.querySelectorAll('form')].find((f) => {
            const inp = f.querySelector('input[name="using_service"]');
            return inp && inp.value === targetSite;
          });
          const submitBtn = targetForm && targetForm.querySelector('button[type="submit"], button.ac-btn-photo');
          if (!submitBtn) {
            await finish(
              FLOW_STATUS.ERROR,
              `Không tìm thấy nút đăng ký 1-Site cho using_service="${targetSite}".`
            );
            return;
          }
          clickSafe(submitBtn);
          // Form POSTs to confirm page -> wait for navigation
          return;
        }

        // Cancel / Pause flow -> skip 1-Site offer
        await updateStep('Bỏ qua ưu đãi 1-Site, chuyển sang bước khảo sát hủy...');
        const skipBtn =
          onesiteStep.querySelector('button[onclick*="nextStepFromOffer"]') ||
          onesiteStep.querySelector('button[onclick*="nextStep"]');
        if (!skipBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút bỏ qua trên màn ưu đãi 1-Site.');
          return;
        }
        clickSafe(skipBtn);
        await sleep(350, shouldAbort);
        continue;
      }

      // 5. Survey Step (.leave_step_survey / #leave-extend)
      const surveyStep = document.querySelector('#leave-extend, .leave_step_survey');
      if (isVisible(surveyStep)) {
        if (isOneSiteFlow) {
          await finish(
            FLOW_STATUS.ERROR,
            'Tài khoản này không hiển thị ưu đãi Premium 1-Site (chỉ áp dụng cho gói 1 tháng Credit Card).'
          );
          return;
        }

        await updateStep('Bước 2 (leave): Đang tự điền khảo sát lý do hủy...');
        await fillCancelSurvey(shouldAbort);
        if (shouldAbort()) return;

        const nextBtn =
          surveyStep.querySelector('button[onclick*="nextStepFromSurvey"]') ||
          surveyStep.querySelector('button[onclick*="nextStep4"]');
        if (!nextBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút "解約内容を確認する" ở Bước 2.');
          return;
        }
        clickSafe(nextBtn);
        await sleep(400, shouldAbort);

        // Verify survey actually passed validation
        if (isVisible(surveyStep)) {
          const err = surveyStep.querySelector(
            '.premium-cancel-survey-error:not(.display_none):not(.d-none), .show-error:not(.d-none)'
          );
          await finish(
            FLOW_STATUS.ERROR,
            `Khảo sát chưa qua validation${err ? `: ${err.textContent.trim()}` : ''}. Vui lòng kiểm tra trên trang.`
          );
          return;
        }
        continue;
      }

      // 6. Yearly Special Discount Offer (#downgrade-one-year-sale)
      const yearlySale = document.getElementById('downgrade-one-year-sale');
      if (isVisible(yearlySale)) {
        await updateStep('Bỏ qua ưu đãi giảm giá năm, chuyển sang bước tiếp theo...');
        const nextBtn = yearlySale.querySelector('button[onclick*="nextStepFromDowngradeOneYear"]');
        if (!nextBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút tiếp tục trên #downgrade-one-year-sale.');
          return;
        }
        clickSafe(nextBtn);
        await sleep(350, shouldAbort);
        continue;
      }

      // 7. Pause Form Step MUST be checked BEFORE Pause Guide (Photo-AC keeps .leave_step_pause_info visible behind .leave_step_pause!)
      const pauseFormStep = document.querySelector('.leave_step_pause_form, .leave_step_pause');
      if (isVisible(pauseFormStep)) {
        if (!isPauseFlow) {
          const skipPauseBtn = pauseFormStep.querySelector('button[onclick*="nextStep4"]');
          if (skipPauseBtn) {
            await updateStep('Bỏ qua form tạm nghỉ, chuyển sang xác nhận hủy...');
            clickSafe(skipPauseBtn);
            await sleep(350, shouldAbort);
            continue;
          }
        }
        const months = String(flow.config.pauseMonths || 1);
        await updateStep(`Đang chọn thời hạn tạm nghỉ ${months} tháng...`);
        const select = pauseFormStep.querySelector('select[name="pause_duration_option"]');
        setSelectValue(select, months);
        await sleep(200, shouldAbort);

        const submitPauseBtn = [...pauseFormStep.querySelectorAll('#form-pause button')].find(
          (b) => b.textContent.includes('休会制度の申請をする')
        );
        if (!submitPauseBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút "休会制度の申請をする".');
          return;
        }
        await updateStep('Đang gửi đơn tạm nghỉ (vui lòng bấm OK trên hộp thoại xác nhận của trình duyệt)...');
        clickSafe(submitPauseBtn);
        return;
      }

      // 8. Pause Guide Step (Illust: .leave_step_pause_guide | Photo: .leave_step_pause_info)
      const pauseGuide = document.querySelector('.leave_step_pause_guide, .leave_step_pause_info');
      if (isVisible(pauseGuide)) {
        if (isPauseFlow) {
          await updateStep('Bước 3 (leave): Mở form đăng ký tạm nghỉ (休会)...');
          const pauseBtn =
            pauseGuide.querySelector('button[onclick*="nextStepPauseForm"]') ||
            pauseGuide.querySelector('button[onclick*="nextStepPause"]');
          if (!pauseBtn) {
            await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút "休会制度を利用する".');
            return;
          }
          clickSafe(pauseBtn);
          await sleep(350, shouldAbort);
          continue;
        }

        await updateStep('Bước 3 (leave): Bỏ qua Tạm nghỉ, chuyển sang Xác nhận hủy...');
        const confirmBtn =
          pauseGuide.querySelector('button[onclick*="nextStepConfirm"]') ||
          pauseGuide.querySelector('button[onclick*="showConfirmStepFromPause"]');
        if (!confirmBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút chuyển sang bước xác nhận hủy.');
          return;
        }
        clickSafe(confirmBtn);
        await sleep(350, shouldAbort);
        continue;
      }

      // 9. Final Confirm Step (.leave_step_confirm)
      const confirmStep = document.querySelector('.leave_step_confirm');
      if (isVisible(confirmStep)) {
        await updateStep('Bước 4 (leave): Đang bấm xác nhận hủy gói (解約する)...');
        const finalBtn = confirmStep.querySelector(
          'a[onclick*="submitCancelForm"], button[onclick*="submitCancelForm"]'
        );
        if (!finalBtn) {
          await finish(FLOW_STATUS.ERROR, 'Không tìm thấy nút "解約する" ở Bước 4.');
          return;
        }
        clickSafe(finalBtn);
        return;
      }

      await sleep(300, shouldAbort);
    }

    await finish(FLOW_STATUS.ERROR, 'Không nhận diện được bước tiếp theo trên trang leave.php.');
  }

  async function run(ctx) {
    const { flow } = ctx;
    const path = location.pathname;
    const siteCfg = getSiteConfig();

    if (path.includes('complete_only_site')) {
      await ctx.completeAndRedirectToProfile('Đã đăng ký Premium 1-Site thành công.');
      return;
    }

    if (path.includes('leave_complete') || path.includes('/leave/complete')) {
      await ctx.completeAndRedirectToProfile('Đã hủy Premium hoàn toàn (về 無料会員).');
      return;
    }

    if (path.includes('pause_complete') || path.includes('/pause/complete')) {
      await ctx.completeAndRedirectToProfile('Đã đăng ký tạm nghỉ (休会) thành công.');
      return;
    }

    // 1-Site Confirm Page (with complete_only_site form)
    if (
      (path.includes('/main/premium/confirm.php') || path.startsWith('/premium/confirm')) &&
      document.querySelector('form[action*="complete_only_site"]')
    ) {
      await handleOneSiteConfirmPage(ctx);
      return;
    }

    // 2-stage One-Site Premium combo currently executing Stage 1 (Register Monthly Credit Card)
    if (flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM && flow.stage === 'register_monthly') {
      await root.AcQaHelper.registerAdapter.run(ctx);
      return;
    }

    if (
      path.includes('/user/premium/b/leave.php') ||
      path.includes('/user/premium/leave') ||
      path.includes('/premium/leave')
    ) {
      await handleLeaveWizardPage(ctx);
      return;
    }

    if (path.includes('/user/profile.php') || path.includes('/user/profile/edit')) {
      await handleProfilePage(ctx);
      return;
    }

    // Starting from another page on Staging -> inspect session first
    const session = detectSessionStatus();
    if (!session.loggedIn) {
      await ctx.finish(
        FLOW_STATUS.ERROR,
        'Bạn chưa đăng nhập. Vui lòng tự đăng nhập tài khoản trước rồi bấm chạy lại.'
      );
      return;
    }

    if (session.role === 'free') {
      if (flow.flowType === FLOW_TYPES.ONE_SITE_PREMIUM) {
        await ctx.updateFlow({
          stage: 'register_monthly',
          status: FLOW_STATUS.RUNNING,
          message: 'Tài khoản đang là 無料会員 — bắt đầu Chặng 1: Đăng ký gói 1 tháng Credit Card...',
        });
        window.location.href = siteCfg.campaignPath;
        return;
      }

      await ctx.finish(
        FLOW_STATUS.ERROR,
        'Tài khoản hiện đang là 無料会員 (chưa có gói Premium để hủy/tạm nghỉ).'
      );
      return;
    }

    const profilePath = getProfilePath();
    await ctx.updateStep(`Đang mở trang Hồ sơ (${profilePath}) để lấy link quản lý gói...`);
    window.location.href = profilePath;
  }

  root.AcQaHelper.leaveAdapter = { run };
})();
