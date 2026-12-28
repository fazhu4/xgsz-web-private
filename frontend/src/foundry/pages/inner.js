import { html } from '../../content-store.js';
import { orderProducts } from '../../product-order.js';
import { domesticChipIllustration, generalServerIllustration, gpuRackIllustration, icon } from '../icons.js';
import { safeUrl, state } from '../state.js';
import { nl2br, renderBrandsAndCertsSection, splitLines } from '../components/shell.js';

function productIllustration(product) {
  const cover = safeUrl(product.coverImage, false);
  if (cover) {
    return `<button type="button" class="fg-prod-cover-btn" data-action="open-lightbox" data-src="${html(cover)}" data-label="${html(product.name)}"><img src="${html(cover)}" alt="${html(product.name)}" loading="lazy" /></button>`;
  }
  if (product.category === 'gpu' || product.kind === 'gpu') return gpuRackIllustration();
  if (product.category === 'domestic' || product.kind === 'domestic') return domesticChipIllustration();
  return generalServerIllustration();
}

export function renderProductsPage() {
  const c = state.content || {};
  const page = c.pages?.products || {};
  const g = c.pages?.global || {};
  const solutionGroups = Array.isArray(page.solutionGroups) ? page.solutionGroups : [];
  const activeSolution = solutionGroups.find((x) => x.key === state.productsSolutionKey) || solutionGroups[0] || null;

  const categories = (c.categories || []).filter((cat) => cat.enabled !== false && cat.published !== false);
  const ordered = orderProducts((c.products || []).filter((p) => p.published !== false), c.productCarousels || []);
  const activeCatKey = state.productsCategoryKey || 'all';
  const visibleProducts = activeCatKey === 'all' ? ordered : ordered.filter((p) => p.category === activeCatKey);

  const steps = Array.isArray(page.steps) ? page.steps : [];
  const taobao = safeUrl(page.taobaoUrl, false);
  const douyin = safeUrl(page.douyinUrl, false);

  return `
    <section class="fg-page-hero">
      <div class="fg-wrap fg-page-hero-row">
        <div>
          <h1>${html(page.heroTitle || '为业务找到合适的算力')}</h1>
          <p>${html(page.heroDesc || '从服务器整机到本地化部署、推理优化与集群保障，按业务需求组合产品与服务。')}</p>
        </div>
        <div class="fg-page-hero-actions">
          <a class="fg-btn fg-btn-primary" href="#/market">查看实时报价表</a>
          <button type="button" class="fg-btn fg-btn-secondary" data-action="open-inquiry" data-intent="服务器整机采购与定制">获取整机选型建议</button>
        </div>
      </div>
    </section>

    ${solutionGroups.length ? `
      <section class="fg-section">
        <div class="fg-wrap">
          <div class="fg-section-head">
            <div>
              <h2>${html(page.solutionsTitle || '产品与解决方案')}</h2>
              <p>${html(page.solutionsDesc || '四个业务方向，从设备选型到部署优化与持续保障。')}</p>
            </div>
          </div>

          <div class="fg-sol-tabs fg-mb-md" role="tablist" aria-label="业务方向切换">
            ${solutionGroups.map((sol) => {
              const active = activeSolution && sol.key === activeSolution.key;
              return `
                <button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" class="fg-tab-btn ${active ? 'is-active' : ''}" data-action="products-solution" data-key="${html(sol.key)}">
                  ${icon(sol.icon || 'layers', 16)}
                  <span>${html(sol.title)}</span>
                </button>`;
            }).join('')}
          </div>

          ${activeSolution ? `
            <div class="fg-panel fg-solution-stage" data-testid="products-solution-panel">
              <div class="fg-solution-stage-head">
                <div>
                  <h3>${html(activeSolution.title)}</h3>
                  <p>${html(activeSolution.desc || '')}</p>
                </div>
                <button type="button" class="fg-btn fg-btn-primary fg-btn-sm" data-action="open-inquiry" data-intent="${html(activeSolution.title)}">咨询「${html(activeSolution.title)}」</button>
              </div>
              <div class="fg-sol-groups fg-sol-groups-wide">
                ${(activeSolution.groups || []).map((grp) => `
                  <div class="fg-sol-group">
                    <h4>${html(grp.title)}</h4>
                    <div class="fg-tag-wrap">
                      ${splitLines(grp.items).map((item) => {
                        if (activeSolution.key === 'servers' && /GPU/i.test(grp.title)) {
                          return `<a class="fg-model-chip" href="#/market?q=${encodeURIComponent(item)}">${html(item)}</a>`;
                        }
                        return `<button type="button" class="fg-model-chip" data-action="open-inquiry" data-intent="${html(activeSolution.title)}" data-message="希望了解「${html(grp.title)} - ${html(item)}」的具体配置、供货周期与方案评估。">${html(item)}</button>`;
                      }).join('')}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </section>
    ` : ''}

    <section class="fg-section fg-band-subtle">
      <div class="fg-wrap">
        <div class="fg-section-head">
          <div>
            <h2>硬件整机与核心产品</h2>
            <p>${html(g.productDisclaimer || '整机外观为概念示意，具体品牌、型号与配置按项目需求确认。')}</p>
          </div>
          ${categories.length ? `
            <div class="fg-filter-row" role="tablist" aria-label="按产品分类筛选">
              <button type="button" role="tab" aria-selected="${activeCatKey === 'all' ? 'true' : 'false'}" class="fg-filter-chip ${activeCatKey === 'all' ? 'is-active' : ''}" data-action="products-category" data-category="all">全部整机</button>
              ${categories.map((cat) => `
                <button type="button" role="tab" aria-selected="${activeCatKey === cat.key ? 'true' : 'false'}" class="fg-filter-chip ${activeCatKey === cat.key ? 'is-active' : ''}" data-action="products-category" data-category="${html(cat.key)}">${html(cat.name)}</button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        ${visibleProducts.length ? `
          <div class="fg-product-grid">
            ${visibleProducts.map((p) => `
              <article class="fg-panel fg-product-card">
                <div class="fg-product-visual">${productIllustration(p)}</div>
                <div class="fg-product-body">
                  <div class="fg-pill-row">
                    ${p.tag ? `<span class="fg-pill is-accent">${html(p.tag)}</span>` : ''}
                    ${p.brand ? `<span class="fg-pill is-subtle">${html(p.brand)}</span>` : ''}
                  </div>
                  <h3>${html(p.name)}</h3>
                  <p>${html(p.desc || '')}</p>
                  ${Array.isArray(p.features) && p.features.length ? `
                    <ul class="fg-check-list">
                      ${p.features.map((f) => `<li>${icon('check', 15)}<span>${html(f)}</span></li>`).join('')}
                    </ul>
                  ` : ''}
                  ${p.uses ? `<div class="fg-product-uses">适用方向：${html(p.uses)}</div>` : ''}
                  <div class="fg-product-actions">
                    <button type="button" class="fg-btn fg-btn-secondary fg-btn-sm" data-action="open-product-detail" data-product-id="${html(p.id)}">查看详情</button>
                    <button type="button" class="fg-btn fg-btn-primary fg-btn-sm" data-action="inquire-product" data-product-name="${html(p.name)}">咨询配置</button>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        ` : `<div class="fg-panel fg-empty-state"><p>当前分类暂无已上架整机，可切换到全部整机或直接咨询定制方案。</p></div>`}

        ${taobao || douyin ? `
          <div class="fg-panel fg-platform-bar fg-mt-md">
            <div>
              <strong>线上平台入口</strong>
              <p>您也可以通过以下外部平台入口浏览官方公开渠道信息。</p>
            </div>
            <div class="fg-platform-links">
              ${taobao ? `<a class="fg-btn fg-btn-secondary fg-btn-sm" href="${html(taobao)}" target="_blank" rel="noopener noreferrer">访问淘宝入口 ${icon('external', 14)}</a>` : ''}
              ${douyin ? `<a class="fg-btn fg-btn-secondary fg-btn-sm" href="${html(douyin)}" target="_blank" rel="noopener noreferrer">访问抖音入口 ${icon('external', 14)}</a>` : ''}
            </div>
          </div>
        ` : ''}
      </div>
    </section>

    ${steps.length ? `
      <section class="fg-section">
        <div class="fg-wrap">
          <div class="fg-section-head">
            <div>
              <h2>${html(page.deliveryTitle || '不只选硬件，更关注如何落地')}</h2>
              <p>${html(page.disclaimer || '展示的型号与品牌用于方案沟通，具体配置、供货与适配范围以实际评估为准。')}</p>
            </div>
          </div>
          <ol class="fg-pipeline">
            ${steps.map((s, idx) => `
              <li class="fg-panel fg-pipeline-step">
                <span class="fg-step-num fg-num">0${idx + 1}</span>
                <h3>${html(s.title)}</h3>
                <p>${html(s.desc)}</p>
              </li>
            `).join('')}
          </ol>
        </div>
      </section>
    ` : ''}
  `;
}

export function renderServicesPage() {
  const c = state.content || {};
  const page = c.pages?.services || {};
  const services = (c.services || []).filter((s) => s.published !== false);
  const activeId = state.servicesActiveId;

  return `
    <section class="fg-page-hero">
      <div class="fg-wrap fg-page-hero-row">
        <div>
          <h1>${html(page.heroTitle || '从部署到运维，全程为算力护航')}</h1>
          <p>${html(page.heroDesc || '围绕设备、平台与模型，组合适合业务阶段的技术服务。')}</p>
        </div>
        <div class="fg-page-hero-actions">
          <button type="button" class="fg-btn fg-btn-primary" data-action="open-inquiry" data-intent="算力集群运维与 GPU 维保">预约技术评估</button>
        </div>
      </div>
    </section>

    <section class="fg-section">
      <div class="fg-wrap">
        ${services.length ? `
          <div class="fg-anchor-strip">
            ${services.map((svc) => `
              <a class="fg-filter-chip ${activeId === svc.id ? 'is-active' : ''}" href="#/services?service=${encodeURIComponent(svc.id)}">${html(svc.name)}</a>
            `).join('')}
          </div>

          <div class="fg-services-grid">
            ${services.map((svc) => `
              <article id="service-${html(svc.id)}" class="fg-panel fg-service-card ${activeId === svc.id ? 'is-highlighted' : ''}">
                <div class="fg-service-card-head">
                  <div class="fg-service-mini-icon">${icon(svc.icon || 'shield', 22)}</div>
                  <div>
                    <h2>${html(svc.name)}</h2>
                    <p>${html(svc.desc || '')}</p>
                  </div>
                </div>
                ${Array.isArray(svc.items) && svc.items.length ? `
                  <ul class="fg-check-list">
                    ${svc.items.map((item) => `<li>${icon('check', 15)}<span>${html(item)}</span></li>`).join('')}
                  </ul>
                ` : ''}
                <div class="fg-service-card-foot">
                  <p class="fg-footnote">${html(svc.note || '服务范围与交付边界按项目评估确认。')}</p>
                  <button type="button" class="fg-btn fg-btn-secondary fg-btn-sm" data-action="open-inquiry" data-intent="${html(svc.name)}" data-message="希望咨询「${html(svc.name)}」的服务内容、响应方式与项目评估流程。">咨询此项服务</button>
                </div>
              </article>
            `).join('')}
          </div>
        ` : `<div class="fg-panel fg-empty-state"><p>当前暂无公开技术服务条目，欢迎直接联系我们沟通项目支持需求。</p></div>`}

        <div class="fg-panel fg-assurance-panel fg-mt-lg">
          <div class="fg-assurance-icon">${icon('shield', 26)}</div>
          <div>
            <h2>${html(page.assuranceTitle || '先评估，再承诺')}</h2>
            <p>${nl2br(page.assuranceDesc || '根据设备现状、业务负载与服务范围制定方案。\n响应时间、可用性目标、备机备件与驻场安排，以项目评估和双方合同为准。')}</p>
          </div>
          <button type="button" class="fg-btn fg-btn-primary" data-action="open-inquiry" data-intent="技术服务评估沟通">沟通服务方案</button>
        </div>
      </div>
    </section>
  `;
}

export function renderPartnersPage() {
  const c = state.content || {};
  const page = c.pages?.partners || {};
  const businesses = (c.businesses || []).filter((b) => b.published !== false);

  return `
    <section class="fg-page-hero">
      <div class="fg-wrap fg-page-hero-row">
        <div>
          <h1>${html(page.heroTitle || '与芯光同行，共拓算力新机遇')}</h1>
          <p>${html(page.heroDesc || '连接产品、技术与市场，让各自的优势成为共同的机会。')}</p>
        </div>
        <div class="fg-page-hero-actions">
          <button type="button" class="fg-btn fg-btn-primary" data-action="open-inquiry" data-intent="渠道与生态招商合作">${html(page.inviteButton || '申请成为合作伙伴')}</button>
        </div>
      </div>
    </section>

    <section class="fg-section">
      <div class="fg-wrap">
        <div class="fg-section-head">
          <div>
            <h2>${html(page.sectionTitle || '多一种连接，多一份可能')}</h2>
            <p>${html(page.sectionDesc || '面向不同类型的合作伙伴，共同探索适合的合作方式。')}</p>
          </div>
        </div>

        <div class="fg-partner-grid">
          ${businesses.map((b, idx) => `
            <article class="fg-panel fg-partner-card">
              <div class="fg-service-mini-icon">${icon(idx === 0 ? 'building' : idx === 1 ? 'layers' : 'network', 20)}</div>
              <h3>${html(b.name)}</h3>
              <p>${html(b.description || '')}</p>
              ${b.contactInfo ? `<div class="fg-partner-scope">${html(b.contactInfo)}</div>` : ''}
              <button type="button" class="fg-btn fg-btn-secondary fg-btn-sm" data-action="open-inquiry" data-intent="渠道与生态招商合作" data-message="意向合作方向：${html(b.name)}。请安排商务与技术对接。">对接此合作方向</button>
            </article>
          `).join('')}
        </div>
        <p class="fg-footnote fg-mt-md">${html(page.disclaimer || '合作范围、支持政策与商务条件以双方沟通确认为准。')}</p>
      </div>
    </section>

    ${renderBrandsAndCertsSection()}

    <section class="fg-section fg-cta-section">
      <div class="fg-wrap">
        <div class="fg-panel fg-cta-panel">
          <div>
            <h2>${html(page.inviteTitle || '合作，从一次交流开始')}</h2>
            <p>${nl2br(page.inviteDesc || '告诉我们您的优势领域和合作方向，一起寻找业务的下一个增长点。')}</p>
          </div>
          <button type="button" class="fg-btn fg-btn-primary fg-btn-lg" data-action="open-inquiry" data-intent="渠道与生态招商合作">${html(page.inviteButton || '申请成为合作伙伴')}</button>
        </div>
      </div>
    </section>
  `;
}

export function renderAboutPage() {
  const c = state.content || {};
  const page = c.pages?.about || {};
  const introImg = safeUrl(page.introImage, false) || '/assets/datacenter-hero.webp';
  const aboutGallery = (c.abouts || []).filter((x) => x.published !== false && safeUrl(x.imageUrl, false));
  const principles = Array.isArray(page.principles) ? page.principles : [];
  const businessAreas = Array.isArray(page.businessAreas) ? page.businessAreas : [];
  const supportAreas = Array.isArray(page.supportAreas) ? page.supportAreas : [];
  const industryNames = splitLines(page.industryNames);
  const milestones = Array.isArray(page.milestones) ? page.milestones : [];

  return `
    <section class="fg-page-hero">
      <div class="fg-wrap">
        <h1>${html(page.heroTitle || '以芯为基，让数智生长')}</h1>
        <p>${html(page.heroDesc || '从服务器整机到模型推理优化，从基础设施维保到算力集群运维。')}</p>
      </div>
    </section>

    <section class="fg-section">
      <div class="fg-wrap fg-about-split">
        <div class="fg-about-story">
          <h2>${nl2br(page.introTitle || '连接算力建设\n与持续运行')}</h2>
          <p class="fg-about-lead">${html(page.introLead || '')}</p>
          ${splitLines(page.introBody).map((para) => `<p>${html(para)}</p>`).join('')}
        </div>
        <div class="fg-panel fg-about-visual">
          <img src="${html(introImg)}" alt="芯光智数算力基础设施环境示意" loading="lazy" />
          <div class="fg-about-visual-caption">
            <strong>${nl2br(page.visualTitle || '算力建设有规划\n业务运行有支持')}</strong>
            <span>${html(page.visualNote || '整机交付 / 模型优化 / 持续运维')}</span>
          </div>
        </div>
      </div>

      ${aboutGallery.length ? `
        <div class="fg-wrap fg-mt-lg">
          <div class="fg-poster-grid">
            ${aboutGallery.map((item) => {
              const src = safeUrl(item.imageUrl, false);
              return `<button type="button" class="fg-poster-card" data-action="open-lightbox" data-src="${html(src)}" data-label="${html(item.description || '公司展示')}">
                <img src="${html(src)}" alt="${html(item.description || '公司展示')}" loading="lazy" />
                <span>${html(item.description || '')}</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      ` : ''}
    </section>

    ${principles.length ? `
      <section class="fg-section fg-band-subtle">
        <div class="fg-wrap">
          <div class="fg-section-head">
            <div>
              <h2>${html(page.principlesTitle || '以专业服务，回应实际需求')}</h2>
              <p>${html(page.principlesDesc || '')}</p>
            </div>
          </div>
          <div class="fg-three-col">
            ${principles.map((p) => `
              <article class="fg-panel fg-info-card">
                <h3>${html(p.title)}</h3>
                <p>${html(p.desc)}</p>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    ` : ''}

    ${businessAreas.length ? `
      <section class="fg-section">
        <div class="fg-wrap">
          <div class="fg-section-head">
            <div>
              <h2>${html(page.businessTitle || '我们的业务')}</h2>
              <p>${html(page.businessDesc || '')}</p>
            </div>
          </div>
          <div class="fg-three-col">
            ${businessAreas.map((b) => `
              <article class="fg-panel fg-area-card">
                <div class="fg-service-mini-icon">${icon(b.icon || 'server', 18)}</div>
                <h3>${html(b.title)}</h3>
                <p>${html(b.desc)}</p>
                <a class="fg-text-link" href="${html(safeUrl(b.link, true) || '#/products')}">${html(b.button || '查看详情')}</a>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    ` : ''}

    ${supportAreas.length ? `
      <section class="fg-section fg-band-subtle">
        <div class="fg-wrap">
          <div class="fg-section-head">
            <div>
              <h2>${nl2br(page.supportTitle || '不仅交付设备，也关注每一天的运行')}</h2>
              <p>${html(page.supportDesc || '')}</p>
            </div>
          </div>
          <div class="fg-four-col">
            ${supportAreas.map((s) => `
              <article class="fg-panel fg-info-card">
                <span class="fg-pill is-subtle">${html(s.label)}</span>
                <h3>${html(s.title)}</h3>
                <p>${html(s.desc)}</p>
              </article>
            `).join('')}
          </div>

          ${industryNames.length ? `
            <div class="fg-panel fg-industries-box fg-mt-lg">
              <div>
                <h3>${html(page.industryTitle || '面向多行业的技术需求')}</h3>
                <p>${html(page.industryDesc || '')}</p>
              </div>
              <div class="fg-tag-wrap">
                ${industryNames.map((n) => `<span class="fg-spec-tag">${html(n)}</span>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </section>
    ` : ''}

    ${milestones.length ? `
      <section class="fg-section">
        <div class="fg-wrap">
          <div class="fg-section-head">
            <div>
              <h2>${html(page.milestonesTitle || '项目动态')}</h2>
              <p>${html(page.milestonesDesc || '')}</p>
            </div>
          </div>
          <div class="fg-milestone-grid">
            ${milestones.map((m) => `
              <article class="fg-panel fg-milestone-card">
                <div class="fg-milestone-meta">
                  <time class="fg-num">${html(m.date || '')}</time>
                  ${m.tag ? `<span class="fg-pill is-subtle">${html(m.tag)}</span>` : ''}
                </div>
                <h3>${html(m.title)}</h3>
                <p>${html(m.desc)}</p>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    ` : ''}

    ${renderBrandsAndCertsSection()}
  `;
}

export function renderContactPage() {
  const c = state.content || {};
  const page = c.pages?.contact || {};
  const productsPage = c.pages?.products || {};
  const settings = c.settings || {};

  const phone = String(settings.phone || '').trim();
  const email = String(settings.email || '').trim();
  const address = String(settings.address || '').trim();
  const wecomName = String(settings.wecomName || '').trim();
  const wecomUrl = safeUrl(settings.wecomUrl, false);
  const wecomQr = safeUrl(settings.wecomQr, false);
  const taobao = safeUrl(productsPage.taobaoUrl, false);
  const douyin = safeUrl(productsPage.douyinUrl, false);

  return `
    <section class="fg-page-hero">
      <div class="fg-wrap">
        <h1>${html(page.heroTitle || '联系我们')}</h1>
        <p>${html(page.heroDesc || '直接联系芯光智数，聊聊您的业务与算力需求。')}</p>
      </div>
    </section>

    <section class="fg-section">
      <div class="fg-wrap fg-contact-layout">
        <div class="fg-contact-main">
          <h2>${nl2br(page.title || '选一种方便的方式\n与我们交流')}</h2>
          <p class="fg-about-lead">${html(page.desc || '整机配置、国产算力、模型推理优化与运维服务，欢迎直接来电或通过企业微信沟通。')}</p>

          <div class="fg-contact-cards">
            ${phone ? `
              <article class="fg-panel fg-contact-card">
                <div class="fg-service-mini-icon">${icon('phone', 20)}</div>
                <div>
                  <span class="fg-meta">业务联系电话</span>
                  <strong class="fg-contact-val fg-num"><a href="tel:${html(phone)}">${html(phone)}</a></strong>
                  <div class="fg-contact-card-actions">
                    <a class="fg-btn fg-btn-secondary fg-btn-xs" href="tel:${html(phone)}">立即拨打</a>
                    <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="copy-text" data-text="${html(phone)}" data-msg="已复制联系电话">${icon('copy', 13)} 复制号码</button>
                  </div>
                </div>
              </article>
            ` : ''}

            ${email ? `
              <article class="fg-panel fg-contact-card">
                <div class="fg-service-mini-icon">${icon('mail', 20)}</div>
                <div>
                  <span class="fg-meta">联系邮箱</span>
                  <strong class="fg-contact-val"><a href="mailto:${html(email)}">${html(email)}</a></strong>
                  <div class="fg-contact-card-actions">
                    <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="copy-text" data-text="${html(email)}" data-msg="已复制邮箱地址">${icon('copy', 13)} 复制邮箱</button>
                  </div>
                </div>
              </article>
            ` : ''}

            ${address ? `
              <article class="fg-panel fg-contact-card">
                <div class="fg-service-mini-icon">${icon('pin', 20)}</div>
                <div>
                  <span class="fg-meta">联系地址</span>
                  <strong class="fg-contact-val">${html(address)}</strong>
                </div>
              </article>
            ` : ''}

            ${wecomName || wecomUrl || wecomQr ? `
              <article class="fg-panel fg-contact-card">
                <div class="fg-service-mini-icon">${icon('spark', 20)}</div>
                <div>
                  <span class="fg-meta">企业微信</span>
                  <strong class="fg-contact-val">${html(wecomName || '芯光智数企业微信')}</strong>
                  <div class="fg-contact-card-actions">
                    ${wecomUrl ? `<a class="fg-btn fg-btn-secondary fg-btn-xs" href="${html(wecomUrl)}" target="_blank" rel="noopener noreferrer">打开企业微信 ${icon('external', 13)}</a>` : ''}
                    ${wecomQr ? `<button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="open-lightbox" data-src="${html(wecomQr)}" data-label="企业微信二维码">${icon('image', 13)} 查看二维码</button>` : ''}
                  </div>
                </div>
              </article>
            ` : ''}
          </div>

          ${taobao || douyin ? `
            <div class="fg-platform-links fg-mt-md">
              ${taobao ? `<a class="fg-btn fg-btn-secondary fg-btn-sm" href="${html(taobao)}" target="_blank" rel="noopener noreferrer">淘宝入口 ${icon('external', 14)}</a>` : ''}
              ${douyin ? `<a class="fg-btn fg-btn-secondary fg-btn-sm" href="${html(douyin)}" target="_blank" rel="noopener noreferrer">抖音入口 ${icon('external', 14)}</a>` : ''}
            </div>
          ` : ''}
        </div>

        <aside class="fg-panel fg-contact-cta-box">
          <span class="fg-pill is-accent">在线需求登记</span>
          <h3>提交配置与项目需求</h3>
          <p>${html(page.note || '也可以留下需求与联系方式，方便我们进一步了解您的项目。')}</p>
          <ul class="fg-check-list">
            <li>${icon('check', 15)}<span>支持 1–8 卡 GPU 租赁档期与包年/包月确认</span></li>
            <li>${icon('check', 15)}<span>支持整机现货、双卡/四卡水冷定制与国产算力选型</span></li>
            <li>${icon('check', 15)}<span>支持本地化部署、推理优化与集群维保评估</span></li>
          </ul>
          <button type="button" class="fg-btn fg-btn-primary fg-btn-lg fg-btn-block" data-action="open-inquiry" data-intent="算力与硬件咨询">${html(page.button || '填写业务需求')}</button>
          <p class="fg-footnote">本网站为 toB 展示与联系方式签单入口，不设客户注册/登录与在线支付；具体配置及报价以实际沟通为准。</p>
        </aside>
      </div>
    </section>
  `;
}
