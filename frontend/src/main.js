import './foundry/styles/foundry.css';
import { billingModes, formatDisplayYuan, money, quoteGpu } from './market-pricing.js';
import { renderFooter, renderHeader, renderLoadingOrError, renderToast } from './foundry/components/shell.js';
import {
  copyDraftInquiry,
  downloadInquiryReceipt,
  handleInquirySubmit,
  renderDetailModal,
  renderInquiryModal,
  renderLightbox,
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
  copyToClipboard,
  fetchMarketTrend,
  formatCartText,
  getCatalogItems,
  getRentalItems,
  getTrafficRate,
  openInquiry,
  openLightbox,
  openMarketItemDetail,
  openProductDetail,
  refreshContent,
  setRenderer,
  startContentSync,
  state,
  triggerRender,
  updateCartQty,
} from './foundry/state.js';

const root = document.getElementById('app');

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
  // Preserve active input focus/selection when re-rendering filter inputs (e.g. market search/hours/traffic)
  const activeEl = document.activeElement;
  const preserveId = activeEl && (activeEl.id === 'fg-market-search' || activeEl.dataset?.action === 'market-hours' || activeEl.dataset?.action === 'market-traffic')
    ? { id: activeEl.id, action: activeEl.dataset?.action, start: activeEl.selectionStart, end: activeEl.selectionEnd }
    : null;

  updateDocumentTitle();
  root.innerHTML = `
    <div class="fg-app">
      ${renderHeader()}
      <main id="main-content" class="fg-main" tabindex="-1">
        ${renderActivePage()}
      </main>
      ${renderFooter()}
      ${renderDetailModal()}
      ${renderInquiryModal()}
      ${renderLightbox()}
      ${renderToast()}
    </div>
  `;

  if (preserveId) {
    const nextEl = preserveId.id
      ? document.getElementById(preserveId.id)
      : root.querySelector(`[data-action="${preserveId.action}"]`);
    if (nextEl) {
      nextEl.focus({ preventScroll: true });
      if (typeof preserveId.start === 'number' && typeof nextEl.setSelectionRange === 'function') {
        try { nextEl.setSelectionRange(preserveId.start, preserveId.end); } catch {}
      }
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

function buildCatalogPriceText(item) {
  if (item.category === 'rental') {
    return `¥${money(item.monthly8)} / 8卡·月`;
  }
  if (item.priceMode === 'fixed' && item.price != null) {
    return `¥${formatDisplayYuan(item.price)} ${item.priceUnit || ''}`.trim();
  }
  if (item.priceMode === 'range' && item.minPrice != null && item.maxPrice != null) {
    return `¥${formatDisplayYuan(item.minPrice)}–${formatDisplayYuan(item.maxPrice)} ${item.priceUnit || ''}`.trim();
  }
  return '询价确认';
}

function handleClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;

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
      break;
    }

    case 'market-clear-search':
      state.marketKeyword = '';
      triggerRender();
      break;

    case 'market-query-trend': {
      const kw = state.marketKeyword.trim() || 'RTX 5090';
      fetchMarketTrend(kw, '');
      break;
    }

    case 'market-hot-trend': {
      const kw = target.dataset.keyword || '';
      state.marketKeyword = kw;
      fetchMarketTrend(kw, '');
      break;
    }

    case 'market-close-trend':
      state.marketTrendOpen = false;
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

    case 'add-catalog-cart': {
      const item = findMarketItemById(target.dataset.itemId);
      if (!item) return;
      addToCart({
        key: `cat:${item.id}`,
        title: item.name,
        summary: `${item.brand}${item.memory ? ` · ${item.memory}G` : ''}`,
        priceText: buildCatalogPriceText(item),
      });
      break;
    }

    case 'inquire-rental-now': {
      const gpu = findMarketItemById(target.dataset.itemId);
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
      const priceText = buildCatalogPriceText(item);
      openInquiry({
        intent: item.category === 'rental' ? '算力租赁 / GPU 选型' : item.category === 'server' ? '服务器整机采购与定制' : '显卡 / 内存条批量询价',
        message: `【算力市场询价】\n商品：${item.name}（${item.brand}${item.memory ? ` / ${item.memory}G` : ''}）\n当前报价：${priceText}\n需求说明：请确认现货库存、定制选项及成交报价。`,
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

    case 'open-lightbox':
      openLightbox(target.dataset.src, target.dataset.label);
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
  const action = target?.dataset?.action;
  if (!action) return;

  if (action === 'market-search-input') {
    state.marketKeyword = target.value;
    triggerRender();
  } else if (action === 'market-hours') {
    const val = Number(target.value);
    if (Number.isFinite(val) && val > 0) {
      state.marketHours = Math.min(8760, Math.round(val));
      triggerRender();
    }
  } else if (action === 'market-traffic') {
    const val = Number(target.value);
    if (Number.isFinite(val) && val > 0) {
      state.marketTrafficGB = Math.min(1000000, Math.round(val));
      triggerRender();
    }
  }
}

function handleChange(event) {
  const target = event.target;
  const action = target?.dataset?.action;
  if (action === 'market-sort') {
    state.marketSort = target.value || 'default';
    triggerRender();
  }
}

function handleSubmit(event) {
  if (event.target?.id === 'fg-inquiry-form') {
    event.preventDefault();
    handleInquirySubmit(event.target);
  }
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    if (state.lightbox) return closeLightbox();
    if (state.detailModal) return closeDetailModal();
    if (state.inquiryOpen) return closeInquiry();
    if (state.mobileMenuOpen) {
      state.mobileMenuOpen = false;
      triggerRender();
    }
  }
  if (event.key === 'Enter' && event.target?.id === 'fg-market-search') {
    event.preventDefault();
    const kw = state.marketKeyword.trim();
    if (kw) fetchMarketTrend(kw, '');
  }
}

function bootstrap() {
  setRenderer(render);
  root.addEventListener('click', handleClick);
  root.addEventListener('input', handleInput);
  root.addEventListener('change', handleChange);
  root.addEventListener('submit', handleSubmit);
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('hashchange', applyRouteFromHash);

  applyRouteFromHash();
  refreshContent({ silent: false });
  startContentSync();
}

bootstrap();
