import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react';
import { EASE } from './ui';
import { productImage, productThumb } from '../lib/images';

// Animation 2: the outgoing photo turns away on a 3D axis as the new one turns in.
const turn = {
  enter: (d) => ({ opacity: 0, rotateY: d * 24, x: d * 48, scale: 0.95 }),
  center: { opacity: 1, rotateY: 0, x: 0, scale: 1 },
  exit: (d) => ({ opacity: 0, rotateY: d * -24, x: d * -48, scale: 0.95 }),
};
const flat = { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } };

// Animation 3: thumbnails reveal one after another.
const thumbList = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.5 } } };
const thumbItem = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } };

const SWIPE = 60;

// Real product photos are shown whole (contain); a single editorial photo keeps the cover crop.
const Photo = ({ view, alt, fit, w, eager, className = '' }) => (
  <img
    src={productImage(view.src, w)}
    alt={alt}
    draggable={false}
    loading={eager ? 'eager' : 'lazy'}
    decoding="async"
    style={fit ? undefined : { objectPosition: view.pos, transform: `scale(${view.scale})`, transformOrigin: view.pos }}
    className={`h-full w-full select-none ${fit ? 'object-contain' : 'object-cover'} ${className}`}
  />
);

const Lightbox = ({ views, name, fit, index, onIndex, onClose }) => {
  const reduce = useReducedMotion();
  const closeRef = useRef(null);
  const [dir, setDir] = useState(1);
  const go = useCallback((step) => { setDir(step); onIndex((index + step + views.length) % views.length); }, [index, onIndex, views.length]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const back = document.activeElement;
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prev; back?.focus?.(); };
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} — full-screen photos`}
      className="fixed inset-0 z-[200] flex flex-col bg-espresso text-ivory"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
    >
      <div className="flex items-center justify-between px-4 py-3 sm:px-8 sm:py-5">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.3em] text-champagne">
          {String(index + 1).padStart(2, '0')} / {String(views.length).padStart(2, '0')}
          <span className="ml-3 hidden text-ivory/60 sm:inline">{views[index].label}</span>
        </p>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close full-screen view" className="grid h-11 w-11 place-items-center rounded-full border border-ivory/20 transition-colors hover:border-champagne hover:text-champagne">
          <X size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 [perspective:1800px]">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={index}
            custom={dir}
            variants={reduce ? flat : turn}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.6, ease: EASE }}
            drag={views.length > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => { if (info.offset.x < -SWIPE) go(1); else if (info.offset.x > SWIPE) go(-1); }}
            className="absolute inset-0 flex items-center justify-center px-3 sm:px-20"
          >
            <div className={`h-full max-h-full ${fit ? 'aspect-[3/4] max-w-full bg-white' : 'w-full'}`}>
              <Photo view={views[index]} alt={`${name} — ${views[index].label}`} fit={fit} w={1800} eager />
            </div>
          </motion.div>
        </AnimatePresence>
        {views.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-ivory/20 transition-colors hover:border-champagne hover:text-champagne sm:grid"><ArrowLeft size={18} strokeWidth={1.5} /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-ivory/20 transition-colors hover:border-champagne hover:text-champagne sm:grid"><ArrowRight size={18} strokeWidth={1.5} /></button>
          </>
        )}
      </div>

      {views.length > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4 scrollbar-none sm:py-6">
          {views.map((v, i) => (
            <button key={i} type="button" onClick={() => { setDir(i > index ? 1 : -1); onIndex(i); }} aria-label={`Show ${v.label}`} aria-current={i === index} className={`aspect-[3/4] w-12 shrink-0 overflow-hidden rounded-lg bg-white transition-all duration-300 sm:w-14 ${i === index ? 'ring-2 ring-champagne ring-offset-2 ring-offset-espresso' : 'opacity-50 hover:opacity-90'}`}>
              <img src={productThumb(v.src)} alt="" className={`h-full w-full ${fit ? 'object-contain' : 'object-cover'}`} />
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
};

const ProductGallery = ({ views, name, badge, fit = false }) => {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState(1);
  const [full, setFull] = useState(false);
  const stage = useRef(null);
  const rail = useRef(null);
  const dragged = useRef(false);
  const zoom = useRef(null);

  // Animation 3: gentle parallax as the gallery moves through the viewport.
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start end', 'end start'] });
  const drift = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-14, 14]);

  // Preload every view so switching never flashes an empty frame.
  useEffect(() => {
    views.forEach((v) => { const i = new Image(); i.src = productImage(v.src, 1400); });
  }, [views]);

  const go = (i) => {
    const next = (i + views.length) % views.length;
    setDir(next > active || (active === views.length - 1 && next === 0) ? 1 : -1);
    setActive(next);
  };

  // Keep the selected thumbnail visible in the horizontal (mobile) rail.
  useEffect(() => {
    const el = rail.current?.children[active];
    const box = rail.current;
    if (!el || !box || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
  }, [active, reduce]);

  const onMove = (e) => {
    const el = zoom.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const frame = fit ? 'aspect-[3/4] bg-white' : 'aspect-[4/5] bg-sand';
  const view = views[active];

  return (
    <div className="lg:flex lg:items-start lg:justify-center lg:gap-5">
      {/* Stage — Animation 1: 3D entrance */}
      <div className="[perspective:1600px] lg:order-2 lg:w-[max(22rem,calc((100svh-12rem)*0.75))] lg:min-w-0 lg:shrink">
        <motion.div
          ref={stage}
          initial={reduce ? false : { opacity: 0, rotateY: -16, rotateX: 7, scale: 0.9, y: 30 }}
          animate={{ opacity: 1, rotateY: 0, rotateX: 0, scale: 1, y: 0 }}
          transition={{ duration: 1.3, ease: EASE, delay: 0.1 }}
          style={{ transformOrigin: '50% 60%' }}
          className={`group relative overflow-hidden ${frame} lg:rounded-[26px] lg:shadow-[0_40px_80px_-50px_rgba(20,18,16,0.55)] lg:ring-1 lg:ring-espresso/10`}
        >
          <motion.div style={{ y: drift }} className="absolute inset-x-0 -inset-y-[3%] [perspective:1400px]">
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.div
                key={active}
                custom={dir}
                variants={reduce ? flat : turn}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.75, ease: EASE }}
                drag={views.length > 1 ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.2}
                onDragStart={() => { dragged.current = true; }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -SWIPE) go(active + 1);
                  else if (info.offset.x > SWIPE) go(active - 1);
                  setTimeout(() => { dragged.current = false; }, 0);
                }}
                className="absolute inset-0 touch-pan-y"
              >
                <button
                  type="button"
                  ref={zoom}
                  onMouseMove={onMove}
                  onClick={() => { if (!dragged.current) setFull(true); }}
                  aria-label={`Open ${view.label} full screen`}
                  className="relative block h-full w-full cursor-zoom-in overflow-hidden"
                >
                  <Photo view={view} alt={`${name} — ${view.label}`} fit={fit} w={1400} eager />
                  {/* Hover zoom follows the pointer (mouse only) */}
                  <span className="pointer-events-none absolute inset-0 hidden opacity-0 transition-opacity duration-500 ease-lux lg:block lg:group-hover:opacity-100" aria-hidden="true">
                    <img src={productImage(view.src, 1800)} alt="" loading="lazy" className={`h-full w-full scale-[2.1] ${fit ? 'bg-white object-contain' : 'object-cover'}`} style={{ transformOrigin: 'var(--zx,50%) var(--zy,50%)' }} />
                  </span>
                </button>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {badge && <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-ivory/95 px-3 py-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-espresso shadow-sm">{badge}</span>}
          <button type="button" onClick={() => setFull(true)} aria-label="Full-screen view" className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-ivory/90 text-espresso shadow-sm backdrop-blur transition-colors hover:bg-espresso hover:text-ivory">
            <Maximize2 size={15} strokeWidth={1.6} />
          </button>
          {views.length > 1 && (
            <>
              <button type="button" onClick={() => go(active - 1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-ivory/85 text-espresso shadow-sm ring-1 ring-espresso/5 backdrop-blur transition-all duration-300 ease-lux [@media(hover:hover)]:hover:bg-espresso [@media(hover:hover)]:hover:text-ivory focus-visible:opacity-100 lg:h-10 lg:w-10 lg:opacity-0 lg:-translate-x-1 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 lg:focus-visible:translate-x-0 lg:focus-visible:opacity-100"><ArrowLeft size={15} strokeWidth={1.6} /></button>
              <button type="button" onClick={() => go(active + 1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-ivory/85 text-espresso shadow-sm ring-1 ring-espresso/5 backdrop-blur transition-all duration-300 ease-lux [@media(hover:hover)]:hover:bg-espresso [@media(hover:hover)]:hover:text-ivory focus-visible:opacity-100 lg:h-10 lg:w-10 lg:opacity-0 lg:translate-x-1 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 lg:focus-visible:translate-x-0 lg:focus-visible:opacity-100"><ArrowRight size={15} strokeWidth={1.6} /></button>
            </>
          )}
          {/* One small chip: photo number and name */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex">
            <p className="flex max-w-full items-center gap-2 rounded-full bg-ivory/85 py-1.5 pl-3 pr-3.5 text-[0.55rem] font-semibold uppercase leading-tight tracking-[0.18em] text-espresso shadow-sm backdrop-blur">
              {views.length > 1 && <span className="shrink-0 tabular-nums text-mocha" aria-live="polite">{String(active + 1).padStart(2, '0')} / {String(views.length).padStart(2, '0')}</span>}
              {views.length > 1 && <span className="h-2.5 w-px shrink-0 bg-espresso/25" aria-hidden="true" />}
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={view.label} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.22 }} title={view.label} data-testid="gallery-caption" className="truncate">
                  {view.label}
                </motion.span>
              </AnimatePresence>
            </p>
          </div>
        </motion.div>
      </div>

      {/* Thumbnails: horizontal scroll below the photo on touch screens, a column on desktop */}
      {views.length > 1 && (
        <motion.div
          ref={rail}
          variants={thumbList}
          initial={reduce ? false : 'hidden'}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mt-3 flex snap-x gap-2.5 overflow-x-auto px-5 pb-1 scrollbar-none sm:px-8 lg:order-1 lg:mt-0 lg:w-[5.25rem] lg:shrink-0 lg:flex-col lg:overflow-visible lg:px-0"
          role="group"
          aria-label="Product photos"
        >
          {views.map((v, i) => (
            <motion.button
              key={i}
              variants={thumbItem}
              type="button"
              onClick={() => go(i)}
              aria-label={v.label}
              aria-pressed={active === i}
              className={`relative aspect-[3/4] w-[4.5rem] shrink-0 snap-start overflow-hidden rounded-xl transition-[box-shadow,opacity] duration-300 sm:w-20 lg:w-full ${fit ? 'bg-white' : 'bg-sand'} ${active === i ? 'opacity-100 ring-2 ring-espresso ring-offset-2 ring-offset-ivory' : 'opacity-60 ring-1 ring-espresso/10 hover:opacity-100'}`}
            >
              <img src={productThumb(v.src)} alt="" loading="lazy" className={`h-full w-full ${fit ? 'object-contain' : 'object-cover'}`} style={fit ? undefined : { objectPosition: v.pos, transform: `scale(${v.scale})`, transformOrigin: v.pos }} />
            </motion.button>
          ))}
        </motion.div>
      )}

      {createPortal(<AnimatePresence>
        {full && <Lightbox views={views} name={name} fit={fit} index={active} onIndex={(i) => { setDir(i > active ? 1 : -1); setActive(i); }} onClose={() => setFull(false)} />}
      </AnimatePresence>, document.body)}
    </div>
  );
};

export default ProductGallery;
