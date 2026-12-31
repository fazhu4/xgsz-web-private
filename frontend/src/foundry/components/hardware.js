import { html } from '../../content-store.js';
import { safeUrl } from '../state.js';

// Category illustrations are only used inside the detail dialog.
export function hardwareView(item) {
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
  const poster = item.posters?.[0];
  const src = safeUrl(item.imageUrl, false) || safeUrl(poster?.thumb, false) || safeUrl(poster?.full, false);
  if (!src) return '';
  return `<img class="fg-mcard-thumb" src="${html(src)}" alt="" loading="lazy" />`;
}
