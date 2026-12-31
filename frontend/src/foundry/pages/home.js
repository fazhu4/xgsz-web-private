import { html } from '../../content-store.js';
import { billingModes, formatDisplayYuan, money, quoteGpu } from '../../market-pricing.js';
import { domesticChipIllustration, generalServerIllustration, gpuRackIllustration, icon, industryDiagram } from '../icons.js';
import { getCatalogItems, getRentalItems, getTrafficRate, safeUrl, state } from '../state.js';
import { nl2br, renderBrandsAndCertsSection, splitLines } from '../components/shell.js';

const HERO_HOT_IDS = ['gpu-5090', 'gpu-4090d', 'gpu-h20-96', 'gpu-h200', 'gpu-910b2'];

export function renderHomePage() {
  const c = state.content || {};
  const home = c.pages?.home || {};
  const productsPage = c.pages?.products || {};
  const aboutPage = c.pages?.about || {};
  const globalPage = c.pages?.global || {};
  const settings = c.settings || {};

  const carousels = (c.carousels || [])
    .filter((x) => x.published !== false && x.enabled !== false)
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

  const activeSlide = carousels.length ? carousels[state.homeCarouselIndex % carousels.length] : null;
  const heroBg = safeUrl(activeSlide?.imageUrl || home.heroImage, false) || '/assets/datacenter-hero.webp';
  const heroRedirect = safeUrl(activeSlide?.redirectUrl, true);

  // Live Hero GPU Estimator
  const rentals = getRentalItems();
  const hotGpus = HERO_HOT_IDS.map((id) => rentals.find((g) => g.id === id)).filter(Boolean);
  const estimatorList = hotGpus.length ? hotGpus : rentals.slice(0, 5);
  const selectedGpu = rentals.find((g) => g.id === state.homeCalcGpuId) || estimatorList[0] || null;
  const calcBilling = ['monthly', 'yearly', 'hourly'].includes(state.homeCalcBilling) ? state.homeCalcBilling : 'monthly';
  const calcCards = Math.min(8, Math.max(1, Number(state.homeCalcCards) || 8));
  const calcQuote = selectedGpu
    ? quoteGpu(selectedGpu, { cards: calcCards, billing: calcBilling, hours: 1, trafficRate: getTrafficRate() })
    : null;

  // Products & Solution groups for 12-col Asymmetric Bento
  const taobaoUrl = safeUrl(productsPage.taobaoUrl, false);
  const douyinUrl = safeUrl(productsPage.douyinUrl, false);
  const products = (c.products || []).filter((p) => p.published !== false);
  const gpuProduct = products.find((p) => p.category === 'gpu') || products[1] || products[0];
  const domesticProduct = products.find((p) => p.category === 'domestic') || products[2];
  const generalProduct = products.find((p) => p.category === 'general') || products[0];
  const solutionGroups = Array.isArray(productsPage.solutionGroups) ? productsPage.solutionGroups : [];
  const activeSolution = solutionGroups.find((g) => g.key === state.homeCapabilityKey) || solutionGroups[0] || null;
  const serverGroup = solutionGroups.find((g) => g.key === 'servers');
  const gpuModels = splitLines(serverGroup?.groups?.find((x) => /GPU/i.test(x.title))?.items || '5090\n4090\n5080\n5060 16G\nV100\nPRO 6000D\nPRO 5000\nPRO 6000');
  const domesticModels = splitLines(serverGroup?.groups?.find((x) => /国产/.test(x.title))?.items || '中昊芯英\n昆仑芯\n曦望\n沐曦');

  // Ticker data: Rental vs Server sale
  const serverSales = getCatalogItems('server');
  const tickerTab = state.homeTickerTab === 'server' ? 'server' : 'rental';

  // Steps, Industries, Services, Milestones
  const steps = Array.isArray(productsPage.steps) ? productsPage.steps : [];
  const industries = Array.isArray(home.industries) ? home.industries : [];
  const activeIndIdx = industries.length ? state.homeIndustryIndex % industries.length : 0;
  const activeIndustry = industries[activeIndIdx] || null;
  const services = (c.services || []).filter((s) => s.published !== false);
  const milestones = Array.isArray(aboutPage.milestones) ? aboutPage.milestones : [];

  return `
    <section class="fg-hero">
      <div class="fg-hero-bg" aria-hidden="true">
        <img class="fg-hero-bg-img" src="${html(heroBg)}" alt="" decoding="async" />
      </div>
      <div class="fg-hero-grid-overlay" aria-hidden="true"></div>

      <div class="fg-wrap fg-hero-layout">
        <div class="fg-hero-copy">
          <div class="fg-status-line">
            <span class="fg-live-dot" aria-hidden="true"></span>
            <span>${html(home.heroEyebrow || '以芯聚力 · 向光而行')}</span>
          </div>

          <h1 class="fg-hero-title">${nl2br(activeSlide?.title || home.heroTitle || '让每一份算力\n释放更大价值')}</h1>
          <p class="fg-hero-desc">${nl2br(home.heroDesc || '从服务器整机到模型推理优化\n芯光智数，为您的业务构建可靠的算力底座。')}</p>

          <div class="fg-hero-ctas">
            <a class="fg-btn fg-btn-primary fg-btn-lg" href="#/market?category=rental">进入算力市场报价</a>
            <button type="button" class="fg-btn fg-btn-secondary fg-btn-lg" data-action="open-inquiry" data-intent="算力租赁 / 服务器选型">${html(home.heroConsult || '与技术团队聊聊')}</button>
            ${heroRedirect ? `<a class="fg-btn fg-btn-ghost fg-btn-lg" href="${html(heroRedirect)}" ${heroRedirect.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>查看本期专题</a>` : ''}
          </div>

          <div class="fg-hero-domains">
            ${(home.capabilities || []).map((cap) => `
              <a class="fg-domain-link" href="${html(safeUrl(cap.link, true) || '#/products')}">
                ${icon(cap.icon || 'chip', 16)}
                <span>${html(cap.title)}</span>
              </a>
            `).join('')}
          </div>

          ${taobaoUrl || douyinUrl ? `
            <div class="fg-hero-channels" data-testid="home-platform-channels" aria-label="官方线上渠道入口">
              <span class="fg-hero-channels-label">官方线上渠道</span>
              <div class="fg-hero-channels-links">
                ${taobaoUrl ? `<a class="fg-channel-pill" href="${html(taobaoUrl)}" target="_blank" rel="noopener noreferrer">淘宝店铺入口 ${icon('external', 13)}</a>` : ''}
                ${douyinUrl ? `<a class="fg-channel-pill" href="${html(douyinUrl)}" target="_blank" rel="noopener noreferrer">抖音官方入口 ${icon('external', 13)}</a>` : ''}
              </div>
            </div>
          ` : ''}

          ${carousels.length > 1 ? `
            <div class="fg-carousel-bar" role="tablist" aria-label="首页轮播切换">
              ${carousels.map((slide, idx) => `
                <button type="button" class="fg-carousel-tab ${idx === (state.homeCarouselIndex % carousels.length) ? 'is-active' : ''}" data-action="home-slide" data-index="${idx}">
                  <span>${html(slide.title || `主题 ${idx + 1}`)}</span>
                </button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <aside class="fg-estimator" aria-label="在线算力租赁试算台">
          <div class="fg-estimator-head">
            <div>
              <strong>在线算力租赁试算</strong>
              <span>${rentals.length ? `直连官方 ${rentals.length} 款 GPU 价目表 · 即选即算` : '官方实时算力租赁价目表 · 即选即算'}</span>
            </div>
            <a class="fg-text-link" href="#/market?category=rental">${rentals.length ? `全部 ${rentals.length} 款` : '进入算力市场'}</a>
          </div>

          ${selectedGpu && calcQuote ? `
            <div class="fg-est-group">
              <span class="fg-est-label">热门卡型</span>
              <div class="fg-chip-grid" role="group" aria-label="选择 GPU 卡型">
                ${estimatorList.map((gpu) => `
                  <button type="button" class="fg-est-chip ${gpu.id === selectedGpu.id ? 'is-active' : ''}" data-action="home-calc-gpu" data-gpu-id="${html(gpu.id)}">
                    <strong>${html(gpu.name)}</strong>
                    <small class="fg-num">${html(gpu.memory)}G</small>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="fg-est-row">
              <div class="fg-est-group">
                <span class="fg-est-label">租赁卡数</span>
                <div class="fg-seg-cards" role="group" aria-label="选择租赁卡数">
                  ${[1, 2, 4, 8].map((n) => `
                    <button type="button" class="fg-seg-btn fg-num ${calcCards === n ? 'is-active' : ''}" data-action="home-calc-cards" data-cards="${n}">${n}卡</button>
                  `).join('')}
                </div>
              </div>

              <div class="fg-est-group">
                <span class="fg-est-label">计费方式</span>
                <div class="fg-seg-billing" role="group" aria-label="选择计费方式">
                  ${['monthly', 'yearly', 'hourly'].map((mode) => `
                    <button type="button" class="fg-seg-btn ${calcBilling === mode ? 'is-active' : ''}" data-action="home-calc-billing" data-billing="${mode}">${html(billingModes[mode].label)}</button>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="fg-est-readout" data-testid="home-calc-readout">
              <div class="fg-est-readout-top">
                <div>
                  <span class="fg-est-selected">${html(selectedGpu.brand)} · ${html(selectedGpu.name)}（${html(selectedGpu.memory)}G）× ${calcCards}卡</span>
                  <div class="fg-est-price fg-num" data-testid="home-calc-price">
                    <span class="fg-currency">¥</span>${html(money(calcQuote.total))}<small> / ${html(billingModes[calcBilling].unit)}</small>
                  </div>
                </div>
                <div class="fg-est-sub fg-num">
                  ${calcBilling === 'hourly'
                    ? `<span>单卡参考 ¥${html(money(selectedGpu.hourly))}/时</span>`
                    : calcQuote.wholeMachine
                      ? `<span>八卡整机固定报价</span><span>折合单卡 ¥${html(money(calcQuote.monthly))}/月</span>`
                      : `<span>单卡 ¥${html(money(calcQuote.monthly))}/月</span><span>八卡整机 ¥${html(money(selectedGpu.monthly8))}/月</span>`}
                </div>
              </div>
              <p class="fg-est-use">适用方向：${html(selectedGpu.use || '模型训练与推理')}${calcBilling === 'hourly' ? '（小时价为参考试算价）' : ''}</p>
            </div>

            <div class="fg-est-actions">
              <button type="button" class="fg-btn fg-btn-primary fg-btn-block" data-action="home-calc-inquire">按此配置发起咨询</button>
              <a class="fg-btn fg-btn-ghost fg-btn-block" href="#/market?category=rental">打开完整试算与 90 天走势</a>
            </div>
          ` : `
            <div class="fg-chart-empty">当前暂无公开租赁资源，请直接联系技术顾问获取报价。</div>
          `}
        </aside>
      </div>
    </section>

    <section class="fg-section">
      <div class="fg-wrap">
        <div class="fg-section-head">
          <div>
            <h2>${html(home.productsTitle || '从整机到交付，找到合适的算力方案')}</h2>
            <p>${html(home.productsDesc || '服务器整机、本地化部署、推理优化与集群保障，完整业务方向一站了解。')}</p>
          </div>
          <a class="fg-btn fg-btn-secondary fg-btn-sm" href="#/products">查看完整产品矩阵</a>
        </div>

        <div class="fg-bento">
          ${gpuProduct ? `
            <article class="fg-panel fg-bento-gpu">
              <div class="fg-bento-top">
                <div>
                  <span class="fg-pill is-accent">${html(gpuProduct.tag || '加速计算 · 面向 AI')}</span>
                  <h3>${html(gpuProduct.name)}</h3>
                  <p>${html(gpuProduct.desc)}</p>
                </div>
                <button type="button" class="fg-btn fg-btn-secondary fg-btn-sm" data-action="open-product-detail" data-product-id="${html(gpuProduct.id)}">查看配置说明</button>
              </div>
              ${gpuRackIllustration()}
              <div class="fg-model-chips" aria-label="可沟通 GPU 服务器型号">
                ${gpuModels.map((m) => `<a class="fg-model-chip" href="#/market?q=${encodeURIComponent(m)}">${html(m)}</a>`).join('')}
              </div>
            </article>
          ` : ''}

          ${domesticProduct ? `
            <article class="fg-panel fg-bento-domestic">
              <span class="fg-pill">${html(domesticProduct.tag || '国产算力 · 生态适配')}</span>
              <h3>${html(domesticProduct.name)}</h3>
              <p>${html(domesticProduct.desc)}</p>
              ${domesticChipIllustration()}
              <div class="fg-model-chips">
                ${domesticModels.map((m) => `<span class="fg-model-chip is-static">${html(m)}</span>`).join('')}
              </div>
              <div class="fg-bento-foot">
                <button type="button" class="fg-btn fg-btn-ghost fg-btn-sm" data-action="open-product-detail" data-product-id="${html(domesticProduct.id)}">查看生态适配详情</button>
                <a class="fg-text-link" href="#/products?category=domestic">进入国产算力</a>
              </div>
            </article>
          ` : ''}

          ${generalProduct ? `
            <article class="fg-panel fg-bento-general">
              <span class="fg-pill is-subtle">${html(generalProduct.tag || '稳定承载 · 灵活配置')}</span>
              <h3>${html(generalProduct.name)}</h3>
              <p>${html(generalProduct.desc)}</p>
              ${generalServerIllustration()}
              <div class="fg-bento-foot">
                <span class="fg-meta">${html(generalProduct.uses || '业务系统 / 数据存储 / 虚拟化')}</span>
                <button type="button" class="fg-text-link" data-action="open-product-detail" data-product-id="${html(generalProduct.id)}">规格说明</button>
              </div>
            </article>
          ` : ''}

          <article class="fg-panel fg-bento-solutions">
            <div class="fg-bento-sol-head">
              <div>
                <h3>四大核心业务方向</h3>
                <p>从硬件交付、本地化推理落盘到液冷与集群全生命周期维保。</p>
              </div>
              <div class="fg-sol-tabs" role="tablist" aria-label="核心业务方向切换">
                ${solutionGroups.map((g) => `
                  <button type="button" role="tab" aria-selected="${activeSolution && g.key === activeSolution.key ? 'true' : 'false'}" class="fg-tab-btn ${activeSolution && g.key === activeSolution.key ? 'is-active' : ''}" data-action="home-cap-tab" data-key="${html(g.key)}">
                    ${icon(g.icon || 'layers', 15)}
                    <span>${html(g.title)}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            ${activeSolution ? `
              <div class="fg-sol-panel">
                <p class="fg-sol-desc">${html(activeSolution.desc || '')}</p>
                <div class="fg-sol-groups">
                  ${(activeSolution.groups || []).map((grp) => `
                    <div class="fg-sol-group">
                      <h4>${html(grp.title)}</h4>
                      <div class="fg-tag-wrap">
                        ${splitLines(grp.items).map((item) => `<span class="fg-spec-tag">${html(item)}</span>`).join('')}
                      </div>
                    </div>
                  `).join('')}
                </div>
                <div class="fg-bento-foot">
                  <a class="fg-btn fg-btn-secondary fg-btn-sm" href="#/products?solution=${encodeURIComponent(activeSolution.key)}">查看「${html(activeSolution.title)}」方案</a>
                  <button type="button" class="fg-text-link" data-action="open-inquiry" data-intent="${html(activeSolution.title)}">咨询该方向落地细节</button>
                </div>
              </div>
            ` : ''}
          </article>
        </div>
      </div>
    </section>

    <section class="fg-section fg-band-subtle">
      <div class="fg-wrap">
        <div class="fg-section-head">
          <div>
            <h2>透明算力行情与整机现货</h2>
            <p>公开维护八卡包月基准价与整机现货清单，支持双卡/四卡水冷液冷定制。</p>
          </div>
          <div class="fg-ticker-switch" role="tablist" aria-label="切换行情类型">
            <button type="button" role="tab" aria-selected="${tickerTab === 'rental' ? 'true' : 'false'}" class="fg-tab-btn ${tickerTab === 'rental' ? 'is-active' : ''}" data-action="home-ticker-tab" data-tab="rental">算力租赁热门（${rentals.length}）</button>
            <button type="button" role="tab" aria-selected="${tickerTab === 'server' ? 'true' : 'false'}" class="fg-tab-btn ${tickerTab === 'server' ? 'is-active' : ''}" data-action="home-ticker-tab" data-tab="server">整机出售现货（${serverSales.length}）</button>
          </div>
        </div>

        <div class="fg-panel fg-ticker-table-wrap">
          ${tickerTab === 'rental' ? renderHomeRentalRows(rentals.slice(0, 7)) : renderHomeServerRows(serverSales.slice(0, 7))}
          <div class="fg-ticker-footer">
            <span>以上数据直连官方算力市场目录，支持 90 天历史价格走势查询与配置清单导出。</span>
            <a class="fg-btn fg-btn-primary fg-btn-sm" href="#/market?category=${tickerTab}">进入完整算力市场</a>
          </div>
        </div>
      </div>
    </section>

    <section class="fg-section">
      <div class="fg-wrap">
        <div class="fg-section-head">
          <div>
            <h2>工程化交付链路与行业场景</h2>
            <p>${html(home.industriesDesc || '以场景为起点，让技术融入真实的业务。')}</p>
          </div>
        </div>

        ${steps.length ? `
          <ol class="fg-pipeline" aria-label="项目交付流程">
            ${steps.map((step, i) => `
              <li class="fg-panel fg-pipeline-step">
                <span class="fg-step-num fg-num">0${i + 1}</span>
                <h3>${html(step.title)}</h3>
                <p>${html(step.desc)}</p>
              </li>
            `).join('')}
          </ol>
        ` : ''}

        ${activeIndustry ? `
          <div class="fg-industry-stage fg-panel">
            <div class="fg-industry-tabs" role="tablist" aria-label="行业场景切换">
              ${industries.map((ind, idx) => `
                <button type="button" role="tab" aria-selected="${idx === activeIndIdx ? 'true' : 'false'}" class="fg-ind-btn ${idx === activeIndIdx ? 'is-active' : ''}" data-action="home-industry-tab" data-index="${idx}">
                  ${icon(ind.icon || 'chip', 18)}
                  <span>
                    <strong>${html(ind.name)}</strong>
                    <small>${html(ind.tags || '')}</small>
                  </span>
                </button>
              `).join('')}
            </div>

            <div class="fg-industry-detail">
              <div class="fg-ind-copy">
                <span class="fg-pill is-accent">${html(activeIndustry.name)}</span>
                <h3>${html(activeIndustry.title)}</h3>
                <p>${html(activeIndustry.desc)}</p>
                <div class="fg-tag-wrap">
                  ${String(activeIndustry.tags || '').split('/').map((t) => t.trim()).filter(Boolean).map((t) => `<span class="fg-spec-tag">${html(t)}</span>`).join('')}
                </div>
              </div>
              <div class="fg-ind-diagram">${industryDiagram(activeIndIdx)}</div>
            </div>
          </div>
        ` : ''}

        ${services.length ? `
          <div class="fg-section-head fg-mt-lg">
            <div>
              <h2>${html(home.servicesTitle || '让算力落地，让价值持续')}</h2>
              <p>${html(home.servicesDesc || '覆盖部署、优化与运维的全流程服务。')}</p>
            </div>
            <a class="fg-btn fg-btn-secondary fg-btn-sm" href="#/services">全部技术服务</a>
          </div>
          <div class="fg-services-strip">
            ${services.map((svc) => `
              <a class="fg-panel fg-service-mini" href="#/services?service=${encodeURIComponent(svc.id)}">
                <div class="fg-service-mini-icon">${icon(svc.icon || 'shield', 20)}</div>
                <h3>${html(svc.name)}</h3>
                <p>${html(svc.desc)}</p>
                <span class="fg-service-mini-note">${html(svc.note || '按项目评估确定服务范围')}</span>
              </a>
            `).join('')}
          </div>
        ` : ''}
      </div>
    </section>

    ${renderBrandsAndCertsSection()}

    ${milestones.length ? `
      <section class="fg-section fg-band-subtle">
        <div class="fg-wrap">
          <div class="fg-section-head">
            <div>
              <h2>${html(aboutPage.milestonesTitle || '项目动态')}</h2>
              <p>${html(aboutPage.milestonesDesc || '了解项目交付、部署优化与持续服务的最新进展。')}</p>
            </div>
            <a class="fg-text-link" href="#/about">了解芯光智数</a>
          </div>
          <div class="fg-milestone-grid">
            ${milestones.slice(0, 4).map((m) => `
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

    <section class="fg-section fg-cta-section">
      <div class="fg-wrap">
        <div class="fg-panel fg-cta-panel">
          <div>
            <h2>${html(globalPage.ctaTitle || '下一程算力增长，与芯光同行')}</h2>
            <p>${html(globalPage.ctaDesc || '从一台服务器，到一套适合您的算力方案。')}</p>
          </div>
          <div class="fg-cta-actions">
            ${settings.phone ? `<a class="fg-btn fg-btn-secondary fg-btn-lg fg-num" href="tel:${html(settings.phone)}">${icon('phone', 16)} ${html(settings.phone)}</a>` : ''}
            <button type="button" class="fg-btn fg-btn-primary fg-btn-lg" data-action="open-inquiry" data-intent="算力方案整体沟通">${html(globalPage.ctaButton || '聊聊您的需求')}</button>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderHomeRentalRows(rows) {
  if (!rows.length) return '<div class="fg-chart-empty">暂无上架租赁资源</div>';
  return `
    <div class="fg-data-table" role="table" aria-label="算力租赁行情列表">
      <div class="fg-data-row is-head" role="row">
        <span role="columnheader">卡型与品牌</span>
        <span role="columnheader">单卡显存</span>
        <span role="columnheader">适用场景</span>
        <span role="columnheader">单卡包月</span>
        <span role="columnheader">八卡整机包月</span>
        <span role="columnheader">操作</span>
      </div>
      ${rows.map((gpu) => `
        <div class="fg-data-row" role="row">
          <div class="fg-cell-main" role="cell">
            <strong>${html(gpu.name)}</strong>
            <small>${html(gpu.brand)} · ${html(gpu.series || 'GPU')}</small>
          </div>
          <div class="fg-num" role="cell"><span class="fg-mobile-label">显存</span>${html(gpu.memory)} GB</div>
          <div class="fg-cell-use" role="cell">${html(gpu.use || 'AI 计算')}</div>
          <div class="fg-num" role="cell"><span class="fg-mobile-label">单卡月</span>¥${html(money(Math.ceil(gpu.monthly8 / 8)))}/月</div>
          <div class="fg-num fg-price-strong" role="cell"><span class="fg-mobile-label">八卡月</span>¥${html(money(gpu.monthly8))}/月</div>
          <div class="fg-cell-actions" role="cell">
            <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="open-market-detail" data-item-id="${html(gpu.id)}">详情与走势</button>
            <button type="button" class="fg-btn fg-btn-secondary fg-btn-xs" data-action="inquire-market-item" data-item-id="${html(gpu.id)}">询价</button>
          </div>
        </div>
      `).join('')}
    </div>`;
}

function renderHomeServerRows(rows) {
  if (!rows.length) return '<div class="fg-chart-empty">暂无上架整机资源</div>';
  return `
    <div class="fg-data-table" role="table" aria-label="整机出售现货列表">
      <div class="fg-data-row is-head" role="row">
        <span role="columnheader">整机型号</span>
        <span role="columnheader">显存 / 平台</span>
        <span role="columnheader">配置与定制说明</span>
        <span role="columnheader">库存</span>
        <span role="columnheader">参考售价</span>
        <span role="columnheader">操作</span>
      </div>
      ${rows.map((srv) => {
        const priceStr = srv.priceMode === 'fixed' && srv.price != null ? `¥${formatDisplayYuan(srv.price)}` : '询价确认';
        return `
        <div class="fg-data-row" role="row">
          <div class="fg-cell-main" role="cell">
            <strong>${html(srv.name)}</strong>
            <small>${html(srv.brand)}</small>
          </div>
          <div class="fg-num" role="cell"><span class="fg-mobile-label">规格</span>${srv.memory ? `${html(srv.memory)}G · ` : ''}${html(srv.specs?.chassis || srv.series || '')}</div>
          <div class="fg-cell-use" role="cell">${html(srv.specs?.systemMemory || '')}${srv.specs?.warranty ? ` · ${html(srv.specs.warranty)}` : ''} · 支持双卡/四卡水冷</div>
          <div class="fg-num" role="cell"><span class="fg-mobile-label">库存</span>${srv.stockQty != null ? `${html(srv.stockQty)} ${html(srv.stockUnit || '台')}` : '询期'}</div>
          <div class="fg-num fg-price-strong" role="cell"><span class="fg-mobile-label">参考价</span>${html(priceStr)}</div>
          <div class="fg-cell-actions" role="cell">
            <button type="button" class="fg-btn fg-btn-ghost fg-btn-xs" data-action="open-market-detail" data-item-id="${html(srv.id)}">详情</button>
            <button type="button" class="fg-btn fg-btn-secondary fg-btn-xs" data-action="inquire-market-item" data-item-id="${html(srv.id)}">询价</button>
          </div>
        </div>`;
      }).join('')}
    </div>`;
}
