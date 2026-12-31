// Precision engineering icons & bespoke technical vector illustrations (zero external dependencies)

const UI_ICONS = {
  server: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="7" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="17" r="1" fill="currentColor" stroke="none"/><path d="M11 7h6M11 17h6"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><rect x="10" y="10" width="4" height="4" rx="0.5"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 18 9 5 9-5"/>',
  activity: '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z"/><path d="m9.5 12 1.8 1.8 3.6-3.8"/>',
  network: '<circle cx="12" cy="5" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M12 7.2V12m0 0-5.4 4.4M12 12l5.4 4.4"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.4-2.4 1.7-2.9Z"/>',
  building: '<path d="M4 21h16M6 21V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4"/>',
  phone: '<path d="M5.5 4h3l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5L16 14l4 1.5v3a1.5 1.5 0 0 1-1.5 1.5A15.5 15.5 0 0 1 4 5.5 1.5 1.5 0 0 1 5.5 4Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  pin: '<path d="M12 21s6-5.3 6-10.5A6 6 0 1 0 6 10.5C6 15.7 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  trend: '<path d="M3 17 9 11l4 3.5L21 6"/><path d="M16 6h5v5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="1.5"/><path d="M6 15H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h8.5A1.5 1.5 0 0 1 15 5v1"/>',
  check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
  close: '<path d="M6 6 18 18M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16"/>',
  external: '<path d="M14 5h5v5M19 5l-9 9M10 6H6a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 6 19h10a1.5 1.5 0 0 0 1.5-1.5v-4"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-4.5L7 20"/>',
};

export function icon(name, size = 18, className = '') {
  const body = UI_ICONS[name] || UI_ICONS.chip;
  return `<svg class="fg-ico ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function gpuRackIllustration() {
  return `<svg class="fg-svg-art" viewBox="0 0 560 220" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="八卡 GPU 服务器架构示意">
    <defs>
      <linearGradient id="fg-rack-glow" x1="0" y1="0" x2="560" y2="220" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="var(--fg-art-glow-1, var(--fg-art-accent, #1CE5D0))" stop-opacity="var(--fg-art-glow-opacity-1, 0.16)"/>
        <stop offset="60%" stop-color="var(--fg-art-glow-2, var(--fg-art-accent-2, #3B82F6))" stop-opacity="var(--fg-art-glow-opacity-2, 0.1)"/>
        <stop offset="100%" stop-color="var(--fg-art-bg, #0E1218)" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="fg-bus" x1="40" y1="110" x2="520" y2="110" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="var(--fg-art-accent, #1CE5D0)" stop-opacity="0.15"/>
        <stop offset="50%" stop-color="var(--fg-art-accent, #1CE5D0)" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="var(--fg-art-accent-2, #3B82F6)" stop-opacity="0.25"/>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="558" height="218" rx="10" fill="var(--fg-art-bg, #0B0F15)" stroke="var(--fg-art-line, rgba(255,255,255,0.1))"/>
    <rect x="1" y="1" width="558" height="218" rx="10" fill="url(#fg-rack-glow)"/>
    <path d="M24 38h512M24 182h512" stroke="var(--fg-art-line, rgba(255,255,255,0.08))" stroke-dasharray="3 4"/>
    <text x="28" y="26" fill="var(--fg-art-muted, #8FA3B8)" font-size="10.5" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">8x ACCELERATOR FABRIC · NVLink / PCIe Gen5 INTERCONNECT</text>
    <text x="458" y="26" fill="var(--fg-art-accent, #1CE5D0)" font-size="10.5" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">LIQUID / AIR READY</text>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const x = 30 + i * 63;
      return `
        <g transform="translate(${x}, 54)">
          <rect width="53" height="112" rx="6" fill="var(--fg-art-card, #121923)" stroke="var(--fg-art-accent, #1CE5D0)" stroke-opacity="${i % 2 === 0 ? '0.45' : '0.24'}"/>
          <rect x="7" y="10" width="39" height="44" rx="4" fill="var(--fg-art-inset, #0B1119)" stroke="var(--fg-art-line, rgba(255,255,255,0.1))"/>
          <path d="M13 20h27M13 28h27M13 36h27M13 44h18" stroke="var(--fg-art-accent, #1CE5D0)" stroke-opacity="${i % 2 === 0 ? '0.7' : '0.35'}" stroke-width="1.5"/>
          <circle cx="13" cy="68" r="2.5" fill="${i < 6 ? 'var(--fg-art-accent, #1CE5D0)' : 'var(--fg-art-accent-2, #3B82F6)'}"/>
          <rect x="20" y="65.5" width="24" height="5" rx="2" fill="var(--fg-art-bar, rgba(255,255,255,0.12))"/>
          <rect x="8" y="82" width="37" height="18" rx="3" fill="var(--fg-art-chip-bg, rgba(28,229,208,0.07))" stroke="var(--fg-art-accent, #1CE5D0)" stroke-opacity="0.22"/>
          <text x="26.5" y="94.5" text-anchor="middle" fill="var(--fg-art-sub, #D5E3F0)" font-size="9.5" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">GPU 0${i + 1}</text>
        </g>`;
    }).join('')}
    <path d="M56 172h448" stroke="url(#fg-bus)" stroke-width="2"/>
    <text x="28" y="202" fill="var(--fg-art-muted, #8FA3B8)" font-size="10.5" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">RTX 5090 / 4090 / PRO 6000 / H20 / H200</text>
    <text x="410" y="202" fill="var(--fg-art-muted, #9FB0C4)" font-size="10.5" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">256GB – 2TB DDR5 ECC</text>
  </svg>`;
}

export function domesticChipIllustration() {
  return `<svg class="fg-svg-art" viewBox="0 0 380 180" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="国产算力整机与软件栈适配示意">
    <rect x="1" y="1" width="378" height="178" rx="10" fill="var(--fg-art-bg, #0B0F15)" stroke="var(--fg-art-line, rgba(255,255,255,0.1))"/>
    <g stroke="var(--fg-art-accent-2, #3B82F6)" stroke-opacity="0.34" stroke-width="1.2">
      <path d="M56 90h64M260 90h64M190 26v24M190 130v24"/>
      <path d="M88 54l44 22M292 54l-44 22M88 126l44-22M292 126l-44-22"/>
    </g>
    <rect x="120" y="48" width="140" height="84" rx="8" fill="var(--fg-art-card, #121A26)" stroke="var(--fg-art-accent-2, #3B82F6)" stroke-opacity="0.7" stroke-width="1.5"/>
    <rect x="134" y="62" width="112" height="56" rx="5" fill="var(--fg-art-inset, #0C131E)" stroke="var(--fg-art-accent, #1CE5D0)" stroke-opacity="0.45"/>
    <text x="190" y="87" text-anchor="middle" fill="var(--fg-art-ink, #F1F5F9)" font-size="13" font-weight="600" font-family="var(--fg-font-sans, PingFang SC, Microsoft YaHei, sans-serif)">国产加速卡整机</text>
    <text x="190" y="106" text-anchor="middle" fill="var(--fg-art-accent, #1CE5D0)" font-size="10" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">DRIVER · CANN / ROCm · LLM</text>
    <circle cx="56" cy="90" r="4" fill="var(--fg-art-accent, #1CE5D0)"/><circle cx="324" cy="90" r="4" fill="var(--fg-art-accent, #1CE5D0)"/>
    <circle cx="88" cy="54" r="3" fill="var(--fg-art-accent-2, #3B82F6)"/><circle cx="292" cy="54" r="3" fill="var(--fg-art-accent-2, #3B82F6)"/>
    <circle cx="88" cy="126" r="3" fill="var(--fg-art-accent-2, #3B82F6)"/><circle cx="292" cy="126" r="3" fill="var(--fg-art-accent-2, #3B82F6)"/>
  </svg>`;
}

export function generalServerIllustration() {
  return `<svg class="fg-svg-art" viewBox="0 0 360 150" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="通用计算与存储服务器架构示意">
    <rect x="1" y="1" width="358" height="148" rx="10" fill="var(--fg-art-bg, #0B0F15)" stroke="var(--fg-art-line, rgba(255,255,255,0.1))"/>
    ${[0, 1, 2].map((row) => {
      const y = 20 + row * 39;
      return `
        <g transform="translate(20, ${y})">
          <rect width="320" height="30" rx="5" fill="var(--fg-art-card, #121822)" stroke="var(--fg-art-line, rgba(255,255,255,0.1))"/>
          <circle cx="16" cy="15" r="3" fill="${row === 0 ? 'var(--fg-art-accent, #1CE5D0)' : 'var(--fg-art-accent-2, #3B82F6)'}"/>
          <rect x="28" y="11" width="46" height="8" rx="2" fill="var(--fg-art-bar, rgba(255,255,255,0.1))"/>
          <rect x="84" y="9" width="16" height="12" rx="2" fill="var(--fg-art-chip-bg, rgba(28,229,208,0.15))" stroke="var(--fg-art-accent, #1CE5D0)" stroke-opacity="0.35"/>
          <rect x="106" y="9" width="16" height="12" rx="2" fill="var(--fg-art-chip-bg, rgba(28,229,208,0.15))" stroke="var(--fg-art-accent, #1CE5D0)" stroke-opacity="0.35"/>
          <rect x="128" y="9" width="16" height="12" rx="2" fill="var(--fg-art-chip-bg, rgba(28,229,208,0.15))" stroke="var(--fg-art-accent, #1CE5D0)" stroke-opacity="0.35"/>
          <rect x="150" y="9" width="16" height="12" rx="2" fill="var(--fg-art-bar, rgba(255,255,255,0.08))"/>
          <text x="306" y="19" text-anchor="end" fill="var(--fg-art-muted, #8FA3B8)" font-size="10" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">${row === 0 ? '2U COMPUTE' : row === 1 ? 'NVMe STORAGE' : 'REDUNDANT PSU'}</text>
        </g>`;
    }).join('')}
  </svg>`;
}

export function industryDiagram(index = 0) {
  const configs = [
    {
      title: 'AI 训练与推理集群链路',
      nodes: ['多卡 GPU 节点', '高速互联网络', '推理引擎与量化', '业务 API / Agent'],
      accent: 'var(--fg-art-accent, #1CE5D0)',
    },
    {
      title: '企业核心业务高可用架构',
      nodes: ['通算/存储整机', '虚拟化资源池', '数据迁移与备份', '持续维保与扩容'],
      accent: 'var(--fg-art-accent-2, #3B82F6)',
    },
    {
      title: '科研与教学多租户计算平台',
      nodes: ['异构算力底座', '容器与作业调度', '实验环境镜像', '培训与运行支持'],
      accent: 'var(--fg-art-accent, #1CE5D0)',
    },
    {
      title: '国产算力全栈适配路径',
      nodes: ['国产加速卡整机', '驱动与框架适配', '模型兼容性验证', '行业私有化落地'],
      accent: 'var(--fg-art-accent-2, #3B82F6)',
    },
  ];
  const cfg = configs[index % configs.length];
  return `<svg class="fg-svg-art" viewBox="0 0 600 176" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${cfg.title}">
    <rect x="1" y="1" width="598" height="174" rx="10" fill="var(--fg-art-bg, #0A0E14)" stroke="var(--fg-art-line, rgba(255,255,255,0.09))"/>
    <text x="18" y="28" fill="var(--fg-art-muted, #8FA3B8)" font-size="11" font-family="var(--fg-font-sans, PingFang SC, Microsoft YaHei, sans-serif)">${cfg.title}</text>
    <path d="M142 96h22M290 96h22M438 96h22" stroke="${cfg.accent}" stroke-width="1.8" stroke-dasharray="4 3"/>
    ${cfg.nodes.map((label, idx) => {
      const x = 16 + idx * 148;
      return `
        <g transform="translate(${x}, 54)">
          <rect width="126" height="84" rx="8" fill="var(--fg-art-card, #121822)" stroke="${idx === 0 || idx === 3 ? cfg.accent : 'var(--fg-art-line, rgba(255,255,255,0.14))'}" stroke-opacity="${idx === 0 || idx === 3 ? '0.6' : '1'}"/>
          <text x="14" y="24" fill="${cfg.accent}" font-size="10.5" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">STAGE 0${idx + 1}</text>
          <text x="14" y="54" fill="var(--fg-art-ink, #F1F5F9)" font-size="12" font-weight="600" font-family="var(--fg-font-sans, PingFang SC, Microsoft YaHei, sans-serif)">${label}</text>
          <rect x="14" y="66" width="${42 + idx * 12}" height="3" rx="1.5" fill="${cfg.accent}" fill-opacity="0.5"/>
        </g>`;
    }).join('')}
  </svg>`;
}

export function clusterArchitectureIllustration() {
  const layers = [
    { code: 'L4 · 运维保障', title: '巡检监测 · 液冷风冷维保 · 备件响应', accent: false },
    { code: 'L3 · 模型推理', title: '本地化部署 · 推理量化 · 并发调度调优', accent: true },
    { code: 'L2 · 互联网络', title: 'InfiniBand / RoCE · 存储池与集群组网', accent: false },
    { code: 'L1 · 算力硬件', title: 'GPU / 国产加速卡 / 通算整机交付上架', accent: true },
  ];
  return `<svg class="fg-svg-art fg-about-arch-svg" viewBox="0 0 560 350" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="芯光智数全栈算力基础设施交付架构图">
    <defs>
      <linearGradient id="fg-arch-glow" x1="0" y1="0" x2="560" y2="350" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="var(--fg-art-glow-1, var(--fg-art-accent, #1CE5D0))" stop-opacity="var(--fg-art-glow-opacity-1, 0.14)"/>
        <stop offset="100%" stop-color="var(--fg-art-bg, #0B0F15)" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="560" height="350" fill="var(--fg-art-bg, #0B0F15)"/>
    <rect width="560" height="350" fill="url(#fg-arch-glow)"/>
    <g stroke="var(--fg-art-line, rgba(255,255,255,0.08))" stroke-width="1">
      <path d="M28 52h504M28 318h504"/>
    </g>
    <text x="28" y="34" fill="var(--fg-art-muted, #8FA3B8)" font-size="11" font-weight="600" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)" letter-spacing="1.2">XINGUANG FULL-STACK INFRASTRUCTURE BLUEPRINT</text>
    <text x="532" y="34" text-anchor="end" fill="var(--fg-art-accent, #1CE5D0)" font-size="11" font-weight="600" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">DELIVERY · OPS</text>
    ${layers.map((layer, idx) => {
      const y = 72 + idx * 60;
      const stroke = layer.accent ? 'var(--fg-art-accent, #1CE5D0)' : 'var(--fg-art-line, rgba(255,255,255,0.14))';
      return `
        <g transform="translate(28, ${y})">
          <rect width="504" height="46" rx="6" fill="var(--fg-art-card, #121923)" stroke="${stroke}" stroke-opacity="${layer.accent ? '0.6' : '1'}"/>
          <rect x="12" y="11" width="112" height="24" rx="4" fill="var(--fg-art-inset, #0B1119)" stroke="${stroke}" stroke-opacity="0.4"/>
          <text x="68" y="27" text-anchor="middle" fill="${layer.accent ? 'var(--fg-art-accent, #1CE5D0)' : 'var(--fg-art-sub, #D5E3F0)'}" font-size="11" font-weight="600" font-family="var(--fg-font-sans, PingFang SC, Microsoft YaHei, sans-serif)">${layer.code}</text>
          <text x="142" y="27" fill="var(--fg-art-ink, #F1F5F9)" font-size="13" font-weight="600" font-family="var(--fg-font-sans, PingFang SC, Microsoft YaHei, sans-serif)">${layer.title}</text>
          <circle cx="484" cy="23" r="4" fill="${layer.accent ? 'var(--fg-art-accent, #1CE5D0)' : 'var(--fg-art-accent-2, #3B82F6)'}"/>
        </g>`;
    }).join('')}
    <text x="28" y="336" fill="var(--fg-art-muted, #8FA3B8)" font-size="10.5" font-family="var(--fg-font-sans, PingFang SC, Microsoft YaHei, sans-serif)">从单台整机选型到百卡集群落地，全周期工程交付</text>
    <text x="532" y="336" text-anchor="end" fill="var(--fg-art-muted, #8FA3B8)" font-size="10.5" font-family="var(--fg-font-num, Bahnschrift, Segoe UI, sans-serif)">GPU / DOMESTIC / GENERAL</text>
  </svg>`;
}
