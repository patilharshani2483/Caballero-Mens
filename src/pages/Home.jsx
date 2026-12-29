import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { Chapter, EASE, MaskText, Reveal, useSeo } from '../components/ui';
import { IntroCurtain, Magnetic, SplitWord, VelocityMarquee, useFinePointer, useIntro, RevealCard, revealImage } from '../components/motion';
import { EDITORIAL, unsplash, unsplashSet } from '../lib/images';
import { COLLECTIONS, OCCASIONS, bestsellers, formatPrice, newArrivals, productId } from '../lib/catalog';
import { JOURNAL } from '../lib/journal';

// Pointer position over an element as springy -1..1 values (0 when idle).
const usePointerTilt = (enabled) => {
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 70, damping: 18, mass: 0.6 });
  const y = useSpring(py, { stiffness: 70, damping: 18, mass: 0.6 });
  const onPointerMove = (e) => {
    if (!enabled) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - r.left) / r.width) * 2 - 1);
    py.set(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const onPointerLeave = () => { px.set(0); py.set(0); };
  return { x, y, handlers: { onPointerMove, onPointerLeave } };
};

// ─── SHOP-THE-LOOK tags, shown directly on the cover photo ────────────────
const LOOK = [
  { label: 'The blazer', at: { left: 'max(-6%, calc((100% - 100vw) / 2 + 8px))', top: '44%' }, find: (p) => /single-breasted/i.test(p.name), cat: 'Blazers' },
  { label: 'The trouser', at: { right: 'max(-6%, calc((100% - 100vw) / 2 + 8px))', top: '64%' }, find: (p) => /midnight slim/i.test(p.name), cat: 'Formal Pants' },
];

const LookTags = ({ d }) => {
  const { products } = useStore();
  const reduce = useReducedMotion();
  const items = useMemo(() => LOOK.map((l) => ({ ...l, product: products.find(l.find) || products.find((p) => p.category === l.cat) })), [products]);
  return items.map((h, i) => {
    const p = h.product;
    return (
      <motion.div
        key={h.label}
        className="absolute z-20"
        style={h.at}
        initial={reduce ? false : { opacity: 0, y: 14, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: EASE, delay: d + 1.5 + i * 0.18 }}
      >
        <Link
          to={p ? `/product/${productId(p)}` : `/shop?category=${encodeURIComponent(h.cat)}`}
          className="group flex items-center gap-2.5 rounded-full bg-ivory py-1.5 pl-1.5 pr-4 text-espresso shadow-[0_14px_34px_-14px_rgba(20,18,16,0.55)] transition-colors duration-500 hover:bg-espresso hover:text-ivory"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-mocha text-ivory transition-transform duration-500 group-hover:rotate-45">
            <ArrowUpRight size={15} strokeWidth={1.7} />
          </span>
          <span className="leading-tight">
            <span className="block text-[0.52rem] font-semibold uppercase tracking-[0.24em] text-mocha transition-colors group-hover:text-champagne">{h.label}</span>
            <span className="block max-w-[9.5rem] truncate text-[0.74rem] font-semibold sm:max-w-[11rem]">{p ? p.name : 'Shop the look'}</span>
          </span>
          {p && <span className="hidden text-[0.74rem] font-semibold sm:inline">{formatPrice(p.price)}</span>}
        </Link>
      </motion.div>
    );
  });
};

const LG = '(min-width: 1024px)';
const useWide = () => useSyncExternalStore(
  (cb) => { const m = window.matchMedia(LG); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
  () => window.matchMedia(LG).matches,
  () => true,
);

// ─── HERO — the magazine cover ─────────────────────────────────────────────
const Hero = ({ d }) => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const tilt = usePointerTilt(fine && !reduce);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const k = reduce ? 0 : 1;
  const wide = useWide();
  const imgScroll = useTransform(scrollYProgress, [0, 1], [0, wide ? 90 * k : 0]);
  // phones: the photo drifts inside its arch instead of the arch moving over the text
  const innerY = useTransform(scrollYProgress, [0, 1], [0, wide ? 0 : 70 * k]);
  const wordsUp = useTransform(scrollYProgress, [0, 1], [0, -140 * k]);
  const leftX = useTransform(tilt.x, [-1, 1], [-22, 22]);
  const rightX = useTransform(tilt.x, [-1, 1], [22, -22]);
  const imgX = useTransform(tilt.x, [-1, 1], [10, -10]);
  const imgRot = useTransform(tilt.x, [-1, 1], [-1.2, 1.2]);
  const bottomX = useTransform(tilt.x, [-1, 1], [-36, 36]);

  const meta = (delay) => ({ initial: reduce ? false : { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease: EASE, delay } });
  const sideWord = { fontSize: 'min(8.4vw, 16svh)', letterSpacing: '-0.03em' };
  const edge = 'max(3rem, calc((100vw - 1440px) / 2 + 4rem))';

  return (
    <section ref={ref} {...tilt.handlers} className="relative overflow-hidden bg-ivory pt-[6.5rem] lg:h-[100svh] lg:min-h-[520px] lg:pt-0" aria-label="Dress beyond ordinary">
      <h1 className="sr-only">Caballero Casual — Dress Beyond Ordinary.</h1>

      {/* Cover strap line */}
      <motion.div {...meta(d + 0.2)} className="frame relative z-20 flex items-center justify-between text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-walnut lg:absolute lg:inset-x-0 lg:top-[7.6rem]">
        <span className="flex items-center gap-3"><span className="font-display text-base italic normal-case tracking-normal text-mocha">Nº 01</span> The Considered Wardrobe</span>
        <span className="hidden sm:inline">Spring · Summer 26</span>
      </motion.div>

      {/* Mobile / tablet: stacked cover */}
      <div className="frame relative mt-5 lg:hidden">
        <p className="font-display font-medium leading-[0.9] text-espresso" style={{ fontSize: 'clamp(3.2rem, 16vw, 7.5rem)', letterSpacing: '-0.03em' }}>
          <SplitWord text="Dress" delay={d + 0.25} /><br />
          <SplitWord text="Beyond" delay={d + 0.4} />
        </p>
      </div>

      {/* The image — centred arch, face always clear of type */}
      <div className="relative z-0 mx-5 mt-5 h-[58svh] min-h-[380px] sm:mx-auto sm:w-[70vw] lg:absolute lg:bottom-[15svh] lg:left-1/2 lg:mx-0 lg:mt-0 lg:h-[64svh] lg:w-[min(29vw,52svh)] lg:max-w-[470px] lg:-translate-x-1/2">
        <motion.div style={{ y: imgScroll, x: imgX, rotate: imgRot }} className="relative h-full w-full">
          <motion.div
            className="h-full w-full overflow-hidden rounded-t-[999px] bg-sand"
            initial={reduce ? false : { clipPath: 'inset(100% 0 0 0 round 999px 999px 0 0)' }}
            animate={{ clipPath: 'inset(0% 0 0 0 round 999px 999px 0 0)' }}
            transition={{ duration: 1.5, ease: [0.76, 0, 0.24, 1], delay: d + 0.1 }}
          >
            <motion.img
              initial={reduce ? false : { scale: 1.3 }}
              animate={{ scale: 1.04 }}
              transition={{ duration: 2.2, ease: EASE, delay: d + 0.1 }}
              src={unsplash(EDITORIAL.hero, 1000)}
              srcSet={unsplashSet(EDITORIAL.hero, [600, 900, 1300])}
              sizes="(min-width:1024px) 30vw, 90vw"
              alt="Man in a grey suit, black tie and sunglasses on a stone staircase"
              fetchPriority="high"
              style={{ y: innerY }}
              className="img-cover photo-grade object-[50%_15%]"
            />
          </motion.div>
          {/* rotating seal */}
          <motion.div
            className="absolute left-1 top-[8%] z-10 grid h-20 w-20 place-items-center sm:-left-12 sm:top-[16%] sm:h-28 sm:w-28"
            initial={reduce ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: EASE, delay: d + 1.1 }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 100 100" className={`absolute inset-0 h-full w-full text-espresso ${reduce ? '' : 'animate-[spin_18s_linear_infinite]'}`}>
              <defs><path id="seal" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" /></defs>
              <text fontSize="9.5" letterSpacing="3.2" fill="currentColor" fontFamily="Inter, sans-serif" fontWeight="600">
                <textPath href="#seal">NEW SEASON · SS26 · NEW SEASON · SS26 ·</textPath>
              </text>
            </svg>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-mocha text-ivory"><ArrowUpRight size={18} strokeWidth={1.5} /></span>
          </motion.div>
          <LookTags d={d} />
        </motion.div>
      </div>

      {/* Desktop: words either side of the image */}
      <motion.div style={{ y: wordsUp }} className="pointer-events-none absolute inset-0 z-10 hidden lg:block">
        <motion.div style={{ x: leftX, left: edge }} className="absolute top-[max(22%,9.4rem)]">
          <p className="font-display font-medium leading-[0.85] text-espresso" style={sideWord}><SplitWord text="Dress" delay={d + 0.25} /></p>
        </motion.div>
        <motion.div style={{ x: rightX, right: edge }} className="absolute top-[max(22%,9.4rem)] text-right">
          <p className="font-display font-medium leading-[0.85] text-espresso" style={sideWord}><SplitWord text="Beyond" delay={d + 0.4} /></p>
        </motion.div>
      </motion.div>

      {/* Desktop copy + CTAs (left), look caption (right) */}
      <motion.div {...meta(d + 1)} style={{ left: edge }} className="absolute top-[44%] z-20 hidden w-[max(25vw,280px)] max-w-[360px] lg:block">
        <p className="text-[0.95rem] leading-relaxed text-walnut">Refined essentials. Effortless confidence. A new perspective on everyday style.</p>
        <div className="mt-6 flex flex-col items-start gap-3 xl:flex-row xl:flex-wrap">
          <Magnetic><Link to="/shop?collection=everyday" className="btn-primary group">Discover Collection <ArrowRight size={15} className="transition-transform duration-500 ease-lux group-hover:translate-x-1" /></Link></Magnetic>
          <Magnetic><Link to="/shop?sort=newest" className="btn-outline">Shop New Arrivals</Link></Magnetic>
        </div>
      </motion.div>
      <motion.div {...meta(d + 1.15)} style={{ right: edge }} className="absolute top-[44%] z-20 hidden w-[22vw] max-w-[300px] text-right lg:block">
        <p className="text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-taupe">Look 01</p>
        <p className="mt-1 font-display text-2xl italic">The Sharp Edit</p>
        <Link to="/shop?category=Blazers" className="link-line mt-3 justify-end text-espresso">Shop the look <ArrowUpRight size={13} /></Link>
      </motion.div>

      {/* ORDINARY — overlaps only the lower part of the photo */}
      <div className="pointer-events-none relative z-10 mt-3 overflow-x-clip text-center sm:mt-4 lg:absolute lg:inset-x-0 lg:bottom-[2svh] lg:mt-0">
        <motion.p style={{ x: bottomX }} className="font-display font-medium italic leading-[0.9] text-mocha" aria-hidden="true">
          <span style={{ fontSize: 'min(12vw, 19svh)', letterSpacing: '-0.035em' }} className="inline-block max-lg:!text-[16vw]">
            <SplitWord text="Ordinary." delay={d + 0.6} stagger={0.05} />
          </span>
        </motion.p>
      </div>

      {/* Mobile CTAs */}
      <div className="frame relative z-20 pb-12 pt-6 lg:hidden">
        <p className="max-w-md text-[0.95rem] leading-relaxed text-walnut">Refined essentials. Effortless confidence. A new perspective on everyday style.</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link to="/shop?collection=everyday" className="btn-primary">Discover Collection <ArrowRight size={15} /></Link>
          <Link to="/shop?sort=newest" className="btn-outline">Shop New Arrivals</Link>
        </div>
      </div>
    </section>
  );
};

// ─── MARQUEE — speed follows your scroll ───────────────────────────────────
const Ticker = () => (
  <VelocityMarquee
    className="bg-espresso py-5 text-ivory sm:py-6"
    itemClassName="font-display text-2xl italic sm:text-4xl"
    items={['Refined essentials', 'Effortless confidence', 'Considered fabrics', 'Precise fits', 'Made to be lived in']}
    separator={<span className="text-xl not-italic text-champagne sm:text-2xl">✦</span>}
  />
);

// ─── THE EDITS — contents list with a large, swapping photograph ──────────
const Edits = () => {
  const { products } = useStore();
  const counts = useMemo(() => Object.fromEntries(COLLECTIONS.map((c) => [c.key, products.filter(c.match).length])), [products]);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const current = COLLECTIONS[active];
  const countLabel = (n) => (n > 0 ? `${n} ${n === 1 ? 'piece' : 'pieces'}` : 'Arriving soon');
  const of = (i) => `${String(i + 1).padStart(2, '0')} / ${String(COLLECTIONS.length).padStart(2, '0')}`;

  return (
    <section className="py-12 lg:py-12" aria-labelledby="edits-title">
      <div className="frame">
        <div id="edits-title">
          <Chapter n="01" kicker="The Edits" title="Seven edits. One point of view.">
            Built around how you actually live — from the first meeting of the day to the last table of the evening.
          </Chapter>
        </div>
      </div>

      {/* Mobile & tablet: full photo cards */}
      <div className="frame mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:hidden">
        {COLLECTIONS.map((c, i) => (
          <RevealCard key={c.key} delay={(i % 3) * 0.08} className={`rounded-[20px] bg-sand ${i === 0 ? 'col-span-2 sm:col-span-3' : ''}`}>
          <Link to={`/shop?collection=${c.key}`} className="relative block">
            <div className={`overflow-hidden ${i === 0 ? 'aspect-[16/10] sm:aspect-[21/9]' : 'aspect-[4/5]'}`}>
              <motion.img variants={revealImage} src={unsplash(c.image, 700)} srcSet={unsplashSet(c.image, [400, 700, 1000])} sizes={i === 0 ? '100vw' : '(min-width:640px) 32vw, 48vw'} alt="" loading="lazy" className="img-cover photo-grade" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/10 to-transparent" />
            <span className="absolute left-3 top-3 rounded-full bg-ivory/90 px-2.5 py-1 text-[0.52rem] font-semibold tracking-[0.2em] text-espresso">{of(i)}</span>
            <div className={`absolute inset-x-0 bottom-0 text-ivory ${i === 0 ? 'p-5' : 'p-3.5 sm:p-4'}`}>
              <p className="text-[0.52rem] font-semibold uppercase tracking-[0.24em] text-champagne">{countLabel(counts[c.key])}</p>
              <p className={`mt-1 font-display leading-[1.05] ${i === 0 ? 'text-[1.9rem] sm:text-[2.4rem]' : 'text-[1.15rem] sm:text-[1.35rem]'}`}>{c.title}</p>
              {i === 0 && <p className="mt-2 text-xs leading-relaxed text-ivory/75">{c.blurb}</p>}
            </div>
          </Link>
          </RevealCard>
        ))}
      </div>

      {/* Desktop: list beside a large photograph */}
      <div className="frame mt-8 hidden items-start gap-14 lg:grid lg:grid-cols-12">
        <ul className="border-t border-espresso/15 lg:col-span-7" onPointerEnter={() => setHovering(true)} onPointerLeave={() => setHovering(false)}>
          {COLLECTIONS.map((c, i) => {
            const on = active === i;
            const dim = hovering && !on;
            return (
              <li key={c.key} className="border-b border-espresso/15">
                <Link
                  to={`/shop?collection=${c.key}`}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                 
                  className="group grid grid-cols-[3rem_1fr_auto] items-center gap-4 py-[max(0.6rem,1.3svh)]"
                >
                  <span className="font-display text-sm italic text-taupe">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`font-display leading-none transition-all duration-500 ease-lux ${dim ? 'text-espresso/25' : 'text-espresso'} ${on ? 'translate-x-3 italic' : ''}`} style={{ fontSize: 'clamp(1.7rem, min(3.4vw, 5.6svh), 3.2rem)' }}>
                    {c.title}
                  </span>
                  <span className="flex items-center gap-3 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-walnut">
                    <span className={`transition-opacity duration-500 ${dim ? 'opacity-30' : ''}`}>{countLabel(counts[c.key])}</span>
                    <span className={`grid h-10 w-10 place-items-center rounded-full border transition-all duration-500 ease-lux ${on ? 'rotate-45 border-mocha bg-mocha text-ivory' : 'border-espresso/20 text-espresso'}`}>
                      <ArrowUpRight size={16} strokeWidth={1.5} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="sticky top-28 lg:col-span-5">
          <Link to={`/shop?collection=${current.key}`} className="group relative block h-[min(66svh,620px)] min-h-[400px] overflow-hidden rounded-[28px] bg-sand shadow-luxury">
            <AnimatePresence initial={false}>
              <motion.img
                key={current.key}
                src={unsplash(current.image, 1000)}
                srcSet={unsplashSet(current.image, [600, 1000, 1400])}
                sizes="40vw"
                alt={current.title}
                className="img-cover photo-grade absolute inset-0 transition-transform duration-[1600ms] ease-lux group-hover:scale-105"
                initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)', scale: 1.15 }}
                animate={{ clipPath: 'inset(0 0 0% 0)', scale: 1 }}
                exit={{ opacity: 0, transition: { delay: 0.7, duration: 0.2 } }}
                transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
              />
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-transparent to-transparent" />
            <span className="absolute left-5 top-5 rounded-full bg-ivory/90 px-3 py-1.5 text-[0.58rem] font-semibold tracking-[0.22em] text-espresso">{of(active)}</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.key}
                className="absolute inset-x-0 bottom-0 p-7 text-ivory"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.28em] text-champagne">{current.kicker}</p>
                <p className="mt-2 font-display text-4xl leading-none">{current.title}</p>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory/80">{current.blurb}</p>
                <span className="mt-4 inline-flex items-center gap-2 text-[0.62rem] font-semibold uppercase tracking-[0.22em]">Shop the edit <ArrowRight size={13} className="transition-transform duration-500 group-hover:translate-x-1" /></span>
              </motion.div>
            </AnimatePresence>
          </Link>
        </div>
      </div>
    </section>
  );
};

// ─── THE PIECES — bento grid: one featured piece + four tiles ─────────────
// ─── THE PIECES — New In / Bestsellers as a clean product grid ─────────────
const Pieces = () => {
  const { products, loading, productsError } = useStore();
  const reduce = useReducedMotion();
  const [tab, setTab] = useState('new');
  const list = useMemo(() => (tab === 'new' ? newArrivals(products) : bestsellers(products)).slice(0, 6), [products, tab]);
  const tabs = [{ k: 'new', l: 'New In', all: '/shop?sort=newest' }, { k: 'best', l: 'Bestsellers', all: '/shop?sort=rating' }];
  const current = tabs.find((t) => t.k === tab);
  // Five across on desktop; the fifth hides on smaller screens to keep a tidy 2×2.
  // phone 2×2 · tablet 3×2 · desktop 5×1
  const cell = (i) => (i === 4 ? 'hidden sm:block lg:hidden xl:block' : i === 5 ? 'hidden sm:block lg:hidden' : '');

  return (
    <section className="bg-sand/70 py-12 lg:py-14" aria-labelledby="pieces-title">
      <div className="frame">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div id="pieces-title"><Chapter n="02" kicker="The Pieces" title="Just landed & most wanted." /></div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex shrink-0 rounded-full border border-espresso/15 bg-ivory p-1" role="tablist" aria-label="Choose products">
              {tabs.map((t) => (
                <button
                  key={t.k}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.k}
                  onClick={() => setTab(t.k)}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-2.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] sm:px-5 sm:text-[0.64rem] sm:tracking-[0.2em] transition-colors duration-300 ${tab === t.k ? 'text-ivory' : 'text-espresso'}`}
                >
                  {tab === t.k && <motion.span layoutId="pieces-tab" className="absolute inset-0 rounded-full bg-espresso" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative">{t.l}</span>
                </button>
              ))}
            </div>
            <Link to={current.all} className="link-line shrink-0 whitespace-nowrap text-espresso">View all <ArrowRight size={13} /></Link>
          </div>
        </div>

        <div className="mt-8">
          {productsError ? (
            <div className="rounded-[24px] border border-espresso/10 bg-ivory px-6 py-14 text-center">
              <p className="font-display text-2xl">We couldn’t load the collection.</p>
              <p className="mt-2 text-sm text-walnut">{productsError}</p>
              <Link to="/shop" className="btn-dark mt-6">Go to the shop</Link>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 lg:grid-cols-4 lg:gap-x-5 xl:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className={cell(i)}>
                  <div className="aspect-[4/5] animate-pulse rounded-2xl bg-sand" />
                  <div className="mt-4 h-3 w-1/3 animate-pulse rounded bg-sand" />
                  <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-sand" />
                </div>
              ))}
            </div>
          ) : list.length === 0 ? (
            <p className="py-14 text-center text-walnut">New pieces are on their way — check back soon.</p>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6 lg:grid-cols-4 lg:gap-x-5 xl:grid-cols-5"
                exit={{ opacity: 0, y: -10, transition: { duration: 0.25 } }}
              >
                {list.map((p, i) => (
                  <motion.div
                    key={productId(p)}
                    className={`piece-card ${cell(i)}`}
                    initial={reduce ? false : { opacity: 0, y: 36 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.65, ease: EASE, delay: i * 0.07 }}
                  >
                    <ProductCard product={p} index={i} />
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
    </section>
  );
};

// ─── LESS ORDINARY / CONFIDENCE, TAILORED — three-photo set ───────────────
const STORY_SET = [
  { id: 'photo-1519085360753-af0119f7cbe7', pos: '50% 20%', cap: 'Look 02 — Evening', alt: 'Man in a dark suit with a red tie and pocket square' },
  { id: 'photo-1505022610485-0249ba5b3675', pos: '50% 35%', cap: 'The tweed layer', alt: 'Tweed jacket over a denim shirt with a leather bag strap' },
  { id: 'photo-1504593811423-6dd665756598', pos: '50% 30%', cap: 'Waistcoat days', alt: 'Man in a navy waistcoat and rolled sleeves on a city street' },
];
const Story = () => {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const imgY = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-7%', '7%']);
  const pillars = [
    { n: 'I', t: 'Considered fabrics', d: 'Cottons, linens and wool blends chosen for the tenth wear.' },
    { n: 'II', t: 'Precise fits', d: 'A cleaner shoulder, an honest rise, a taper that never pinches.' },
    { n: 'III', t: 'Made to last', d: 'Reinforced seams and finishing that respects your time.' },
  ];

  return (
    <section ref={ref} className="grid bg-espresso text-ivory lg:grid-cols-2" aria-labelledby="story-title">
      {/* A three-photo set: one tall, two stacked — aligned, never overlapping. */}
      <motion.div
        className="grid h-[56svh] min-h-[360px] grid-cols-[1.15fr_1fr] grid-rows-2 gap-1.5 bg-espresso lg:h-[min(92svh,860px)] lg:min-h-[560px]"
        initial={reduce ? false : 'hidden'}
        whileInView="show"
        viewport={{ once: true, amount: 0.25 }}
      >
        {STORY_SET.map((s, i) => (
          <motion.figure
            key={s.id}
            className={`group relative overflow-hidden ${i === 0 ? 'row-span-2' : ''}`}
            variants={{ hidden: { clipPath: 'inset(100% 0 0 0)' }, show: { clipPath: 'inset(0% 0 0 0)', transition: { duration: 1.2, ease: [0.76, 0, 0.24, 1], delay: i * 0.15 } } }}
          >
            <motion.img
              src={unsplash(s.id, i === 0 ? 1100 : 700)}
              srcSet={unsplashSet(s.id, i === 0 ? [600, 1000, 1400] : [400, 700, 1000])}
              sizes={i === 0 ? '(min-width:1024px) 27vw, 54vw' : '(min-width:1024px) 23vw, 46vw'}
              alt={s.alt}
              className="img-cover photo-grade transition-transform duration-[1600ms] ease-lux group-hover:scale-[1.06]"
              style={{ objectPosition: s.pos, ...(i === 0 ? { y: imgY, scale: 1.14 } : {}) }}
            />
            <figcaption className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1.5 text-[0.55rem] font-semibold uppercase tracking-[0.24em] text-ivory backdrop-blur-md sm:bottom-4 sm:left-4">
              {s.cap}
            </figcaption>
          </motion.figure>
        ))}
      </motion.div>

      <div className="flex items-center px-5 py-14 sm:px-8 lg:px-14 xl:px-20">
        <div className="max-w-xl">
          <div id="story-title">
            <Chapter dark n="03" kicker="The Signature" title={['Less ordinary.', <span key="m" className="italic text-champagne">More you.</span>]} />
          </div>
          <Reveal delay={0.1}>
            <p className="mt-7 font-display text-xl leading-snug text-ivory/90 lg:text-2xl">
              “Confidence, tailored. A man should never have to choose between comfort and polish.”
            </p>
          </Reveal>
          <div className="mt-8 grid gap-5 border-t border-ivory/15 pt-7 sm:grid-cols-3">
            {pillars.map((p, i) => (
              <Reveal key={p.n} delay={0.15 + i * 0.08}>
                <p className="font-display text-lg italic text-champagne">{p.n}</p>
                <p className="mt-1.5 text-[0.64rem] font-semibold uppercase tracking-[0.2em]">{p.t}</p>
                <p className="mt-1.5 text-[0.82rem] leading-relaxed text-ivory/55">{p.d}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.3} className="mt-9 flex flex-wrap gap-3">
            <Magnetic><Link to="/about" className="btn bg-ivory text-espresso hover:bg-champagne">Read our story</Link></Magnetic>
            <Magnetic><Link to="/shop" className="btn border border-ivory/30 text-ivory hover:bg-ivory hover:text-espresso">Shop the campaign</Link></Magnetic>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

// ─── OCCASIONS — expanding panels ──────────────────────────────────────────
const Occasions = () => {
  const [active, setActive] = useState(0);
  return (
    <section className="py-14 lg:py-16" aria-labelledby="occasion-title">
      <div className="frame">
        <div id="occasion-title"><Chapter n="04" kicker="By Occasion" title="Dressed for every moment." /></div>

        {/* Desktop: accordion panels */}
        <div className="mt-10 hidden h-[min(60svh,560px)] min-h-[380px] gap-3 lg:flex">
          {OCCASIONS.map((o, i) => {
            const open = active === i;
            return (
              <Link
                key={o.key}
                to={`/shop?occasion=${o.key}`}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className="group relative min-w-0 overflow-hidden rounded-[26px] bg-sand transition-[flex-grow] duration-700 ease-lux"
                style={{ flexGrow: open ? 5 : 1, flexBasis: 0 }}
                aria-label={`Shop ${o.title}`}
               
              >
                <img src={unsplash(o.image, 900)} alt="" loading="lazy" className={`img-cover photo-grade transition-transform duration-[1400ms] ease-lux ${open ? 'scale-100' : 'scale-125'}`} />
                <div className={`absolute inset-0 bg-espresso transition-opacity duration-700 ${open ? 'opacity-20' : 'opacity-50'}`} />
                {/* collapsed label */}
                <span className={`absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-2xl text-ivory transition-opacity duration-300 ${open ? 'opacity-0' : 'opacity-100 delay-200'}`} style={{ writingMode: 'vertical-rl', rotate: '180deg' }}>
                  {o.title}
                </span>
                {/* expanded caption */}
                <div className={`absolute inset-x-0 bottom-0 flex items-end justify-between p-7 text-ivory transition-all duration-500 ${open ? 'translate-y-0 opacity-100 delay-300' : 'translate-y-6 opacity-0'}`}>
                  <div>
                    <p className="text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-champagne">{String(i + 1).padStart(2, '0')} / {String(OCCASIONS.length).padStart(2, '0')}</p>
                    <p className="mt-2 font-display text-5xl leading-none">{o.title}</p>
                  </div>
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-ivory text-espresso"><ArrowUpRight size={18} strokeWidth={1.5} /></span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Mobile & tablet: swipeable cards */}
      <div className="frame mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:hidden">
        {OCCASIONS.map((o, i) => (
          <RevealCard key={o.key} delay={(i % 3) * 0.08} className="rounded-[20px] bg-sand">
          <Link to={`/shop?occasion=${o.key}`} className="relative block">
            <div className="aspect-[3/4] overflow-hidden"><motion.img variants={revealImage} src={unsplash(o.image, 600)} alt="" loading="lazy" className="img-cover photo-grade" /></div>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-espresso/75 to-transparent p-3.5 pt-14 text-ivory">
              <span className="font-display text-xl sm:text-[1.35rem]">{o.title}</span>
              <ArrowUpRight size={18} strokeWidth={1.4} />
            </div>
          </Link>
          </RevealCard>
        ))}
      </div>
    </section>
  );
};

// ─── JOURNAL — cover-style photo cards ─────────────────────────────────────
const Journal = () => (
  <section className="border-t border-espresso/10 py-14 lg:py-16" aria-labelledby="journal-title">
    <div className="frame">
      <div id="journal-title"><Chapter n="05" kicker="The Journal" title="Notes on dressing well." /></div>
    </div>
    <div className="frame mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 md:gap-5">
      {JOURNAL.map((a, i) => (
        <RevealCard key={a.slug} delay={i * 0.08} className={`rounded-[22px] sm:rounded-[26px] ${i === 0 ? 'sm:col-span-2 md:col-span-1' : ''}`}>
          <Link to={`/journal/${a.slug}`} className="group relative block aspect-[16/10] overflow-hidden rounded-[22px] bg-sand sm:rounded-[26px] md:aspect-auto md:h-[min(50svh,440px)] md:min-h-[300px]">
            <div className="absolute inset-0 transition-transform duration-[1600ms] ease-lux group-hover:scale-110"><motion.img variants={revealImage} src={unsplash(a.image, 800)} srcSet={unsplashSet(a.image, [500, 800, 1100])} sizes="(min-width:768px) 32vw, 100vw" alt="" loading="lazy" className="img-cover photo-grade" /></div>
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/15 to-transparent transition-opacity duration-500 group-hover:opacity-90" />
            <span className="absolute left-5 top-5 rounded-full bg-ivory/90 px-3 py-1.5 text-[0.56rem] font-semibold uppercase tracking-[0.22em] text-espresso">{a.kicker}</span>
            <div className="absolute inset-x-0 bottom-0 p-6 text-ivory transition-transform duration-500 ease-lux group-hover:-translate-y-1.5">
              <p className="text-[0.56rem] font-semibold uppercase tracking-[0.26em] text-champagne">{a.read}</p>
              <h3 className="mt-2 font-display text-[1.65rem] leading-tight">{a.title}</h3>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.22em]">Read the story <ArrowRight size={12} className="transition-transform duration-500 group-hover:translate-x-1" /></span>
            </div>
          </Link>
        </RevealCard>
      ))}
    </div>
  </section>
);

const Home = () => {
  useSeo(null, 'Caballero Casual — premium menswear. Refined essentials, effortless confidence: shirts, tees, polos, trousers and tailoring.');
  const intro = useIntro();
  const d = intro ? 1.15 : 0;
  return (
    <main>
      <IntroCurtain show={intro} />
      <Hero d={d} />
      <Ticker />
      <Edits />
      <Pieces />
      <Story />
      <Occasions />
      <Journal />
    </main>
  );
};

export default Home;
