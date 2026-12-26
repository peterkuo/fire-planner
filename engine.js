'use strict';

// Pure, deterministic-seeded Monte Carlo FIRE simulation engine.
// Zero network access, zero DOM dependencies — safe to run in browser or Node tests.
const FireEngine = (() => {
  const CURRENCIES = {
    TWD: { symbol: 'NT$', decimals: 0, wan: true, maxAssets: 100000000, maxSavings: 500000, maxExpense: 6000000, stepAssets: 100000, stepSavings: 5000, stepExpense: 30000 },
    USD: { symbol: '$', decimals: 0, wan: false, maxAssets: 5000000, maxSavings: 25000, maxExpense: 300000, stepAssets: 10000, stepSavings: 250, stepExpense: 2000 },
    EUR: { symbol: '€', decimals: 0, wan: false, maxAssets: 5000000, maxSavings: 25000, maxExpense: 300000, stepAssets: 10000, stepSavings: 250, stepExpense: 2000 },
    JPY: { symbol: '¥', decimals: 0, wan: true, maxAssets: 500000000, maxSavings: 2000000, maxExpense: 30000000, stepAssets: 500000, stepSavings: 20000, stepExpense: 100000 }
  };

  const PRESETS = {
    TWD: {
      starter:  { currentAge: 28, retireAge: 55, lifeExpectancy: 90, currentAssets: 800000,  monthlySavings: 30000, expectedReturn: 7.5, volatility: 15, inflation: 2.5, annualExpense: 480000, swr: 4.0 },
      balanced: { currentAge: 35, retireAge: 57, lifeExpectancy: 90, currentAssets: 3500000, monthlySavings: 50000, expectedReturn: 7.0, volatility: 15, inflation: 2.5, annualExpense: 720000, swr: 4.0 },
      sprint:   { currentAge: 32, retireAge: 47, lifeExpectancy: 90, currentAssets: 5500000, monthlySavings: 100000, expectedReturn: 7.0, volatility: 15, inflation: 2.5, annualExpense: 960000, swr: 4.0 }
    },
    USD: {
      starter:  { currentAge: 28, retireAge: 55, lifeExpectancy: 90, currentAssets: 50000,  monthlySavings: 1800, expectedReturn: 7.5, volatility: 15, inflation: 2.5, annualExpense: 36000, swr: 4.0 },
      balanced: { currentAge: 35, retireAge: 57, lifeExpectancy: 90, currentAssets: 200000, monthlySavings: 2800, expectedReturn: 7.0, volatility: 15, inflation: 2.5, annualExpense: 48000, swr: 4.0 },
      sprint:   { currentAge: 32, retireAge: 47, lifeExpectancy: 90, currentAssets: 350000, monthlySavings: 6000, expectedReturn: 7.0, volatility: 15, inflation: 2.5, annualExpense: 72000, swr: 4.0 }
    },
    EUR: {
      starter:  { currentAge: 28, retireAge: 55, lifeExpectancy: 90, currentAssets: 45000,  monthlySavings: 1500, expectedReturn: 7.0, volatility: 15, inflation: 2.2, annualExpense: 30000, swr: 4.0 },
      balanced: { currentAge: 35, retireAge: 56, lifeExpectancy: 90, currentAssets: 140000, monthlySavings: 2200, expectedReturn: 6.8, volatility: 15, inflation: 2.2, annualExpense: 42000, swr: 4.0 },
      sprint:   { currentAge: 32, retireAge: 46, lifeExpectancy: 90, currentAssets: 280000, monthlySavings: 5200, expectedReturn: 6.8, volatility: 15, inflation: 2.2, annualExpense: 60000, swr: 4.0 }
    },
    JPY: {
      starter:  { currentAge: 28, retireAge: 55, lifeExpectancy: 90, currentAssets: 5000000,  monthlySavings: 150000, expectedReturn: 6.5, volatility: 15, inflation: 2.0, annualExpense: 3000000, swr: 4.0 },
      balanced: { currentAge: 35, retireAge: 56, lifeExpectancy: 90, currentAssets: 18000000, monthlySavings: 250000, expectedReturn: 6.5, volatility: 15, inflation: 2.0, annualExpense: 4200000, swr: 4.0 },
      sprint:   { currentAge: 32, retireAge: 46, lifeExpectancy: 90, currentAssets: 35000000, monthlySavings: 550000, expectedReturn: 6.5, volatility: 15, inflation: 2.0, annualExpense: 5400000, swr: 4.0 }
    }
  };

  const DEFAULT_SEED = 20261225;
  const DEFAULT_TRIALS = 1000;

  function clamp(num, min, max, fallback) {
    const n = Number(num);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function defaultState(lang = 'en') {
    const currency = lang === 'zh-TW' ? 'TWD' : lang === 'ja' ? 'JPY' : 'USD';
    return {
      currency,
      ...PRESETS[currency].balanced,
      sequenceShock: 'none', // 'none' | 'early-crash'
      displayMode: 'real',   // 'real' | 'nominal'
      seed: DEFAULT_SEED,
      trials: DEFAULT_TRIALS
    };
  }

  function sanitize(raw, fallback = defaultState('en')) {
    const currency = CURRENCIES[raw?.currency] ? raw.currency : fallback.currency;
    const currentAge = Math.round(clamp(raw?.currentAge, 18, 80, fallback.currentAge));
    const lifeExpectancy = Math.round(clamp(raw?.lifeExpectancy, Math.max(currentAge + 5, 50), 105, Math.max(currentAge + 10, fallback.lifeExpectancy)));
    const retireAge = Math.round(clamp(raw?.retireAge, currentAge, lifeExpectancy - 1, Math.min(lifeExpectancy - 1, Math.max(currentAge, fallback.retireAge))));
    const currentAssets = clamp(raw?.currentAssets, 0, 1e10, fallback.currentAssets);
    const monthlySavings = clamp(raw?.monthlySavings, 0, 1e8, fallback.monthlySavings);
    const expectedReturn = clamp(raw?.expectedReturn, 0, 18, fallback.expectedReturn);
    const volatility = clamp(raw?.volatility, 0, 40, fallback.volatility);
    const inflation = clamp(raw?.inflation, 0, 12, fallback.inflation);
    const annualExpense = clamp(raw?.annualExpense, 1, 1e9, fallback.annualExpense);
    const swr = clamp(raw?.swr, 2, 8, fallback.swr);
    const sequenceShock = raw?.sequenceShock === 'early-crash' ? 'early-crash' : 'none';
    const displayMode = raw?.displayMode === 'nominal' ? 'nominal' : 'real';
    const seed = Math.floor(clamp(raw?.seed, 1, 2147483646, fallback.seed));
    const trials = Math.round(clamp(raw?.trials, 200, 3000, fallback.trials));
    return {
      currency, currentAge, retireAge, lifeExpectancy,
      currentAssets, monthlySavings, expectedReturn, volatility,
      inflation, annualExpense, swr, sequenceShock, displayMode, seed, trials
    };
  }

  // Mulberry32 fast deterministic PRNG.
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gaussianPair(rng) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    const r = Math.sqrt(-2.0 * Math.log(u));
    return [r * Math.cos(2.0 * Math.PI * v), r * Math.sin(2.0 * Math.PI * v)];
  }

  function percentile(sorted, p) {
    const n = sorted.length;
    if (n === 0) return 0;
    if (n === 1) return sorted[0];
    const idx = p * (n - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    const w = idx - lo;
    return sorted[lo] * (1 - w) + sorted[hi] * w;
  }

  // Deterministic expected growth helper (used for Coast FIRE and milestone projections).
  function deterministicAgeToTarget(assets, annualSavings, realRate, target, currentAge, maxAge) {
    if (assets >= target) return currentAge;
    let bal = assets;
    for (let y = 1; y <= maxAge - currentAge; y++) {
      const prev = bal;
      bal = bal * (1 + realRate) + annualSavings * (1 + realRate * 0.5);
      if (bal >= target) {
        const frac = bal > prev ? (target - prev) / (bal - prev) : 0;
        return currentAge + y - 1 + Math.max(0, Math.min(1, frac));
      }
    }
    return null;
  }

  function computeTargets(s) {
    const swrDec = s.swr / 100;
    const regular = s.annualExpense / swrDec;
    const lean = (s.annualExpense * 0.75) / swrDec;
    const fat = (s.annualExpense * 1.5) / swrDec;
    const realRate = (1 + s.expectedReturn / 100) / (1 + s.inflation / 100) - 1;
    const yearsToRetire = Math.max(0, s.retireAge - s.currentAge);
    // Coast FIRE number needed today so compounding alone reaches Regular FIRE by retireAge.
    const coast = realRate > -0.99 && yearsToRetire > 0
      ? regular / Math.pow(1 + realRate, yearsToRetire)
      : regular;
    return { lean, regular, fat, coast, realRate, yearsToRetire };
  }

  function simulate(rawInput) {
    const s = sanitize(rawInput);
    const years = s.lifeExpectancy - s.currentAge;
    const steps = years + 1;
    const trials = s.trials;
    const retireIdx = s.retireAge - s.currentAge;
    const infl = s.inflation / 100;
    const mu = s.expectedReturn / 100;
    const sigma = s.volatility / 100;
    const targets = computeTargets(s);

    // Parameterize lognormal distribution matching entered arithmetic mean mu and std sigma.
    const varRatio = (sigma * sigma) / Math.pow(1 + mu, 2);
    const sigmaLog = varRatio > 0 ? Math.sqrt(Math.log(1 + varRatio)) : 0;
    const muLog = Math.log(1 + mu) - 0.5 * sigmaLog * sigmaLog;

    const annualSave = s.monthlySavings * 12;
    const annualSpend = s.annualExpense;
    const nominalScale = s.displayMode === 'nominal';

    const rng = mulberry32(s.seed);
    let spare = null;
    function nextZ() {
      if (spare !== null) {
        const z = spare;
        spare = null;
        return z;
      }
      const [z1, z2] = gaussianPair(rng);
      spare = z2;
      return z1;
    }

    // Store balances by [year][trial] for fast percentile sorting.
    const matrix = Array.from({ length: steps }, () => new Float64Array(trials));
    const sampleCount = 10;
    const samplePaths = Array.from({ length: sampleCount }, () => new Float64Array(steps));

    let survivedCount = 0;
    const depletionAges = [];
    const hitAge = { lean: [], regular: [], fat: [], coast: [] };
    // Track age when Coast FIRE is reached (comparing balance vs coast target discounted from retireAge).
    const realFactorBase = Math.max(0.01, 1 + targets.realRate);
    const coastCurve = new Float64Array(steps);
    for (let y = 0; y < steps; y++) {
      const rem = Math.max(0, retireIdx - y);
      coastCurve[y] = targets.regular / Math.pow(realFactorBase, rem);
    }

    // Pre-check year 0 hits.
    const hit0 = {
      lean: s.currentAssets >= targets.lean,
      regular: s.currentAssets >= targets.regular,
      fat: s.currentAssets >= targets.fat,
      coast: s.currentAssets >= coastCurve[0]
    };

    for (let k = 0; k < trials; k++) {
      let realBal = s.currentAssets;
      let alive = true;
      let depletedAt = -1;
      let reachedLean = hit0.lean;
      let reachedReg = hit0.regular;
      let reachedFat = hit0.fat;
      let reachedCoast = hit0.coast;
      if (reachedLean) hitAge.lean.push(s.currentAge);
      if (reachedReg) hitAge.regular.push(s.currentAge);
      if (reachedFat) hitAge.fat.push(s.currentAge);
      if (reachedCoast) hitAge.coast.push(s.currentAge);

      matrix[0][k] = realBal;
      if (k < sampleCount) samplePaths[k][0] = realBal;

      for (let y = 1; y < steps; y++) {
        const age = s.currentAge + y;
        const retired = y > retireIdx;
        const inflPow = nominalScale ? Math.pow(1 + infl, y) : 1;

        let nomRet;
        if (s.sequenceShock === 'early-crash' && y === retireIdx + 1) {
          nomRet = -0.25;
        } else if (s.sequenceShock === 'early-crash' && y === retireIdx + 2) {
          nomRet = -0.15;
        } else {
          const z = sigmaLog > 0 ? nextZ() : 0;
          nomRet = Math.exp(muLog + sigmaLog * z) - 1;
        }
        const realFactor = (1 + nomRet) / (1 + infl);

        if (realBal <= 0) {
          realBal = 0;
        } else if (retired) {
          // Withdraw start-of-year spending in today's purchasing power, then compound remaining assets.
          const afterWithdraw = realBal - annualSpend;
          if (afterWithdraw <= 0) {
            realBal = 0;
            if (alive) {
              alive = false;
              depletedAt = age;
            }
          } else {
            realBal = afterWithdraw * realFactor;
          }
        } else {
          // Contribute mid-year equivalent: compound existing balance plus half-year return on annual savings.
          realBal = realBal * realFactor + annualSave * Math.sqrt(Math.max(0.1, realFactor));
        }

        if (!Number.isFinite(realBal) || realBal < 0) realBal = 0;

        // Track milestone hits in real dollars (always before/including lifeExpectancy).
        if (!reachedLean && realBal >= targets.lean) { reachedLean = true; hitAge.lean.push(age); }
        if (!reachedReg && realBal >= targets.regular) { reachedReg = true; hitAge.regular.push(age); }
        if (!reachedFat && realBal >= targets.fat) { reachedFat = true; hitAge.fat.push(age); }
        if (!reachedCoast && realBal >= coastCurve[y]) { reachedCoast = true; hitAge.coast.push(age); }

        const displayBal = realBal * inflPow;
        matrix[y][k] = displayBal;
        if (k < sampleCount) samplePaths[k][y] = displayBal;
      }

      if (alive && realBal > 0) survivedCount++;
      else depletionAges.push(depletedAt > 0 ? depletedAt : s.lifeExpectancy);
    }

    const ages = [];
    const p10 = [], p25 = [], p50 = [], p75 = [], p90 = [];
    const regularTargetSeries = [];
    const leanTargetSeries = [];
    const fatTargetSeries = [];
    for (let y = 0; y < steps; y++) {
      const col = matrix[y];
      col.sort();
      const inflPow = nominalScale ? Math.pow(1 + infl, y) : 1;
      ages.push(s.currentAge + y);
      p10.push(percentile(col, 0.10));
      p25.push(percentile(col, 0.25));
      p50.push(percentile(col, 0.50));
      p75.push(percentile(col, 0.75));
      p90.push(percentile(col, 0.90));
      regularTargetSeries.push(targets.regular * inflPow);
      leanTargetSeries.push(targets.lean * inflPow);
      fatTargetSeries.push(targets.fat * inflPow);
    }

    // Also compute deterministic FIRE ages for pure accumulation (ignoring retirement stop) so users always see
    // "At your current saving pace, Lean / Regular / Fat / Coast happens at age X".
    const detAges = {
      lean: deterministicAgeToTarget(s.currentAssets, annualSave, targets.realRate, targets.lean, s.currentAge, 105),
      regular: deterministicAgeToTarget(s.currentAssets, annualSave, targets.realRate, targets.regular, s.currentAge, 105),
      fat: deterministicAgeToTarget(s.currentAssets, annualSave, targets.realRate, targets.fat, s.currentAge, 105),
      coast: (() => {
        if (s.currentAssets >= targets.coast) return s.currentAge;
        let bal = s.currentAssets;
        for (let y = 1; y <= targets.yearsToRetire; y++) {
          const prev = bal;
          bal = bal * (1 + targets.realRate) + annualSave * (1 + targets.realRate * 0.5);
          const needed = targets.regular / Math.pow(realFactorBase, Math.max(0, targets.yearsToRetire - y));
          if (bal >= needed) {
            const prevNeeded = targets.regular / Math.pow(realFactorBase, Math.max(0, targets.yearsToRetire - (y - 1)));
            const denom = (bal - needed) - (prev - prevNeeded);
            const frac = denom > 0 ? Math.max(0, Math.min(1, (prevNeeded - prev) / denom)) : 0;
            return s.currentAge + y - 1 + frac;
          }
        }
        return null;
      })()
    };

    const stats = key => {
      const arr = hitAge[key].slice().sort((a, b) => a - b);
      return {
        hitRate: (arr.length / trials) * 100,
        medianHitAge: arr.length ? percentile(arr, 0.5) : null,
        p25Age: arr.length ? percentile(arr, 0.25) : null,
        p75Age: arr.length ? percentile(arr, 0.75) : null,
        detAge: detAges[key],
        target: targets[key],
        progress: Math.min(100, targets[key] > 0 ? (s.currentAssets / targets[key]) * 100 : 100),
        achieved: s.currentAssets >= targets[key]
      };
    };

    depletionAges.sort((a, b) => a - b);
    const p50AtRetire = p50[retireIdx] || 0;
    const retireInflPow = nominalScale ? Math.pow(1 + infl, retireIdx) : 1;
    const impliedWithdrawalRate = p50AtRetire > 0
      ? ((annualSpend * retireInflPow) / p50AtRetire) * 100
      : Infinity;

    return {
      input: s,
      ages,
      retireIdx,
      p10, p25, p50, p75, p90,
      samplePaths: samplePaths.map(arr => Array.from(arr)),
      regularTargetSeries,
      leanTargetSeries,
      fatTargetSeries,
      coastCurve: Array.from(coastCurve),
      survivalRate: (survivedCount / trials) * 100,
      medianDepletionAge: depletionAges.length ? percentile(depletionAges, 0.5) : null,
      p50AtRetire,
      p10End: p10[steps - 1],
      p50End: p50[steps - 1],
      p90End: p90[steps - 1],
      impliedWithdrawalRate,
      realReturnPct: targets.realRate * 100,
      tiers: {
        lean: stats('lean'),
        regular: stats('regular'),
        fat: stats('fat'),
        coast: stats('coast')
      }
    };
  }

  function formatCompact(value, currency, lang) {
    const meta = CURRENCIES[currency] || CURRENCIES.USD;
    const sign = value < 0 ? '−' : '';
    const abs = Math.abs(value);
    const isZh = lang === 'zh-TW' || lang === 'zh-CN';
    const isJa = lang === 'ja';
    if (meta.wan && (isZh || isJa)) {
      if (abs >= 1e8) return `${sign}${meta.symbol}${(abs / 1e8).toFixed(abs >= 1e9 ? 1 : 2)}${isJa ? '億' : '億'}`;
      if (abs >= 1e4) {
        const w = abs / 1e4;
        return `${sign}${meta.symbol}${w >= 1000 ? Math.round(w).toLocaleString('en-US') : w >= 100 ? Math.round(w) : w.toFixed(1).replace(/\.0$/, '')}${isJa ? '万' : '萬'}`;
      }
      return `${sign}${meta.symbol}${Math.round(abs).toLocaleString('en-US')}`;
    }
    if (abs >= 1e9) return `${sign}${meta.symbol}${(abs / 1e9).toFixed(2)}B`;
    if (abs >= 1e6) return `${sign}${meta.symbol}${(abs / 1e6).toFixed(abs >= 1e7 ? 1 : 2)}M`;
    if (abs >= 1e3) return `${sign}${meta.symbol}${(abs / 1e3).toFixed(abs >= 1e5 ? 0 : 1).replace(/\.0$/, '')}K`;
    return `${sign}${meta.symbol}${Math.round(abs).toLocaleString('en-US')}`;
  }

  function formatExact(value, currency) {
    const meta = CURRENCIES[currency] || CURRENCIES.USD;
    const sign = value < 0 ? '−' : '';
    return `${sign}${meta.symbol}${Math.round(Math.abs(value)).toLocaleString('en-US')}`;
  }

  function quickSurvivalRate(s, trials = 240) {
    const years = s.lifeExpectancy - s.currentAge;
    const steps = years + 1;
    const retireIdx = s.retireAge - s.currentAge;
    const infl = s.inflation / 100;
    const mu = s.expectedReturn / 100;
    const sigma = s.volatility / 100;
    const varRatio = (sigma * sigma) / Math.pow(1 + mu, 2);
    const sigmaLog = varRatio > 0 ? Math.sqrt(Math.log(1 + varRatio)) : 0;
    const muLog = Math.log(1 + mu) - 0.5 * sigmaLog * sigmaLog;
    const annualSave = s.monthlySavings * 12;
    const annualSpend = s.annualExpense;

    const rng = mulberry32(s.seed);
    let spare = null;
    function nextZ() {
      if (spare !== null) {
        const z = spare;
        spare = null;
        return z;
      }
      const [z1, z2] = gaussianPair(rng);
      spare = z2;
      return z1;
    }

    let survived = 0;
    for (let k = 0; k < trials; k++) {
      let realBal = s.currentAssets;
      let alive = true;
      for (let y = 1; y < steps; y++) {
        const retired = y > retireIdx;
        let nomRet;
        if (s.sequenceShock === 'early-crash' && y === retireIdx + 1) nomRet = -0.25;
        else if (s.sequenceShock === 'early-crash' && y === retireIdx + 2) nomRet = -0.15;
        else {
          const z = sigmaLog > 0 ? nextZ() : 0;
          nomRet = Math.exp(muLog + sigmaLog * z) - 1;
        }
        const realFactor = (1 + nomRet) / (1 + infl);
        if (realBal <= 0) {
          realBal = 0;
        } else if (retired) {
          const afterWithdraw = realBal - annualSpend;
          if (afterWithdraw <= 0) {
            realBal = 0;
            alive = false;
          } else {
            realBal = afterWithdraw * realFactor;
          }
        } else {
          realBal = realBal * realFactor + annualSave * Math.sqrt(Math.max(0.1, realFactor));
        }
        if (!Number.isFinite(realBal) || realBal < 0) realBal = 0;
      }
      if (alive && realBal > 0) survived++;
    }
    return (survived / trials) * 100;
  }

  // Lightweight recommendation when survivalRate < targetRate: estimate delay age or extra monthly savings.
  function suggestAdjustment(rawInput, targetRate = 90) {
    const s = sanitize(rawInput);
    const meta = CURRENCIES[s.currency] || CURRENCIES.USD;
    let delayAge = null;
    const maxTryAge = Math.min(s.lifeExpectancy - 2, s.retireAge + 15);
    for (let age = s.retireAge + 1; age <= maxTryAge; age++) {
      if (quickSurvivalRate({ ...s, retireAge: age }) >= targetRate) {
        delayAge = age;
        break;
      }
    }

    let extraMonthly = null;
    if (s.retireAge > s.currentAge) {
      const step = Math.max(100, meta.stepSavings);
      let lo = 0;
      let hi = Math.max(step * 4, Math.round(s.monthlySavings * 0.5 / step) * step || step * 4);
      const cap = Math.max(meta.maxSavings * 4, s.monthlySavings * 10, step * 200);
      while (hi <= cap && quickSurvivalRate({ ...s, monthlySavings: s.monthlySavings + hi }) < targetRate) {
        lo = hi;
        hi *= 2;
      }
      if (hi <= cap) {
        for (let i = 0; i < 6; i++) {
          const mid = Math.round(((lo + hi) / 2) / step) * step;
          if (mid <= lo || mid >= hi) break;
          if (quickSurvivalRate({ ...s, monthlySavings: s.monthlySavings + mid }) >= targetRate) hi = mid;
          else lo = mid;
        }
        extraMonthly = Math.max(step, Math.ceil(hi / step) * step);
      }
    }

    return { delayAge, extraMonthly };
  }

  function encodeHash(s) {
    const params = new URLSearchParams();
    params.set('cur', s.currency);
    params.set('age', String(s.currentAge));
    params.set('ret', String(s.retireAge));
    params.set('end', String(s.lifeExpectancy));
    params.set('ast', String(Math.round(s.currentAssets)));
    params.set('sav', String(Math.round(s.monthlySavings)));
    params.set('rtn', String(s.expectedReturn));
    params.set('vol', String(s.volatility));
    params.set('inf', String(s.inflation));
    params.set('exp', String(Math.round(s.annualExpense)));
    params.set('swr', String(s.swr));
    if (s.sequenceShock === 'early-crash') params.set('shk', 'crash');
    if (s.displayMode === 'nominal') params.set('mode', 'nom');
    if (s.seed && s.seed !== DEFAULT_SEED) params.set('seed', String(s.seed));
    return '#' + params.toString();
  }

  function decodeHash(hash, fallback) {
    if (!hash || hash.length < 2) return null;
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const hasAny = ['cur', 'age', 'ret', 'ast', 'sav', 'exp', 'swr', 'seed'].some(k => params.has(k));
    if (!hasAny) return null;
    const raw = { ...fallback };
    if (params.has('cur')) raw.currency = params.get('cur');
    if (params.has('age')) raw.currentAge = Number(params.get('age'));
    if (params.has('ret')) raw.retireAge = Number(params.get('ret'));
    if (params.has('end')) raw.lifeExpectancy = Number(params.get('end'));
    if (params.has('ast')) raw.currentAssets = Number(params.get('ast'));
    if (params.has('sav')) raw.monthlySavings = Number(params.get('sav'));
    if (params.has('rtn')) raw.expectedReturn = Number(params.get('rtn'));
    if (params.has('vol')) raw.volatility = Number(params.get('vol'));
    if (params.has('inf')) raw.inflation = Number(params.get('inf'));
    if (params.has('exp')) raw.annualExpense = Number(params.get('exp'));
    if (params.has('swr')) raw.swr = Number(params.get('swr'));
    if (params.has('shk')) raw.sequenceShock = params.get('shk') === 'crash' ? 'early-crash' : 'none';
    if (params.has('mode')) raw.displayMode = params.get('mode') === 'nom' ? 'nominal' : 'real';
    if (params.has('seed')) raw.seed = Number(params.get('seed'));
    return sanitize(raw, fallback);
  }

  return {
    CURRENCIES, PRESETS, DEFAULT_SEED, DEFAULT_TRIALS,
    defaultState, sanitize, computeTargets, simulate, suggestAdjustment,
    formatCompact, formatExact, encodeHash, decodeHash,
    mulberry32, percentile
  };
})();

if (typeof module !== 'undefined') module.exports = FireEngine;
