import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/market', '/products', '/services', '/partners', '/about', '/contact'];
const VIEWPORTS = [
  { name: '320px', width: 320, height: 680 },
  { name: '390px', width: 390, height: 844 },
  { name: '768px', width: 768, height: 1024 },
  { name: '1440px', width: 1440, height: 900 },
];

test.describe('Final Cloud 终极融合 7 页官网验收 (ui/final-cloud)', () => {
  test('首页交互式算力试算器实时联动报价并一键带入咨询弹窗', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/');

    // 验证首页官方线上渠道（淘宝/抖音入口）可见
    const channels = page.getByTestId('home-platform-channels');
    await expect(channels).toBeVisible();
    await expect(channels).toContainText('淘宝店铺入口');
    await expect(channels).toContainText('抖音官方入口');

    // 等待真实市场数据渲染
    const priceEl = page.getByTestId('home-calc-price');
    await expect(priceEl).toBeVisible();

    // 默认选中 RTX 5090 8卡包月 => 16,500
    await expect(priceEl).toContainText('16,500');

    // 切换至 RTX 4090D，8卡包月 => 7,300
    await page.locator('[data-action="home-calc-gpu"][data-gpu-id="gpu-4090d"]').click();
    await expect(priceEl).toContainText('7,300');

    // 切换 1卡包月 => ceil(7300/8) = 913
    await page.locator('[data-action="home-calc-cards"][data-cards="1"]').click();
    await expect(priceEl).toContainText('913');

    // 切换 8卡包年 => 7300 * 12 = 87,600
    await page.locator('[data-action="home-calc-cards"][data-cards="8"]').click();
    await page.locator('[data-action="home-calc-billing"][data-billing="yearly"]').click();
    await expect(priceEl).toContainText('87,600');

    // 一键带入咨询弹窗
    await page.locator('[data-action="home-calc-inquire"]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('textarea[name="message"]')).toHaveValue(/RTX 4090D/);
    await expect(dialog.locator('textarea[name="message"]')).toHaveValue(/87,600/);

    // 键盘 Escape 关闭弹窗
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('全部 7 个路由与旧链接 #/mini 无报错且 320/390/768/1440px 零横向溢出', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 验证旧链接 #/mini 回退到首页
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/mini');
    await expect(page.getByTestId('home-calc-readout')).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ROUTES) {
        await page.goto(`/#${route}`);
        await expect(page.locator('#main-content')).toBeVisible();
        await expect(page.locator('#main-content h1')).toBeVisible();

        const metrics = await page.evaluate(() => {
          const header = document.querySelector('.fg-header');
          const headerHeight = header ? header.getBoundingClientRect().height : 0;
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            headerHeight,
          };
        });

        expect(metrics.scrollWidth, `${route} @ ${vp.name} 存在横向溢出`).toBeLessThanOrEqual(metrics.innerWidth + 1);
        if (vp.width <= 768) {
          expect(metrics.headerHeight, `${route} @ ${vp.name} 移动端顶栏高度应小于 84px`).toBeLessThan(84);
        }
      }
    }

    expect(pageErrors).toEqual([]);
  });

  test('算力市场品类切换、八卡包年试算、90 天 SVG 走势图、计费规则弹窗与配置单联动', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/market?category=rental');

    await expect(page.locator('.fg-filter-card')).toBeVisible();
    await expect(page.locator('.fg-market-grid')).toBeVisible();
    await expect(page.getByTestId('market-card-gpu-4090d')).toBeVisible();

    // 验证「计费与报价规则」弹窗可打开并关闭
    await page.locator('[data-action="open-rules-modal"]').click();
    const rulesDialog = page.getByRole('dialog');
    await expect(rulesDialog).toBeVisible();
    await expect(rulesDialog).toContainText('计费与报价规则说明');
    await rulesDialog.getByRole('button', { name: '关闭计费规则弹窗' }).click();
    await expect(rulesDialog).toBeHidden();

    // 切换八卡 + 包年 => RTX 4090D 显示 87,600，且外层卡片无操作按钮行，点击卡片打开详情弹窗
    await page.locator('[data-action="market-cards"][data-cards="8"]').click();
    await page.locator('[data-action="market-billing"][data-billing="yearly"]').click();
    const card4090d = page.getByTestId('market-card-gpu-4090d');
    await expect(page.getByTestId('card-quote-gpu-4090d')).toContainText('87,600');
    await expect(card4090d.locator('.fg-mcard-actions')).toHaveCount(0);

    // 点卡片进入详情页卡片：展示规格与走势、加入清单和立即询价按钮
    await card4090d.click();
    const detailDialog = page.getByRole('dialog');
    await expect(detailDialog).toBeVisible();
    await expect(detailDialog).toContainText('RTX 4090D');
    await expect(detailDialog.getByTestId('detail-modal-price')).toContainText('87,600');
    await expect(detailDialog.locator('[data-action="add-rental-cart"]')).toBeVisible();
    await expect(detailDialog.locator('[data-action="inquire-rental-now"]')).toBeVisible();

    await expect(detailDialog.locator('svg.fg-chart-svg')).toBeVisible();

    // 在详情弹窗内加入配置单并关闭，验证底部配置条出现
    await detailDialog.locator('[data-action="add-rental-cart"]').click();
    await page.keyboard.press('Escape');
    await expect(detailDialog).toBeHidden();
    await expect(page.locator('.fg-cart-tray')).toBeVisible();
    await expect(page.locator('.fg-cart-tray')).toContainText('1');

    await expect(page.locator('[data-action="market-query-trend"], [data-action="market-hot-trend"]')).toHaveCount(0);
    const search = page.locator('#fg-market-search');
    await search.fill('RTX 5090');
    await search.press('Enter');
    await expect(card4090d).toHaveCount(0);
    await expect(page.locator('.fg-mcard').first()).toContainText('5090');
    await expect(page.getByTestId('market-trend-panel')).toHaveCount(0);

    // 清空关键词并在小时计费下输入小数 0.3 小时（夹紧 >= 1，避免 RangeError，8卡×1小时=11.12）
    await page.locator('[data-action="market-clear-search"]').click();
    await page.locator('[data-action="market-billing"][data-billing="hourly"]').click();
    const hoursInput = page.locator('[data-action="market-hours"]');
    await hoursInput.fill('0.3');
    await expect(page.getByTestId('card-quote-gpu-4090d')).toContainText('11.12');

    // 切换品类：整机出售（点击卡片进入详情页卡片，调整数量 + 勾选水冷 + 立即询价带入咨询）
    await page.locator('[data-action="market-category"][data-category="server"]').click();
    const h200Card = page.getByTestId('market-card-server-h200-pcie');
    await expect(h200Card).toBeVisible();
    await h200Card.click();
    const h200Detail = page.getByRole('dialog');
    await expect(h200Detail).toBeVisible();
    await h200Detail.locator('[data-action="market-sale-qty-step"][data-delta="1"]').click();
    await expect(h200Detail.getByTestId('detail-modal-price')).toContainText('920万');
    await h200Detail.locator('[data-action="market-sale-cooling"]').check();
    await h200Detail.locator('[data-action="inquire-market-item"]').click();
    const inquiryDialog = page.getByRole('dialog');
    await expect(inquiryDialog.locator('textarea[name="message"]')).toHaveValue(/采购数量：2 台/);
    await expect(inquiryDialog.locator('textarea[name="message"]')).toHaveValue(/水冷 \/ 液冷/);
    await page.keyboard.press('Escape');

    await page.locator('[data-action="market-category"][data-category="memory"]').click();
    await expect(page.getByTestId('market-card-memory-ddr5-64g-6400')).toBeVisible();

    await page.locator('[data-action="market-category"][data-category="token"]').click();
    await expect(page.locator('.fg-empty-state')).toContainText('即将上架');
  });

  test('市场硬件缩略图、原比例海报、左右配置和手机放大返回', async ({ page }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/#/market?category=rental');
      const card = page.getByTestId('market-card-gpu-4090d');
      const thumb = card.locator('img.fg-mcard-thumb');
      await expect(thumb).toHaveCSS('object-fit', 'contain');
      await thumb.evaluate(img => img.decode());
      const thumbBox = await thumb.boundingBox();
      expect(thumbBox.height).toBeGreaterThan(120);
      expect(thumbBox.width / thumbBox.height).toBeCloseTo(2 / 3, 2);
      await expect(thumb).toHaveAttribute('src', /watercool-2x4x-thumb.jpg$/);
      await expect(page.getByTestId('market-card-gpu-l20').locator('img')).toHaveCount(0);
      await card.click();
      const detail = page.locator('.fg-market-detail');
      await expect(detail.locator('.fg-chart-svg')).toBeVisible();
      const photo = detail.locator('.fg-detail-gallery img').first();
      await expect(photo).toHaveCSS('object-fit', 'contain');
      await photo.evaluate(img => img.decode());
      const image = await photo.boundingBox();
      const config = await detail.locator('.fg-detail-config').boundingBox();
      if (width > 720) expect(image.x + image.width).toBeLessThan(config.x);
      else expect(image.y + image.height).toBeLessThan(config.y);
      await detail.locator('[data-cards="3"]').click();
      await photo.click();
      await expect(page.locator('.fg-lightbox-media img')).toHaveAttribute('src', /-full.jpg$/);
      await expect(page.locator('[data-action="close-lightbox"]')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(detail.locator('[data-cards="3"]')).toHaveClass(/is-active/);
      await page.keyboard.press('Escape');
    }
  });

  test('未配图商品列表和详情都不展示示意图，配置占满可用宽度', async ({ page }) => {
    const items = { rental: 'gpu-l20', server: 'server-h200-pcie', gpu: 'sale-gpu-h200-pcie', memory: 'memory-ddr5-64g-6400' };
    for (const [category, id] of Object.entries(items)) {
      await page.goto('/#/market?category=' + category);
      const card = page.getByTestId('market-card-' + id);
      await expect(card).toBeVisible();
      await expect(card.locator('img')).toHaveCount(0);
      await card.click();
      const detail = page.locator('.fg-market-detail');
      await expect(detail).toBeVisible();
      await expect(detail.locator('.fg-detail-gallery, img')).toHaveCount(0);
      await expect(detail.locator('.fg-detail-options:only-child')).toBeVisible();
      await expect(detail.locator('.fg-detail-options')).toHaveCSS('grid-column-start', '1');
      await page.keyboard.press('Escape');
    }
  });

  test('缩略图返回 404 时留白，商品详情仍可打开', async ({ page }) => {
    const url = '**/poster-watercool-2x4x-thumb.jpg';
    await page.route(url, route => route.fulfill({ status: 404, body: '' }));
    const failed = page.waitForResponse(url);
    await page.goto('/#/market?category=rental');
    const card = page.getByTestId('market-card-gpu-4090d');
    await card.scrollIntoViewIfNeeded();
    expect((await failed).status()).toBe(404);
    await expect(card.locator('img')).toHaveCount(0);
    await card.click();
    await expect(page.locator('.fg-detail-gallery img')).toHaveAttribute('src', /-full.jpg$/);
  });

  test('多海报切换后调整数量保留当前图片', async ({ page }) => {
    await page.goto('/#/market?category=server');
    await page.getByTestId('market-card-server-v100-16g').click();
    const gallery = page.locator('.fg-detail-gallery');
    await expect(page.locator('.fg-market-detail .fg-chart-svg')).toBeVisible();
    await gallery.locator('img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
    await gallery.evaluate(el => { el.scrollLeft = el.clientWidth + 10; });
    const current = () => gallery.evaluate(el => Math.round(el.scrollLeft / el.clientWidth));
    await expect.poll(current).toBe(1);
    await page.locator('.fg-market-detail [data-delta="1"]').click();
    await expect.poll(current).toBe(1);
    await gallery.locator('button').nth(1).click();
    await page.keyboard.press('Escape');
    await expect.poll(current).toBe(1);
  });

  test('产品方案切换、咨询弹窗表单校验与无障碍跳过导航', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 840 });
    await page.goto('/#/products');

    // 切换业务方向
    await page.locator('[data-action="products-solution"][data-key="inference"]').click();
    await expect(page.getByTestId('products-solution-panel')).toContainText('Token 平台优化');

    await page.locator('[data-action="products-solution"][data-key="cluster"]').click();
    await expect(page.getByTestId('products-solution-panel')).toContainText('液冷维保');

    // 无障碍：Tab 聚焦到跳过导航链接
    await page.keyboard.press('Tab');
    const skipLink = page.locator('.fg-skip-link');
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toHaveAttribute('href', '#main-content');

    // 打开咨询弹窗并测试校验逻辑
    await page.locator('.fg-header [data-action="open-inquiry"]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const submitBtn = dialog.locator('button[type="submit"]');
    const isDemoDisabled = await submitBtn.isDisabled();
    if (!isDemoDisabled) {
      // 填无效短号码，触发 7-20 位电话校验提示
      await dialog.locator('input[name="name"]').fill('测试工程师');
      await dialog.locator('input[name="phone"]').fill('123');
      await dialog.locator('input[name="company"]').fill('测试单位');
      await dialog.locator('textarea[name="message"]').fill('测试咨询需求');
      await dialog.locator('input[name="consent"]').check();
      await submitBtn.click();
      await expect(dialog.locator('[role="alert"]')).toContainText('7–20');
    } else {
      await expect(dialog).toContainText('本地演示模式');
    }
  });

  test('7 页终极融合布局结构：关于我们动态置顶、技术服务双栏档案卡、联系我们双栏需求台', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 关于我们：项目动态置顶且位于公司简介上方，主次大卡可见
    await page.goto('/#/about');
    const milestonesSection = page.getByTestId('about-milestones-top');
    const introSection = page.getByTestId('about-intro-section');
    await expect(milestonesSection).toBeVisible();
    await expect(introSection).toBeVisible();
    await expect(milestonesSection.locator('.fg-milestone-feature')).toBeVisible();
    await expect(milestonesSection.locator('.fg-milestone-list-item').first()).toBeVisible();
    const milestonesBox = await milestonesSection.boundingBox();
    const introBox = await introSection.boundingBox();
    expect(milestonesBox && introBox).toBeTruthy();
    expect(milestonesBox.y).toBeLessThan(introBox.y);

    // 技术服务：F 式双栏档案卡与底部承诺横幅
    await page.goto('/#/services');
    await expect(page.locator('.fg-srv-dossier').first()).toBeVisible();
    expect(await page.locator('.fg-srv-dossier').count()).toBeGreaterThanOrEqual(4);
    await expect(page.locator('.fg-assurance-banner')).toBeVisible();

    // 联系我们：F 式双栏直连目录与在线需求单面板
    await page.goto('/#/contact');
    await expect(page.locator('.fg-contact-directory')).toBeVisible();
    await expect(page.locator('.fg-contact-desk')).toBeVisible();
    await expect(page.locator('.fg-contact-desk')).toContainText('提交业务需求单');
  });
});
