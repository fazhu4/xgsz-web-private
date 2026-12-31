const nav = require('../../utils/nav');
const { safePlatforms } = require('../../utils/content');
const { getMarketCatalog, matchesKeyword } = require('../../utils/market');

const app = getApp();

function decorateGroups(solution) {
  if (!solution || !Array.isArray(solution.groups)) return [];
  const isServers = solution.key === 'servers';
  return solution.groups.map((grp) => ({
    title: grp.title,
    isGpuMarketLink: isServers && /GPU/i.test(String(grp.title || '')),
    items: Array.isArray(grp.items) ? grp.items : []
  }));
}

Page({
  data: {
    loading: true,
    error: '',
    content: null,
    activeTab: 'products',
    page: {},
    servicesPage: {},
    solutions: [],
    activeSolution: 'servers',
    solution: null,
    categories: [],
    activeCategory: '',
    serverProducts: [],
    groups: [],
    steps: [],
    platforms: [],
    services: [],
    highlightServiceId: ''
  },

  onLoad(options) {
    this.queryTab = (options && options.tab) || '';
    this.querySolution = (options && options.solution) || '';
    this.queryCategory = (options && options.category) || '';
    this.loadContent();
  },

  onShow() {
    if (app.globalData.content) this.applyContent(app.globalData.content);
  },

  onPullDownRefresh() {
    this.loadContent(true).then(() => wx.stopPullDownRefresh()).catch(() => wx.stopPullDownRefresh());
  },

  loadContent(force) {
    this.setData({ loading: !this.data.content, error: '' });
    return app.loadContent(force).then((content) => {
      this.applyContent(content);
      this.setData({ loading: false });
      return content;
    }).catch((error) => {
      this.setData({ loading: false, error: error.message || '暂时无法加载方案与服务' });
      throw error;
    });
  },

  applyContent(content) {
    const page = (content.pages && content.pages.products) || {};
    const servicesPage = (content.pages && content.pages.services) || {};
    const solutions = page.solutionGroups || [];

    const pendingTab = app.globalData.pendingProductsTab || this.queryTab;
    const activeTab = pendingTab === 'services' || pendingTab === 'products'
      ? pendingTab
      : this.data.activeTab;

    const requested = app.globalData.pendingSolution || this.querySolution || this.data.activeSolution;
    const solution = solutions.find((item) => item.key === requested) || solutions[0] || null;
    const activeSolution = solution ? solution.key : '';

    const categories = content.categories || [];
    const requestedCategory = app.globalData.pendingCategory || this.queryCategory || this.data.activeCategory;
    const activeCategory = categories.some((item) => item.key === requestedCategory)
      ? requestedCategory
      : (categories[0] ? categories[0].key : '');

    const serverProducts = (content.products || [])
      .filter((item) => !activeCategory || item.category === activeCategory)
      .map((item) => Object.assign({}, item, {
        shortFeatures: (item.features || []).slice(0, 3)
      }));

    const highlightServiceId = app.globalData.pendingService || this.data.highlightServiceId || '';

    app.globalData.pendingProductsTab = '';
    app.globalData.pendingSolution = '';
    app.globalData.pendingCategory = '';
    app.globalData.pendingService = '';
    this.queryTab = '';
    this.querySolution = '';
    this.queryCategory = '';

    this.setData({
      content,
      activeTab,
      page,
      servicesPage,
      solutions,
      activeSolution,
      solution,
      categories,
      activeCategory,
      serverProducts,
      groups: decorateGroups(solution),
      steps: (page.steps || []).slice(0, 4),
      platforms: safePlatforms(page),
      services: content.services || [],
      highlightServiceId
    });
  },

  switchMainTab(event) {
    const tab = event.currentTarget.dataset.tab;
    if (!tab || tab === this.data.activeTab) return;
    this.setData({ activeTab: tab });
  },

  selectSolution(event) {
    const key = event.currentTarget.dataset.key;
    const solution = this.data.solutions.find((item) => item.key === key);
    if (!solution) return;
    this.setData({
      activeSolution: key,
      solution,
      groups: decorateGroups(solution)
    });
  },

  selectCategory(event) {
    const key = event.currentTarget.dataset.key;
    const serverProducts = (this.data.content.products || [])
      .filter((item) => item.category === key)
      .map((item) => Object.assign({}, item, {
        shortFeatures: (item.features || []).slice(0, 3)
      }));
    this.setData({
      activeCategory: key,
      serverProducts
    });
  },

  tapModelChip(event) {
    const model = event.currentTarget.dataset.model || '';
    const isMarket = Boolean(event.currentTarget.dataset.market);
    if (isMarket && model) {
      const items = getMarketCatalog(this.data.content).items || [];
      const order = ['rental', 'server', 'gpu', 'memory'];
      const matchedCat = order.find((cat) =>
        items.some((it) => it.category === cat && matchesKeyword(it, model))
      ) || 'rental';
      nav.openMarket(matchedCat, model);
      return;
    }
    nav.openInquiry(model || '产品选型咨询');
  },

  openProduct(event) {
    nav.openProduct(event.currentTarget.dataset.id);
  },

  openMarket() {
    nav.openMarket('server');
  },

  openInquiry(event) {
    nav.openInquiry((event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.intent) || '方案与服务咨询');
  },

  copyPlatform(event) {
    nav.copy(event.currentTarget.dataset.url, '官方链接');
  },

  retry() {
    this.loadContent(true).catch(() => {});
  },

  onShareAppMessage() {
    return {
      title: (this.data.content && this.data.content.pages.global.name || '芯光智数') + '｜方案与技术服务',
      path: '/pages/products/index?tab=' + encodeURIComponent(this.data.activeTab || 'products')
    };
  }
});
