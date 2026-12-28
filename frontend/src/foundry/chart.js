import { html } from '../content-store.js';
import { formatDisplayYuan, money } from '../market-pricing.js';

const SERIES_COLORS = ['#1CE5D0', '#3B82F6', '#F59E0B', '#A78BFA', '#34D399', '#F472B6', '#38BDF8', '#FB923C'];

function numericPrice(pt) {
  if (!pt) return null;
  if (pt.price != null && Number.isFinite(Number(pt.price))) return Number(pt.price);
  if (pt.minPrice != null && pt.maxPrice != null) return (Number(pt.minPrice) + Number(pt.maxPrice)) / 2;
  return null;
}

function formatAxisPrice(val) {
  if (!Number.isFinite(val)) return '—';
  if (val >= 10000) return `${formatDisplayYuan(val)}`;
  return money(val);
}

/**
 * Pure SVG 90-day price trend chart.
 * Gracefully handles: empty series, single baseline point (demo/initial seed), and multi-point multi-series history.
 */
export function renderPriceHistoryChart(data, { title = '近 90 天报价走势', compact = false } = {}) {
  if (!data) {
    return `<div class="fg-chart-empty">正在读取历史报价曲线…</div>`;
  }
  const seriesList = Array.isArray(data.series) ? data.series : [];
  if (!seriesList.length) {
    return `<div class="fg-chart-empty">暂无匹配的型号报价记录，可尝试输入 RTX 5090、H20、PRO 6000 或 DDR5。</div>`;
  }

  // Gather all valid dated price points across series
  const prepared = seriesList.map((s, idx) => {
    const color = SERIES_COLORS[idx % SERIES_COLORS.length];
    const pts = (Array.isArray(s.points) ? s.points : [])
      .map((p) => ({ ...p, val: numericPrice(p) }))
      .filter((p) => p.date && p.val != null);

    // Fallback to currentQuote if points is empty but currentQuote has a price
    if (!pts.length && s.currentQuote && s.currentQuote.price != null && Number.isFinite(Number(s.currentQuote.price))) {
      pts.push({
        date: s.currentQuote.priceDate || data.to || '当前',
        val: Number(s.currentQuote.price),
        unit: s.currentQuote.unit || s.unit || '',
        note: '当前挂牌基准价',
        label: '本站报价',
      });
    }
    return { ...s, color, pts };
  });

  const allDates = [...new Set(prepared.flatMap((s) => s.pts.map((p) => p.date)))].sort();
  const allVals = prepared.flatMap((s) => s.pts.map((p) => p.val));

  if (!allVals.length) {
    return `
      <div class="fg-chart-shell ${compact ? 'is-compact' : ''}">
        <div class="fg-chart-head">
          <div>
            <strong>${html(title)}</strong>
            <span class="fg-chart-range">${html(data.from || '')} 至 ${html(data.to || '')}</span>
          </div>
        </div>
        <div class="fg-chart-empty">当前匹配型号为询价确认状态，尚无公开历史成交曲线，欢迎直接联系顾问获取最新行情。</div>
      </div>`;
  }

  const width = 680;
  const height = compact ? 200 : 240;
  const pad = { top: 20, right: 24, bottom: 34, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let minV = Math.min(...allVals);
  let maxV = Math.max(...allVals);
  if (minV === maxV) {
    const span = minV === 0 ? 100 : Math.max(minV * 0.12, 1);
    minV = Math.max(0, minV - span);
    maxV = maxV + span;
  } else {
    const extra = (maxV - minV) * 0.12;
    minV = Math.max(0, minV - extra);
    maxV = maxV + extra;
  }

  const xOfDate = (dateStr) => {
    if (allDates.length <= 1) return pad.left + plotW * 0.5;
    const idx = allDates.indexOf(dateStr);
    return pad.left + (idx / (allDates.length - 1)) * plotW;
  };
  const yOfVal = (v) => pad.top + plotH - ((v - minV) / (maxV - minV)) * plotH;

  const yTicks = 4;
  const yLines = Array.from({ length: yTicks + 1 }, (_, i) => {
    const val = minV + ((maxV - minV) * i) / yTicks;
    const y = yOfVal(val);
    return `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="${i === 0 ? '' : '3 4'}"/>
      <text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#94A3B8" font-size="11" font-family="Bahnschrift, Segoe UI, sans-serif">${html(formatAxisPrice(val))}</text>`;
  }).join('');

  const xTickDates = allDates.length <= 4
    ? allDates
    : [allDates[0], allDates[Math.floor((allDates.length - 1) / 2)], allDates[allDates.length - 1]];

  const xLabels = xTickDates.map((d) => {
    const x = xOfDate(d);
    return `<text x="${x.toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="#94A3B8" font-size="11" font-family="Bahnschrift, Segoe UI, sans-serif">${html(d)}</text>`;
  }).join('');

  const pathsAndDots = prepared.map((s) => {
    if (!s.pts.length) return '';
    const coords = s.pts.map((p) => ({ x: xOfDate(p.date), y: yOfVal(p.val), p }));
    let lineMarkup = '';
    if (coords.length === 1) {
      const only = coords[0];
      lineMarkup = `<line x1="${pad.left}" y1="${only.y.toFixed(1)}" x2="${width - pad.right}" y2="${only.y.toFixed(1)}" stroke="${s.color}" stroke-width="1.6" stroke-dasharray="5 5" stroke-opacity="0.7"/>`;
    } else {
      const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
      lineMarkup = `<polyline fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${poly}"/>`;
    }
    const dots = coords.map((c) => {
      const tip = `${s.name}（${s.metricLabel || ''}）${c.p.date}：¥${money(c.p.val)} ${s.unit || ''}`;
      return `<g class="fg-chart-pt">
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="#07090D" stroke="${s.color}" stroke-width="2.2">
          <title>${html(tip)}</title>
        </circle>
      </g>`;
    }).join('');
    return lineMarkup + dots;
  }).join('');

  const legend = prepared.map((s) => {
    const latest = s.pts[s.pts.length - 1];
    const first = s.pts[0];
    let deltaText = '';
    if (s.pts.length > 1 && first && latest && first.val > 0) {
      const diff = latest.val - first.val;
      const pct = ((diff / first.val) * 100).toFixed(1);
      const cls = diff > 0 ? 'is-up' : diff < 0 ? 'is-down' : '';
      deltaText = `<span class="fg-chart-delta ${cls}">${diff > 0 ? '+' : ''}${pct}%</span>`;
    } else {
      deltaText = `<span class="fg-chart-delta">基准挂牌</span>`;
    }
    const priceLabel = latest ? `¥${formatDisplayYuan(latest.val)} <small>${html(s.unit || '')}</small>` : '询价确认';
    return `<div class="fg-chart-legend-item">
      <span class="fg-chart-swatch" style="background:${s.color}"></span>
      <span class="fg-chart-lname">${html(s.name)}<small>${html(s.metricLabel || '')}</small></span>
      <span class="fg-chart-lval">${priceLabel}</span>
      ${deltaText}
    </div>`;
  }).join('');

  return `
    <div class="fg-chart-shell ${compact ? 'is-compact' : ''}">
      <div class="fg-chart-head">
        <div>
          <strong>${html(title)}</strong>
          <span class="fg-chart-range">${html(data.from || '')} 至 ${html(data.to || '')}${allDates.length === 1 ? ' · 当前收录 1 个基准价点' : ` · 共 ${allDates.length} 个报价日`}</span>
        </div>
        ${data.truncated ? `<span class="fg-chart-note">匹配 ${data.matchedCount} 项，展示前 8 条曲线</span>` : ''}
      </div>
      <div class="fg-chart-svg-wrap">
        <svg class="fg-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${html(title)}折线图">
          ${yLines}
          ${xLabels}
          ${pathsAndDots}
        </svg>
      </div>
      <div class="fg-chart-legend">${legend}</div>
    </div>`;
}
