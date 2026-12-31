const nav = require('../../utils/nav');
const { safePlatforms } = require('../../utils/content');
const { getMarketCatalog, money, formatYuan } = require('../../utils/market');

const app = getApp();

const HOT_RENTAL_ORDER = ['gpu-5090', 'gpu-4090d', 'gpu-h20-96', 'gpu-h200', 'gpu-910b2', 'gpu-pro6000'];

function buildRentalPreview(items) {
  const rentals = items.filter((item) => item.category === 'rental');
  const picked = [];
  const seen = {};
  HOT_RENTAL_ORDER.forEach((id) => {
    const found = rentals.find((item) => item.id === id);
    if (found && !seen[found.id]) {
      picked.push(found);
      seen[found.id] = true;
    }
  });
  rentals.forEach((item) => {
    if (picked.length < 6 && !seen[item.id]) {
      picked.push(item);
      seen[item.id] = true;
    }
  });
  return {
    total: rentals.length,
    rows: picked.slice(0, 6).map((gpu) => ({
      id: gpu.id,
      name: gpu.name,
      sub: (gpu.brand || 'NVIDIA') + (gpu.memory ? ' · ' + gpu.memory + 'G' : ''),
      midText: gpu.monthly8 != null ? '¥' + money(Math.ceil(Number(gpu.monthly8) / 8)) + '/月' : '—',
      priceText: gpu.monthly8 != null ? '¥' + money(gpu.monthly8) : '询价',
      priceUnit: gpu.monthly8 != null ? '/月' : '',
      isUnquoted: gpu.monthly8 == null
    }))
  };
}

function buildServerPreview(items) {
  const servers = items.filter((item) => item.category === 'server');
  return {
    total: servers.length,
    rows: servers.slice(0, 6).map((srv) => {
      const specs = srv.specs || {};
      const subParts = [srv.brand || '', srv.memory ? srv.memory + 'G' : '', specs.chassis || ''].filter(Boolean);
      const unit = String(srv.priceUnit || '台').replace(/^元\//, '');
      let priceText = '询价确认';
      let priceUnit = '';
      let isUnquoted = true;
      if (srv.priceMode === 'fixed' && srv.price != null) {
        priceText = '¥' + formatYuan(srv.price);
        priceUnit = '/' + unit;
        isUnquoted = false;
      } else if (srv.priceMode === 'range' && srv.minPrice != null && srv.maxPrice != null) {
        priceText = '¥' + formatYuan(srv.minPrice) + '–' + formatYuan(srv.maxPrice);
        priceUnit = '/' + unit;
        isUnquoted = false;
      }
      const hasStockQty = srv.stockQty != null && Number.isFinite(Number(srv.stockQty));
      const qtyNum = hasStockQty ? Number(srv.stockQty) : null;
      const inStock = qtyNum != null && qtyNum > 0;
      const midText = inStock
        ? '现货 ' + qtyNum + (srv.stockUnit || '台')
        : (qtyNum === 0 ? '暂无现货' : '库存待确认');
      return {
        id: srv.id,
        name: srv.name,
        sub: subParts.join(' · ') || '整机配置请查看详情',
        midText,
        inStock,
        priceText,
        priceUnit,
        isUnquoted
      };
    })
  };
}

Page({
  data: {
    loading: true,
    error: '',
    content: null,
    global: {},
    home: {},
    settings: {},
    capabilities: [],
    platforms: [],
    tickerTab: 'rental',
    rentalTotal: 0,
    rentalRows: [],
    serverTotal: 0,
    serverRows: [],
    steps: [],
    milestones: [],
    brands: [],
    certificates: []
  },

  onLoad() {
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
      this.setData({ loading: false, error: error.message || '暂时无法加载官网内容' });
      throw error;
    });
  },

  applyContent(content) {
    const pages = content.pages || {};
    const home = pages.home || {};
    const productsPage = pages.products || {};
    const aboutPage = pages.about || {};
    const catalog = getMarketCatalog(content);
    const rentalPreview = buildRentalPreview(catalog.items);
    const serverPreview = buildServerPreview(catalog.items);
    const tickerTab = this.data.tickerTab === 'server' && serverPreview.rows.length
      ? 'server'
      : (rentalPreview.rows.length ? 'rental' : 'server');

    this.setData({
      content,
      global: pages.global || {},
      home,
      settings: content.settings || {},
      capabilities: (home.capabilities || []).slice(0, 4),
      platforms: safePlatforms(productsPage),
      tickerTab,
      rentalTotal: rentalPreview.total,
      rentalRows: rentalPreview.rows,
      serverTotal: serverPreview.total,
      serverRows: serverPreview.rows,
      steps: (productsPage.steps || []).slice(0, 4),
      milestones: (aboutPage.milestones || []).slice(0, 3),
      brands: (content.brands || []).slice(0, 8),
      certificates: (content.certificates || []).slice(0, 6)
    });
  },

  switchTicker(event) {
    const tab = event.currentTarget.dataset.tab;
    if (!tab || tab === this.data.tickerTab) return;
    this.setData({ tickerTab: tab });
  },

  openMarket(event) {
    const cat = (event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.category) || '';
    nav.openMarket(cat || 'rental');
  },

  openMarketItem(event) {
    const id = event.currentTarget.dataset.id;
    const isRental = this.data.tickerTab === 'rental';
    nav.openMarketDetail(id, isRental ? 8 : '', isRental ? 'monthly' : '');
  },

  openCapability(event) {
    nav.openProducts(event.currentTarget.dataset.solution, '');
  },

  openProducts() {
    nav.openProducts('', '');
  },

  openServices() {
    nav.openServices('');
  },

  openAbout() {
    nav.openAbout();
  },

  openInquiry(event) {
    nav.openInquiry((event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.intent) || '业务咨询');
  },

  callPhone() {
    nav.callPhone(this.data.settings.phone);
  },

  copyPlatform(event) {
    nav.copy(event.currentTarget.dataset.url, '官方链接');
  },

  retry() {
    this.loadContent(true).catch(() => {});
  },

  onShareAppMessage() {
    return {
      title: (this.data.global.name || '芯光智数') + '｜企业级算力租售与整机交付',
      path: '/pages/home/index'
    };
  }
});
