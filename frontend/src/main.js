import './foundry/styles/foundry.css';
import './foundry/styles/theme-cloud.css';
import { billingModes, formatDisplayYuan, money, quoteGpu } from './market-pricing.js';
import { renderFooter, renderHeader, renderLoadingOrError, renderToast } from './foundry/components/shell.js';
import {
  copyDraftInquiry,
  downloadInquiryReceipt,
  handleInquirySubmit,
  renderDetailModal,
  renderInquiryModal,
  renderLightbox,
  renderRulesModal,
  syncInquiryDraftFromForm,
} from './foundry/components/modals.js';
import { renderHomePage } from './foundry/pages/home.js';
import { renderMarketPage } from './foundry/pages/market.js';
import {
  renderAboutPage,
  renderContactPage,
  renderPartnersPage,
  renderProductsPage,
  renderServicesPage,
} from './foundry/pages/inner.js';
import {
  addToCart,
  applyRouteFromHash,
  clearCart,
  closeDetailModal,
  closeInquiry,
  closeLightbox,
  closeRulesModal,
  copyToClipboard,
  formatCartText,
  getCatalogItems,
  getRentalItems,
  getSaleQty,
  getTrafficRate,
  isCoolingSelected,
  openInquiry,
  openLightbox,
  openMarketItemDetail,
  openProductDetail,
  openRulesModal,
  refreshContent,
  setCoolingSelected,
  setRenderer,
  setSaleQty,
  startContentSync,
  state,
  triggerRender,
  updateCartQty,
} from './foundry/state.js';

const root = document.getElementById('app');
let lastModalOpen = false;
let modalReturnFocusSelector = '';
let pendingServiceScroll = false;

function getOpenModalState() {
  return Boolean(state.lightbox || state.rulesOpen || state.detailModal || state.inquiryOpen);
}

function captureTriggerSelector(el) {
  if (!el || !el.dataset?.action) return '';
  const action = el.dataset.action;
  if (el.dataset.itemId) return `[data-action="${CSS.escape(action)}"][data-item-id="${CSS.escape(el.dataset.itemId)}"]`;
  if (el.dataset.productId) return `[data-action="${CSS.escape(action)}"][data-product-id="${CSS.escape(el.dataset.productId)}"]`;
  return `[data-action="${CSS.escape(action)}"]`;
}

function renderActivePage() {
  if (state.loading && !state.content) return renderLoadingOrError();
  if (state.error && !state.content) return renderLoadingOrError();

  switch (state.route.path) {
    case '/market':
      return renderMarketPage();
    case '/products':
      return renderProductsPage();
    case '/services':
      return renderServicesPage();
    case '/partners':
      return renderPartnersPage();
    case '/about':
      return renderAboutPage();
    case '/contact':
      return renderContactPage();
    case '/':
    default:
      return renderHomePage();
  }
}

function updateDocumentTitle() {
  const brand = state.content?.pages?.global?.name || '芯光智数';
  const titles = {
    '/': `${brand} · 算力硬件与 AI 基础设施`,
    '/market': `算力市场与实时报价 · ${brand}`,
    '/products': `产品与解决方案 · ${brand}`,
    '/services': `技术服务与维保 · ${brand}`,
    '/partners': `招商与生态合作 · ${brand}`,
    '/about': `关于我们 · ${brand}`,
    '/contact': `联系我们 · ${brand}`,
  };
  document.title = titles[state.route.path] || titles['/'];
}

function render() {
  if (!root) return;
  // Preserve active input focus/selection when re-rendering filter/quantity inputs
  const activeEl = document.activeElement;
  const preserveId = activeEl && (
    activeEl.id === 'fg-market-search'
    || activeEl.dataset?.action === 'market-hours'
    || activeEl.dataset?.action === 'market-traffic'
    || activeEl.dataset?.action === 'market-sale-qty-input'
  )
    ? {
      id: activeEl.id,
      action: activeEl.dataset?.action,
      itemId: activeEl.dataset?.itemId || '',
      start: activeEl.selectionStart,
      end: activeEl.selectionEnd,
    }
    : null;

  const galleryScroll = root.querySelector('.fg-detail-gallery')?.scrollLeft;
  const detailScroll = root.querySelector('.fg-market-detail .fg-modal-body')?.scrollTop;
  const previousImage = root.querySelector('.fg-lightbox-backdrop img')?.getAttribute('src');
  const modalNowOpen = getOpenModalState();
  updateDocumentTitle();
  root.innerHTML = `
    <div class="fg-app">
      <div class="fg-page-shell" ${modalNowOpen ? 'inert' : ''}>
        ${renderHeader()}
        <main id="main-content" class="fg-main" tabindex="-1">
          ${renderActivePage()}
        </main>
        ${renderFooter()}
      </div>
      ${state.lightbox ? '' : renderDetailModal()}
      ${renderInquiryModal()}
      ${renderRulesModal()}
      ${renderLightbox()}
      ${renderToast()}
    </div>
  `;

  const detailBody = root.querySelector('.fg-market-detail .fg-modal-body');
  const gallery = detailBody?.querySelector('.fg-detail-gallery');
  if (gallery && galleryScroll) gallery.scrollLeft = galleryScroll;
  if (detailBody && detailScroll) detailBody.scrollTop = detailScroll;
  if (state.lightbox) {
    root.querySelector('[data-action="close-lightbox"]')?.focus({ preventScroll: true });
  } else if (previousImage && state.detailModal) {
    root.querySelector(`[data-action="open-lightbox"][data-src="${CSS.escape(previousImage)}"]`)?.focus();
  } else if (modalNowOpen && !lastModalOpen) {
    const activeDialog = root.querySelector('[role="dialog"]');
    const focusTarget = activeDialog?.querySelector('button[aria-label], input:not([type="hidden"]), textarea, button, a[href]');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  } else if (!modalNowOpen && lastModalOpen && modalReturnFocusSelector) {
    const returnEl = root.querySelector(modalReturnFocusSelector);
    if (returnEl) returnEl.focus({ preventScroll: true });
    modalReturnFocusSelector = '';
  }
  lastModalOpen = modalNowOpen;

  if (preserveId) {
    const nextEl = preserveId.id
      ? document.getElementById(preserveId.id)
      : preserveId.itemId
        ? root.querySelector(`[data-action="${preserveId.action}"][data-item-id="${CSS.escape(preserveId.itemId)}"]`)
        : root.querySelector(`[data-action="${preserveId.action}"]`);
    if (nextEl) {
      nextEl.focus({ preventScroll: true });
      if (typeof preserveId.start === 'number' && typeof nextEl.setSelectionRange === 'function') {
        try { nextEl.setSelectionRange(preserveId.start, preserveId.end); } catch {}
      }
    }
  }

  if (pendingServiceScroll && state.route.path === '/services' && state.servicesActiveId) {
    const targetCard = document.getElementById(`service-${state.servicesActiveId}`);
    if (targetCard) {
      pendingServiceScroll = false;
      requestAnimationFrame(() => targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }
  }
}

function findMarketItemById(id) {
  return getCatalogItems().find((it) => it.id === id) || getRentalItems().find((it) => it.id === id) || null;
}

function findProductById(id) {
  return (state.content?.products || []).find((p) => p.id === id) || null;
}

function buildRentalConfigPayload(gpu, cards, billing, hours, trafficGB) {
  const trafficRate = getTrafficRate();
  const q = quoteGpu(gpu, { cards, billing, hours, trafficGB, trafficRate });
  const modeInfo = billingModes[billing];
  const summary = billing === 'hourly'
    ? `${cards}卡 · 按小时 ${hours} 小时`
    : billing === 'traffic'
      ? `公网出网 ${trafficGB} GB（参考 ¥${money(trafficRate)}/GB）`
      : `${cards}卡 · ${modeInfo.label}`;
  const priceText = `¥${money(q.total)} / ${billing === 'hourly' ? `${hours}小时` : billing === 'traffic' ? `${trafficGB}GB` : modeInfo.unit}`;
  return { q, summary, priceText };
}

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function buildCatalogOrderPayload(item) {
  if (item.category === 'rental') {
    return {
      qty: 1,
      cooling: false,
      summary: `${item.brand} · ${item.memory}GB`,
      priceText: `¥${money(item.monthly8)} / 8卡·月`,
    };
  }
  const qty = getSaleQty(item.id);
  const unit = item.stockUnit || (item.category === 'memory' ? '条' : item.category === 'gpu' ? '张' : '台');
  const cooling = item.category === 'server' && isCoolingSelected(item.id);
  let priceText = '询价确认';
  if (item.priceMode === 'fixed' && item.price != null) {
    const total = roundMoney(Number(item.price) * qty);
    priceText = qty > 1
      ? `¥${money(total)}（单价 ¥${money(item.price)} × ${qty}${unit}）`
      : `¥${formatDisplayYuan(item.price)}（¥${money(item.price)} ${item.priceUnit || ''}）`.trim();
  } else if (item.priceMode === 'range' && item.minPrice != null && item.maxPrice != null) {
    const minT = roundMoney(Number(item.minPrice) * qty);
    const maxT = roundMoney(Number(item.maxPrice) * qty);
    priceText = qty > 1
      ? `¥${money(minT)}–¥${money(maxT)}（单价 ¥${money(item.minPrice)}–¥${money(item.maxPrice)} × ${qty}${unit}）`
      : `¥${formatDisplayYuan(item.minPrice)}–${formatDisplayYuan(item.maxPrice)} ${item.priceUnit || ''}`.trim();
  }
  const parts = [`${item.brand}${item.memory ? ` · ${item.memory}G` : ''}`, `采购 ${qty}${unit}`];
  if (cooling) parts.push('定制双卡/四卡（水冷/液冷）');
  return { qty, unit, cooling, summary: parts.join(' · '), priceText };
}

function handleClick(event) {
  const skipLink = event.target.closest('a.fg-skip-link');
  if (skipLink) {
    event.preventDefault();
    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.focus();
      mainEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }

  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

  if (['open-inquiry', 'open-market-detail', 'open-product-detail', 'open-rules-modal', 'open-lightbox', 'home-calc-inquire', 'inquire-rental-now', 'inquire-market-item', 'inquire-product', 'inquire-cart'].includes(action) && !getOpenModalState()) {
    modalReturnFocusSelector = captureTriggerSelector(target);
  }

  switch (action) {
    case 'toggle-mobile-menu':
      state.mobileMenuOpen = !state.mobileMenuOpen;
      triggerRender();
      break;

    case 'retry-load':
      refreshContent({ silent: false });
      break;

    case 'open-inquiry':
      openInquiry({
        intent: target.dataset.intent || '算力租赁 / GPU 选型',
        message: target.dataset.message || '',
      });
      break;

    case 'close-inquiry':
      closeInquiry();
      break;

    case 'close-inquiry-backdrop':
      if (event.target === target) closeInquiry();
      break;

    case 'download-receipt':
      downloadInquiryReceipt();
      break;

    case 'copy-draft-inquiry':
      copyDraftInquiry();
      break;

    case 'copy-text':
      copyToClipboard(target.dataset.text || '', target.dataset.msg || '已复制');
      break;

    // Home actions
    case 'home-slide':
      state.homeCarouselIndex = Number(target.dataset.index) || 0;
      triggerRender();
      break;

    case 'home-calc-gpu':
      state.homeCalcGpuId = target.dataset.gpuId || state.homeCalcGpuId;
      triggerRender();
      break;

    case 'home-calc-cards':
      state.homeCalcCards = Number(target.dataset.cards) || 8;
      triggerRender();
      break;

    case 'home-calc-billing':
      state.homeCalcBilling = target.dataset.billing || 'monthly';
      triggerRender();
      break;

    case 'home-calc-inquire': {
      const rentals = getRentalItems();
      const gpu = rentals.find((g) => g.id === state.homeCalcGpuId) || rentals[0];
      if (!gpu) return openInquiry();
      const { summary, priceText } = buildRentalConfigPayload(gpu, state.homeCalcCards, state.homeCalcBilling, 1, 100);
      openInquiry({
        intent: '算力租赁 / GPU 选型',
        message: `【首页试算带入】\n机型：${gpu.brand} ${gpu.name}（${gpu.memory}GB）\n配置：${summary}\n试算参考价：${priceText}\n请协助确认档期与正式报价。`,
      });
      break;
    }

    case 'home-cap-tab':
      state.homeCapabilityKey = target.dataset.key || 'servers';
      triggerRender();
      break;

    case 'home-ticker-tab':
      state.homeTickerTab = target.dataset.tab === 'server' ? 'server' : 'rental';
      triggerRender();
      break;

    case 'home-industry-tab':
      state.homeIndustryIndex = Number(target.dataset.index) || 0;
      triggerRender();
      break;

    // Market actions
    case 'market-category': {
      const cat = target.dataset.category || 'rental';
      state.marketCategory = cat;
      state.marketBrand = 'all';
      state.marketMemory = 'all';
      const nextHash = `#/market?category=${encodeURIComponent(cat)}`;
      if (window.location.hash !== nextHash) history.replaceState(null, '', nextHash);
      triggerRender();
      const activeTab = root.querySelector(`.fg-cat-tab[data-category="${CSS.escape(cat)}"]`);
      if (activeTab) {
        activeTab.scrollIntoView({ inline: 'nearest', block: 'nearest' });
        activeTab.focus({ preventScroll: true });
      }
      break;
    }

    case 'market-clear-search':
      state.marketKeyword = '';
      triggerRender();
      break;

    case 'market-cards':
      state.marketCards = Number(target.dataset.cards) || 8;
      triggerRender();
      break;

    case 'market-billing':
      state.marketBilling = target.dataset.billing || 'monthly';
      triggerRender();
      break;

    case 'market-brand':
      state.marketBrand = target.dataset.brand || 'all';
      triggerRender();
      break;

    case 'market-memory':
      state.marketMemory = target.dataset.memory || 'all';
      triggerRender();
      break;

    case 'market-reset-filters':
      state.marketKeyword = '';
      state.marketBrand = 'all';
      state.marketMemory = 'all';
      state.marketSort = 'default';
      triggerRender();
      break;

    case 'add-rental-cart': {
      const gpu = findMarketItemById(target.dataset.itemId);
      if (!gpu) return;
      const { summary, priceText } = buildRentalConfigPayload(gpu, state.marketCards, state.marketBilling, state.marketHours, state.marketTrafficGB);
      addToCart({
        key: `rental:${gpu.id}:${state.marketCards}:${state.marketBilling}:${state.marketHours}:${state.marketTrafficGB}`,
        title: `${gpu.name}（${gpu.memory}G）算力租赁`,
        summary,
        priceText,
      });
      break;
    }

    case 'chart-unit-tab': {
      const chartId = target.dataset.chartId || 'default';
      const groupKey = target.dataset.groupKey || '';
      if (groupKey) {
        state.chartUnitSelection[chartId] = groupKey;
        triggerRender();
      }
      break;
    }

    case 'market-sale-qty-step': {
      const id = target.dataset.itemId;
      const delta = Number(target.dataset.delta) || 0;
      if (id) {
        setSaleQty(id, Math.max(1, getSaleQty(id) + delta));
        triggerRender();
      }
      break;
    }

    case 'add-catalog-cart': {
      const item = findMarketItemById(target.dataset.itemId);
      if (!item) return;
      const order = buildCatalogOrderPayload(item);
      addToCart({
        key: `cat:${item.id}:${order.qty}:${order.cooling ? 'cool' : 'std'}`,
        title: item.name,
        summary: order.summary,
        priceText: order.priceText,
      });
      break;
    }

    case 'inquire-rental-now': {
      const gpu = findMarketItemById(target.dataset.itemId);
      closeDetailModal();
      if (!gpu) return openInquiry();
      const { summary, priceText } = buildRentalConfigPayload(gpu, state.marketCards, state.marketBilling, state.marketHours, state.marketTrafficGB);
      openInquiry({
        intent: '算力租赁 / GPU 选型',
        message: `【算力市场租赁询价】\n机型：${gpu.brand} ${gpu.name}（${gpu.memory}GB）\n配置：${summary}\n试算参考价：${priceText}\n请确认当前可用档期与商务报价。`,
      });
      break;
    }

    case 'inquire-market-item': {
      const item = findMarketItemById(target.dataset.itemId);
      closeDetailModal();
      if (!item) return openInquiry();
      const order = buildCatalogOrderPayload(item);
      const lines = [
        '【算力市场询价】',
        `商品：${item.name}（${item.brand}${item.memory ? ` / ${item.memory}G` : ''}）`,
      ];
      if (item.category !== 'rental') {
        lines.push(`采购数量：${order.qty} ${order.unit}`);
        if (order.cooling) lines.push('定制需求：双卡 / 四卡（水冷 / 液冷）整机定制');
      }
      lines.push(`试算参考报价：${order.priceText}`);
      lines.push('需求说明：请确认现货库存、定制选项及成交报价。');
      openInquiry({
        intent: item.category === 'rental' ? '算力租赁 / GPU 选型' : item.category === 'server' ? '服务器整机采购与定制' : '显卡 / 内存条批量询价',
        message: lines.join('\n'),
      });
      break;
    }

    case 'open-market-detail': {
      const item = findMarketItemById(target.dataset.itemId);
      if (item) openMarketItemDetail(item);
      break;
    }

    case 'open-product-detail': {
      const product = findProductById(target.dataset.productId);
      if (product) openProductDetail(product);
      break;
    }

    case 'inquire-product': {
      const name = target.dataset.productName || '服务器整机';
      closeDetailModal();
      openInquiry({
        intent: '服务器整机采购与定制',
        message: `希望咨询「${name}」的推荐配置、供货周期与部署支持方案。`,
      });
      break;
    }

    case 'close-detail':
      closeDetailModal();
      break;

    case 'close-detail-backdrop':
      if (event.target === target) closeDetailModal();
      break;

    case 'open-rules-modal':
      openRulesModal();
      break;

    case 'close-rules-modal':
      closeRulesModal();
      break;

    case 'close-rules-backdrop':
      if (event.target === target) closeRulesModal();
      break;

    case 'open-inquiry-from-rules':
      closeRulesModal();
      openInquiry({ intent: '算力租赁 / 服务器选型' });
      break;

    case 'open-lightbox':
      openLightbox(target.dataset.src, target.dataset.label, target.dataset.kind);
      break;

    case 'close-lightbox':
      closeLightbox();
      break;

    case 'close-lightbox-backdrop':
      if (event.target === target) closeLightbox();
      break;

    case 'toggle-cart':
      state.cartOpen = !state.cartOpen;
      triggerRender();
      break;

    case 'cart-qty':
      updateCartQty(target.dataset.key, Number(target.dataset.delta) || 0);
      break;

    case 'clear-cart':
      clearCart();
      break;

    case 'copy-cart':
      copyToClipboard(formatCartText(), '配置清单已复制到剪贴板');
      break;

    case 'inquire-cart':
      openInquiry({
        intent: '算力租赁 / GPU 选型',
        message: formatCartText(),
      });
      break;

    // Products page actions
    case 'products-solution':
      state.productsSolutionKey = target.dataset.key || 'servers';
      triggerRender();
      break;

    case 'products-category':
      state.productsCategoryKey = target.dataset.category || 'all';
      triggerRender();
      break;

    default:
      break;
  }
}

function handleInput(event) {
  const target = event.target;
  if (target?.form?.id === 'fg-inquiry-form') {
    syncInquiryDraftFromForm(target.form);
    return;
  }
  const action = target?.dataset?.action;
  if (!action) return;

  if (action === 'market-search-input') {
    state.marketKeyword = target.value;
    triggerRender();
  } else if (action === 'market-hours') {
    const val = Number(target.value);
    if (Number.isFinite(val) && val > 0) {
      state.marketHours = Math.max(1, Math.min(8760, Math.round(val)));
      triggerRender();
    }
  } else if (action === 'market-traffic') {
    const val = Number(target.value);
    if (Number.isFinite(val) && val > 0) {
      state.marketTrafficGB = Math.max(1, Math.min(1000000, Math.round(val)));
      triggerRender();
    }
  } else if (action === 'market-sale-qty-input') {
    const val = Number(target.value);
    const id = target.dataset.itemId;
    if (id && Number.isFinite(val) && val > 0) {
      setSaleQty(id, val);
      triggerRender();
    }
  }
}

function handleChange(event) {
  const target = event.target;
  if (target?.form?.id === 'fg-inquiry-form') {
    syncInquiryDraftFromForm(target.form);
    return;
  }
  const action = target?.dataset?.action;
  if (action === 'market-sort') {
    state.marketSort = target.value || 'default';
    triggerRender();
  } else if (action === 'market-sale-cooling') {
    const id = target.dataset.itemId;
    if (id) {
      setCoolingSelected(id, target.checked);
      triggerRender();
    }
  }
}

function handleSubmit(event) {
  if (event.target?.id === 'fg-inquiry-form') {
    event.preventDefault();
    handleInquirySubmit(event.target);
  }
}

function handleFocusOut(event) {
  const target = event.target;
  const action = target?.dataset?.action;
  if (!action) return;
  if (action === 'market-hours') {
    const val = Number(target.value);
    const next = Number.isFinite(val) && val > 0 ? Math.max(1, Math.min(8760, Math.round(val))) : 1;
    target.value = String(next);
    if (next !== state.marketHours) {
      state.marketHours = next;
      requestAnimationFrame(() => triggerRender());
    }
  } else if (action === 'market-traffic') {
    const val = Number(target.value);
    const next = Number.isFinite(val) && val > 0 ? Math.max(1, Math.min(1000000, Math.round(val))) : 1;
    target.value = String(next);
    if (next !== state.marketTrafficGB) {
      state.marketTrafficGB = next;
      requestAnimationFrame(() => triggerRender());
    }
  } else if (action === 'market-sale-qty-input') {
    const id = target.dataset.itemId;
    if (id) {
      const val = Number(target.value);
      const next = Number.isFinite(val) && val > 0 ? Math.max(1, Math.min(999, Math.round(val))) : 1;
      target.value = String(next);
      if (next !== getSaleQty(id)) {
        setSaleQty(id, next);
        requestAnimationFrame(() => triggerRender());
      }
    }
  }
}

function handleKeydown(event) {
  if (event.key === 'Tab' && getOpenModalState()) {
    const dialog = root.querySelector('[role="dialog"]');
    if (dialog) {
      const focusables = [...dialog.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')];
      if (focusables.length) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    }
  }
  if (event.key === 'Escape') {
    if (state.lightbox) return closeLightbox();
    if (state.rulesOpen) return closeRulesModal();
    if (state.detailModal) return closeDetailModal();
    if (state.inquiryOpen) return closeInquiry();
    if (state.mobileMenuOpen) {
      state.mobileMenuOpen = false;
      triggerRender();
    }
  }
  if ((event.key === 'Enter' || event.key === ' ') && event.target?.classList?.contains('fg-mcard-clickable')) {
    event.preventDefault();
    const item = findMarketItemById(event.target.dataset.itemId);
    if (item) {
      modalReturnFocusSelector = captureTriggerSelector(event.target);
      openMarketItemDetail(item);
    }
    return;
  }
}

function bootstrap() {
  root.addEventListener('error', (event) => {
    if (event.target.matches?.('img.fg-mcard-thumb')) event.target.remove();
  }, true);
  setRenderer(render);
  root.addEventListener('click', handleClick);
  root.addEventListener('input', handleInput);
  root.addEventListener('change', handleChange);
  root.addEventListener('focusout', handleFocusOut);
  root.addEventListener('submit', handleSubmit);
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('hashchange', applyRouteFromHash);

  applyRouteFromHash();
  if (state.route.path === '/services' && state.servicesActiveId) {
    pendingServiceScroll = true;
  }
  refreshContent({ silent: false });
  startContentSync();
}

bootstrap();
