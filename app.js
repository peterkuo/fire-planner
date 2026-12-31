'use strict';

(() => {
  const el = id => document.getElementById(id);
  const langKey = 'fire-planner.language';
  const stateKey = 'fire-planner.state';
  const SCHEMA_VERSION = 1;

  const language = el('language');
  const dialog = document.querySelector('dialog');
  const toastEl = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');
  let toastTimer = null;
  let undoSnapshot = null;

  // Global error fallback so users never face a blank screen.
  function showErrorBar() {
    const bar = el('errorBar');
    if (bar) bar.hidden = false;
  }
  window.addEventListener('error', showErrorBar);
  window.addEventListener('unhandledrejection', showErrorBar);
  el('errorReload').onclick = () => {
    try { localStorage.removeItem(stateKey); } catch {}
    el('errorBar').hidden = true;
    activePreset = 'balanced';
    state = FireEngine.defaultState(currentLang());
    saveState();
    syncInputsFromState();
    render();
  };

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(langKey)); } catch {}

  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function t(key, vars) {
    const code = currentLang();
    let str = messages[code]?.[key] ?? messages.en[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll('{' + k + '}', String(v));
      }
    }
    return str;
  }

  // Safely render **bold** emphasis segments without raw innerHTML injection.
  function setRichText(node, text) {
    if (!node) return;
    node.replaceChildren();
    const parts = String(text).split(/\*\*(.+?)\*\*/g);
    for (let i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      if (i % 2 === 1) {
        const b = document.createElement('strong');
        b.textContent = parts[i];
        node.append(b);
      } else {
        node.append(document.createTextNode(parts[i]));
      }
    }
  }

  function hideToast() {
    toastEl.hidden = true;
    try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
  }

  function showToast(msg, { undo = false, duration = 2200 } = {}) {
    if (toastTimer) clearTimeout(toastTimer);
    toastText.textContent = msg;
    toastUndo.hidden = !undo;
    toastEl.hidden = false;
    try { if (!toastEl.matches(':popover-open')) toastEl.showPopover(); } catch {}
    toastTimer = setTimeout(() => {
      hideToast();
      undoSnapshot = null;
    }, undo ? 5000 : duration);
  }

  toastUndo.onclick = () => {
    if (!undoSnapshot) return;
    state = FireEngine.sanitize(undoSnapshot);
    undoSnapshot = null;
    hideToast();
    activePreset = null;
    saveState();
    syncInputsFromState();
    render();
  };

  function loadInitialState() {
    const base = FireEngine.defaultState(currentLang());
    // 1. Check URL #fragment scenario first (one-time scenario load).
    const fromHash = FireEngine.decodeHash(location.hash, base);
    if (fromHash) {
      return { state: fromHash, source: 'hash' };
    }
    // 2. Check saved browser state with schemaVersion guard.
    try {
      const raw = localStorage.getItem(stateKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.schemaVersion === SCHEMA_VERSION && parsed.data && typeof parsed.data === 'object') {
          return { state: FireEngine.sanitize(parsed.data, base), source: 'storage' };
        }
        return { state: base, source: 'corrupt' };
      }
    } catch {
      return { state: base, source: 'corrupt' };
    }
    return { state: base, source: 'default' };
  }

  const init = loadInitialState();
  let state = init.state;
  let activePreset = init.source === 'default' ? 'balanced' : null;
  let lastResult = null;
  let rafId = null;

  function saveState() {
    try {
      localStorage.setItem(stateKey, JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        data: state
      }));
    } catch {}
  }

  function updateRangeBounds() {
    const meta = FireEngine.CURRENCIES[state.currency] || FireEngine.CURRENCIES.USD;
    const assetsR = el('currentAssetsRange');
    const saveR = el('monthlySavingsRange');
    const expR = el('annualExpenseRange');

    assetsR.max = String(Math.max(meta.maxAssets, state.currentAssets));
    assetsR.step = String(meta.stepAssets);
    saveR.max = String(Math.max(meta.maxSavings, state.monthlySavings));
    saveR.step = String(meta.stepSavings);
    expR.max = String(Math.max(meta.maxExpense, state.annualExpense));
    expR.step = String(meta.stepExpense);
  }

  function syncInputsFromState() {
    updateRangeBounds();
    el('currency').value = state.currency;
    el('currentAge').value = String(state.currentAge);
    el('retireAge').value = String(state.retireAge);
    el('lifeExpectancy').value = String(state.lifeExpectancy);
    el('currentAssets').value = String(Math.round(state.currentAssets));
    el('currentAssetsRange').value = String(Math.round(state.currentAssets));
    el('monthlySavings').value = String(Math.round(state.monthlySavings));
    el('monthlySavingsRange').value = String(Math.round(state.monthlySavings));
    el('annualExpense').value = String(Math.round(state.annualExpense));
    el('annualExpenseRange').value = String(Math.round(state.annualExpense));
    el('swr').value = String(state.swr);
    el('expectedReturn').value = String(state.expectedReturn);
    el('inflation').value = String(state.inflation);
    el('volatility').value = String(state.volatility);

    el('swrOut').textContent = state.swr.toFixed(1) + '%';
    el('returnOut').textContent = state.expectedReturn.toFixed(state.expectedReturn % 1 === 0 ? 1 : 2) + '%';
    el('inflationOut').textContent = state.inflation.toFixed(1) + '%';
    el('volatilityOut').textContent = Math.round(state.volatility) + '%';

    el('shockNone').classList.toggle('active', state.sequenceShock === 'none');
    el('shockCrash').classList.toggle('active', state.sequenceShock === 'early-crash');
    el('modeReal').classList.toggle('active', state.displayMode === 'real');
    el('modeNominal').classList.toggle('active', state.displayMode === 'nominal');

    for (const chip of document.querySelectorAll('.chip[data-preset]')) {
      chip.classList.toggle('active', chip.dataset.preset === activePreset);
    }
  }

  const chart = FireChart.createChart(el('fanCanvas'), el('chartTooltip'));

  function formatAge(age, lang) {
    if (age === null || age === undefined || !Number.isFinite(age)) {
      return t('tierNotReached', { age: state.lifeExpectancy });
    }
    const rounded = Math.round(age * 10) / 10;
    const disp = rounded % 1 === 0 ? String(rounded) : rounded.toFixed(1);
    return t('tierAgeFormat', { age: disp });
  }

  function renderTable(res, lang) {
    const body = el('tableBody');
    body.replaceChildren();
    const cur = state.currency;
    const fmt = v => FireEngine.formatCompact(v, cur, lang);

    for (let i = 0; i < res.ages.length; i++) {
      const age = res.ages[i];
      const show = i === 0 || i === res.retireIdx || i === res.ages.length - 1 || age % 5 === 0;
      if (!show) continue;
      const tr = document.createElement('tr');
      const cells = [
        String(age),
        i >= res.retireIdx ? t('phaseDrawdown') : t('phaseAccum'),
        fmt(res.p10[i]),
        fmt(res.p50[i]),
        fmt(res.p90[i]),
        fmt(res.regularTargetSeries[i])
      ];
      for (const txt of cells) {
        const td = document.createElement('td');
        td.textContent = txt;
        tr.append(td);
      }
      body.append(tr);
    }
  }

  function renderTiers(res, lang) {
    const grid = el('tierGrid');
    grid.replaceChildren();
    const cur = state.currency;
    const fmt = v => FireEngine.formatCompact(v, cur, lang);
    const defs = [
      ['lean', t('tierLeanName'), t('tierLeanDesc')],
      ['regular', t('tierRegularName'), t('tierRegularDesc')],
      ['fat', t('tierFatName'), t('tierFatDesc')],
      ['coast', t('tierCoastName'), t('tierCoastDesc', { age: state.retireAge })]
    ];

    for (const [key, title, desc] of defs) {
      const d = res.tiers[key];
      const card = document.createElement('article');
      card.className = 'tier-card ' + key;

      const name = document.createElement('div');
      name.className = 'tier-name';
      name.textContent = title;

      const sub = document.createElement('div');
      sub.className = 'tier-desc';
      sub.textContent = desc;

      const target = document.createElement('div');
      target.className = 'tier-target';
      target.textContent = fmt(d.target);

      const ageEl = document.createElement('div');
      ageEl.className = 'tier-age' + (d.achieved ? ' done' : '');
      if (d.achieved) {
        ageEl.textContent = t('tierAchieved');
      } else {
        ageEl.textContent = formatAge(d.medianHitAge ?? d.detAge, lang);
      }

      const track = document.createElement('div');
      track.className = 'progress-track';
      const fill = document.createElement('div');
      fill.className = 'progress-fill';
      fill.style.width = `${Math.max(2, Math.min(100, d.progress)).toFixed(1)}%`;
      track.append(fill);

      const meta = document.createElement('div');
      meta.className = 'tier-meta';
      const left = document.createElement('span');
      left.textContent = t('tierProgress', { pct: Math.round(d.progress) });
      const right = document.createElement('span');
      right.textContent = t('tierHitRate', { rate: Math.round(d.hitRate) });
      meta.append(left, right);

      card.append(name, sub, target, ageEl, track, meta);
      grid.append(card);
    }
  }

  function render() {
    const lang = currentLang();
    const res = FireEngine.simulate(state);
    lastResult = res;
    const cur = state.currency;
    const fmt = v => FireEngine.formatCompact(v, cur, lang);

    // Input compact hints
    el('currentAssetsHint').textContent = fmt(state.currentAssets);
    const perMonth = lang === 'zh-TW' || lang === 'zh-CN' ? '/月' : '/mo';
    el('monthlySavingsHint').textContent = fmt(state.monthlySavings) + perMonth;
    el('annualExpenseHint').textContent = fmt(state.annualExpense / 12) + perMonth;
    el('realReturnVal').textContent = res.realReturnPct.toFixed(1) + '%';
    const retStr = state.expectedReturn.toFixed(state.expectedReturn % 1 === 0 ? 1 : 2);
    el('assumptionsSummaryText').textContent = t('assumptionsSummary', {
      ret: retStr,
      inf: state.inflation.toFixed(1),
      swr: state.swr.toFixed(1),
      real: res.realReturnPct.toFixed(1)
    });

    // KPIs
    const surv = res.survivalRate;
    const statusCls = surv >= 90 ? 'good' : surv >= 75 ? 'warn' : 'risk';
    const survCard = el('kpiSurvivalCard');
    survCard.classList.remove('good', 'warn', 'risk');
    survCard.classList.add(statusCls);
    el('kpiSurvival').textContent = `${surv.toFixed(1)}%`;
    el('kpiSurvivalSub').textContent = surv < 99.5 && res.medianDepletionAge
      ? t('kpiSurvivalWarn', { age: Math.round(res.medianDepletionAge) })
      : t('kpiSurvivalHint', { age: state.lifeExpectancy });

    // Actionable 90% survival guidance when below 90%.
    const adviceEl = el('kpiSurvivalAdvice');
    if (surv < 90) {
      const adj = FireEngine.suggestAdjustment(state, 90);
      let adviceText = '';
      if (adj.delayAge && adj.extraMonthly) {
        adviceText = t('adviceBoth', { age: adj.delayAge, extra: fmt(adj.extraMonthly) });
      } else if (adj.delayAge) {
        adviceText = t('adviceDelayOnly', { age: adj.delayAge });
      } else if (adj.extraMonthly) {
        adviceText = t('adviceSaveOnly', { extra: fmt(adj.extraMonthly) });
      }
      adviceEl.textContent = adviceText;
      adviceEl.hidden = !adviceText;
    } else {
      adviceEl.textContent = '';
      adviceEl.hidden = true;
    }

    // Mobile sticky live preview bar
    const msb = el('mobileStickyBar');
    if (msb) {
      msb.classList.remove('good', 'warn', 'risk');
      msb.classList.add(statusCls);
      el('msbSurvival').textContent = `${surv.toFixed(1)}%`;
      el('msbRetire').textContent = fmt(res.p50AtRetire);
    }

    el('kpiTarget').textContent = fmt(res.tiers.regular.target);
    el('kpiTargetSub').textContent = t('kpiTargetHint', {
      swr: state.swr.toFixed(1),
      monthly: fmt(state.annualExpense / 12)
    });

    el('kpiAtRetire').textContent = fmt(res.p50AtRetire);
    const wrStr = Number.isFinite(res.impliedWithdrawalRate)
      ? res.impliedWithdrawalRate.toFixed(1)
      : '∞';
    el('kpiAtRetireSub').textContent = t('kpiAtRetireHint', { wr: wrStr });

    el('kpiEndLabel').textContent = t('kpiEndMedianLabel', { age: state.lifeExpectancy });
    el('kpiEnd').textContent = fmt(res.p50End);
    el('kpiEndSub').textContent = t('kpiEndBandHint', {
      p10: fmt(res.p10End),
      p90: fmt(res.p90End)
    });

    el('tiersSub').textContent = t('tiersSubtitle', { real: res.realReturnPct.toFixed(1) });

    // Align "Use P50 FIRE age" button with Regular FIRE card's displayed medianHitAge (fallback detAge).
    const fireAgeBtn = el('useFireAgeBtn');
    const sug = res.tiers.regular.medianHitAge ?? res.tiers.regular.detAge;
    fireAgeBtn.disabled = !(Number.isFinite(sug) && Math.ceil(sug) < state.lifeExpectancy);

    chart.draw(res, {
      retireShort: t('retireShort'),
      ageLabel: t('ageLabel'),
      phaseAccum: t('phaseAccum'),
      phaseDrawdown: t('phaseDrawdown'),
      targetShort: t('targetShort'),
      exportTitle: `${t('appName')} · ${t('chartTitle')}`,
      exportSubtitle: `${t('kpiSurvivalLabel')}: ${surv.toFixed(1)}% · ${t('retireShort')} ${state.retireAge} → ${state.lifeExpectancy} · ${t('monthlySavingsLabel')}: ${fmt(state.monthlySavings)}${perMonth}`,
      exportFooter: `${t('privacyBadge')} · ${RELEASE} by TaiOne`
    }, lang);

    renderTiers(res, lang);
    renderTable(res, lang);
  }

  function scheduleRender() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = null;
      render();
    });
  }

  function applyPatch(patch, { syncAll = false, fromPreset = false } = {}) {
    if (!fromPreset) activePreset = null;
    state = FireEngine.sanitize({ ...state, ...patch }, state);
    saveState();
    if (syncAll) syncInputsFromState();
    else {
      el('swrOut').textContent = state.swr.toFixed(1) + '%';
      el('returnOut').textContent = state.expectedReturn.toFixed(state.expectedReturn % 1 === 0 ? 1 : 2) + '%';
      el('inflationOut').textContent = state.inflation.toFixed(1) + '%';
      el('volatilityOut').textContent = Math.round(state.volatility) + '%';
      for (const chip of document.querySelectorAll('.chip[data-preset]')) {
        chip.classList.toggle('active', chip.dataset.preset === activePreset);
      }
    }
    scheduleRender();
  }

  function translate() {
    const code = currentLang();
    const words = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = words.appName;
    language.options[0].textContent = words.auto;
    language.value = choice || 'auto';
    el('language').setAttribute('aria-label', words.language);
    el('help').setAttribute('aria-label', words.help);
    el('close').setAttribute('aria-label', words.close);
    el('shareBtn').setAttribute('aria-label', words.shareAria);
    const moreApps = el('moreAppsLink');
    if (moreApps) moreApps.setAttribute('aria-label', words.otherAppsAria);

    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.dataset.text;
      if (words[k]) node.textContent = words[k];
    }
    setRichText(el('helpHowBody'), words.helpHowBody);
    setRichText(el('helpFireBody'), words.helpFireBody);
    setRichText(el('helpPrivacyBody'), words.helpPrivacyBody);
    setRichText(el('helpShortcutsBody'), words.helpShortcutsBody);
    syncInputsFromState();
    render();
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(langKey, choice);
      else localStorage.removeItem(langKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };

  window.addEventListener('languagechange', () => {
    if (!choice) translate();
  });

  // Bind numeric + range pairs.
  function bindMoneyPair(numId, rangeId, key) {
    const numEl = el(numId);
    const rangeEl = el(rangeId);
    numEl.addEventListener('input', () => {
      const v = Number(numEl.value);
      if (!Number.isFinite(v) || v < 0) return;
      if (v > Number(rangeEl.max)) rangeEl.max = String(v);
      rangeEl.value = String(v);
      applyPatch({ [key]: v });
    });
    rangeEl.addEventListener('input', () => {
      const v = Number(rangeEl.value);
      numEl.value = String(v);
      applyPatch({ [key]: v });
    });
  }
  bindMoneyPair('currentAssets', 'currentAssetsRange', 'currentAssets');
  bindMoneyPair('monthlySavings', 'monthlySavingsRange', 'monthlySavings');
  bindMoneyPair('annualExpense', 'annualExpenseRange', 'annualExpense');

  for (const ageKey of ['currentAge', 'retireAge', 'lifeExpectancy']) {
    const input = el(ageKey);
    input.addEventListener('change', () => {
      applyPatch({ [ageKey]: Number(input.value) }, { syncAll: true });
    });
  }

  for (const rateKey of ['swr', 'expectedReturn', 'inflation', 'volatility']) {
    el(rateKey).addEventListener('input', e => {
      applyPatch({ [rateKey]: Number(e.target.value) });
    });
  }

  el('currency').addEventListener('change', e => {
    const nextCur = e.target.value;
    if (!FireEngine.CURRENCIES[nextCur] || nextCur === state.currency) return;
    undoSnapshot = { ...state };
    if (activePreset && FireEngine.PRESETS[nextCur]?.[activePreset]) {
      applyPatch({ currency: nextCur, ...FireEngine.PRESETS[nextCur][activePreset] }, { syncAll: true, fromPreset: true });
      showToast(t('toastCurrencyPreset', { cur: nextCur }), { undo: true });
    } else {
      // User has custom values: switch currency symbol/bounds without silently overwriting their plan.
      applyPatch({ currency: nextCur }, { syncAll: true });
      showToast(t('toastCurrencyKept', { cur: nextCur }), { undo: true });
    }
  });

  for (const chip of document.querySelectorAll('.chip[data-preset]')) {
    chip.onclick = () => {
      const p = chip.dataset.preset;
      const preset = FireEngine.PRESETS[state.currency]?.[p];
      if (!preset) return;
      activePreset = p;
      applyPatch({ ...preset }, { syncAll: true, fromPreset: true });
    };
  }

  el('shockNone').onclick = () => applyPatch({ sequenceShock: 'none' }, { syncAll: true });
  el('shockCrash').onclick = () => applyPatch({ sequenceShock: 'early-crash' }, { syncAll: true });
  el('modeReal').onclick = () => applyPatch({ displayMode: 'real' }, { syncAll: true });
  el('modeNominal').onclick = () => applyPatch({ displayMode: 'nominal' }, { syncAll: true });

  el('rerollBtn').onclick = () => {
    const nextSeed = Math.floor(Math.random() * 2147483000) + 1;
    applyPatch({ seed: nextSeed });
    showToast(t('toastReroll'), { duration: 1800 });
  };

  el('exportPngBtn').onclick = () => {
    if (chart.exportPNG(`fire-planner-${state.currency}-${state.retireAge}.png`)) {
      showToast(t('toastPng'), { duration: 1800 });
    }
  };

  el('useFireAgeBtn').onclick = () => {
    const sug = lastResult?.tiers?.regular?.medianHitAge ?? lastResult?.tiers?.regular?.detAge;
    if (!Number.isFinite(sug)) return;
    const targetAge = Math.max(state.currentAge, Math.min(state.lifeExpectancy - 1, Math.ceil(sug)));
    applyPatch({ retireAge: targetAge }, { syncAll: true });
  };

  el('msbJumpBtn').onclick = () => {
    const target = el('kpiSurvivalCard') || el('fanCanvas');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  el('copyTableBtn').onclick = async () => {
    if (!lastResult) return;
    const lang = currentLang();
    const cur = state.currency;
    const fmt = v => FireEngine.formatCompact(v, cur, lang);
    const esc = s => /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    const rows = [
      [t('colAge'), t('colPhase'), t('colP10'), t('colP50'), t('colP90'), t('colTarget')]
    ];
    for (let i = 0; i < lastResult.ages.length; i++) {
      const age = lastResult.ages[i];
      const show = i === 0 || i === lastResult.retireIdx || i === lastResult.ages.length - 1 || age % 5 === 0;
      if (!show) continue;
      rows.push([
        String(age),
        i >= lastResult.retireIdx ? t('phaseDrawdown') : t('phaseAccum'),
        fmt(lastResult.p10[i]),
        fmt(lastResult.p50[i]),
        fmt(lastResult.p90[i]),
        fmt(lastResult.regularTargetSeries[i])
      ]);
    }
    const csv = rows.map(r => r.map(esc).join(',')).join('\n');
    try {
      await navigator.clipboard.writeText(csv);
      showToast(t('toastTableCopied'), { duration: 2200 });
    } catch {
      showToast(t('toastTableCopyFail'), { duration: 2600 });
    }
  };

  el('resetBtn').onclick = () => {
    undoSnapshot = { ...state };
    activePreset = 'balanced';
    state = FireEngine.defaultState(currentLang());
    saveState();
    syncInputsFromState();
    render();
    showToast(t('resetDone'), { undo: true });
  };

  el('shareBtn').onclick = async () => {
    const hash = FireEngine.encodeHash(state);
    const shareUrl = location.origin === 'null' || location.protocol === 'file:'
      ? hash
      : location.origin + location.pathname + hash;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t('toastShared'), { duration: 2400 });
    } catch {
      // Fallback: update hash in address bar so user can copy manually.
      try { history.replaceState(null, '', hash); } catch {}
      showToast(t('toastShareFail'), { duration: 2800 });
    }
  };

  el('help').onclick = () => dialog.showModal();
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !dialog.open) {
        e.preventDefault();
        dialog.showModal();
      }
    }
  });

  window.addEventListener('resize', () => {
    if (lastResult) scheduleRender();
  });

  window.addEventListener('hashchange', () => {
    const fromHash = FireEngine.decodeHash(location.hash, state);
    if (!fromHash) return;
    activePreset = null;
    state = fromHash;
    saveState();
    syncInputsFromState();
    render();
    showToast(t('toastLoadedHash'), { duration: 2200 });
  });

  translate();

  if (init.source === 'hash') {
    showToast(t('toastLoadedHash'), { duration: 2200 });
  } else if (init.source === 'corrupt') {
    showToast(t('toastBadStorage'), { duration: 3000 });
  }
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
