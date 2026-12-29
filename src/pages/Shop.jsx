import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, X, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { Drawer, EASE, MaskText, useSeo } from '../components/ui';
import { COLLECTIONS, OCCASIONS, SORTS, categoryLabel, onePerFamily, productId, searchProducts, sortProducts } from '../lib/catalog';
import { unsplash } from '../lib/images';

const PRICE_BANDS = [
  { key: 'all', label: 'All prices', test: () => true },
  { key: 'u1000', label: 'Under ₹1,000', test: (p) => p.price < 1000 },
  { key: '1000-2500', label: '₹1,000 – ₹2,500', test: (p) => p.price >= 1000 && p.price <= 2500 },
  { key: '2500-5000', label: '₹2,500 – ₹5,000', test: (p) => p.price > 2500 && p.price <= 5000 },
  { key: 'o5000', label: 'Above ₹5,000', test: (p) => p.price > 5000 },
];

const FilterPanel = ({ params, set, categories }) => {
  const category = params.get('category') || 'All';
  const price = params.get('price') || 'all';
  const inStock = params.get('stock') === '1';
  return (
    <div className="space-y-10">
      <div>
        <p className="eyebrow mb-4">Category</p>
        <ul className="space-y-1">
          {['All', ...categories].map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => set({ category: c === 'All' ? null : c, collection: null, occasion: null })}
                className={`flex w-full items-center justify-between py-2 text-left text-sm transition-colors ${category === c ? 'font-semibold text-espresso' : 'text-walnut hover:text-espresso'}`}
              >
                {c === 'All' ? 'All products' : categoryLabel(c)}
                {category === c && <span className="h-1.5 w-1.5 rounded-full bg-mocha" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="eyebrow mb-4">Price</p>
        <ul className="space-y-1">
          {PRICE_BANDS.map((b) => (
            <li key={b.key}>
              <button type="button" onClick={() => set({ price: b.key === 'all' ? null : b.key })} className={`flex w-full items-center justify-between py-2 text-left text-sm ${price === b.key ? 'font-semibold text-espresso' : 'text-walnut hover:text-espresso'}`}>
                {b.label}
                {price === b.key && <span className="h-1.5 w-1.5 rounded-full bg-mocha" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <label className="flex cursor-pointer items-center gap-3 text-sm text-walnut">
        <input type="checkbox" checked={inStock} onChange={(e) => set({ stock: e.target.checked ? '1' : null })} className="h-4 w-4 accent-mocha" />
        In stock only
      </label>
      <div>
        <p className="eyebrow mb-4">Occasion</p>
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <button type="button" key={o.key} onClick={() => set({ occasion: params.get('occasion') === o.key ? null : o.key, category: null, collection: null })} className={`chip text-[0.68rem] ${params.get('occasion') === o.key ? 'chip-active' : ''}`}>
              {o.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const Shop = () => {
  const { products, categories, loading, productsError } = useStore();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'featured';
  const category = params.get('category');
  const collection = COLLECTIONS.find((c) => c.key === params.get('collection'));
  const occasion = OCCASIONS.find((o) => o.key === params.get('occasion'));
  const band = PRICE_BANDS.find((b) => b.key === params.get('price')) || PRICE_BANDS[0];
  const inStock = params.get('stock') === '1';

  const set = (updates) => {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([k, v]) => (v === null || v === '' ? next.delete(k) : next.set(k, v)));
    setParams(next, { replace: true });
  };

  const results = useMemo(() => {
    let list = products;
    if (category) list = list.filter((p) => p.category === category);
    if (collection) list = list.filter(collection.match);
    if (occasion) list = list.filter((p) => occasion.categories.includes(p.category));
    list = list.filter(band.test);
    if (inStock) list = list.filter((p) => p.inStock !== false);
    list = searchProducts(list, q);
    return onePerFamily(sortProducts(list, sort));
  }, [products, category, collection, occasion, band, inStock, q, sort]);

  const title = collection?.title || (occasion && `${occasion.title} Edit`) || (category && categoryLabel(category)) || (q && `“${q}”`) || (sort === 'newest' ? 'New Arrivals' : 'The Collection');
  const subtitle = collection?.blurb || (occasion && `Pieces chosen for ${occasion.title.toLowerCase()} — relaxed where it should be, sharp where it counts.`) || 'Refined essentials, designed with restraint and made to be lived in.';
  const banner = collection?.image || occasion?.image;
  useSeo(title.replace(/[“”]/g, ''), subtitle);

  const activeChips = [
    category && { k: 'category', label: categoryLabel(category) },
    collection && { k: 'collection', label: collection.title },
    occasion && { k: 'occasion', label: occasion.title },
    band.key !== 'all' && { k: 'price', label: band.label },
    inStock && { k: 'stock', label: 'In stock' },
    q && { k: 'q', label: `Search: ${q}` },
  ].filter(Boolean);

  return (
    <main className="pb-24">
      <header className="relative overflow-hidden pt-[6.75rem] lg:pt-[7.5rem]">
        <div className="frame grid items-end gap-8 pb-10 pt-10 lg:grid-cols-12 lg:pb-14 lg:pt-16">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-5">
              <Link to="/" className="hover:text-espresso">Home</Link> <span className="mx-2 text-line">/</span> Shop
            </p>
            <MaskText key={title} as="h1" lines={[title]} className="display-lg" animateOnMount />
            <p className="mt-5 max-w-lg text-walnut">{subtitle}</p>
          </div>
          {banner && (
            <motion.div key={banner} initial={{ clipPath: 'inset(0 0 0 100%)' }} animate={{ clipPath: 'inset(0 0 0 0%)' }} transition={{ duration: 1.2, ease: EASE }} className="hidden aspect-[16/9] overflow-hidden lg:col-span-4 lg:col-start-9 lg:block">
              <img src={unsplash(banner, 800)} alt="" className="img-cover" />
            </motion.div>
          )}
        </div>
      </header>

      {/* Toolbar */}
      <div className="sticky top-0 z-30 border-y border-line bg-ivory shadow-[0_6px_16px_-12px_rgba(20,18,16,0.25)]">
        <div className="frame flex h-16 items-center gap-3 sm:gap-6">
          <button type="button" onClick={() => setFiltersOpen(true)} className="flex h-11 items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] lg:hidden">
            <SlidersHorizontal size={15} strokeWidth={1.5} /> Filter
          </button>
          <label className="flex min-w-0 flex-1 items-center gap-3">
            <Search size={16} strokeWidth={1.5} className="shrink-0 text-walnut" />
            <span className="sr-only">Search products</span>
            <input value={q} onChange={(e) => set({ q: e.target.value })} placeholder="Search the collection" className="h-11 w-full min-w-0 bg-transparent text-sm placeholder:text-taupe focus:outline-none" />
            {q && <button type="button" onClick={() => set({ q: null })} aria-label="Clear search" className="grid h-9 w-9 place-items-center text-walnut"><X size={14} /></button>}
          </label>
          <p className="hidden shrink-0 text-xs text-walnut sm:block">{loading ? '…' : `${results.length} ${results.length === 1 ? 'piece' : 'pieces'}`}</p>
          <label className="relative flex shrink-0 items-center">
            <span className="sr-only">Sort by</span>
            <select value={sort} onChange={(e) => set({ sort: e.target.value === 'featured' ? null : e.target.value })} className="h-11 cursor-pointer appearance-none bg-transparent pr-6 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-espresso focus:outline-none">
              {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-0 text-walnut" />
          </label>
        </div>
      </div>

      <div className="frame mt-10 grid gap-10 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block xl:col-span-2">
          <div className="sticky top-24"><FilterPanel params={params} set={set} categories={categories} /></div>
        </aside>

        <section className="lg:col-span-9 xl:col-span-10" aria-label="Products">
          {activeChips.length > 0 && (
            <div className="mb-8 flex flex-wrap items-center gap-2">
              {activeChips.map((c) => (
                <button type="button" key={c.k} onClick={() => set({ [c.k]: null })} className="flex items-center gap-2 border border-line bg-sand/50 px-3 py-2 text-xs text-espresso hover:border-espresso">
                  {c.label} <X size={12} />
                </button>
              ))}
              <button type="button" onClick={() => setParams({}, { replace: true })} className="ml-2 text-xs font-semibold uppercase tracking-[0.18em] text-walnut underline-offset-4 hover:underline">Clear all</button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-7 xl:grid-cols-4 xl:gap-x-6">
              {Array.from({ length: 8 }).map((_, i) => <div key={i}><div className="aspect-[3/4] animate-pulse bg-sand" /><div className="mt-4 h-4 w-2/3 animate-pulse bg-sand" /></div>)}
            </div>
          ) : productsError ? (
            <div className="py-24 text-center"><p className="font-display text-2xl">{productsError}</p></div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center py-24 text-center">
              <p className="font-display text-3xl">{collection && !q ? 'Arriving soon' : 'Nothing found'}</p>
              <p className="mt-3 max-w-sm text-sm text-walnut">
                {collection && !q ? `The ${collection.title} is being prepared. Explore the rest of the collection in the meantime.` : 'Try a different search or remove a filter.'}
              </p>
              <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-outline mt-8">View all products</button>
            </div>
          ) : (
            <motion.div layout className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-7 xl:grid-cols-4 xl:gap-x-6">
              <AnimatePresence initial={false}>
                {results.map((p, i) => (
                  <motion.div key={productId(p)} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                    <ProductCard product={p} index={i} priority={i < 4} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      </div>

      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} side="left" label="Filters" widthClass="w-[88vw] max-w-[380px]">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <p className="font-display text-2xl">Filter</p>
          <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="grid h-11 w-11 place-items-center"><X size={20} strokeWidth={1.4} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-8"><FilterPanel params={params} set={set} categories={categories} /></div>
        <div className="grid grid-cols-2 gap-3 border-t border-line p-5">
          <button type="button" onClick={() => setParams({}, { replace: true })} className="btn-outline px-3">Clear</button>
          <button type="button" onClick={() => setFiltersOpen(false)} className="btn-dark px-3">Show {results.length}</button>
        </div>
      </Drawer>
    </main>
  );
};

export default Shop;
