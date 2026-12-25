import { assetUrl } from './api';

const U = 'https://images.unsplash.com/';

// Responsive URL for an Unsplash photo id or an existing Unsplash URL.
export const unsplash = (idOrUrl, w = 1200, extra = '') => {
  const base = idOrUrl.startsWith('http') ? idOrUrl.split('?')[0] : `${U}${idOrUrl}`;
  return `${base}?auto=format&fit=crop&w=${w}&q=72${extra}`;
};

export const unsplashSet = (idOrUrl, widths = [480, 800, 1200, 1600]) =>
  widths.map((w) => `${unsplash(idOrUrl, w)} ${w}w`).join(', ');

// Product image + srcset; non-Unsplash (uploaded) images are served as-is.
export const productImage = (url, w = 800) => {
  if (!url) return '';
  if (url.includes('images.unsplash.com')) return unsplash(url, w);
  return assetUrl(url);
};
// Small preview: local product photos ship a matching "-thumb" file.
export const productThumb = (url) => {
  if (url && url.startsWith('/products/') && url.endsWith('.webp')) return url.replace(/\.webp$/, '-thumb.webp');
  return productImage(url, 240);
};
export const productSrcSet = (url) =>
  url && url.includes('images.unsplash.com') ? unsplashSet(url, [400, 700, 1000, 1400]) : undefined;

// Campaign photography (editorial imagery, not product shots).
export const EDITORIAL = {
  hero: 'photo-1622497170185-5d668f816a56',          // grey suit + sunglasses, stone staircase
  heroAlt: 'photo-1488161628813-04466f872be2',    // seated, ivory arch
  everyday: 'photo-1488161628813-04466f872be2',
  shirts: 'photo-1603252109303-2751441dd157',
  tees: 'photo-1521572163474-6864f9cf17ab',
  polos: 'photo-1622519407650-3df9883f76a5',
  trousers: 'photo-1584865288642-42078afe6942',
  denim: 'photo-1604176354204-9268737828e4',
  weekend: 'photo-1617114919297-3c8ddb01f599',
  signatureA: 'photo-1480455624313-e29b44bbfde1',
  signatureB: 'photo-1473966968600-fa801b869a1a',
  signatureC: 'photo-1593030761757-71fae45fa0e7',
  tailor: 'photo-1534126511673-b6899657816a',
  atelier: 'photo-1445205170230-053b83016050',
  shirtsFlat: 'photo-1602810318383-e386cc2a3ccf',
  leather: 'photo-1614252235316-8c857d38b5f4',
  office: 'photo-1620012253295-c15cc3e65df4',
  travel: 'photo-1548883354-94bcfe321cbb',
  evening: 'photo-1617127365659-c47fa864d8bc',
  smart: 'photo-1621072156002-e2fccdc0b176',
  casual: 'photo-1622445275463-afa2ab738c34',
  suit: 'photo-1507679799987-c73779587ccf',
};
