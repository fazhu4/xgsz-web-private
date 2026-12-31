const nav = require('../../utils/nav');

const app = getApp();

function safePlatforms(productsPage) {
  return [
    { label: '淘宝官方店铺', url: productsPage && productsPage.taobaoUrl },
    { label: '抖音官方入口', url: productsPage && productsPage.douyinUrl }
  ].filter((item) => /^https:\/\//.test(String(item.url || '')));
}

Page({
  data: {
    loading: true,
    error: '',
    content: null,
    page: {},
    global: {},
    settings: {},
    platforms: [],
    wecomQrSrc: '',
    wecomEmpty: true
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
      this.setData({ loading: false, error: error.message || '暂时无法加载联系方式' });
      throw error;
    });
  },

  applyContent(content) {
    const settings = content.settings || {};
    const embeddedQr = app.globalData.embeddedImages && app.globalData.embeddedImages.wecomQr;
    const embeddedQrPath = app.globalData.embeddedImages && app.globalData.embeddedImages.wecomQrPath;
    const qrSrc = settings.wecomQr || embeddedQrPath || '';
    this.setData({
      content,
      page: (content.pages && content.pages.contact) || {},
      global: (content.pages && content.pages.global) || {},
      settings,
      platforms: safePlatforms(content.pages && content.pages.products),
      wecomQrSrc: qrSrc,
      wecomEmpty: !(settings.wecomName || qrSrc || embeddedQr || settings.wecomUrl)
    });
  },

  callPhone() {
    nav.callPhone(this.data.settings.phone);
  },

  copyEmail() {
    nav.copy(this.data.settings.email, '邮箱');
  },

  copyAddress() {
    nav.copy(this.data.settings.address, '地址');
  },

  copyWecom() {
    nav.copy(this.data.settings.wecomUrl, '企业微信链接');
  },

  previewQr() {
    if (!this.data.wecomQrSrc) return;
    wx.previewImage({
      current: this.data.wecomQrSrc,
      urls: [this.data.wecomQrSrc]
    });
  },

  copyPlatform(event) {
    nav.copy(event.currentTarget.dataset.url, '官方链接');
  },

  openInquiry() {
    nav.openInquiry('业务咨询');
  },

  openAbout() {
    nav.openAbout();
  },

  openPartners() {
    nav.openPartners();
  },

  retry() {
    this.loadContent(true).catch(() => {});
  },

  onShareAppMessage() {
    return {
      title: (this.data.global.name || '芯光智数') + '｜联系我们',
      path: '/pages/contact/index'
    };
  }
});
