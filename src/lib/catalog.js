import { EDITORIAL } from './images';

export const formatPrice = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
export const productId = (p) => p?.id ?? p?._id;

export const FREE_SHIPPING_THRESHOLD = 1999;
export const SHIPPING_FEE = 99;
export const shippingFor = (subtotal) => (subtotal > FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : SHIPPING_FEE);

// Category display names (data keeps the original category values).
export const CATEGORY_LABELS = {
  Shirt: 'Shirts',
  Tshirt: 'T-Shirts & Polos',
  'Formal Pants': 'Trousers',
  Blazers: 'Blazers',
  Kurta: 'Kurtas',
  'Track Pants': 'Track Pants',
  Pajama: 'Pajamas',
};
export const categoryLabel = (c) => CATEGORY_LABELS[c] || c;

// Variant options by category. A product's own `sizes` / `colors` fields
// (if the admin adds them) always take precedence.
const SIZE_SETS = {
  'Formal Pants': ['28', '30', '32', '34', '36', '38'],
  Blazers: ['38', '40', '42', '44', '46'],
  default: ['S', 'M', 'L', 'XL', 'XXL'],
};
export const allSizesFor = (category) => SIZE_SETS[category] || SIZE_SETS.default;
// Sizes the admin can offer: letter-sized categories can also stock XXXL.
export const sizeOptionsFor = (category) => (SIZE_SETS[category] ? SIZE_SETS[category] : [...SIZE_SETS.default, 'XXXL']);
// A product's `sizes` field lists the sizes in stock. Without it every size
// in the category's range is available; a sold-out product has none.
export const availableSizesFor = (p) => {
  if (p?.inStock === false) return [];
  return Array.isArray(p?.sizes) ? p.sizes.map(String) : allSizesFor(p?.category);
};
// Every size to display: the category range plus any custom size the admin added.
export const sizeRangeFor = (p) => {
  const base = allSizesFor(p?.category);
  const own = Array.isArray(p?.sizes) ? p.sizes.map(String) : [];
  return [...base, ...own.filter((s) => !base.includes(s))];
};
export const sizesFor = availableSizesFor;

// Size-based pricing: product.sizePrices = { XL: 999, XXL: 1099, ... }.
// A size without its own price sells at the product's base price.
export const priceFor = (p, size) => {
  const v = Number(p?.sizePrices?.[size]);
  return size && v > 0 ? v : Number(p?.price) || 0;
};
export const priceRangeFor = (p) => {
  const sizes = availableSizesFor(p);
  const list = (sizes.length ? sizes : sizeRangeFor(p)).map((s) => priceFor(p, s));
  return { min: Math.min(...list), max: Math.max(...list) };
};
export const hasSizePricing = (p) => { const r = priceRangeFor(p); return r.min !== r.max; };
export const colorsFor = (p) => {
  if (Array.isArray(p?.colors) && p.colors.length) return p.colors.map((c) => (typeof c === 'string' ? { name: c, hex: '#A99A89' } : c));
  // No colour data on the product means one colourway: don't invent options.
  return [];
};

// Colourways sold as separate products (each with its own photos and price)
// share a colorFamily; each carries its own colorName and colorHex.
export const colorSiblings = (p, products = []) =>
  p?.colorFamily ? products.filter((x) => x.colorFamily === p.colorFamily && x.inStock !== false || productId(x) === productId(p)) : [];

export const discountPct = (p, price = p?.price) => {
  const mrp = Number(p?.originalPrice || p?.mrp);
  return mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
};

export const SIZE_GUIDE = {
  tops: {
    head: ['Size', 'Chest (in)', 'Length (in)', 'Shoulder (in)'],
    rows: [['S', '38', '27', '17'], ['M', '40', '28', '17.5'], ['L', '42', '29', '18'], ['XL', '44', '30', '18.5'], ['XXL', '46', '31', '19'], ['XXXL', '48', '32', '19.5']],
  },
  bottoms: {
    head: ['Waist', 'Waist (in)', 'Hip (in)', 'Inseam (in)'],
    rows: [['28', '28', '37', '30'], ['30', '30', '39', '31'], ['32', '32', '41', '31'], ['34', '34', '43', '32'], ['36', '36', '45', '32'], ['38', '38', '47', '32']],
  },
};
// A product can carry its own chart (product.sizeChart = { head, rows, image, note }):
// it always wins over the generic category guide.
export const sizeGuideFor = (p) => {
  if (Array.isArray(p?.sizeChart?.rows) && p.sizeChart.rows.length) return p.sizeChart;
  return p?.category === 'Formal Pants' ? SIZE_GUIDE.bottoms : SIZE_GUIDE.tops;
};

const text = (p) => `${p.name} ${p.description || ''}`.toLowerCase();

// Editorial collections → filters over the real catalogue.
export const COLLECTIONS = [
  { key: 'everyday', title: 'The Everyday Edit', kicker: 'Collection 01', image: EDITORIAL.everyday, blurb: 'Pieces that earn their place, day after day.', match: () => true },
  { key: 'shirts', title: 'Premium Shirts', kicker: 'Collection 02', image: EDITORIAL.shirts, blurb: 'Crisp collars. Soft hand. Quiet authority.', match: (p) => p.category === 'Shirt' },
  { key: 'tees', title: 'Essential Tees', kicker: 'Collection 03', image: EDITORIAL.tees, blurb: 'The foundation of every wardrobe.', match: (p) => p.category === 'Tshirt' && !text(p).includes('polo') },
  { key: 'polos', title: 'Modern Polos', kicker: 'Collection 04', image: EDITORIAL.polos, blurb: 'Pima cotton, cut close and clean.', match: (p) => text(p).includes('polo') },
  { key: 'trousers', title: 'Elevated Trousers', kicker: 'Collection 05', image: EDITORIAL.trousers, blurb: 'A sharper line from desk to dinner.', match: (p) => p.category === 'Formal Pants' },
  { key: 'denim', title: 'Contemporary Denim', kicker: 'Collection 06', image: EDITORIAL.denim, blurb: 'Raw indigo, considered fits.', match: (p) => /denim|jean/.test(text(p)) },
  { key: 'weekend', title: 'Weekend Wardrobe', kicker: 'Collection 07', image: EDITORIAL.weekend, blurb: 'Unhurried pieces for slower days.', match: (p) => ['Track Pants', 'Tshirt', 'Kurta'].includes(p.category) },
];

export const OCCASIONS = [
  { key: 'everyday', title: 'Everyday', image: EDITORIAL.casual, categories: ['Tshirt', 'Shirt', 'Track Pants'] },
  { key: 'office', title: 'Office', image: EDITORIAL.office, categories: ['Shirt', 'Formal Pants', 'Blazers'] },
  { key: 'weekend', title: 'Weekend', image: EDITORIAL.signatureB, categories: ['Tshirt', 'Track Pants', 'Kurta'] },
  { key: 'travel', title: 'Travel', image: EDITORIAL.travel, categories: ['Track Pants', 'Tshirt', 'Shirt'] },
  { key: 'evening', title: 'Evening', image: EDITORIAL.evening, categories: ['Blazers', 'Kurta', 'Shirt'] },
  { key: 'smart-casual', title: 'Smart Casual', image: EDITORIAL.smart, categories: ['Shirt', 'Blazers', 'Formal Pants'] },
];

export const SORTS = [
  { key: 'featured', label: 'Featured' },
  { key: 'newest', label: 'Newest' },
  { key: 'price-asc', label: 'Price: Low to High' },
  { key: 'price-desc', label: 'Price: High to Low' },
  { key: 'rating', label: 'Top Rated' },
];

export const sortProducts = (list, sort) => {
  const arr = [...list];
  const time = (p) => new Date(p.createdAt || p.updatedAt || 0).getTime();
  switch (sort) {
    case 'newest': return arr.sort((a, b) => time(b) - time(a));
    case 'price-asc': return arr.sort((a, b) => a.price - b.price);
    case 'price-desc': return arr.sort((a, b) => b.price - a.price);
    case 'rating': return arr.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    default: return arr;
  }
};

export const searchProducts = (list, q) => {
  const term = q.trim().toLowerCase();
  if (!term) return list;
  return list.filter((p) => `${p.name} ${p.category} ${categoryLabel(p.category)} ${p.description || ''} ${p.badge || ''}`.toLowerCase().includes(term));
};

// A product sold in several colourways appears once in a list (its first colour in
// the current order); the other colours are picked on the product page.
export const onePerFamily = (list) => {
  const seen = new Set();
  return list.filter((p) => { if (!p.colorFamily) return true; if (seen.has(p.colorFamily)) return false; seen.add(p.colorFamily); return true; });
};

// Products shown as "new" / "bestsellers" on the homepage.
export const newArrivals = (list) => onePerFamily(sortProducts(list.filter((p) => p.inStock !== false), 'newest')).slice(0, 8);
export const bestsellers = (list) => {
  const tagged = list.filter((p) => /best/i.test(p.badge || ''));
  const rest = sortProducts(list.filter((p) => !tagged.includes(p)), 'rating');
  return onePerFamily([...tagged, ...rest]).slice(0, 6);
};
