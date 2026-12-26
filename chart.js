'use strict';

// HiDPI Canvas fan chart renderer for Monte Carlo percentiles (P10 / P25 / P50 / P75 / P90).
const FireChart = (() => {
  function niceMax(val) {
    if (!(val > 0)) return 100;
    const exp = Math.pow(10, Math.floor(Math.log10(val)));
    const f = val / exp;
    const nice = f <= 1 ? 1 : f <= 1.2 ? 1.2 : f <= 1.5 ? 1.5 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 3 ? 3 : f <= 4 ? 4 : f <= 5 ? 5 : f <= 6 ? 6 : f <= 8 ? 8 : 10;
    return nice * exp;
  }

  function createChart(canvas, tooltip) {
    let lastResult = null;
    let lastLabels = null;
    let lastLang = 'en';
    let hoverIdx = null;
    let layout = null;

    function renderChart(ctx, width, height, dpr, result, labels, lang, activeIdx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const compact = width < 480;
      const pad = {
        top: 26,
        right: compact ? 14 : 22,
        bottom: 34,
        left: compact ? 72 : 84
      };
      const plotW = Math.max(10, width - pad.left - pad.right);
      const plotH = Math.max(10, height - pad.top - pad.bottom);

      const n = result.ages.length;
      const maxTarget = Math.max(...result.regularTargetSeries);
      const rawMax = Math.max(maxTarget * 1.12, ...result.p90, 1);
      const yMax = niceMax(rawMax);
      const xOf = i => pad.left + (n > 1 ? (i / (n - 1)) * plotW : 0);
      const yOf = v => pad.top + plotH - Math.max(0, Math.min(1, v / yMax)) * plotH;

      // Background subtle retirement phase shading.
      const rx = xOf(result.retireIdx);
      ctx.fillStyle = '#f5f3ec';
      ctx.fillRect(rx, pad.top, pad.left + plotW - rx, plotH);

      // Horizontal grid lines + Y-axis labels.
      const ticks = 4;
      ctx.font = `${compact ? 10.5 : 12}px system-ui, -apple-system, sans-serif`;
      ctx.textBaseline = 'middle';
      for (let t = 0; t <= ticks; t++) {
        const val = (yMax / ticks) * t;
        const y = yOf(val);
        ctx.strokeStyle = t === 0 ? '#cbc8bc' : '#e8e5da';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = '#5a665d';
        ctx.textAlign = 'right';
        ctx.fillText(FireEngine.formatCompact(val, result.input.currency, lang), pad.left - 7, y);
      }

      // X-axis age labels.
      const maxTicks = compact ? 5 : 8;
      const ageSpan = result.ages[n - 1] - result.ages[0];
      const ageStep = ageSpan <= 20 ? 5 : ageSpan <= 45 ? 5 : 10;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      let lastX = -999;
      for (let i = 0; i < n; i++) {
        const age = result.ages[i];
        const isEdge = i === 0 || i === n - 1;
        const isMajor = age % ageStep === 0;
        const x = xOf(i);
        if ((isEdge || isMajor) && x - lastX >= Math.max(36, plotW / (maxTicks + 1))) {
          ctx.fillStyle = '#5a665d';
          ctx.fillText(String(age), x, pad.top + plotH + 10);
          lastX = x;
        }
      }

      // Faint sample Monte Carlo trajectories inside plot bounds.
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.left, pad.top, plotW, plotH);
      ctx.clip();

      ctx.strokeStyle = 'rgba(45, 90, 70, 0.09)';
      ctx.lineWidth = 1;
      for (const path of result.samplePaths) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = xOf(i), y = yOf(path[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // P10–P90 outer fan band.
      ctx.fillStyle = 'rgba(45, 90, 70, 0.12)';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xOf(i), y = yOf(result.p90[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = n - 1; i >= 0; i--) {
        ctx.lineTo(xOf(i), yOf(result.p10[i]));
      }
      ctx.closePath();
      ctx.fill();

      // P25–P75 inner interquartile fan band.
      ctx.fillStyle = 'rgba(45, 90, 70, 0.18)';
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xOf(i), y = yOf(result.p75[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = n - 1; i >= 0; i--) {
        ctx.lineTo(xOf(i), yOf(result.p25[i]));
      }
      ctx.closePath();
      ctx.fill();

      // Regular FIRE Target dashed line.
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#b46924';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xOf(i), y = yOf(result.regularTargetSeries[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // P90 optimistic curve (thin).
      ctx.strokeStyle = 'rgba(45, 90, 70, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xOf(i), y = yOf(result.p90[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // P10 downside curve (dashed terracotta).
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#b4423b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xOf(i), y = yOf(result.p10[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // P50 median bold line.
      ctx.strokeStyle = '#2d5a46';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xOf(i), y = yOf(result.p50[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Early-crash marker shading (first 2 years of retirement) when shock is active.
      if (result.input.sequenceShock === 'early-crash' && result.retireIdx + 2 < n) {
        const x1 = xOf(result.retireIdx);
        const x2 = xOf(result.retireIdx + 2);
        ctx.fillStyle = 'rgba(180, 66, 59, 0.12)';
        ctx.fillRect(x1, pad.top, Math.max(4, x2 - x1), plotH);
      }

      ctx.restore();

      // Vertical retirement marker line + clean top label.
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#6c756d';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(rx, pad.top);
      ctx.lineTo(rx, pad.top + plotH);
      ctx.stroke();
      ctx.restore();

      ctx.font = `600 ${compact ? 11 : 12}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#2c382f';
      ctx.textBaseline = 'bottom';
      const retLabel = `${labels.retireShort} ${result.input.retireAge}`;
      ctx.textAlign = rx > pad.left + plotW - 60 ? 'right' : rx < pad.left + 50 ? 'left' : 'center';
      ctx.fillText(retLabel, rx, pad.top - 7);

      // FIRE target label placed neatly on the right or left.
      const endTargetY = yOf(result.regularTargetSeries[0]);
      if (endTargetY > pad.top + 14 && endTargetY < pad.top + plotH - 10) {
        ctx.font = `600 11px system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = '#9b5819';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(
          `FIRE ${FireEngine.formatCompact(result.regularTargetSeries[0], result.input.currency, lang)}`,
          pad.left + 6,
          endTargetY - 4
        );
      }

      // Active hover crosshair + dots.
      if (activeIdx !== null && activeIdx >= 0 && activeIdx < n) {
        const hx = xOf(activeIdx);
        ctx.strokeStyle = '#2c382f66';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(hx, pad.top);
        ctx.lineTo(hx, pad.top + plotH);
        ctx.stroke();

        const points = [
          [result.p90[activeIdx], '#508069'],
          [result.p50[activeIdx], '#2d5a46'],
          [result.p10[activeIdx], '#b4423b']
        ];
        for (const [val, color] of points) {
          ctx.fillStyle = color;
          ctx.strokeStyle = '#fffef9';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(hx, yOf(val), 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      return { pad, plotW, plotH, n, yMax, width, height };
    }

    function draw(result, labels, lang, activeIdx = null) {
      if (!canvas || !result) return;
      lastResult = result;
      lastLabels = labels;
      lastLang = lang;
      hoverIdx = activeIdx;

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(260, Math.floor(rect.width));
      const height = Math.max(220, Math.floor(rect.height));

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      layout = renderChart(ctx, width, height, dpr, result, labels, lang, activeIdx);
    }

    function updateTooltip(clientX, clientY) {
      if (!lastResult || !layout || !tooltip) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      if (x < layout.pad.left - 8 || x > layout.pad.left + layout.plotW + 8) {
        clearHover();
        return;
      }
      const ratio = Math.max(0, Math.min(1, (x - layout.pad.left) / layout.plotW));
      const idx = Math.round(ratio * (layout.n - 1));
      if (idx !== hoverIdx) draw(lastResult, lastLabels, lastLang, idx);

      const age = lastResult.ages[idx];
      const cur = lastResult.input.currency;
      const fmt = v => FireEngine.formatCompact(v, cur, lastLang);
      const isRet = idx >= lastResult.retireIdx;
      const status = isRet ? lastLabels.phaseDrawdown : lastLabels.phaseAccum;

      tooltip.replaceChildren();
      const head = document.createElement('div');
      head.className = 'tip-head';
      head.textContent = `${lastLabels.ageLabel} ${age} · ${status}`;
      tooltip.append(head);

      const rows = [
        ['P90', fmt(lastResult.p90[idx]), 'p90'],
        ['P50', fmt(lastResult.p50[idx]), 'p50'],
        ['P10', fmt(lastResult.p10[idx]), 'p10'],
        [lastLabels.targetShort, fmt(lastResult.regularTargetSeries[idx]), 'tgt']
      ];
      for (const [k, v, cls] of rows) {
        const line = document.createElement('div');
        line.className = 'tip-row ' + cls;
        const ks = document.createElement('span');
        ks.textContent = k;
        const vs = document.createElement('strong');
        vs.textContent = v;
        line.append(ks, vs);
        tooltip.append(line);
      }

      tooltip.hidden = false;
      const tipW = tooltip.offsetWidth || 168;
      const leftPos = x + 14 + tipW > rect.width ? Math.max(8, x - tipW - 14) : x + 14;
      const topPos = Math.max(8, Math.min(rect.height - (tooltip.offsetHeight || 110) - 8, (clientY - rect.top) * 0.25 + 12));
      tooltip.style.left = leftPos + 'px';
      tooltip.style.top = topPos + 'px';
    }

    function clearHover() {
      if (tooltip) tooltip.hidden = true;
      if (hoverIdx !== null && lastResult) {
        draw(lastResult, lastLabels, lastLang, null);
      }
    }

    canvas.addEventListener('pointermove', e => updateTooltip(e.clientX, e.clientY));
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') updateTooltip(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointerleave', clearHover);
    canvas.addEventListener('pointercancel', clearHover);
    document.addEventListener('pointerdown', e => {
      if (tooltip && !tooltip.hidden && !canvas.contains(e.target)) clearHover();
    });

    function exportPNG(filename) {
      if (!lastResult) return false;
      // Render onto a fixed-ratio offscreen chart canvas first so mobile screens never stretch or distort text.
      const out = document.createElement('canvas');
      const w = 1200, h = 680;
      const chartW = w - 64, chartH = h - 178;
      const exportDpr = 2;
      const offscreen = document.createElement('canvas');
      offscreen.width = chartW * exportDpr;
      offscreen.height = chartH * exportDpr;
      renderChart(offscreen.getContext('2d'), chartW, chartH, exportDpr, lastResult, lastLabels, lastLang, null);

      out.width = w;
      out.height = h;
      const c = out.getContext('2d');
      c.fillStyle = '#fffef9';
      c.fillRect(0, 0, w, h);

      c.fillStyle = '#222e27';
      c.font = '700 28px system-ui, -apple-system, sans-serif';
      c.fillText(lastLabels.exportTitle, 44, 52);

      c.fillStyle = '#5a665d';
      c.font = '400 17px system-ui, -apple-system, sans-serif';
      c.fillText(lastLabels.exportSubtitle, 44, 82);

      // Draw fixed-aspect offscreen chart at exact 1:1 logical ratio.
      c.drawImage(offscreen, 32, 108, chartW, chartH);

      c.strokeStyle = '#e2e0d5';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(44, h - 54);
      c.lineTo(w - 44, h - 54);
      c.stroke();

      c.fillStyle = '#5a665d';
      c.font = '400 14px system-ui, -apple-system, sans-serif';
      c.fillText(lastLabels.exportFooter, 44, h - 26);

      const url = out.toDataURL('image/png');
      const a = document.createElement('a');
      a.setAttribute('href', url);
      a.setAttribute('download', filename || 'fire-planner-simulation.png');
      a.click();
      return true;
    }

    return { draw, exportPNG, clearHover };
  }

  return { createChart };
})();
