import { html } from '../../content-store.js';
import { safeUrl } from '../state.js';

export function hardwarePhotos(item) {
  const posters = Array.isArray(item.posters) ? item.posters : [];
  const photos = posters.flatMap(p => {
    const thumb = safeUrl(p?.thumb, false);
    const src = safeUrl(p?.full, false) || thumb;
    return src ? [{ src, thumb: thumb || src, label: p.label || item.name }] : [];
  });
  const cover = safeUrl(item.imageUrl, false);
  if (!photos.length && cover) photos.push({ src: cover, thumb: cover, label: item.name });
  return photos;
}

export function hardwareImage({ src, label }) {
  return `<img class="fg-hardware-photo" src="${html(src)}" alt="${html(label)}" loading="lazy" />`;
}

export function hardwareThumb(item) {
  const src = safeUrl(item.imageUrl, false) || hardwarePhotos(item)[0]?.thumb;
  if (!src) return '';
  return `<img class="fg-mcard-thumb" src="${html(src)}" alt="" loading="lazy" />`;
}
