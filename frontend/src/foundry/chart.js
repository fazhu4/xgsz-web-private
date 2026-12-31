import { html } from '../content-store.js';
import { formatDisplayYuan, money } from '../market-pricing.js';
import { state } from './state.js';

const SERIES_COLORS = [
  'var(--fg-chart-s1, #1CE5D0)',
  'var(--fg-chart-s2, #3B82F6)',
  'var(--fg-chart-s3, #F59E0B)',
  'var(--fg-chart-s4, #A78BFA)',
  'var(--fg-chart-s5, #34D399)',
  'var(--fg-chart-s6, #F472B6)',
  'var(--fg-chart-s7, #38BDF8)',
  'var(--fg-chart-s8, #FB923C)',
];

function extractPointPrice(pt) {
  if (!pt) return null;
  const hasMin = pt.minPrice != null && Number.isFinite(Number(pt.minPrice));
  const hasMax = pt.maxPrice != null && Number.isFinite(Number(pt.maxPrice));
  if (pt.priceStatus === 'range' || (pt.price == null && hasMin && hasMax)) {
    if (!hasMin || !hasMax) return null;
    const minVal = Number(pt.minPrice);
    const maxVal = Number(pt.maxPrice);
    return {
      isRange: true,
      minVal,
      maxVal,
      val: (minVal + maxVal) / 2,
    };
  }
  if (pt.price != null && Number.isFinite(Number(pt.price))) {
    const v = Number(pt.price);
    return { isRange: false, minVal: v, maxVal: v, val: v };
  }
  if (hasMin && hasMax) {
    const minVal = Number(pt.minPrice);
    const maxVal = Number(pt.maxPrice);
    return { isRange: true, minVal, maxVal, val: (minVal + maxVal) / 2 };
  }
  return null;
}

function formatAxisPrice(val) {
  if (!Number.isFinite(val)) return '—';
  if (val >= 10000) return `${formatDisplayYuan(val)}`;
  return money(val);
}

function formatPointLabel(pt, compact = false) {
  const fmt = compact ? formatDisplayYuan : money;
  if (pt.isRange) return `¥${fmt(pt.minVal)}–${fmt(pt.maxVal)}`;
  return `¥${fmt(pt.val)}`;
}

function seriesGroupKey(s) {
  return `${s.metric || 'sale'}|${s.unit || ''}`;
}

function seriesGroupLabel(s) {
  const label = s.metricLabel || '报价';
  const unit = s.unit || '';
  return unit ? `${label}（${unit}）` : label;
}

/**
 * Pure SVG 90-day price trend chart.
 * - Splits incompatible pricing units/metrics (e.g. monthly8 vs hourly) into dedicated tabs so scales never distort.
 * - Preserves full range min/max for range-priced points (plots midpoint with vertical range whisker and shows full interval in tooltip & legend).
 */
export function renderPriceHistoryChart(data, { title = '近 90 天报价走势', compact = false, chartId = 'default' } = {}) {
  if (!data) {
    return `<div class="fg-chart-empty">正在读取历史报价曲线…</div>`;
  }
  const seriesList = Array.isArray(data.series) ? data.series : [];
  if (!seriesList.length) {
    return `<div class="fg-chart-empty">暂无匹配的型号报价记录，可尝试输入 RTX 5090、H20、PRO 6000 或 DDR5。</div>`;
  }

  // Group series by metric + unit so different units never collide on one Y-axis
  const groupMap = new Map();
  for (const s of seriesList) {
    const key = seriesGroupKey(s);
    if (!groupMap.has(key)) {
      groupMap.set(key, { key, label: seriesGroupLabel(s), unit: s.unit || '', items: [] });
    }
    groupMap.get(key).items.push(s);
  }
  const groups = [...groupMap.values()];
  const savedKey = state.chartUnitSelection?.[chartId];
  const activeGroup = groups.find((g) => g.key === savedKey) || groups[0];

  const unitTabsHtml = groups.length > 1 ? `
    <div class="fg-chart-tabs" role="tablist" aria-label="切换报价口径与单位">
      ${groups.map((g) => `
        <button type="button" role="tab" aria-selected="${g.key === activeGroup.key ? 'true' : 'false'}" class="fg-filter-chip ${g.key === activeGroup.key ? 'is-active' : ''}" data-action="chart-unit-tab" data-chart-id="${html(chartId)}" data-group-key="${html(g.key)}">
          ${html(g.label)}
        </button>
      `).join('')}
    </div>` : '';

  const prepared = activeGroup.items.map((s, idx) => {
    const color = SERIES_COLORS[idx % SERIES_COLORS.length];
    const pts = (Array.isArray(s.points) ? s.points : [])
      .map((p) => {
        const parsed = extractPointPrice(p);
        return parsed && p.date ? { ...p, ...parsed } : null;
      })
      .filter(Boolean);

    if (!pts.length && s.currentQuote) {
      const cq = s.currentQuote;
      const fallback = extractPointPrice({
        price: cq.price,
        minPrice: cq.minPrice,
        maxPrice: cq.maxPrice,
        priceStatus: cq.priceMode === 'range' ? 'range' : 'fixed',
      });
      if (fallback) {
        pts.push({
          date: cq.priceDate || data.to || '当前',
          ...fallback,
          unit: cq.unit || s.unit || '',
          note: '当前挂牌基准价',
          label: '本站报价',
        });
      }
    }
    return { ...s, color, pts };
  });

  const allDates = [...new Set(prepared.flatMap((s) => s.pts.map((p) => p.date)))].sort();
  const domainVals = prepared.flatMap((s) => s.pts.flatMap((p) => (p.isRange ? [p.minVal, p.maxVal] : [p.val])));

  if (!domainVals.length) {
    return `
      <div class="fg-chart-shell ${compact ? 'is-compact' : ''}">
        <div class="fg-chart-head">
          <div>
            <strong>${html(title)}</strong>
            <span class="fg-chart-range">${html(data.from || '')} 至 ${html(data.to || '')}</span>
          </div>
          ${unitTabsHtml}
        </div>
        <div class="fg-chart-empty">当前口径下匹配型号为询价确认状态，尚无公开历史曲线，欢迎直接联系顾问获取最新行情。</div>
      </div>`;
  }

  const width = 680;
  const height = compact ? 200 : 240;
  const pad = { top: 20, right: 24, bottom: 34, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let minV = Math.min(...domainVals);
  let maxV = Math.max(...domainVals);
  if (minV === maxV) {
    const span = minV === 0 ? 100 : Math.max(minV * 0.12, 0.5);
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
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="var(--fg-chart-grid, rgba(255,255,255,0.08))" stroke-dasharray="${i === 0 ? '' : '3 4'}"/>
      <text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--fg-chart-axis, #94A3B8)" font-size="11" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">${html(formatAxisPrice(val))}</text>`;
  }).join('');

  const xTickDates = allDates.length <= 4
    ? allDates
    : [allDates[0], allDates[Math.floor((allDates.length - 1) / 2)], allDates[allDates.length - 1]];

  const xLabels = xTickDates.map((d) => {
    const x = xOfDate(d);
    return `<text x="${x.toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="var(--fg-chart-axis, #94A3B8)" font-size="11" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">${html(d)}</text>`;
  }).join('');

  const pathsAndDots = prepared.map((s) => {
    if (!s.pts.length) return '';
    const coords = s.pts.map((p) => ({
      x: xOfDate(p.date),
      y: yOfVal(p.val),
      yMin: yOfVal(p.minVal),
      yMax: yOfVal(p.maxVal),
      p,
    }));
    let lineMarkup = '';
    if (coords.length === 1) {
      const only = coords[0];
      lineMarkup = `<line x1="${pad.left}" y1="${only.y.toFixed(1)}" x2="${width - pad.right}" y2="${only.y.toFixed(1)}" stroke="${s.color}" stroke-width="1.6" stroke-dasharray="5 5" stroke-opacity="0.7"/>`;
    } else {
      const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
      lineMarkup = `<polyline fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${poly}"/>`;
    }
    const dots = coords.map((c) => {
      const priceText = formatPointLabel(c.p, false);
      const tip = `${s.name}（${s.metricLabel || ''}）${c.p.date}：${priceText} ${s.unit || ''}${c.p.isRange ? '（区间参考）' : ''}`;
      const whisker = c.p.isRange
        ? `<line x1="${c.x.toFixed(1)}" y1="${c.yMax.toFixed(1)}" x2="${c.x.toFixed(1)}" y2="${c.yMin.toFixed(1)}" stroke="${s.color}" stroke-width="2" stroke-opacity="0.65"/>
           <line x1="${(c.x - 4).toFixed(1)}" y1="${c.yMax.toFixed(1)}" x2="${(c.x + 4).toFixed(1)}" y2="${c.yMax.toFixed(1)}" stroke="${s.color}" stroke-width="1.6"/>
           <line x1="${(c.x - 4).toFixed(1)}" y1="${c.yMin.toFixed(1)}" x2="${(c.x + 4).toFixed(1)}" y2="${c.yMin.toFixed(1)}" stroke="${s.color}" stroke-width="1.6"/>`
        : '';
      return `<g class="fg-chart-pt">
        ${whisker}
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="var(--fg-chart-dot-fill, #07090D)" stroke="${s.color}" stroke-width="2.2">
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
      deltaText = `<span class="fg-chart-delta">${latest?.isRange ? '区间报价' : '基准挂牌'}</span>`;
    }
    const priceLabel = latest
      ? `${html(formatPointLabel(latest, true))} <small>${html(s.unit || '')}</small>`
      : '询价确认';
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
          <span class="fg-chart-range">${html(data.from || '')} 至 ${html(data.to || '')}${activeGroup.unit ? ` · 单位：${html(activeGroup.unit)}` : ''}${allDates.length === 1 ? ' · 当前收录 1 个基准价点' : ` · 共 ${allDates.length} 个报价日`}</span>
        </div>
        ${data.truncated ? `<span class="fg-chart-note">匹配 ${data.matchedCount} 项，展示前 8 条曲线</span>` : ''}
      </div>
      ${unitTabsHtml}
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
