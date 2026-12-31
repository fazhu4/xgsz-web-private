import { html } from '../../content-store.js';
import { safeUrl } from '../state.js';

// These local posters share a fixed template. Only frame the hardware band
// on list cards. Never apply the crop to a custom photo or the full poster.
export function hardwareView(item) {
  const src = safeUrl(item.imageUrl, false);
  const poster = /^\/assets\/posters\/poster-([\w-]+)-(?:thumb|full)\.jpg$/.exec(src);
  if (poster) {
    const kind = poster[1].startsWith('watercool') ? 'cooling' :
      poster[1].startsWith('v100') ? 'v100' : 'rack';
    return { src, kind, label: '整机参考图' };
  }
  if (src) return { src, kind: 'photo', label: item.name };
  if (item.category === 'gpu' || item.category === 'memory') {
    return { src: '/assets/hardware-reference.png', kind: item.category,
      label: item.category === 'gpu' ? '显卡示意图' : '内存条示意图' };
  }
  return { src: '/assets/posters/poster-5090-8x-full.jpg', kind: 'rack', label: '整机示意图' };
}

export function hardwareImage({ src, kind, label }) {
  return `<img class="fg-hardware fg-hardware-${html(kind)}" src="${html(src)}" alt="${html(label)}" loading="lazy" />`;
}

export function hardwareThumb(item) {
  const view = hardwareView(item);
  return `<div class="fg-mcard-thumb" aria-hidden="true">
    ${hardwareImage(view)}
    ${view.kind === 'photo' ? '' : `<small>${html(view.label)}</small>`}
  </div>`;
}
