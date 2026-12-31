import { html } from '../../content-store.js';
import { billingModes, formatDisplayYuan, marketCategories, money, quoteGpu } from '../../market-pricing.js';
import { matchesKeyword } from '../../market-search.js';
import { renderPriceHistoryChart } from '../chart.js';
import { icon } from '../icons.js';
import { getCatalogItems, getRentalItems, getSaleQty, getTrafficRate, isCoolingSelected, safeUrl, state } from '../state.js';

const HOT_TREND_KEYWORDS = ['RTX 5090', 'H20', 'PRO 6000', 'H200', '海光 K100', 'DDR5'];

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function sortPriceOf(item, rentalOpts) {
  if (item.category === 'rental') {
    return quoteGpu(item, rentalOpts).total;
  }
  const qty = getSaleQty(item.id);
  if (item.priceMode === 'fixed' && item.price != null) return roundMoney(Number(item.price) * qty);
  if (item.priceMode === 'range' && item.minPrice != null) return roundMoney(Number(item.minPrice) * qty);
  return Infinity;
}

export function renderMarketPage() {
  const categories = state.content?.marketCatalog?.categories?.length ? state.content.marketCatalog.categories : marketCategories;
  const activeCatKey = state.marketCategory || 'rental';
  const activeCat = categories.find((c) => c.key === activeCatKey) || categories[0];

  const allItems = getCatalogItems();
  const hasKw = Boolean(state.marketKeyword.trim());
  const catCounts = Object.fromEntries(categories.map((c) => [
    c.key,
    allItems.filter((it) => it.category === c.key && (!hasKw || matchesKeyword(it, state.marketKeyword))).length,
  ]));
  const catTotals = Object.fromEntries(categories.map((c) => [c.key, allItems.filter((it) => it.category === c.key).length]));

  const baseList = activeCatKey === 'rental' ? getRentalItems() : getCatalogItems(activeCatKey);

  // Derive dynamic brand & memory filters from current category items
  const brands = [...new Set(baseList.map((x) => String(x.brand || '').trim()).filter(Boolean))];
  const memories = [...new Set(baseList.map((x) => Number(x.memory)).filter((m) => Number.isFinite(m) && m > 0))].sort((a, b) => a - b);

  // Apply search, brand, memory filters
  let filtered = baseList.filter((item) => {
    if (!matchesKeyword(item, state.marketKeyword)) return false;
    if (state.marketBrand !== 'all' && item.brand !== state.marketBrand) return false;
    if (state.marketMemory !== 'all' && Number(item.memory) !== Number(state.marketMemory)) return false;
    return true;
  });

  const trafficRate = getTrafficRate();
  const isRental = activeCatKey === 'rental';
  const billing = Object.hasOwn(billingModes, state.marketBilling) ? state.marketBilling : 'monthly';
  const cards = Math.min(8, Math.max(1, Number(state.marketCards) || 8));
  const hours = Math.max(1, Math.round(Number(state.marketHours) || 24));
  const trafficGB = Math.max(1, Math.round(Number(state.marketTrafficGB) || 100));
  const rentalOpts = { cards, billing, hours, trafficGB, trafficRate };

  // Sort using current active pricing configuration (including hourly / yearly / traffic)
  if (state.marketSort === 'price-asc') {
    filtered = [...filtered].sort((a, b) => sortPriceOf(a, rentalOpts) - sortPriceOf(b, rentalOpts));
  } else if (state.marketSort === 'price-desc') {
    filtered = [...filtered].sort((a, b) => {
      const pa = sortPriceOf(a, rentalOpts);
      const pb = sortPriceOf(b, rentalOpts);
      if (pa === Infinity && pb === Infinity) return 0;
      if (pa === Infinity) return 1;
      if (pb === Infinity) return -1;
      return pb - pa;
    });
  } else if (state.marketSort === 'memory-desc') {
    filtered = [...filtered].sort((a, b) => (Number(b.memory) || 0) - (Number(a.memory) || 0));
  }

  return `
    <section class="fg-market-shell">
      <div class="fg-wrap">
        <div class="fg-market-header">
          <div>
            <h1>算力市场与报价试算台</h1>
            <p>${html(activeCat?.description || '在线算力租赁试算、整机现货、显卡与服务器内存报价，支持 90 天走势对比与配置清单导出。')}</p>
          </div>
        </div>

        <div class="fg-market-topbar">
          <div class="fg-cat-tabs" role="tablist" aria-label="算力市场商品分类">
            ${categories.map((cat) => {
              const count = catCounts[cat.key] || 0;
              const total = catTotals[cat.key] || 0;
              const active = cat.key === activeCatKey;
              const badgeText = total === 0 ? html(cat.badge || '待上架') : `<span class="fg-num">${count}</span>`;
              return `
                <button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" class="fg-cat-tab ${active ? 'is-active' : ''}" data-action="market-category" data-category="${html(cat.key)}">
                  <span class="fg-cat-name">${html(cat.name)}</span>
                  <span class="fg-cat-badge ${total === 0 ? 'is-soon' : ''}">${badgeText}</span>
                </button>`;
            }).join('')}
          </div>
          <button type="button" class="fg-rules-btn" data-action="open-rules-modal">
            ${icon('shield', 14)}
            <span>计费与报价规则</span>
          </button>
        </div>

        <div class="fg-panel fg-filter-card" aria-label="算力市场筛选与试算面板">
          <div class="fg-filter-search-row">
            <div class="fg-market-search-box">
              <label class="fg-search-input-wrap" aria-label="搜索型号、品牌或显存">
                ${icon('search', 16)}
                <input id="fg-market-search" type="search" value="${html(state.marketKeyword)}" placeholder="搜型号/显存/品牌，如 5090、H20、64G DDR5…" data-action="market-search-input" />
                ${state.marketKeyword ? `<button type="button" class="fg-clear-btn" data-action="market-clear-search" aria-label="清空搜索">${icon('close', 14)}</button>` : ''}
              </label>
              <button type="button" class="fg-btn fg-btn-secondary fg-btn-sm" data-action="market-query-trend">
                ${icon('trend', 15)} 查 90 天走势
              </button>
            </div>

            <div class="fg-hot-row" aria-label="热门价格走势">
              <span class="fg-hot-label">价格走势</span>
              ${HOT_TREND_KEYWORDS.map((kw) => `
                <button type="button" class="fg-hot-chip ${state.marketTrendKeyword === kw && state.marketTrendOpen ? 'is-active' : ''}" data-action="market-hot-trend" data-keyword="${html(kw)}">${html(kw)}</button>
              `).join('')}
            </div>
          </div>

          ${baseList.length && brands.length > 1 ? `
            <div class="fg-filter-line" role="group" aria-label="按芯片品牌筛选">
              <span class="fg-filter-label">${isRental || activeCatKey === 'gpu' ? '芯片品牌' : '品牌/平台'}</span>
              <div class="fg-filter-chips">
                <button type="button" class="fg-filter-chip ${state.marketBrand === 'all' ? 'is-active' : ''}" data-action="market-brand" data-brand="all">全部</button>
                ${brands.map((b) => `<button type="button" class="fg-filter-chip ${state.marketBrand === b ? 'is-active' : ''}" data-action="market-brand" data-brand="${html(b)}">${html(b)}</button>`).join('')}
              </div>
            </div>
          ` : ''}

          ${baseList.length && memories.length > 1 ? `
            <div class="fg-filter-line" role="group" aria-label="按单卡显存或容量筛选">
              <span class="fg-filter-label">${activeCatKey === 'memory' ? '内存容量' : '单卡显存'}</span>
              <div class="fg-filter-chips">
                <button type="button" class="fg-filter-chip ${state.marketMemory === 'all' ? 'is-active' : ''}" data-action="market-memory" data-memory="all">全部</button>
                ${memories.map((m) => `<button type="button" class="fg-filter-chip fg-num ${String(state.marketMemory) === String(m) ? 'is-active' : ''}" data-action="market-memory" data-memory="${m}">${m}G</button>`).join('')}
              </div>
            </div>
          ` : ''}

          ${isRental && baseList.length ? `
            <div class="fg-filter-line fg-filter-rental-row" aria-label="算力租赁计费与卡数设置">
              <span class="fg-filter-label">计费与卡数</span>
              <div class="fg-rental-compact">
                <div class="fg-mode-seg" role="group" aria-label="选择计费模式">
                  ${Object.entries(billingModes).map(([key, info]) => `
                    <button type="button" class="fg-seg-btn ${billing === key ? 'is-active' : ''}" data-action="market-billing" data-billing="${key}">${html(info.label)}</button>
                  `).join('')}
                </div>

                <div class="fg-cards-seg" role="group" aria-label="选择 GPU 卡数">
                  ${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `
                    <button type="button" class="fg-step-btn fg-num ${cards === n ? 'is-active' : ''}" data-action="market-cards" data-cards="${n}">${n}卡</button>
                  `).join('')}
                </div>

                ${billing === 'hourly' ? `
                  <label class="fg-inline-num-field">
                    <span>预估时长</span>
                    <input type="number" min="1" max="8760" step="1" value="${hours}" data-action="market-hours" class="fg-num" aria-label="预估时长（小时）" />
                    <small>小时</small>
                  </label>
                ` : ''}

                ${billing === 'traffic' ? `
                  <label class="fg-inline-num-field">
                    <span>出网流量</span>
                    <input type="number" min="1" max="1000000" step="10" value="${trafficGB}" data-action="market-traffic" class="fg-num" aria-label="公网出网流量（GB）" />
                    <small>GB（¥${html(money(trafficRate))}/GB）</small>
                  </label>
                ` : ''}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    </section>

    <section class="fg-section fg-market-body">
      <div class="fg-wrap">
        ${state.marketTrendOpen ? `
          <div class="fg-panel fg-trend-panel" data-testid="market-trend-panel">
            <div class="fg-trend-bar">
              <span>已查询关键词：<strong>${html(state.marketTrendKeyword)}</strong></span>
              <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="market-close-trend">收起走势图</button>
            </div>
            ${state.marketTrendLoading
              ? '<div class="fg-chart-empty">正在读取近 90 天报价走势…</div>'
              : state.marketTrendError
                ? `<div class="fg-chart-empty">${html(state.marketTrendError)}</div>`
                : renderPriceHistoryChart(state.marketTrendData, { title: `「${state.marketTrendKeyword}」近 90 天历史报价走势`, chartId: 'market-trend' })}
          </div>
        ` : ''}

        ${baseList.length ? `
          <div class="fg-market-toolbar">
            <div class="fg-market-toolbar-left">
              <h2>${html(activeCat?.name || '算力资源')}</h2>
              <span class="fg-count-label">显示 <strong class="fg-num">${filtered.length}</strong> / ${baseList.length} 项</span>
            </div>
            <div class="fg-sort-row">
              <select class="fg-select" aria-label="结果排序" data-action="market-sort">
                <option value="default" ${state.marketSort === 'default' ? 'selected' : ''}>默认排序</option>
                <option value="price-asc" ${state.marketSort === 'price-asc' ? 'selected' : ''}>价格从低到高</option>
                <option value="price-desc" ${state.marketSort === 'price-desc' ? 'selected' : ''}>价格从高到低</option>
                <option value="memory-desc" ${state.marketSort === 'memory-desc' ? 'selected' : ''}>显存/容量从高到低</option>
              </select>
            </div>
          </div>
        ` : ''}

        ${!baseList.length ? renderEmptyCategory(activeCat)
          : !filtered.length ? `
            <div class="fg-panel fg-empty-state">
              <h3>未找到符合筛选条件的资源</h3>
              <p>可清空关键词或切换筛选条件查看「${html(activeCat.name)}」全部报价。</p>
              <button type="button" class="fg-btn fg-btn-secondary" data-action="market-reset-filters">重置全部筛选</button>
            </div>
          ` : `
            <div class="fg-market-grid" data-testid="market-grid">
              ${filtered.map((item) => isRental ? renderRentalCard(item, { cards, billing, hours, trafficGB, trafficRate }) : renderCatalogCard(item)).join('')}
            </div>
          `}

        <div class="fg-market-notes">
          <p>计价口径：八卡整机月价采用公司固定挂牌报价；1–7 卡按单卡月价（八卡月价 ÷ 8 向上取整至元）累计；包年按对应月价 × 12；小时价与公网出网流量（参考 ¥${html(money(trafficRate))}/GB，不按卡数重复计费）为试算参考价，实际交付与档期以顾问确认为准。</p>
        </div>
      </div>
    </section>

    ${renderCartTray()}
  `;
}

function renderRentalCard(gpu, opts) {
  const q = quoteGpu(gpu, opts);
  const modeInfo = billingModes[opts.billing];
  const thumb = safeUrl(gpu.imageUrl || gpu.posters?.[0]?.thumb, false);
  const fullPoster = safeUrl(gpu.posters?.[0]?.full || gpu.imageUrl, false);
  const summary = opts.billing === 'hourly'
    ? `${opts.cards}卡 · 按小时 ${opts.hours}h`
    : opts.billing === 'traffic'
      ? `公网出网 ${opts.trafficGB} GB（不含 GPU 租金）`
      : `${opts.cards}卡 · ${modeInfo.label}`;
  const priceUnitSuffix = opts.billing === 'hourly'
    ? ` / ${opts.hours}小时`
    : opts.billing === 'traffic'
      ? ` / ${opts.trafficGB}GB`
      : ` / ${modeInfo.unit}`;

  return `
    <article class="fg-panel fg-mcard" data-testid="market-card-${html(gpu.id)}">
      <div class="fg-mcard-top">
        <div>
          <div class="fg-pill-row">
            <span class="fg-pill">${html(gpu.brand)}</span>
            <span class="fg-pill is-subtle fg-num">${html(gpu.memory)} GB</span>
            ${gpu.series ? `<span class="fg-pill is-subtle">${html(gpu.series)}</span>` : ''}
          </div>
          <h3>${html(gpu.name)}</h3>
        </div>
        ${thumb ? `
          <button type="button" class="fg-mcard-thumb" data-action="open-lightbox" data-src="${html(fullPoster)}" data-label="${html(gpu.name)} 参考海报" aria-label="查看 ${html(gpu.name)} 海报大图">
            <img src="${html(thumb)}" alt="" loading="lazy" />
          </button>` : ''}
      </div>

      <p class="fg-mcard-use">${html(gpu.use || 'AI 模型训练与推理')}</p>

      <div class="fg-mcard-quote">
        <div class="fg-mcard-price fg-num" data-testid="card-quote-${html(gpu.id)}">
          <span class="fg-currency">¥</span>${html(money(q.total))}<small>${html(priceUnitSuffix)}</small>
        </div>
        <div class="fg-mcard-breakdown fg-num">
          <span>${html(summary)}</span>
          <span>${opts.billing === 'traffic' ? `参考 ¥${html(money(opts.trafficRate))}/GB` : q.wholeMachine ? '八卡整机固定报价' : `单卡 ¥${html(money(q.monthly))}/月 · 参考 ¥${html(money(gpu.hourly))}/时`}</span>
        </div>
      </div>

      <div class="fg-mcard-actions">
        <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="open-market-detail" data-item-id="${html(gpu.id)}">规格与走势</button>
        <button type="button" class="fg-btn fg-btn-secondary fg-btn-xs" data-action="add-rental-cart" data-item-id="${html(gpu.id)}">${icon('plus', 14)} 加入清单</button>
        <button type="button" class="fg-btn fg-btn-primary fg-btn-xs" data-action="inquire-rental-now" data-item-id="${html(gpu.id)}">立即询价</button>
      </div>
    </article>`;
}

function renderCatalogCard(item) {
  const thumb = safeUrl(item.imageUrl || item.posters?.[0]?.thumb, false);
  const fullPoster = safeUrl(item.posters?.[0]?.full || item.imageUrl, false);
  const qty = getSaleQty(item.id);
  const cooling = item.category === 'server' && isCoolingSelected(item.id);
  const qtyUnit = item.stockUnit || (item.category === 'memory' ? '条' : item.category === 'gpu' ? '张' : '台');
  const hasPrice = item.priceMode === 'fixed' && item.price != null;
  const hasRange = item.priceMode === 'range' && item.minPrice != null && item.maxPrice != null;
  const totalFixed = hasPrice ? roundMoney(Number(item.price) * qty) : null;
  const totalMin = hasRange ? roundMoney(Number(item.minPrice) * qty) : null;
  const totalMax = hasRange ? roundMoney(Number(item.maxPrice) * qty) : null;

  const priceDisplay = hasPrice
    ? `<span class="fg-currency">¥</span>${html(formatDisplayYuan(totalFixed))}<small> ${qty > 1 ? `/ ${qty}${html(qtyUnit)}` : html(item.priceUnit || '')}</small>`
    : hasRange
      ? `<span class="fg-currency">¥</span>${html(formatDisplayYuan(totalMin))}–${html(formatDisplayYuan(totalMax))}<small> ${qty > 1 ? `/ ${qty}${html(qtyUnit)}` : html(item.priceUnit || '')}</small>`
      : `<span class="fg-unquoted">询价确认</span>`;

  const specs = item.specs || {};
  const specTags = [
    specs.systemMemory,
    specs.chassis,
    specs.warranty,
    specs.ddr && specs.speed ? `${specs.ddr} ${specs.speed}` : '',
    specs.formFactor,
  ].filter(Boolean);

  return `
    <article class="fg-panel fg-mcard" data-testid="market-card-${html(item.id)}">
      <div class="fg-mcard-top">
        <div>
          <div class="fg-pill-row">
            <span class="fg-pill">${html(item.brand)}</span>
            ${item.memory ? `<span class="fg-pill is-subtle fg-num">${html(item.memory)}G</span>` : ''}
            ${item.stockQty != null ? `<span class="fg-pill is-accent fg-num">现货 ${html(item.stockQty)}${html(qtyUnit)}</span>` : ''}
          </div>
          <h3>${html(item.name)}</h3>
        </div>
        ${thumb ? `
          <button type="button" class="fg-mcard-thumb" data-action="open-lightbox" data-src="${html(fullPoster)}" data-label="${html(item.name)} 配置海报" aria-label="查看 ${html(item.name)} 配置海报">
            <img src="${html(thumb)}" alt="" loading="lazy" />
          </button>` : ''}
      </div>

      ${specTags.length ? `
        <div class="fg-tag-wrap">
          ${specTags.map((t) => `<span class="fg-spec-tag">${html(t)}</span>`).join('')}
        </div>
      ` : ''}

      <p class="fg-mcard-use">${html(item.use || '')}</p>

      <div class="fg-sale-controls">
        <div class="fg-sale-qty-row">
          <span class="fg-sale-label">采购数量（${html(qtyUnit)}）</span>
          <div class="fg-sale-stepper">
            <button type="button" class="fg-icon-btn fg-qty-btn" data-action="market-sale-qty-step" data-item-id="${html(item.id)}" data-delta="-1" aria-label="减少 ${html(item.name)} 采购数量">${icon('minus', 14)}</button>
            <input type="number" min="1" max="9999" step="1" value="${qty}" class="fg-sale-qty-input fg-num" data-action="market-sale-qty-input" data-item-id="${html(item.id)}" aria-label="${html(item.name)} 采购数量" />
            <button type="button" class="fg-icon-btn fg-qty-btn" data-action="market-sale-qty-step" data-item-id="${html(item.id)}" data-delta="1" aria-label="增加 ${html(item.name)} 采购数量">${icon('plus', 14)}</button>
          </div>
        </div>
        ${item.category === 'server' ? `
          <label class="fg-cooling-check">
            <input type="checkbox" ${cooling ? 'checked' : ''} data-action="market-sale-cooling" data-item-id="${html(item.id)}" />
            <span>勾选定制双卡 / 四卡（水冷 / 液冷）方案</span>
          </label>
        ` : ''}
      </div>

      <div class="fg-mcard-quote">
        <div class="fg-mcard-price fg-num" data-testid="card-quote-${html(item.id)}">${priceDisplay}</div>
        <div class="fg-mcard-breakdown">
          ${hasPrice ? `<span class="fg-num">${qty > 1 ? `单价 ¥${html(money(item.price))} × ${qty}${html(qtyUnit)} = ¥${html(money(totalFixed))}` : Number(item.price) >= 10000 ? `精确报价 ¥${html(money(item.price))}` : `单价 ¥${html(money(item.price))} ${html(item.priceUnit || '')}`}</span>` : ''}
          ${hasRange ? `<span class="fg-num">${qty > 1 ? `单价区间 ¥${html(money(item.minPrice))}–¥${html(money(item.maxPrice))} × ${qty}${html(qtyUnit)}` : `区间参考 ¥${html(money(item.minPrice))}–¥${html(money(item.maxPrice))} ${html(item.priceUnit || '')}`}</span>` : ''}
          ${!hasPrice && !hasRange ? `<span class="fg-num">采购数量 ${qty} ${html(qtyUnit)} · 实时询价确认</span>` : ''}
          ${cooling ? `<span class="fg-cooling-tag">已选：定制双卡 / 四卡（水冷 / 液冷）</span>` : specs.customizable ? `<span>${html(specs.customizable)}</span>` : item.priceDate ? `<span class="fg-num">挂牌日 ${html(item.priceDate)}</span>` : ''}
        </div>
      </div>

      <div class="fg-mcard-actions">
        <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="open-market-detail" data-item-id="${html(item.id)}">详情与走势</button>
        <button type="button" class="fg-btn fg-btn-secondary fg-btn-xs" data-action="add-catalog-cart" data-item-id="${html(item.id)}">${icon('plus', 14)} 加入清单</button>
        <button type="button" class="fg-btn fg-btn-primary fg-btn-xs" data-action="inquire-market-item" data-item-id="${html(item.id)}">立即询价</button>
      </div>
    </article>`;
}

function renderEmptyCategory(cat) {
  return `
    <div class="fg-panel fg-empty-state">
      <span class="fg-pill">${html(cat?.badge || '待上架')}</span>
      <h3>${html(cat?.name || '该分类')} 资源即将上架</h3>
      <p>${html(cat?.description || '当前分类正在整理公开报价。')} 如有明确型号、Token 额度或网络/存储配件需求，可直接发起定制询价。</p>
      <button type="button" class="fg-btn fg-btn-primary" data-action="open-inquiry" data-intent="${html(cat?.name || '算力市场')} 提前询价">提交定制询价需求</button>
    </div>`;
}

function renderCartTray() {
  if (!state.cart.length) return '';
  const totalCount = state.cart.reduce((sum, x) => sum + x.qty, 0);
  return `
    <aside class="fg-cart-tray ${state.cartOpen ? 'is-open' : ''}" aria-label="已选配置清单">
      <div class="fg-wrap">
        ${state.cartOpen ? `
          <div class="fg-cart-drawer">
            <div class="fg-cart-drawer-head">
              <strong>配置清单（共 ${totalCount} 项）</strong>
              <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="clear-cart">清空清单</button>
            </div>
            <ul class="fg-cart-list">
              ${state.cart.map((item) => `
                <li>
                  <div class="fg-cart-item-info">
                    <strong>${html(item.title)}</strong>
                    <span>${html(item.summary)} · <span class="fg-num">${html(item.priceText)}</span></span>
                  </div>
                  <div class="fg-cart-qty">
                    <button type="button" class="fg-icon-btn fg-qty-btn" data-action="cart-qty" data-key="${html(item.key)}" data-delta="-1" aria-label="减少数量">${icon('minus', 14)}</button>
                    <span class="fg-num">${item.qty}</span>
                    <button type="button" class="fg-icon-btn fg-qty-btn" data-action="cart-qty" data-key="${html(item.key)}" data-delta="1" aria-label="增加数量">${icon('plus', 14)}</button>
                  </div>
                </li>
              `).join('')}
            </ul>
          </div>
        ` : ''}

        <div class="fg-cart-bar">
          <button type="button" class="fg-cart-toggle" data-action="toggle-cart">
            ${icon('list', 16)}
            <span>已选配置清单 <strong class="fg-num">${totalCount}</strong> 项</span>
            <small>${state.cartOpen ? '收起' : '展开明细'}</small>
          </button>
          <div class="fg-cart-actions">
            <button type="button" class="fg-btn fg-btn-secondary fg-btn-sm" data-action="copy-cart">${icon('copy', 14)} 复制清单</button>
            <button type="button" class="fg-btn fg-btn-primary fg-btn-sm" data-action="inquire-cart">带入咨询表单</button>
          </div>
        </div>
      </div>
    </aside>`;
}
