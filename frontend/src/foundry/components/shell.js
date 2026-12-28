import { html } from '../../content-store.js';
import { icon } from '../icons.js';
import { NAV_ROUTES, safeUrl, state } from '../state.js';

export function nl2br(text) {
  return html(text || '').replace(/\n/g, '<br />');
}

export function splitLines(text) {
  if (Array.isArray(text)) return text.map((x) => String(x || '').trim()).filter(Boolean);
  return String(text || '')
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export function getGlobalPages() {
  return state.content?.pages?.global || {};
}

export function getSettings() {
  return state.content?.settings || {};
}

export function renderHeader() {
  const g = getGlobalPages();
  const settings = getSettings();
  const brandName = g.name || '芯光智数';
  const logoSrc = safeUrl(g.logo, false) || '/assets/xgsz-logo.jpg';
  const currentPath = state.route.path;
  const phone = String(settings.phone || '').trim();

  const navLabels = {
    '/': '首页',
    '/market': '算力市场',
    '/products': g.productsNav || '产品方案',
    '/services': g.servicesNav || '技术服务',
    '/partners': g.partnersNav || '招商合作',
    '/about': g.aboutNav || '关于我们',
    '/contact': g.contactNav || '联系我们',
  };

  return `
    <a class="fg-skip-link" href="#main-content">跳至正文内容</a>
    <header class="fg-header" role="banner">
      <div class="fg-wrap fg-header-inner">
        <a class="fg-brand" href="#/" aria-label="${html(brandName)} 首页">
          <img class="fg-brand-logo" src="${html(logoSrc)}" alt="" width="34" height="34" />
          <span class="fg-brand-text">
            <strong>${html(brandName)}</strong>
            <small>${html(g.englishName || 'XINGUANG DIGITAL')}</small>
          </span>
        </a>

        <nav class="fg-nav" aria-label="主导航">
          ${NAV_ROUTES.map((item) => {
            const active = currentPath === item.path;
            return `<a class="fg-nav-link ${active ? 'is-active' : ''}" href="#${item.path}" ${active ? 'aria-current="page"' : ''}>${html(navLabels[item.path] || item.label)}</a>`;
          }).join('')}
        </nav>

        <div class="fg-header-actions">
          ${phone ? `<a class="fg-phone-chip" href="tel:${html(phone)}" aria-label="拨打电话 ${html(phone)}">${icon('phone', 15)}<span class="fg-num">${html(phone)}</span></a>` : ''}
          <button type="button" class="fg-btn fg-btn-primary fg-btn-sm" data-action="open-inquiry" data-intent="算力与硬件咨询">业务咨询</button>
          <button type="button" class="fg-menu-toggle" data-action="toggle-mobile-menu" aria-label="${state.mobileMenuOpen ? '关闭导航菜单' : '打开导航菜单'}" aria-expanded="${state.mobileMenuOpen ? 'true' : 'false'}" aria-controls="fg-mobile-drawer">
            ${icon(state.mobileMenuOpen ? 'close' : 'menu', 20)}
          </button>
        </div>
      </div>

      ${state.mobileMenuOpen ? `
        <div id="fg-mobile-drawer" class="fg-mobile-drawer" role="navigation" aria-label="移动端导航">
          <div class="fg-wrap fg-mobile-drawer-inner">
            ${NAV_ROUTES.map((item) => {
              const active = currentPath === item.path;
              return `<a class="fg-mobile-link ${active ? 'is-active' : ''}" href="#${item.path}" ${active ? 'aria-current="page"' : ''}>${html(navLabels[item.path] || item.label)}</a>`;
            }).join('')}
            ${phone ? `<a class="fg-mobile-phone" href="tel:${html(phone)}">${icon('phone', 16)}<span>致电技术顾问：<strong class="fg-num">${html(phone)}</strong></span></a>` : ''}
          </div>
        </div>
      ` : ''}
    </header>`;
}

export function renderBrandsAndCertsSection() {
  const brands = (state.content?.brands || []).filter((x) => x.published !== false);
  const certs = (state.content?.certificates || []).filter((x) => x.published !== false);
  if (!brands.length && !certs.length) return '';
  const g = getGlobalPages();

  return `
    <section class="fg-section fg-band-subtle">
      <div class="fg-wrap">
        ${brands.length ? `
          <div class="fg-section-head">
            <div>
              <h2>${html(g.brandsTitle || '合作品牌')}</h2>
              <p>协同芯片、服务器整机与软件生态伙伴，按真实业务场景评估配置与供货。</p>
            </div>
          </div>
          <div class="fg-brand-grid">
            ${brands.map((b) => {
              const logo = safeUrl(b.logo, false);
              return `<article class="fg-panel fg-brand-card">
                ${logo ? `<img class="fg-partner-logo" src="${html(logo)}" alt="${html(b.name)}" loading="lazy" />` : `<div class="fg-partner-initial">${html((b.name || 'B').slice(0, 2))}</div>`}
                <div>
                  <h3>${html(b.name)}</h3>
                  ${b.description ? `<p>${html(b.description)}</p>` : ''}
                </div>
              </article>`;
            }).join('')}
          </div>
        ` : ''}

        ${certs.length ? `
          <div class="fg-section-head ${brands.length ? 'fg-mt-lg' : ''}">
            <div>
              <h2>${html(g.certificatesTitle || '品牌授权与资质')}</h2>
              <p>点击资质图片可查看大图细节。</p>
            </div>
          </div>
          <div class="fg-cert-grid">
            ${certs.map((c) => {
              const img = safeUrl(c.imageUrl, false);
              return `<article class="fg-panel fg-cert-card">
                ${img ? `<button type="button" class="fg-cert-img-btn" data-action="open-lightbox" data-src="${html(img)}" data-label="${html(c.name || '资质证书')}"><img src="${html(img)}" alt="${html(c.name)}" loading="lazy" /></button>` : ''}
                <div class="fg-cert-body">
                  <h3>${html(c.name)}</h3>
                  ${c.description ? `<p>${html(c.description)}</p>` : ''}
                </div>
              </article>`;
            }).join('')}
          </div>
        ` : ''}
      </div>
    </section>`;
}

export function renderFooter() {
  const g = getGlobalPages();
  const settings = getSettings();
  const productsPage = state.content?.pages?.products || {};
  const basicList = (state.content?.basicInformation || []).filter((x) => x.enable !== false && x.published !== false);
  const basic = basicList[0] || {};

  const brandName = g.name || '芯光智数';
  const logoSrc = safeUrl(g.logo, false) || '/assets/xgsz-logo.jpg';
  const taobao = safeUrl(productsPage.taobaoUrl, false);
  const douyin = safeUrl(productsPage.douyinUrl, false);
  const phone = String(settings.phone || '').trim();
  const email = String(settings.email || '').trim();
  const address = String(settings.address || '').trim();
  const wecomName = String(settings.wecomName || '').trim();
  const wecomUrl = safeUrl(settings.wecomUrl, false);
  const wecomQr = safeUrl(settings.wecomQr, false);

  const filingBits = [];
  if (basic.copyright) filingBits.push(`<span>${html(basic.copyright)}</span>`);
  else filingBits.push(`<span>© ${new Date().getFullYear()} ${html(brandName)}</span>`);
  if (basic.icp) filingBits.push(`<span>${html(basic.icp)}</span>`);
  if (basic.publicSecurity) {
    const beianImg = safeUrl(basic.beianImage, false);
    filingBits.push(`<span class="fg-beian">${beianImg ? `<img src="${html(beianImg)}" alt="" width="14" height="14" />` : ''}${html(basic.publicSecurity)}</span>`);
  }

  return `
    <footer class="fg-footer" role="contentinfo">
      <div class="fg-wrap fg-footer-grid">
        <div class="fg-footer-col fg-footer-brand">
          <a class="fg-brand" href="#/">
            <img class="fg-brand-logo" src="${html(logoSrc)}" alt="" width="34" height="34" />
            <span class="fg-brand-text">
              <strong>${html(brandName)}</strong>
              <small>${html(g.englishName || 'XINGUANG DIGITAL')}</small>
            </span>
          </a>
          <p class="fg-footer-slogan">${nl2br(g.footerSlogan || '以芯为基，以光为引。\n让算力成为业务生长的力量。')}</p>
          <p class="fg-footer-scope">${html(g.footerNote || '服务器整机 · 本地化部署 · 推理优化 · 集群交付运维维保')}</p>
        </div>

        <div class="fg-footer-col">
          <h3>算力与产品</h3>
          <ul>
            <li><a href="#/market?category=rental">GPU 算力租赁试算</a></li>
            <li><a href="#/market?category=server">整机现货报价</a></li>
            <li><a href="#/market?category=gpu">专业计算卡与显卡</a></li>
            <li><a href="#/products">产品中心与解决方案</a></li>
            <li><a href="#/services">技术服务与维保</a></li>
          </ul>
        </div>

        <div class="fg-footer-col">
          <h3>公司与入口</h3>
          <ul>
            <li><a href="#/about">关于我们与项目动态</a></li>
            <li><a href="#/partners">招商与生态合作</a></li>
            <li><a href="#/contact">联系我们</a></li>
            ${taobao ? `<li><a href="${html(taobao)}" target="_blank" rel="noopener noreferrer">淘宝平台入口 ${icon('external', 13)}</a></li>` : ''}
            ${douyin ? `<li><a href="${html(douyin)}" target="_blank" rel="noopener noreferrer">抖音平台入口 ${icon('external', 13)}</a></li>` : ''}
          </ul>
        </div>

        <div class="fg-footer-col">
          <h3>直接联系</h3>
          <ul class="fg-footer-contacts">
            ${phone ? `<li>${icon('phone', 15)} <a class="fg-num" href="tel:${html(phone)}">${html(phone)}</a></li>` : ''}
            ${email ? `<li>${icon('mail', 15)} <a href="mailto:${html(email)}">${html(email)}</a></li>` : ''}
            ${address ? `<li>${icon('pin', 15)} <span>${html(address)}</span></li>` : ''}
            ${wecomName ? `<li>${icon('spark', 15)} ${wecomUrl ? `<a href="${html(wecomUrl)}" target="_blank" rel="noopener noreferrer">企业微信：${html(wecomName)}</a>` : `<span>企业微信：${html(wecomName)}</span>`}</li>` : ''}
            ${!phone && !email && !address && !wecomName ? '<li>联系方式可通过在线咨询沟通确认</li>' : ''}
          </ul>
          ${wecomQr ? `<button type="button" class="fg-qr-thumb" data-action="open-lightbox" data-src="${html(wecomQr)}" data-label="企业微信二维码"><img src="${html(wecomQr)}" alt="企业微信二维码" width="56" height="56" /><span>点击放大企业微信二维码</span></button>` : ''}
          <div class="fg-mt-sm">
            <button type="button" class="fg-btn fg-btn-secondary fg-btn-sm" data-action="open-inquiry" data-intent="官网页脚咨询">发起业务咨询</button>
          </div>
        </div>
      </div>

      <div class="fg-footer-bottom">
        <div class="fg-wrap fg-footer-bottom-inner">
          <div class="fg-filing">${filingBits.join('<span class="fg-sep">/</span>')}</div>
          <div class="fg-disclaimer">${html(g.footerDisclaimer || '产品配置与服务方案以实际沟通为准')}</div>
        </div>
      </div>
    </footer>`;
}

export function renderToast() {
  if (!state.toast) return '';
  return `<div class="fg-toast is-${html(state.toast.tone || 'info')}" role="status" aria-live="polite">${html(state.toast.message)}</div>`;
}

export function renderLoadingOrError() {
  if (state.error) {
    return `<section class="fg-wrap fg-state-box">
      <div class="fg-panel fg-state-card">
        <h1>内容暂时无法加载</h1>
        <p>${html(state.error)}</p>
        <button type="button" class="fg-btn fg-btn-primary" data-action="retry-load">重新加载</button>
      </div>
    </section>`;
  }
  return `<section class="fg-wrap fg-state-box" aria-busy="true">
    <div class="fg-panel fg-state-card">
      <div class="fg-spinner" aria-hidden="true"></div>
      <p>正在同步芯光智数最新产品与算力报价…</p>
    </div>
  </section>`;
}
