/**
 * Groww Lakshya — Crisp Dark-Mode SVG Charts
 */

window.LakshyaCharts = (function () {
  const { formatCompactINR, formatINR } = window.LakshyaEngine;

  /**
   * 24-month (or N-month) Trajectory Chart: Corpus (mint) vs Target (dashed slate)
   */
  function renderTrajectoryChart(debtSeries, targetSeries, months) {
    const W = 326;
    const H = 154;
    const padL = 38;
    const padR = 14;
    const padT = 22;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allVals = debtSeries.concat(targetSeries);
    const minVal = Math.min(...allVals) * 0.88;
    const maxVal = Math.max(...allVals) * 1.07;
    const span = Math.max(1000, maxVal - minVal);

    const xFor = (i) => padL + (i / (debtSeries.length - 1)) * plotW;
    const yFor = (v) => padT + plotH - ((v - minVal) / span) * plotH;

    const corpusPoints = debtSeries.map((v, i) => `${xFor(i).toFixed(1)},${yFor(v).toFixed(1)}`);
    const targetPoints = targetSeries.map((v, i) => `${xFor(i).toFixed(1)},${yFor(v).toFixed(1)}`);

    // Shaded zone between target and corpus
    const gapPolygonPoints = [
      ...targetPoints,
      ...[...corpusPoints].reverse()
    ].join(' ');

    const finalCorpus = debtSeries[debtSeries.length - 1];
    const finalTarget = targetSeries[targetSeries.length - 1];
    const endX = xFor(debtSeries.length - 1);
    const endYc = yFor(finalCorpus);
    const endYt = yFor(finalTarget);

    // Y grid ticks (3 horizontal guidelines)
    const tickFracs = [0, 0.5, 1];
    const gridSvg = tickFracs.map((f) => {
      const val = minVal + f * span;
      const y = yFor(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#262932" stroke-width="1" />
        <text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#6E7484" font-size="9.5" font-weight="500">${formatCompactINR(val)}</text>
      `;
    }).join('');

    const q1 = Math.round(months * 0.25);
    const q2 = Math.round(months * 0.5);
    const q3 = Math.round(months * 0.75);
    const xTicks = [
      { idx: 0, label: 'Now' },
      { idx: q1, label: 'M' + q1 },
      { idx: q2, label: 'M' + q2 },
      { idx: q3, label: 'M' + q3 },
      { idx: months, label: 'M' + months }
    ];

    const xSvg = xTicks.map((t) => {
      const x = xFor(t.idx);
      return `<text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#6E7484" font-size="9.5" font-weight="500">${t.label}</text>`;
    }).join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block;width:100%;height:auto;aspect-ratio:${W}/${H};">
        <defs>
          <linearGradient id="gapShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFB648" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#00D09C" stop-opacity="0.06"/>
          </linearGradient>
        </defs>
        ${gridSvg}
        ${xSvg}
        <polygon points="${gapPolygonPoints}" fill="url(#gapShade)" />
        <polyline points="${targetPoints.join(' ')}" fill="none" stroke="#9CA1B0" stroke-width="1.8" stroke-dasharray="4 3" />
        <polyline points="${corpusPoints.join(' ')}" fill="none" stroke="#00D09C" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${endX.toFixed(1)}" cy="${endYt.toFixed(1)}" r="3.6" fill="#F4F5F7" />
        <circle cx="${endX.toFixed(1)}" cy="${endYc.toFixed(1)}" r="3.8" fill="#00D09C" stroke="#121214" stroke-width="1.5" />
        <text x="${(endX - 4).toFixed(1)}" y="${Math.max(11, endYt - 8).toFixed(1)}" text-anchor="end" fill="#F4F5F7" font-size="10" font-weight="700">${formatINR(finalTarget)}</text>
        <text x="${(endX - 4).toFixed(1)}" y="${Math.min(H - 28, endYc + 14).toFixed(1)}" text-anchor="end" fill="#00D09C" font-size="10" font-weight="700">${formatINR(finalCorpus)}</text>
      </svg>
    `;
  }

  /**
   * Active Goal Tracker Chart: Actual progress line (solid mint) + Planned path (dashed)
   */
  function renderActualVsPlannedChart(goal) {
    const W = 326;
    const H = 148;
    const padL = 38;
    const padR = 14;
    const padT = 18;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const totalMonths = goal.totalMonths || 24;
    const elapsed = goal.elapsedMonths || 0;
    const startVal = goal.id === 'bike' ? 40000 : Math.max(0, Math.round(goal.savedAmount * 0.45));
    const endVal = goal.targetAmount || 132300;
    const minVal = Math.max(0, startVal * 0.85);
    const maxVal = endVal * 1.06;
    const span = Math.max(1000, maxVal - minVal);

    const xFor = (m) => padL + (m / totalMonths) * plotW;
    const yFor = (v) => padT + plotH - ((v - minVal) / span) * plotH;

    // Planned line from M0 -> M_total
    const plannedStart = `${xFor(0).toFixed(1)},${yFor(startVal).toFixed(1)}`;
    const plannedEnd = `${xFor(totalMonths).toFixed(1)},${yFor(endVal).toFixed(1)}`;

    // Actual segment up to elapsed month
    const curElapsed = Math.max(1, elapsed);
    const actualX = xFor(curElapsed);
    const actualY = yFor(goal.savedAmount);

    const tickFracs = [0, 0.5, 1];
    const gridSvg = tickFracs.map((f) => {
      const val = minVal + f * span;
      const y = yFor(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#262932" stroke-width="1" />
        <text x="${padL - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="#6E7484" font-size="9.5" font-weight="500">${formatCompactINR(val)}</text>
      `;
    }).join('');

    const midLabel = elapsed > 0 ? `M${elapsed} (Now)` : 'M0 (Now)';
    const xTicks = [
      { m: 0, label: 'M0' },
      { m: elapsed > 0 ? elapsed : Math.round(totalMonths * 0.25), label: elapsed > 0 ? midLabel : 'M' + Math.round(totalMonths * 0.25) },
      { m: Math.round(totalMonths * 0.65), label: 'M' + Math.round(totalMonths * 0.65) },
      { m: totalMonths, label: 'M' + totalMonths }
    ];

    const xSvg = xTicks.map((t) => {
      const isNow = t.label.includes('Now');
      return `<text x="${xFor(t.m).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="${isNow ? '#F4F5F7' : '#6E7484'}" font-size="9.5" font-weight="${isNow ? '700' : '500'}">${t.label}</text>`;
    }).join('');

    const actualLine = elapsed > 0
      ? `<line x1="${xFor(0).toFixed(1)}" y1="${yFor(startVal).toFixed(1)}" x2="${actualX.toFixed(1)}" y2="${actualY.toFixed(1)}" stroke="#00D09C" stroke-width="2.8" stroke-linecap="round" />`
      : '';

    const dotX = elapsed > 0 ? actualX : xFor(0);
    const dotY = elapsed > 0 ? actualY : yFor(goal.savedAmount);

    return `
      <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="display:block;width:100%;height:auto;aspect-ratio:${W}/${H};">
        ${gridSvg}
        ${xSvg}
        <line x1="${xFor(0).toFixed(1)}" y1="${yFor(startVal).toFixed(1)}" x2="${xFor(totalMonths).toFixed(1)}" y2="${yFor(endVal).toFixed(1)}" stroke="#6E7484" stroke-width="1.8" stroke-dasharray="4 4" />
        ${actualLine}
        <circle cx="${dotX.toFixed(1)}" cy="${dotY.toFixed(1)}" r="6" fill="rgba(0, 208, 156, 0.22)" />
        <circle cx="${dotX.toFixed(1)}" cy="${dotY.toFixed(1)}" r="3.8" fill="#00D09C" stroke="#121214" stroke-width="1.5" />
      </svg>
    `;
  }

  return {
    renderTrajectoryChart,
    renderActualVsPlannedChart
  };
})();
