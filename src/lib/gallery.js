import { assetUrl } from './api';

export const MAX_PHOTOS = 8;
let seq = 0;
export const galleryItem = (data) => ({ key: `g${++seq}`, label: '', ...data });

// Builds the admin's editable photo list from a saved product.
export const galleryFromProduct = (p) => {
  const urls = Array.isArray(p?.images) && p.images.length ? p.images : p?.image ? [p.image] : [];
  return urls.map((url, i) => galleryItem({ url, preview: assetUrl(url), label: p.imageLabels?.[i] || '' }));
};
