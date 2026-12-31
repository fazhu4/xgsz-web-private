import { api, loadContent, onContentChange } from '../content-store.js';
import { matchesKeyword } from '../market-search.js';

export const IS_DEMO = import.meta.env.MODE === 'demo';

export const NAV_ROUTES = [
  { path: '/', label: '首页' },
  { path: '/market', label: '算力市场' },
  { path: '/products', label: '产品方案' },
  { path: '/services', label: '技术服务' },
  { path: '/partners', label: '招商合作' },
  { path: '/about', label: '关于我们' },
  { path: '/contact', label: '联系我们' },
];

export const state = {
  loading: true,
  error: '',
  content: null,
  route: { path: '/', query: {} },
  mobileMenuOpen: false,

  // Home interactive states
  homeCarouselIndex: 0,
  homeCalcGpuId: 'gpu-5090',
  homeCalcCards: 8,
  homeCalcBilling: 'monthly',
  homeCapabilityKey: 'servers',
  homeTickerTab: 'rental',
  homeIndustryIndex: 0,

  // Market console states
  marketCategory: 'rental',
  marketKeyword: '',
  marketBrand: 'all',
  marketMemory: 'all',
  marketSort: 'default',
  marketCards: 8,
  marketBilling: 'monthly',
  marketHours: 24,
  marketTrafficGB: 100,
  marketSaleQty: {},
  marketCooling: {},
  chartUnitSelection: {},
  marketTrendOpen: false,
  marketTrendKeyword: '',
  marketTrendLoading: false,
  marketTrendData: null,
  marketTrendError: '',
  cart: [],
  cartOpen: false,

  // Products page states
  productsSolutionKey: 'servers',
  productsCategoryKey: 'all',

  // Services page focus
  servicesActiveId: '',

  // Modals
  inquiryOpen: false,
  inquirySessionId: 0,
  inquiryPrefill: { intent: '算力租赁 / 服务器选型', message: '' },
  inquiryDraft: { name: '', phone: '', company: '', intent: '算力租赁 / 服务器选型', message: '', consent: false },
  inquiryRequestId: '',
  inquiryLastSignature: '',
  inquirySubmitting: false,
  inquiryError: '',
  inquiryReceipt: null,

  detailModal: null, // { type: 'market' | 'product', item, historyData, historyLoading, historyError }
  rulesOpen: false,
  lightbox: null, // { src, label }

  // Sync guard
  pendingSync: false,
  toast: null,
};

let renderFn = () => {};
let toastTimer = null;
let syncTimer = null;
let contentRefreshSeq = 0;
let trendReqSeq = 0;
let detailHistorySeq = 0;

export function setRenderer(fn) {
  renderFn = fn;
}

export function triggerRender() {
  renderFn();
}

export function showToast(message, tone = 'info') {
  state.toast = { message, tone };
  triggerRender();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    state.toast = null;
    triggerRender();
  }, 3200);
}

export function parseHashRoute(rawHash = window.location.hash) {
  const cleaned = (rawHash || '#/').replace(/^#/, '') || '/';
  const [rawPath, rawSearch = ''] = cleaned.split('?');
  let path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);

  // Legacy route compatibility
  if (path === '/mini') path = '/';

  const validPaths = new Set(NAV_ROUTES.map((r) => r.path));
  if (!validPaths.has(path)) path = '/';

  const query = {};
  const params = new URLSearchParams(rawSearch);
  for (const [k, v] of params.entries()) query[k] = v;

  return { path, query };
}

export function navigate(targetHash) {
  const normalized = targetHash.startsWith('#') ? targetHash : `#${targetHash}`;
  state.mobileMenuOpen = false;
  if (window.location.hash === normalized) {
    applyRouteFromHash();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    window.location.hash = normalized;
  }
}

export function applyRouteFromHash() {
  const parsed = parseHashRoute(window.location.hash);
  state.route = parsed;
  state.mobileMenuOpen = false;

  if (parsed.path === '/market' && parsed.query.category) {
    const allowed = new Set(['rental', 'server', 'gpu', 'memory', 'token', 'accessory']);
    if (allowed.has(parsed.query.category)) {
      state.marketCategory = parsed.query.category;
      state.marketBrand = 'all';
      state.marketMemory = 'all';
    }
  }
  if (parsed.path === '/market' && parsed.query.q) {
    state.marketKeyword = parsed.query.q;
    if (!parsed.query.category && state.content) {
      const currentItems = getCatalogItems(state.marketCategory);
      if (!currentItems.some((it) => matchesKeyword(it, state.marketKeyword))) {
        const firstHit = getCatalogItems().find((it) => matchesKeyword(it, state.marketKeyword));
        if (firstHit?.category) {
          state.marketCategory = firstHit.category;
          state.marketBrand = 'all';
          state.marketMemory = 'all';
        }
      }
    }
  }
  if (parsed.path === '/products') {
    if (parsed.query.solution) state.productsSolutionKey = parsed.query.solution;
    if (parsed.query.category) state.productsCategoryKey = parsed.query.category;
  }
  if (parsed.path === '/services') {
    state.servicesActiveId = parsed.query.service || '';
  }

  triggerRender();
  if (parsed.path === '/services' && parsed.query.service) {
    requestAnimationFrame(() => {
      const target = document.getElementById(`service-${parsed.query.service}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  } else {
    window.scrollTo({ top: 0 });
  }
}

export function isModalBlockingSync() {
  return state.inquiryOpen;
}

export async function refreshContent({ silent = false } = {}) {
  if (silent && isModalBlockingSync()) {
    state.pendingSync = true;
    return;
  }
  const seq = ++contentRefreshSeq;
  try {
    if (!silent && !state.content) state.loading = true;
    const data = await loadContent(false);
    if (seq !== contentRefreshSeq) return;
    state.content = data;
    state.loading = false;
    state.error = '';
    state.pendingSync = false;

    // Ensure default home estimator GPU exists in loaded market list
    const rentals = getRentalItems();
    if (rentals.length && !rentals.some((g) => g.id === state.homeCalcGpuId)) {
      const preferred = rentals.find((g) => g.id === 'gpu-5090') || rentals[0];
      state.homeCalcGpuId = preferred.id;
    }
    triggerRender();
  } catch (err) {
    if (seq !== contentRefreshSeq) return;
    state.loading = false;
    if (!state.content) {
      state.error = err?.message || '内容加载失败，请稍后重试。';
      triggerRender();
    }
  }
}

export function startContentSync() {
  onContentChange(() => refreshContent({ silent: true }));
  window.addEventListener('focus', () => refreshContent({ silent: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshContent({ silent: true });
  });
  if (syncTimer) clearInterval(syncTimer);
  syncTimer = setInterval(() => {
    if (document.visibilityState === 'visible') refreshContent({ silent: true });
  }, 30000);
}

export function getRentalItems() {
  const c = state.content;
  if (!c) return [];
  const fromCatalog = (c.marketCatalog?.items || []).filter((it) => it.category === 'rental' && it.published !== false);
  if (fromCatalog.length) return fromCatalog;
  return (c.market || []).filter((it) => it.published !== false);
}

export function getCatalogItems(category = '') {
  const items = (state.content?.marketCatalog?.items || []).filter((it) => it.published !== false);
  if (!category) return items;
  return items.filter((it) => it.category === category);
}

export function getTrafficRate() {
  const rate = Number(state.content?.marketSettings?.trafficRate);
  return Number.isFinite(rate) && rate >= 0 ? rate : 0.8;
}

export function openInquiry({ intent = '算力租赁 / 服务器选型', message = '' } = {}) {
  state.inquirySessionId += 1;
  state.inquiryOpen = true;
  state.inquiryPrefill = { intent, message };
  state.inquiryDraft = { name: '', phone: '', company: '', intent, message, consent: false };
  state.inquiryError = '';
  state.inquiryReceipt = null;
  state.inquirySubmitting = false;
  state.inquiryRequestId = '';
  state.inquiryLastSignature = '';
  triggerRender();
}

export function closeInquiry() {
  state.inquirySessionId += 1;
  state.inquiryOpen = false;
  state.inquirySubmitting = false;
  state.inquiryError = '';
  triggerRender();
  if (state.pendingSync) {
    refreshContent({ silent: true });
  }
}

export function getSaleQty(itemId) {
  const n = Number(state.marketSaleQty[itemId]);
  return Number.isFinite(n) && n >= 1 ? Math.round(n) : 1;
}

export function setSaleQty(itemId, value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return;
  state.marketSaleQty[itemId] = Math.max(1, Math.min(9999, Math.round(n)));
}

export function isCoolingSelected(itemId) {
  return Boolean(state.marketCooling[itemId]);
}

export function setCoolingSelected(itemId, checked) {
  state.marketCooling[itemId] = Boolean(checked);
}

export function addToCart(entry) {
  const idx = state.cart.findIndex((x) => x.key === entry.key);
  if (idx >= 0) {
    state.cart[idx] = { ...state.cart[idx], qty: state.cart[idx].qty + 1 };
  } else {
    state.cart.push({ ...entry, qty: 1 });
  }
  showToast(`已加入配置单：${entry.title}`);
}

export function updateCartQty(key, delta) {
  state.cart = state.cart
    .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
    .filter((item) => item.qty > 0);
  if (!state.cart.length) state.cartOpen = false;
  triggerRender();
}

export function clearCart() {
  state.cart = [];
  state.cartOpen = false;
  triggerRender();
}

export function formatCartText() {
  if (!state.cart.length) return '';
  const lines = ['【芯光智数 · 算力配置清单】'];
  state.cart.forEach((item, i) => {
    lines.push(`${i + 1}. ${item.title} × ${item.qty} | ${item.summary} | ${item.priceText}`);
  });
  lines.push('请结合当前档期与库存确认最终配置与报价。');
  return lines.join('\n');
}

export async function fetchMarketTrend(keyword, category = '') {
  const kw = String(keyword || '').trim();
  if (!kw) {
    state.marketTrendData = null;
    state.marketTrendError = '';
    state.marketTrendOpen = false;
    triggerRender();
    return;
  }
  const seq = ++trendReqSeq;
  state.marketTrendOpen = true;
  state.marketTrendKeyword = kw;
  state.marketTrendLoading = true;
  state.marketTrendError = '';
  triggerRender();
  try {
    const params = new URLSearchParams({ keyword: kw });
    if (category && category !== 'all') params.set('category', category);
    const data = await api(`/public/market/price-history?${params.toString()}`);
    if (seq !== trendReqSeq) return;
    state.marketTrendData = data;
    state.marketTrendLoading = false;
    triggerRender();
  } catch (err) {
    if (seq !== trendReqSeq) return;
    state.marketTrendLoading = false;
    state.marketTrendError = err?.message || '价格走势加载失败';
    triggerRender();
  }
}

export async function openMarketItemDetail(item) {
  const seq = ++detailHistorySeq;
  state.detailModal = {
    type: 'market',
    item,
    historyLoading: true,
    historyData: null,
    historyError: '',
  };
  triggerRender();
  try {
    const data = await api(`/public/market/price-history?itemId=${encodeURIComponent(item.id)}`);
    if (seq !== detailHistorySeq || !state.detailModal || state.detailModal.item.id !== item.id) return;
    state.detailModal = {
      ...state.detailModal,
      historyLoading: false,
      historyData: data,
    };
    triggerRender();
  } catch (err) {
    if (seq !== detailHistorySeq || !state.detailModal || state.detailModal.item.id !== item.id) return;
    state.detailModal = {
      ...state.detailModal,
      historyLoading: false,
      historyError: err?.message || '暂未获取到历史曲线',
    };
    triggerRender();
  }
}

export function openProductDetail(product) {
  state.detailModal = { type: 'product', item: product };
  triggerRender();
}

export function closeDetailModal() {
  state.detailModal = null;
  triggerRender();
}

export function openRulesModal() {
  state.rulesOpen = true;
  triggerRender();
}

export function closeRulesModal() {
  state.rulesOpen = false;
  triggerRender();
}

export function openLightbox(src, label = '') {
  if (!src) return;
  state.lightbox = { src, label };
  triggerRender();
}

export function closeLightbox() {
  state.lightbox = null;
  triggerRender();
}

export function safeUrl(url, allowHash = true) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (allowHash && s.startsWith('#/')) return s;
  if (s.startsWith('/')) return s;
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

export async function copyToClipboard(text, okMsg = '已复制到剪贴板') {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(okMsg, 'success');
  } catch {
    showToast('复制失败，请手动选中复制', 'error');
  }
}
