import { api, html } from '../../content-store.js';
import { billingModes, formatDisplayYuan, money, quoteGpu } from '../../market-pricing.js';
import { renderPriceHistoryChart } from '../chart.js';
import { icon } from '../icons.js';
import { IS_DEMO, closeDetailModal, closeInquiry, closeLightbox, copyToClipboard, getSaleQty, getTrafficRate, isCoolingSelected, safeUrl, showToast, state, triggerRender } from '../state.js';
import { getGlobalPages, getSettings } from './shell.js';

const INTENT_OPTIONS = [
  '算力租赁 / GPU 选型',
  '服务器整机采购与定制',
  '国产算力整机与生态适配',
  '本地化部署 / 推理优化',
  '算力集群运维与 GPU 维保',
  '显卡 / 内存条批量询价',
  '渠道与生态招商合作',
  '其他业务咨询',
];

let inquirySubmitSeq = 0;

function generateRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function renderInquiryModal() {
  if (!state.inquiryOpen) return '';
  const settings = getSettings();
  const phone = String(settings.phone || '').trim();
  const draft = state.inquiryDraft || state.inquiryPrefill || {};
  const intentVal = draft.intent || INTENT_OPTIONS[0];
  const hasCustomIntent = intentVal && !INTENT_OPTIONS.includes(intentVal);

  return `
    <div class="fg-modal-backdrop" data-action="close-inquiry-backdrop">
      <div class="fg-modal fg-inquiry-modal" role="dialog" aria-modal="true" aria-labelledby="fg-inquiry-title">
        <div class="fg-modal-head">
          <div>
            <h2 id="fg-inquiry-title">在线业务咨询</h2>
            <p>留下您的配置方向与联系方式，技术顾问将按实际需求跟进确认方案与报价。</p>
          </div>
          <button type="button" class="fg-icon-btn" data-action="close-inquiry" aria-label="关闭咨询窗口">${icon('close', 18)}</button>
        </div>

        <div class="fg-modal-body">
          ${IS_DEMO ? `
            <div class="fg-banner-notice is-warn" role="note">
              <strong>本地演示模式：</strong>当前为只读静态演示，在线表单提交已禁用、不会写入数据库。您可复制填写的需求摘要，或直接联系技术团队${phone ? `（电话：<span class="fg-num">${html(phone)}</span>）` : ''}。
            </div>
          ` : ''}

          ${state.inquiryReceipt ? `
            <div class="fg-receipt-box" role="status" aria-live="polite">
              <div class="fg-receipt-badge">${icon('check', 18)} 已收到您的咨询需求</div>
              <dl class="fg-kv-list">
                <div><dt>回执编号</dt><dd class="fg-num">${html(state.inquiryReceipt.id)}</dd></div>
                <div><dt>提交时间</dt><dd class="fg-num">${html(state.inquiryReceipt.date)}</dd></div>
                <div><dt>当前状态</dt><dd>待顾问联系</dd></div>
              </dl>
              <div class="fg-receipt-actions">
                <button type="button" class="fg-btn fg-btn-secondary" data-action="download-receipt">${icon('download', 15)} 导出回执 JSON</button>
                <button type="button" class="fg-btn fg-btn-primary" data-action="close-inquiry">完成并返回</button>
              </div>
            </div>
          ` : `
            <form id="fg-inquiry-form" class="fg-form" novalidate>
              <div class="fg-form-grid">
                <label class="fg-field">
                  <span>联系人 <em>*</em></span>
                  <input type="text" name="name" maxlength="100" required value="${html(draft.name || '')}" placeholder="您的称呼" autocomplete="name" />
                </label>
                <label class="fg-field">
                  <span>联系电话 <em>*</em></span>
                  <input type="tel" name="phone" maxlength="20" required value="${html(draft.phone || '')}" placeholder="7–20 位手机号或固话" autocomplete="tel" />
                </label>
              </div>

              <div class="fg-form-grid">
                <label class="fg-field">
                  <span>公司 / 单位名称 <em>*</em></span>
                  <input type="text" name="company" maxlength="200" required value="${html(draft.company || '')}" placeholder="企业、高校或研究机构名称" autocomplete="organization" />
                </label>
                <label class="fg-field">
                  <span>咨询方向 <em>*</em></span>
                  <select name="intent" required>
                    ${hasCustomIntent ? `<option value="${html(intentVal)}" selected>${html(intentVal)}</option>` : ''}
                    ${INTENT_OPTIONS.map((opt) => `<option value="${html(opt)}" ${opt === intentVal ? 'selected' : ''}>${html(opt)}</option>`).join('')}
                  </select>
                </label>
              </div>

              <label class="fg-field">
                <span>具体需求与配置说明 <em>*</em></span>
                <textarea name="message" rows="5" maxlength="4000" required placeholder="请简述 GPU 型号、卡数、租用周期、整机数量、模型部署或运维要求…">${html(draft.message || '')}</textarea>
              </label>

              <label class="fg-checkbox">
                <input type="checkbox" name="consent" ${draft.consent ? 'checked' : ''} required />
                <span>同意芯光智数仅就本次业务咨询与我联系，具体配置、档期及报价以实际沟通为准。</span>
              </label>

              <div class="fg-form-error" role="alert" ${state.inquiryError ? '' : 'hidden'}>${html(state.inquiryError || '')}</div>

              <div class="fg-modal-foot">
                <div class="fg-modal-foot-left">
                  ${phone ? `<a class="fg-inline-phone" href="tel:${html(phone)}">${icon('phone', 14)} 急单直拨 <span class="fg-num">${html(phone)}</span></a>` : ''}
                  ${IS_DEMO ? `<button type="button" class="fg-btn fg-btn-ghost fg-btn-sm" data-action="copy-draft-inquiry">${icon('copy', 14)} 复制需求文本</button>` : ''}
                </div>
                <div class="fg-modal-foot-right">
                  <button type="button" class="fg-btn fg-btn-ghost" data-action="close-inquiry">取消</button>
                  <button type="submit" class="fg-btn fg-btn-primary" ${IS_DEMO || state.inquirySubmitting ? 'disabled' : ''}>
                    ${IS_DEMO ? '本地预览不入库' : state.inquirySubmitting ? '正在提交…' : '提交咨询需求'}
                  </button>
                </div>
              </div>
            </form>
          `}
        </div>
      </div>
    </div>`;
}

export function syncInquiryDraftFromForm(form) {
  if (!form) return;
  const fd = new FormData(form);
  state.inquiryDraft = {
    name: String(fd.get('name') || ''),
    phone: String(fd.get('phone') || ''),
    company: String(fd.get('company') || ''),
    intent: String(fd.get('intent') || ''),
    message: String(fd.get('message') || ''),
    consent: fd.get('consent') === 'on',
  };
}

function updateInquiryFormUi(form, { submitting = false, error = '' } = {}) {
  if (!form || !form.isConnected) return;
  const errEl = form.querySelector('.fg-form-error');
  if (errEl) {
    errEl.textContent = error;
    errEl.hidden = !error;
  }
  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn && !IS_DEMO) {
    submitBtn.disabled = submitting;
    submitBtn.textContent = submitting ? '正在提交…' : '提交咨询需求';
  }
}

export async function handleInquirySubmit(form) {
  syncInquiryDraftFromForm(form);
  if (IS_DEMO) {
    state.inquiryError = '当前为本地演示模式，不保存咨询记录；请复制需求或直接致电沟通。';
    updateInquiryFormUi(form, { submitting: false, error: state.inquiryError });
    return;
  }

  const fd = new FormData(form);
  const payload = {
    name: String(fd.get('name') || '').trim(),
    phone: String(fd.get('phone') || '').trim().replace(/[\s-]/g, ''),
    company: String(fd.get('company') || '').trim(),
    intent: String(fd.get('intent') || '').trim(),
    message: String(fd.get('message') || '').trim(),
    consent: fd.get('consent') === 'on',
  };

  if (!payload.name) return failInquiry('请填写联系人姓名。', form, 'name');
  if (!/^[+]?[0-9]{7,20}$/.test(payload.phone)) return failInquiry('请填写 7–20 位有效联系电话（可含 + 号，不含其他符号）。', form, 'phone');
  if (!payload.company) return failInquiry('请填写公司或单位名称。', form, 'company');
  if (!payload.intent) return failInquiry('请选择咨询方向。', form, 'intent');
  if (!payload.message) return failInquiry('请填写具体需求说明。', form, 'message');
  if (!payload.consent) return failInquiry('请先勾选同意联系确认项。', form, 'consent');

  const signature = JSON.stringify([payload.name, payload.phone, payload.company, payload.intent, payload.message]);
  if (!state.inquiryRequestId || state.inquiryLastSignature !== signature) {
    state.inquiryRequestId = generateRequestId();
    state.inquiryLastSignature = signature;
  }

  const submitSession = state.inquirySessionId;
  const submitSeq = ++inquirySubmitSeq;
  const requestBody = { ...payload, clientRequestId: state.inquiryRequestId };

  state.inquirySubmitting = true;
  state.inquiryError = '';
  updateInquiryFormUi(form, { submitting: true, error: '' });

  try {
    const receipt = await api('/public/inquiries', {
      method: 'POST',
      body: JSON.stringify(requestBody),
    });
    if (!state.inquiryOpen || state.inquirySessionId !== submitSession || submitSeq !== inquirySubmitSeq) {
      return;
    }
    state.inquirySubmitting = false;
    state.inquiryReceipt = { ...receipt, payload };
    triggerRender();
    showToast('咨询已提交，技术顾问将尽快与您联系。', 'success');
  } catch (err) {
    if (!state.inquiryOpen || state.inquirySessionId !== submitSession || submitSeq !== inquirySubmitSeq) {
      return;
    }
    state.inquirySubmitting = false;
    state.inquiryError = err?.message || '提交失败，请稍后重试或直接致电联系。';
    updateInquiryFormUi(form, { submitting: false, error: state.inquiryError });
  }
}

function failInquiry(msg, form, fieldName) {
  state.inquiryError = msg;
  updateInquiryFormUi(form, { submitting: false, error: msg });
  const input = form.querySelector(`[name="${fieldName}"]`);
  if (input) input.focus();
}

export function downloadInquiryReceipt() {
  if (!state.inquiryReceipt) return;
  const blob = new Blob([JSON.stringify(state.inquiryReceipt, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `xgsz-inquiry-${state.inquiryReceipt.id || 'receipt'}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function copyDraftInquiry() {
  const form = document.getElementById('fg-inquiry-form');
  if (!form) return;
  const fd = new FormData(form);
  const lines = [
    '【芯光智数 · 业务咨询单】',
    `联系人：${fd.get('name') || '未填'}`,
    `电话：${fd.get('phone') || '未填'}`,
    `单位：${fd.get('company') || '未填'}`,
    `方向：${fd.get('intent') || '未填'}`,
    `说明：\n${fd.get('message') || '未填'}`,
  ];
  copyToClipboard(lines.join('\n'), '需求内容已复制，可直接发给顾问');
}

export function renderDetailModal() {
  const modal = state.detailModal;
  if (!modal) return '';
  const g = getGlobalPages();

  if (modal.type === 'product') {
    const p = modal.item;
    const imgs = [p.coverImage, ...(Array.isArray(p.detailImages) ? p.detailImages : [])].map((x) => safeUrl(x, false)).filter(Boolean);
    const features = Array.isArray(p.features) ? p.features : [];
    return `
      <div class="fg-modal-backdrop" data-action="close-detail-backdrop">
        <div class="fg-modal fg-detail-modal" role="dialog" aria-modal="true" aria-labelledby="fg-detail-title">
          <div class="fg-modal-head">
            <div>
              <span class="fg-pill">${html(p.tag || p.category || '整机方案')}</span>
              <h2 id="fg-detail-title">${html(p.name)}</h2>
              ${p.brand ? `<p class="fg-meta">品牌参考：${html(p.brand)}</p>` : ''}
            </div>
            <button type="button" class="fg-icon-btn" data-action="close-detail" aria-label="关闭详情">${icon('close', 18)}</button>
          </div>
          <div class="fg-modal-body">
            <p class="fg-detail-lead">${html(p.desc || '')}</p>
            ${features.length ? `
              <div class="fg-detail-block">
                <h3>关键配置与能力</h3>
                <ul class="fg-check-list">
                  ${features.map((f) => `<li>${icon('check', 15)}<span>${html(f)}</span></li>`).join('')}
                </ul>
              </div>` : ''}
            ${p.uses ? `<div class="fg-detail-block"><h3>适用场景</h3><p>${html(p.uses)}</p></div>` : ''}
            ${imgs.length ? `
              <div class="fg-detail-block">
                <h3>参考图片（点击查看大图）</h3>
                <div class="fg-poster-grid">
                  ${imgs.map((src, i) => `<button type="button" class="fg-poster-card" data-action="open-lightbox" data-src="${html(src)}" data-label="${html(p.name)} 参考图 ${i + 1}"><img src="${html(src)}" alt="${html(p.name)}" loading="lazy" /></button>`).join('')}
                </div>
              </div>` : ''}
            <p class="fg-footnote">${html(g.detailDisclaimer || '具体品牌、型号、配置与交付方式需经方案评估，图片为概念示意。')}</p>
          </div>
          <div class="fg-modal-foot">
            <button type="button" class="fg-btn fg-btn-ghost" data-action="close-detail">关闭</button>
            <button type="button" class="fg-btn fg-btn-primary" data-action="inquire-product" data-product-name="${html(p.name)}">咨询此机型方案</button>
          </div>
        </div>
      </div>`;
  }

  // Market item detail modal
  const it = modal.item;
  const isRental = it.category === 'rental';
  const specsObj = it.specs && typeof it.specs === 'object' ? Object.entries(it.specs).filter(([, v]) => String(v || '').trim()) : [];
  const specLabels = {
    systemMemory: '系统内存',
    chassis: '机头 / 平台',
    warranty: '维保政策',
    customizable: '定制能力',
    formFactor: '形态规格',
    vram: '单卡显存',
    ddr: '内存代数',
    capacity: '单条容量',
    speed: '频率规格',
    brands: '可选品牌',
  };
  const posters = Array.isArray(it.posters) ? it.posters.filter((p) => safeUrl(p?.thumb || p?.full, false)) : [];
  const fallbackImg = safeUrl(it.imageUrl, false);

  const trafficRate = getTrafficRate();
  const billing = Object.hasOwn(billingModes, state.marketBilling) ? state.marketBilling : 'monthly';
  const cards = Math.min(8, Math.max(1, Number(state.marketCards) || 8));
  const hours = Math.max(1, Math.round(Number(state.marketHours) || 24));
  const trafficGB = Math.max(1, Math.round(Number(state.marketTrafficGB) || 100));
  const rentalQuote = isRental ? quoteGpu(it, { cards, billing, hours, trafficGB, trafficRate }) : null;
  const rentalUnitSuffix = billing === 'hourly' ? `/ ${hours}小时` : billing === 'traffic' ? `/ ${trafficGB}GB` : `/ ${billingModes[billing].unit}`;

  const qty = !isRental ? getSaleQty(it.id) : 1;
  const qtyUnit = it.stockUnit || (it.category === 'memory' ? '条' : it.category === 'gpu' ? '张' : '台');
  const cooling = it.category === 'server' && isCoolingSelected(it.id);
  const round2 = (v) => Math.round((Number(v) + Number.EPSILON) * 100) / 100;
  const hasFixed = !isRental && it.priceMode === 'fixed' && it.price != null;
  const hasRange = !isRental && it.priceMode === 'range' && it.minPrice != null && it.maxPrice != null;
  const totalFixed = hasFixed ? round2(Number(it.price) * qty) : null;
  const totalMin = hasRange ? round2(Number(it.minPrice) * qty) : null;
  const totalMax = hasRange ? round2(Number(it.maxPrice) * qty) : null;

  const priceLine = isRental
    ? `¥${money(rentalQuote.total)} ${rentalUnitSuffix}（${billing === 'hourly' ? `${cards}卡·按小时 ${hours}h` : billing === 'traffic' ? `出网流量 ${trafficGB}GB` : `${cards}卡·${billingModes[billing].label}`} · 单卡 ¥${money(Math.ceil(it.monthly8 / 8))}/月）`
    : hasFixed
      ? `¥${formatDisplayYuan(totalFixed)}${qty > 1 ? ` / ${qty}${qtyUnit}（单价 ¥${money(it.price)}）` : `（精确：¥${money(it.price)} ${it.priceUnit || ''}）`}`
      : hasRange
        ? `¥${formatDisplayYuan(totalMin)} – ${formatDisplayYuan(totalMax)}${qty > 1 ? ` / ${qty}${qtyUnit}` : ` ${it.priceUnit || ''}`}`
        : `询价确认（采购数量 ${qty}${qtyUnit}，以最新渠道货期为准）`;

  return `
    <div class="fg-modal-backdrop" data-action="close-detail-backdrop">
      <div class="fg-modal fg-detail-modal" role="dialog" aria-modal="true" aria-labelledby="fg-detail-title">
        <div class="fg-modal-head">
          <div>
            <div class="fg-pill-row">
              <span class="fg-pill">${html(it.brand || '硬件资源')}</span>
              ${it.memory ? `<span class="fg-pill is-subtle fg-num">${html(it.memory)} GB</span>` : ''}
              ${it.stockQty != null ? `<span class="fg-pill is-accent fg-num">现货 ${html(it.stockQty)} ${html(qtyUnit)}</span>` : ''}
            </div>
            <h2 id="fg-detail-title">${html(it.name)}</h2>
            <p class="fg-detail-price fg-num" data-testid="detail-modal-price">${html(priceLine)}</p>
          </div>
          <button type="button" class="fg-icon-btn" data-action="close-detail" aria-label="关闭规格详情">${icon('close', 18)}</button>
        </div>

        <div class="fg-modal-body">
          ${it.use ? `<p class="fg-detail-lead">${html(it.use)}</p>` : ''}
          ${it.rentalNote ? `<div class="fg-banner-notice">${html(it.rentalNote)}</div>` : ''}

          ${isRental ? `
            <div class="fg-detail-config">
              <div class="fg-detail-config-row">
                <span class="fg-sale-label">计费方式</span>
                <div class="fg-mode-seg" role="group" aria-label="详情内选择计费模式">
                  ${Object.entries(billingModes).map(([key, info]) => `
                    <button type="button" class="fg-seg-btn ${billing === key ? 'is-active' : ''}" data-action="market-billing" data-billing="${key}">${html(info.label)}</button>
                  `).join('')}
                </div>
              </div>
              <div class="fg-detail-config-row">
                <span class="fg-sale-label">租用卡数</span>
                <div class="fg-cards-seg" role="group" aria-label="详情内选择卡数">
                  ${[1, 2, 4, 8].map((n) => `
                    <button type="button" class="fg-step-btn fg-num ${cards === n ? 'is-active' : ''}" data-action="market-cards" data-cards="${n}">${n}卡</button>
                  `).join('')}
                </div>
              </div>
            </div>
          ` : `
            <div class="fg-sale-controls">
              <div class="fg-sale-qty-row">
                <span class="fg-sale-label">采购数量（${html(qtyUnit)}）</span>
                <div class="fg-sale-stepper">
                  <button type="button" class="fg-icon-btn fg-qty-btn" data-action="market-sale-qty-step" data-item-id="${html(it.id)}" data-delta="-1" aria-label="减少 ${html(it.name)} 采购数量">${icon('minus', 14)}</button>
                  <input type="number" min="1" max="9999" step="1" value="${qty}" class="fg-sale-qty-input fg-num" data-action="market-sale-qty-input" data-item-id="${html(it.id)}" aria-label="${html(it.name)} 采购数量" />
                  <button type="button" class="fg-icon-btn fg-qty-btn" data-action="market-sale-qty-step" data-item-id="${html(it.id)}" data-delta="1" aria-label="增加 ${html(it.name)} 采购数量">${icon('plus', 14)}</button>
                </div>
              </div>
              ${it.category === 'server' ? `
                <label class="fg-cooling-check">
                  <input type="checkbox" ${cooling ? 'checked' : ''} data-action="market-sale-cooling" data-item-id="${html(it.id)}" />
                  <span>勾选定制双卡 / 四卡（水冷 / 液冷）方案</span>
                </label>
              ` : ''}
            </div>
          `}

          ${specsObj.length ? `
            <div class="fg-detail-block">
              <h3>规格参数</h3>
              <dl class="fg-spec-grid">
                ${specsObj.map(([k, v]) => `<div><dt>${html(specLabels[k] || k)}</dt><dd>${html(v)}</dd></div>`).join('')}
                ${it.priceDate ? `<div><dt>报价日期</dt><dd class="fg-num">${html(it.priceDate)}</dd></div>` : ''}
              </dl>
            </div>` : ''}

          <div class="fg-detail-block">
            ${modal.historyLoading
              ? '<div class="fg-chart-empty">正在读取近 90 天报价走势…</div>'
              : modal.historyError
                ? `<div class="fg-chart-empty">${html(modal.historyError)}</div>`
                : renderPriceHistoryChart(modal.historyData, { title: `${it.name} · 近 90 天价格走势`, compact: true, chartId: `detail-${it.id}` })}
          </div>

          ${posters.length ? `
            <div class="fg-detail-block">
              <h3>主机配置海报（点击查看大图）</h3>
              <div class="fg-poster-grid">
                ${posters.map((p) => {
                  const thumb = safeUrl(p.thumb || p.full, false);
                  const full = safeUrl(p.full || p.thumb, false);
                  return `<button type="button" class="fg-poster-card" data-action="open-lightbox" data-src="${html(full)}" data-label="${html(p.label || it.name)}">
                    <img src="${html(thumb)}" alt="${html(p.label || it.name)}" loading="lazy" />
                    <span>${html(p.label || '查看配置大图')}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>` : fallbackImg ? `
            <div class="fg-detail-block">
              <h3>参考视图</h3>
              <button type="button" class="fg-poster-card" data-action="open-lightbox" data-src="${html(fallbackImg)}" data-label="${html(it.name)}">
                <img src="${html(fallbackImg)}" alt="${html(it.name)}" loading="lazy" />
                <span>点击查看大图</span>
              </button>
            </div>` : ''}
        </div>

        <div class="fg-modal-foot">
          <div class="fg-modal-foot-left">
            <button type="button" class="fg-btn fg-btn-ghost" data-action="close-detail">关闭</button>
          </div>
          <div class="fg-modal-foot-right">
            <button type="button" class="fg-btn fg-btn-secondary" data-action="${isRental ? 'add-rental-cart' : 'add-catalog-cart'}" data-item-id="${html(it.id)}">${icon('plus', 15)} 加入清单</button>
            <button type="button" class="fg-btn fg-btn-primary" data-action="${isRental ? 'inquire-rental-now' : 'inquire-market-item'}" data-item-id="${html(it.id)}">立即询价</button>
          </div>
        </div>
      </div>
    </div>`;
}

export function renderRulesModal() {
  if (!state.rulesOpen) return '';
  const trafficRate = getTrafficRate();
  return `
    <div class="fg-modal-backdrop" data-action="close-rules-backdrop">
      <div class="fg-modal fg-rules-modal" role="dialog" aria-modal="true" aria-labelledby="fg-rules-title">
        <div class="fg-modal-head">
          <div>
            <span class="fg-pill is-accent">PRICING &amp; BILLING RULES</span>
            <h2 id="fg-rules-title">计费与报价规则说明</h2>
            <p>算力租赁试算口径、整机销售与定制水冷报价说明，最终配置以顾问确认为准。</p>
          </div>
          <button type="button" class="fg-icon-btn" data-action="close-rules-modal" aria-label="关闭计费规则弹窗">${icon('close', 18)}</button>
        </div>

        <div class="fg-modal-body">
          <div class="fg-rules-block">
            <h3>1. 算力租赁 · 包月 / 包年</h3>
            <p>以八卡整机月价为基准：单卡月价 = 八卡月价 ÷ 8（除不尽向上取整至元）；1–7 卡按单卡月价累计，8 卡直接使用整机固定月价。包年按对应月价 × 12 计算。</p>
          </div>
          <div class="fg-rules-block">
            <h3>2. 算力租赁 · 按小时 / 按流量（参考）</h3>
            <p>按小时计费 = 单卡小时参考价 × 所选卡数 × 预估时长（最小 1 小时，保留到分）；公网出网流量暂按 <strong class="fg-num">¥${html(money(trafficRate))} / GB</strong> 试算（最小 1 GB），仅按流量计费、不随 GPU 卡数重复计算，不含 GPU 租用费。</p>
          </div>
          <div class="fg-rules-block">
            <h3>3. 整机 / 显卡 / 内存条（销售与定制）</h3>
            <p>展示挂牌参考价与已确认库存，支持多台/多条数量联动试算；服务器整机支持勾选双卡 / 四卡（水冷 / 液冷）定制，具体维保期限以商品配置说明及商务确认为准；标示「询价确认」的型号可随时发起咨询获取实时渠道货期与报价。</p>
          </div>
        </div>

        <div class="fg-modal-foot">
          <button type="button" class="fg-btn fg-btn-ghost" data-action="close-rules-modal">关闭</button>
          <button type="button" class="fg-btn fg-btn-primary" data-action="open-inquiry-from-rules">咨询定制方案与档期</button>
        </div>
      </div>
    </div>`;
}

export function renderLightbox() {
  if (!state.lightbox) return '';
  return `
    <div class="fg-lightbox-backdrop" data-action="close-lightbox-backdrop" role="dialog" aria-modal="true" aria-label="${html(state.lightbox.label || '查看大图')}">
      <div class="fg-lightbox-inner">
        <div class="fg-lightbox-bar">
          <span>${html(state.lightbox.label || '高清配置视图')}</span>
          <button type="button" class="fg-icon-btn" data-action="close-lightbox" aria-label="关闭大图">${icon('close', 20)}</button>
        </div>
        <img class="fg-lightbox-img" src="${html(state.lightbox.src)}" alt="${html(state.lightbox.label || '')}" />
      </div>
    </div>`;
}
