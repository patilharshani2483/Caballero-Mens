import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Search, ShoppingBag, Heart, User, Menu, X, ArrowRight, LogOut } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { COLLECTIONS, OCCASIONS, categoryLabel, formatPrice, productId, searchProducts } from '../lib/catalog';
import { EDITORIAL, productImage, unsplash } from '../lib/images';
import { Drawer, EASE, Logo } from './ui';

const SearchPanel = ({ open, onClose }) => {
  const { products } = useStore();
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const results = q.trim().length > 1 ? searchProducts(products, q).slice(0, 6) : [];

  useEffect(() => {
    if (!open) return undefined;
    const t = setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/shop?q=${encodeURIComponent(q.trim())}`);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[60] bg-espresso/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label="Search"
            className="fixed inset-x-0 top-0 z-[70] bg-ivory pb-10 pt-6 shadow-luxury"
            initial={{ y: '-100%' }}
            animate={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <div className="frame">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Search the collection</p>
                <button type="button" onClick={onClose} aria-label="Close search" className="grid h-11 w-11 place-items-center"><X size={20} strokeWidth={1.4} /></button>
              </div>
              <form onSubmit={submit} className="mt-4 flex items-center gap-4 border-b border-espresso pb-3">
                <Search size={22} strokeWidth={1.3} className="shrink-0 text-walnut" />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Shirts, trousers, linen…"
                  aria-label="Search products"
                  className="w-full bg-transparent font-display text-2xl text-espresso placeholder:text-taupe focus:outline-none sm:text-4xl"
                />
                <button type="submit" className="link-line shrink-0">Search</button>
              </form>
              {results.length > 0 ? (
                <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
                  {results.map((p) => (
                    <li key={productId(p)}>
                      <Link to={`/product/${productId(p)}`} onClick={onClose} className="group block">
                        <div className="aspect-[3/4] overflow-hidden bg-sand">
                          <img src={productImage(p.image, 300)} alt="" loading="lazy" className="img-cover transition-transform duration-700 ease-lux group-hover:scale-105" />
                        </div>
                        <p className="mt-2 truncate text-sm text-espresso">{p.name}</p>
                        <p className="text-xs text-walnut">{formatPrice(p.price)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-8 flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-xs uppercase tracking-[0.2em] text-taupe">{q.trim().length > 1 ? 'No matches — try' : 'Popular'}</span>
                  {['Shirt', 'Trouser', 'Polo', 'Blazer', 'Linen', 'Kurta'].map((t) => (
                    <button type="button" key={t} onClick={() => setQ(t)} className="chip">{t}</button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const MegaMenu = ({ onNavigate, onEnter, onLeave }) => {
  const { categories } = useStore();
  return (
    <div className="pointer-events-none absolute inset-x-0 top-full flex justify-center px-6 pt-3">
      <motion.div
        onMouseEnter={onEnter}
        onMouseLeave={onLeave}
        initial={{ opacity: 0, y: -10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={{ duration: 0.45, ease: EASE }}
        className="pointer-events-auto w-full max-w-[1120px] overflow-hidden rounded-[28px] border border-line bg-ivory shadow-luxury"
      >
        <div className="grid grid-cols-12 gap-8 p-10">
          <div className="col-span-3">
            <p className="eyebrow mb-5">Categories</p>
            <ul className="space-y-2.5">
              <li><Link onClick={onNavigate} to="/shop" className="font-display text-2xl hover:text-mocha">Shop all</Link></li>
              {categories.map((c) => (
                <li key={c}><Link onClick={onNavigate} to={`/shop?category=${encodeURIComponent(c)}`} className="font-display text-xl text-espresso/80 transition-colors hover:text-mocha">{categoryLabel(c)}</Link></li>
              ))}
            </ul>
          </div>
          <div className="col-span-3">
            <p className="eyebrow mb-5">The Edits</p>
            <ul className="space-y-2.5">
              {COLLECTIONS.map((c, i) => (
                <li key={c.key}>
                  <Link onClick={onNavigate} to={`/shop?collection=${c.key}`} className="group flex items-baseline gap-3 text-sm text-walnut transition-colors hover:text-espresso">
                    <span className="font-display text-xs italic text-taupe">{String(i + 1).padStart(2, '0')}</span>{c.title}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="eyebrow mb-4 mt-8">Occasion</p>
            <div className="flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <Link key={o.key} onClick={onNavigate} to={`/shop?occasion=${o.key}`} className="rounded-full border border-line px-3 py-1.5 text-xs text-walnut transition-colors hover:border-espresso hover:text-espresso">{o.title}</Link>
              ))}
            </div>
          </div>
          {[{ to: '/shop?sort=newest', img: EDITORIAL.weekend, t: 'New Arrivals', c: 'Discover' }, { to: '/shop?collection=shirts', img: EDITORIAL.shirts, t: 'The Shirt Edit', c: 'Shop now' }].map((f) => (
            <Link key={f.t} onClick={onNavigate} to={f.to} className="group col-span-3 block">
              <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-sand">
                <img src={unsplash(f.img, 600)} alt={f.t} loading="lazy" className="img-cover transition-transform duration-[1400ms] ease-lux group-hover:scale-105" />
              </div>
              <p className="mt-3 font-display text-lg">{f.t}</p>
              <span className="link-line mt-1 text-walnut">{f.c} <ArrowRight size={12} /></span>
            </Link>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

// Text that rolls up on hover, revealing an italic serif copy underneath.
const RollText = ({ children }) => (
  <span className="relative block overflow-hidden">
    <span className="block transition-transform duration-500 ease-lux group-hover:-translate-y-full">{children}</span>
    <span aria-hidden="true" className="absolute inset-0 block translate-y-full font-display text-[1.08em] normal-case italic tracking-normal transition-transform duration-500 ease-lux group-hover:translate-y-0">{children}</span>
  </span>
);

const MESSAGES = ['Free shipping on orders over ₹1,999', 'New season · Spring Summer 26', '30-day returns · Secure checkout'];

const Announcements = () => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % MESSAGES.length), 3800);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="relative flex h-8 items-center justify-center overflow-hidden text-[0.54rem] font-semibold uppercase tracking-[0.16em] sm:text-[0.6rem] sm:tracking-[0.26em]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={i}
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -18, opacity: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="flex min-w-0 items-center gap-2 whitespace-nowrap px-3 text-center sm:gap-3 sm:px-4"
        >
          <span className="text-champagne">✦</span>{MESSAGES[i]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
};

const Navbar = () => {
  const { cartCount, wishlist, user, logout, setCartOpen } = useStore();
  const { pathname, search: query } = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);
  const [mega, setMega] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const megaTimer = useRef(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 32, mass: 0.3 });

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 40);
        if (y < 120 || y < lastY.current - 6) setHidden(false);
        else if (y > lastY.current + 6) setHidden(true);
        if (Math.abs(y - lastY.current) > 6) lastY.current = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus when the route changes (state reset during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMobile(false);
    setMega(false);
  }

  const openMega = () => { clearTimeout(megaTimer.current); setMega(true); };
  const closeMega = () => { megaTimer.current = setTimeout(() => setMega(false), 160); };

  const links = [
    { to: '/shop?sort=newest', label: 'New In' },
    { to: '/shop?collection=everyday', label: 'Edits' },
    { to: '/about', label: 'Story' },
    { to: '/contact', label: 'Contact', xl: true },
  ];
  const here = pathname + query;
  const shopActive = pathname === '/shop' && !links.some((l) => l.to === here);
  // Transparent while it sits over the homepage cover; solid once you scroll.
  const clear = pathname === '/' && !scrolled && !mega;

  const linkCls = 'group relative flex h-full items-center text-[0.66rem] font-semibold uppercase tracking-[0.2em]';
  const iconCls = 'grid h-10 w-10 place-items-center rounded-full transition-colors duration-300 hover:bg-espresso/[0.07]';
  const dot = <motion.span layoutId="nav-dot" className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-mocha" />;

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        initial={{ y: -110 }}
        animate={{ y: hidden && !mega && !mobile && !search ? '-160%' : '0%' }}
        transition={{ duration: 0.55, ease: EASE }}
        onMouseLeave={closeMega}
      >
        <motion.div
          className="overflow-hidden bg-espresso text-ivory"
          initial={false}
          animate={{ height: scrolled ? 0 : 32 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          <Announcements />
        </motion.div>

        <div className={`relative transition-[background-color,color,box-shadow] duration-500 ${clear ? 'bg-transparent text-espresso' : 'bg-ivory/90 text-espresso shadow-[0_1px_0_rgba(20,18,16,0.08),0_12px_30px_-24px_rgba(20,18,16,0.5)] backdrop-blur-xl'}`}>

          <motion.div
            className="frame relative grid grid-cols-[1fr_auto_1fr] items-center"
            initial={false}
            animate={{ height: scrolled ? 62 : 72 }}
            transition={{ duration: 0.4, ease: EASE }}
          >
            {/* Left: nav (desktop) / menu + search (mobile) */}
            <div className="flex h-full items-center">
              <div className="-ml-2 flex items-center lg:hidden">
                <button type="button" className={iconCls} onClick={() => setMobile(true)} aria-label="Open menu"><Menu size={20} strokeWidth={1.5} /></button>
                <button type="button" className={iconCls} onClick={() => setSearch(true)} aria-label="Search"><Search size={18} strokeWidth={1.5} /></button>
              </div>
              <nav aria-label="Main" className="hidden h-full items-center gap-7 lg:flex xl:gap-9">
                <button type="button" className={linkCls} onMouseEnter={openMega} onFocus={openMega} onClick={() => setMega((m) => !m)} aria-expanded={mega}>
                  <RollText>Shop</RollText>
                  {(shopActive || mega) && dot}
                </button>
                {links.map((l) => (
                  <Link key={l.label} to={l.to} onMouseEnter={closeMega} className={`${linkCls} ${l.xl ? 'hidden xl:flex' : ''}`} aria-current={here === l.to ? 'page' : undefined}>
                    <RollText>{l.label}</RollText>
                    {!mega && here === l.to && dot}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Centre: logo */}
            <Link to="/" aria-label="Caballero Casual home" onMouseEnter={closeMega} className="justify-self-center">
              <motion.span className="block" animate={{ scale: scrolled ? 0.9 : 1 }} transition={{ duration: 0.4, ease: EASE }}>
                <Logo />
              </motion.span>
            </Link>

            {/* Right: actions */}
            <div className="-mr-1 flex items-center justify-end gap-0.5 sm:gap-1" onMouseEnter={closeMega}>
              <button type="button" className={`${iconCls} hidden lg:grid`} onClick={() => setSearch(true)} aria-label="Search"><Search size={18} strokeWidth={1.5} /></button>
              <Link to={user ? '/account' : '/login'} className={`${iconCls} hidden sm:grid`} aria-label={user ? 'Your account' : 'Sign in'}><User size={18} strokeWidth={1.5} /></Link>
              <Link to="/wishlist" className={`${iconCls} relative hidden sm:grid`} aria-label={`Wishlist, ${wishlist.length} items`}>
                <Heart size={18} strokeWidth={1.5} />
                {wishlist.length > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-mocha" />}
              </Link>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Shopping bag, ${cartCount} items`}
                className={`group ml-0.5 flex h-10 items-center gap-1.5 rounded-full pl-3 pr-1 sm:ml-1 sm:gap-2 sm:pl-4 text-[0.64rem] font-semibold uppercase tracking-[0.2em] transition-colors duration-500 bg-espresso text-ivory hover:bg-mocha`}
              >
                <span className="hidden sm:block"><RollText>Bag</RollText></span>
                <ShoppingBag size={15} strokeWidth={1.6} className="sm:hidden" />
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.4, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                  className={`grid h-8 min-w-[2rem] place-items-center rounded-full px-2 text-[0.68rem] bg-ivory text-espresso`}
                >
                  {cartCount}
                </motion.span>
              </button>
            </div>
          </motion.div>

          {/* Reading progress */}
          <motion.div aria-hidden="true" style={{ scaleX: progress }} className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-mocha" />

          <AnimatePresence>{mega && <div className="hidden lg:block"><MegaMenu onNavigate={() => setMega(false)} onEnter={openMega} onLeave={closeMega} /></div>}</AnimatePresence>
        </div>
      </motion.header>

      <SearchPanel open={search} onClose={() => setSearch(false)} />

      <Drawer open={mobile} onClose={() => setMobile(false)} side="left" label="Menu" widthClass="w-[88vw] max-w-[420px]">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <Logo compact />
          <button type="button" onClick={() => setMobile(false)} aria-label="Close menu" className="grid h-11 w-11 place-items-center rounded-full hover:bg-sand"><X size={20} strokeWidth={1.4} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-6">
          <ul>
            {[{ to: '/shop', label: 'Shop All' }, ...links.map((l) => ({ ...l, label: l.label === 'Edits' ? 'The Edits' : l.label === 'Story' ? 'Our Story' : l.label })), { to: '/wishlist', label: `Wishlist (${wishlist.length})` }].map((l, i) => (
              <motion.li key={l.label} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + i * 0.05, duration: 0.5, ease: EASE }}>
                <Link to={l.to} className="group flex items-baseline gap-4 border-b border-line py-3.5">
                  <span className="font-display text-xs italic text-taupe">{String(i + 1).padStart(2, '0')}</span>
                  <span className="font-display text-[1.9rem] leading-none text-espresso transition-transform duration-500 ease-lux group-hover:translate-x-2">{l.label}</span>
                </Link>
              </motion.li>
            ))}
          </ul>
          <p className="eyebrow mb-3 mt-8">The Edits</p>
          <div className="grid grid-cols-2 gap-3">
            {COLLECTIONS.slice(1, 5).map((c) => (
              <Link key={c.key} to={`/shop?collection=${c.key}`} className="group block">
                <div className="aspect-square overflow-hidden rounded-2xl bg-sand"><img src={unsplash(c.image, 300)} alt="" loading="lazy" className="img-cover" /></div>
                <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-espresso">{c.title}</p>
              </Link>
            ))}
          </div>
        </div>
        <div className="border-t border-line px-5 py-5">
          {user ? (
            <div className="flex items-center justify-between">
              <Link to="/account" className="flex items-center gap-3 text-sm"><User size={18} strokeWidth={1.4} /> {user.name}</Link>
              <button type="button" onClick={() => { navigate('/', { replace: true }); setTimeout(logout, 0); }} className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-walnut"><LogOut size={14} /> Sign out</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Link to="/login" className="btn-outline rounded-full">Sign in</Link>
              <Link to="/signup" className="btn-dark rounded-full">Join</Link>
            </div>
          )}
        </div>
      </Drawer>
    </>
  );
};

export default Navbar;
