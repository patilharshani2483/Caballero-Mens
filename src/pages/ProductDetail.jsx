import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart, Truck, RefreshCcw, ShieldCheck, Plus, Minus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import ProductGallery from '../components/ProductGallery';
import { OptionPickers, useProductOptions } from '../components/ProductOptions';
import { QtyStepper } from '../components/CartDrawer';
import { EASE, Reveal, Spinner, Stars, useSeo } from '../components/ui';
import { categoryLabel, colorSiblings, discountPct, formatPrice, priceFor, priceRangeFor, productId } from '../lib/catalog';

// Colourways that are separate products: each swatch opens that colour's page.
const ColorFamily = ({ product, products }) => {
  const family = colorSiblings(product, products);
  const reduce = useReducedMotion();
  if (family.length < 2) return null;
  const prices = family.map((p) => Number(p.price) || 0);
  const varied = Math.min(...prices) !== Math.max(...prices);
  return (
    <fieldset className="mb-7">
      <legend className="mb-3 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-walnut">
        Colour — <span className="text-espresso">{product.colorName}</span>
        <span className="ml-2 normal-case tracking-normal text-taupe">· {family.length} colours</span>
      </legend>
      <div className="flex flex-wrap gap-x-1 gap-y-2">
        {family.map((p) => {
          const pid = productId(p);
          const on = pid === productId(product);
          return (
            <Link
              key={pid}
              to={`/product/${pid}`}
              replace
              aria-current={on ? 'true' : undefined}
              aria-label={`${p.colorName}, ${formatPrice(p.price)}`}
              title={`${p.colorName} · ${formatPrice(p.price)}`}
              className="group flex w-14 flex-col items-center gap-1.5"
            >
              <span className="relative grid h-11 w-11 place-items-center">
                {on && <motion.span layoutId={`swatch-${product.colorFamily}`} className="absolute inset-0 rounded-full border-[1.5px] border-espresso" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 32 }} />}
                <span className="h-8 w-8 rounded-full border border-espresso/15 shadow-[inset_0_-6px_10px_rgba(0,0,0,0.18)] transition-transform duration-300 group-hover:scale-110" style={{ background: p.colorHex || '#A99A89' }} />
              </span>
              {varied && <span className={`text-[0.62rem] tracking-wide ${on ? 'font-semibold text-espresso' : 'text-taupe'}`}>{formatPrice(p.price)}</span>}
            </Link>
          );
        })}
      </div>
    </fieldset>
  );
};

// Products with their own photo set (product.images) show exactly those
// photos, whole. Otherwise the single photo is shown with two framed crops.
const buildViews = (product) => {
  const extra = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  const labels = Array.isArray(product.imageLabels) ? product.imageLabels : [];
  if (extra.length) return extra.map((src, i) => ({ src, pos: '50% 50%', scale: 1, label: labels[i] || `View ${i + 1}` }));
  return [
    { src: product.image, pos: '50% 50%', scale: 1, label: 'Full view' },
    { src: product.image, pos: '50% 28%', scale: 1.7, label: 'Detail' },
    { src: product.image, pos: '50% 72%', scale: 2.2, label: 'Fabric close-up' },
  ];
};

// Animation 3 (details side): blocks rise in one after another.
const detailList = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.35 } } };
const detailItem = { hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } } };

// The product's own measurement chart, with its exact figures.
const SizeChart = ({ product, selected }) => {
  const chart = product.sizeChart;
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[0.8rem] sm:text-sm">
          <thead>
            <tr className="border-b border-espresso">
              {chart.head.map((h) => <th key={h} scope="col" className="py-2.5 pr-2 align-bottom text-[0.55rem] font-semibold uppercase leading-snug tracking-[0.12em] text-walnut sm:pr-3 sm:text-[0.6rem] sm:tracking-[0.16em]">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((r) => (
              <tr key={r[0]} aria-current={selected === r[0] ? 'true' : undefined} className={`border-b border-line transition-colors ${selected === r[0] ? 'bg-champagne/25' : ''}`}>
                {r.map((c, i) => <td key={i} className={`py-2.5 pr-2 sm:pr-3 ${i === 0 ? 'pl-2 font-semibold text-espresso' : 'text-walnut'}`}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {chart.note && <p className="mt-3 text-xs text-taupe">{chart.note}</p>}
    </div>
  );
};

const Accordion = ({ title, children, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between py-5 text-left text-[0.7rem] font-semibold uppercase tracking-[0.22em]">
        {title}
        {open ? <Minus size={15} strokeWidth={1.4} /> : <Plus size={15} strokeWidth={1.4} />}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }} className="overflow-hidden">
            <div className="pb-6 text-sm leading-relaxed text-walnut">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Reviews = ({ product }) => {
  const { user, submitReview } = useStore();
  const [form, setForm] = useState({ rating: 5, comment: '' });
  const [state, setState] = useState({ status: 'idle', message: '' });
  const list = product.reviewList || [];

  const submit = async (e) => {
    e.preventDefault();
    if (!form.comment.trim()) { setState({ status: 'error', message: 'Please write a few words about the piece.' }); return; }
    setState({ status: 'loading', message: '' });
    const res = await submitReview(productId(product), { userName: user.name, rating: form.rating, comment: form.comment.trim() });
    if (res.success) { setForm({ rating: 5, comment: '' }); setState({ status: 'done', message: 'Thank you — your review is live.' }); }
    else setState({ status: 'error', message: res.message || 'Could not submit your review.' });
  };

  return (
    <section className="frame border-t border-line py-20" aria-labelledby="reviews-title">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="eyebrow mb-4">Client Reviews</p>
          <h2 id="reviews-title" className="display-md">{(product.rating || 0).toFixed(1)} <span className="text-walnut">/ 5</span></h2>
          <div className="mt-3 flex items-center gap-3 text-sm text-walnut"><Stars value={product.rating || 0} size={14} /> {product.reviews || list.length} ratings · {list.length} written {list.length === 1 ? 'review' : 'reviews'}</div>
          {user ? (
            <form onSubmit={submit} className="mt-10 space-y-5">
              <fieldset>
                <legend className="field-label">Your rating</legend>
                <div className="mt-2 flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setForm((f) => ({ ...f, rating: n }))} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={form.rating === n} className="grid h-10 w-10 place-items-center">
                      <span className={`text-xl ${n <= form.rating ? 'text-champagne' : 'text-line'}`}>★</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="block">
                <span className="field-label">Your review</span>
                <textarea rows={3} value={form.comment} onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))} className="field resize-none" placeholder="Fit, fabric, how it wears…" />
              </label>
              <button type="submit" disabled={state.status === 'loading'} className="btn-dark">{state.status === 'loading' ? <Spinner /> : 'Submit review'}</button>
              {state.message && <p className={`text-sm ${state.status === 'error' ? 'text-mocha' : 'text-walnut'}`} role="status">{state.message}</p>}
            </form>
          ) : (
            <p className="mt-8 text-sm text-walnut"><Link to="/login" className="font-semibold text-espresso underline underline-offset-4">Sign in</Link> to share your thoughts on this piece.</p>
          )}
        </div>
        <ul className="space-y-8 lg:col-span-7 lg:col-start-6">
          {list.length === 0 && <li className="text-walnut">No written reviews yet — be the first to wear it and tell us.</li>}
          {list.map((r) => (
            <li key={r.id} className="border-b border-line pb-8">
              <div className="flex items-center justify-between gap-4">
                <p className="font-semibold">{r.userName}</p>
                <time className="text-xs text-taupe" dateTime={r.date}>{new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
              </div>
              <div className="mt-2"><Stars value={r.rating} /></div>
              {r.comment && <p className="mt-3 text-sm leading-relaxed text-walnut">{r.comment}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

const ProductView = ({ product }) => {
  const { products, addToCart, wishlist, toggleWishlist } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const opts = useProductOptions(product, params.get('size'));
  // Mobile purchase bar: only once the main "Add to bag" has scrolled away above.
  const buyRef = useRef(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      const el = buyRef.current;
      // Show once the main buy button has scrolled away; step aside when the footer
      // comes into view so "Back to top" and the footer links stay reachable.
      const footers = document.querySelectorAll('footer'); const footer = footers[footers.length - 1];
      const footerInView = footer && footer.getBoundingClientRect().top < window.innerHeight - 40;
      if (el) setShowBar(el.getBoundingClientRect().bottom < 0 && !footerInView);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const [qty, setQty] = useState(1);
  const reduce = useReducedMotion();
  const id = productId(product);
  const views = useMemo(() => buildViews(product), [product]);
  // Price follows the selected size; before a size is picked, show the range.
  const range = priceRangeFor(product);
  const unit = opts.size ? priceFor(product, opts.size) : range.min;
  const showRange = !opts.size && range.min !== range.max;
  const off = discountPct(product, unit);
  const mrp = Number(product.originalPrice || product.mrp);
  const soldOut = product.inStock === false;
  const related = useMemo(() => {
    const same = products.filter((p) => p.category === product.category && productId(p) !== id);
    const other = products.filter((p) => p.category !== product.category);
    return [...same, ...other].slice(0, 4);
  }, [products, product.category, id]);
  useSeo(product.name, product.description || `${product.name} — ${categoryLabel(product.category)} by Caballero Casual.`);

  const requireSize = () => {
    if (!opts.size) {
      opts.setError('Please select a size.');
      document.getElementById('product-options')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  };
  const add = () => requireSize() && addToCart(product, qty, { size: opts.size, color: opts.color });
  const buyNow = () => {
    if (!requireSize()) return;
    addToCart(product, qty, { size: opts.size, color: opts.color, openDrawer: false });
    navigate('/checkout');
  };


  return (
    <main className="pt-[6.75rem] lg:pt-[7.5rem]">
      <nav className="frame py-5 text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-taupe" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-espresso">Home</Link><span className="mx-2">/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-espresso">{categoryLabel(product.category)}</Link><span className="mx-2">/</span>
        <span className="text-walnut">{product.name}</span>
      </nav>

      <div className="lg:frame grid gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Gallery — stays in view on desktop while the details scroll past */}
        <div className="min-w-0 lg:sticky lg:top-28 lg:col-span-7 lg:self-start">
          <ProductGallery views={views} name={product.name} badge={product.badge} fit={Array.isArray(product.images) && product.images.length > 0} />
        </div>

        {/* Details */}
        <div className="frame min-w-0 lg:col-span-5 lg:px-0">
          <motion.div variants={detailList} initial={reduce ? false : 'hidden'} animate="show">
            <motion.div variants={detailItem}>
              <p className="eyebrow">{categoryLabel(product.category)}</p>
              <h1 className="mt-4 font-display text-4xl leading-[1.05] sm:text-5xl">{product.name}</h1>
              <a href="#reviews-title" className="mt-4 inline-flex items-center gap-3 text-xs text-walnut hover:text-espresso">
                <Stars value={product.rating || 0} /> {product.reviews || product.reviewList?.length || 0} ratings
              </a>
              <div className="mt-6 flex flex-wrap items-baseline gap-3" aria-live="polite">
                <span className="relative inline-flex overflow-hidden text-2xl font-semibold">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={showRange ? 'range' : unit}
                      data-testid="product-price"
                      initial={reduce ? false : { y: '100%', opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={reduce ? undefined : { y: '-100%', opacity: 0 }}
                      transition={{ duration: 0.45, ease: EASE }}
                    >
                      {showRange ? `${formatPrice(range.min)} – ${formatPrice(range.max)}` : formatPrice(unit)}
                    </motion.span>
                  </AnimatePresence>
                </span>
                {!showRange && mrp > unit && <span className="text-taupe line-through">{formatPrice(mrp)}</span>}
                {!showRange && off > 0 && <span className="bg-champagne/40 px-2 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.18em]">Save {off}%</span>}
              </div>
              <p className="mt-1 text-xs text-taupe">
                {opts.size ? <>Size <strong className="font-semibold text-espresso">{opts.size}</strong> · {formatPrice(unit)} · inclusive of all taxes · shipping calculated at checkout</> : showRange ? 'Price depends on size — select a size below' : 'Inclusive of all taxes · shipping calculated at checkout'}
              </p>
            </motion.div>

            <motion.div variants={detailItem} id="product-options" className="mt-9"><ColorFamily product={product} products={products} /><OptionPickers product={product} opts={opts} /></motion.div>

            <motion.div variants={detailItem} className="mt-8 flex items-center gap-4">
              <span className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-walnut">Quantity</span>
              <QtyStepper value={qty} onChange={(q) => setQty(Math.max(1, Math.min(20, q)))} />
            </motion.div>

            <motion.div variants={detailItem} className="mt-8 grid grid-cols-[1fr_auto] gap-3">
              <button ref={buyRef} type="button" onClick={add} disabled={soldOut} className="btn-dark">{soldOut ? 'Sold out' : 'Add to bag'}</button>
              <button type="button" onClick={() => toggleWishlist(id)} aria-pressed={wishlist.includes(id)} aria-label="Save to wishlist" className="grid h-[3.25rem] w-[3.25rem] place-items-center border border-line transition-colors hover:border-espresso">
                <Heart size={18} strokeWidth={1.4} className={wishlist.includes(id) ? 'fill-mocha text-mocha' : ''} />
              </button>
              {!soldOut && <button type="button" onClick={buyNow} className="btn-primary col-span-2">Buy now</button>}
            </motion.div>

            <motion.ul variants={detailItem} className="mt-9 grid gap-4 border-y border-line py-6 text-sm text-walnut sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <li className="flex items-start gap-3"><Truck size={17} strokeWidth={1.3} className="mt-0.5 shrink-0 text-mocha" />Free delivery above ₹1,999 · ships in 24–48 hrs</li>
              <li className="flex items-start gap-3"><RefreshCcw size={17} strokeWidth={1.3} className="mt-0.5 shrink-0 text-mocha" />Easy 30-day returns</li>
              <li className="flex items-start gap-3"><ShieldCheck size={17} strokeWidth={1.3} className="mt-0.5 shrink-0 text-mocha" />Secure payment via Razorpay</li>
            </motion.ul>

            <motion.div variants={detailItem} className="mt-2">
              <Accordion title="Description" defaultOpen>
                {product.description?.trim() || `A considered ${categoryLabel(product.category).toLowerCase().replace(/s$/, '')} from Caballero Casual, cut for an easy, refined fit.`}
              </Accordion>
              {product.sizeChart?.rows && (
                <Accordion title="Size Chart" defaultOpen>
                  <SizeChart product={product} selected={opts.size} />
                </Accordion>
              )}
              <Accordion title="Fabric & Care">
                Cold machine wash with similar colours. Dry in shade, warm iron on the reverse. Avoid bleach to keep the colour rich and the fibre soft.
              </Accordion>
              <Accordion title="Delivery & Returns">
                Orders dispatch within 24–48 hours and usually arrive in 3–7 working days. Shipping is complimentary above ₹1,999, otherwise ₹99. Unused pieces in their original packaging can be returned within 30 days of delivery.
              </Accordion>
            </motion.div>
          </motion.div>
        </div>
      </div>

      <div id="reviews"><Reviews product={product} /></div>

      {related.length > 0 && (
        <section className="frame border-t border-line py-20 lg:py-28" aria-labelledby="related-title">
          <div className="mb-12 flex items-end justify-between">
            <div>
              <p className="eyebrow mb-4">Complete the look</p>
              <h2 id="related-title" className="display-md">You may also like</h2>
            </div>
            <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="link-line hidden sm:inline-flex">View all</Link>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 lg:grid-cols-4 lg:gap-x-6">
            {related.map((p, i) => <ProductCard key={productId(p)} product={p} index={i} />)}
          </div>
        </section>
      )}

      {/* Mobile sticky purchase bar */}
      {!soldOut && (
        <div aria-hidden={!showBar} className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-ivory/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform duration-500 ease-lux lg:hidden ${showBar ? 'translate-y-0' : 'pointer-events-none translate-y-full'}`}>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-walnut">{opts.size ? [`Size ${opts.size}`, opts.color].filter(Boolean).join(' · ') : 'Select a size'}</p>
            <p className="font-semibold">{showRange ? `From ${formatPrice(range.min)}` : formatPrice(unit * qty)}</p>
          </div>
          <button type="button" onClick={add} tabIndex={showBar ? 0 : -1} className="btn-dark min-h-[3rem] px-6">Add to bag</button>
        </div>
      )}
      <div className="h-20 lg:hidden" />
    </main>
  );
};

const ProductDetail = () => {
  const { id } = useParams();
  const { products, loading } = useStore();
  const product = products.find((p) => String(productId(p)) === id);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  if (loading && !product) {
    return (
      <main className="frame grid gap-10 pb-24 pt-32 lg:grid-cols-12">
        <div className="aspect-[4/5] animate-pulse bg-sand lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5"><div className="h-4 w-1/4 animate-pulse bg-sand" /><div className="h-10 w-3/4 animate-pulse bg-sand" /><div className="h-6 w-1/3 animate-pulse bg-sand" /></div>
      </main>
    );
  }
  if (!product) {
    return (
      <main className="frame flex min-h-[70svh] flex-col items-center justify-center pt-32 text-center">
        <p className="eyebrow">Not found</p>
        <h1 className="display-md mt-4">This piece is no longer available.</h1>
        <Link to="/shop" className="btn-dark mt-10">Explore the collection</Link>
      </main>
    );
  }
  return <ProductView key={id} product={product} />;
};

export default ProductDetail;
