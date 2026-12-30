/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Star, X } from 'lucide-react';

export const EASE = [0.22, 1, 0.36, 1];

// ─── SEO ───────────────────────────────────────────────────────────────────
export const useSeo = (title, description) => {
  useEffect(() => {
    document.title = title ? `${title} · Caballero Casual` : 'Caballero Casual – Dress Beyond Ordinary';
    if (description) {
      let tag = document.querySelector('meta[name="description"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.name = 'description';
        document.head.appendChild(tag);
      }
      tag.content = description;
    }
  }, [title, description]);
};

// ─── BRAND ─────────────────────────────────────────────────────────────────
// The real Caballero Casual logo (hat mark + wordmark, cut from /logo.jpeg).
// Drawn as CSS masks so it takes the text colour: dark on ivory, light on dark.
const maskStyle = (url) => ({
  WebkitMaskImage: `url(${url})`, maskImage: `url(${url})`,
  WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
  WebkitMaskSize: 'contain', maskSize: 'contain',
  WebkitMaskPosition: 'center', maskPosition: 'center',
});

// The real hat mark and wordmark on their own (size them with h-* classes).
export const HatMark = ({ className = 'h-5' }) => (
  <span aria-hidden="true" className={`block aspect-[307/168] bg-current ${className}`} style={maskStyle('/brand/logo-hat@4x.png')} />
);
export const LogoWord = ({ className = 'h-9' }) => (
  <span aria-hidden="true" className={`block aspect-[571/206] bg-current ${className}`} style={maskStyle('/brand/logo-word@4x.png')} />
);

export const Logo = ({ light = false, compact = false }) => (
  <span role="img" aria-label="Caballero Casual" className={`flex items-center gap-2.5 sm:gap-3 ${light ? 'text-ivory' : 'text-espresso'}`}>
    <span
      aria-hidden="true"
      className={`block aspect-[307/168] bg-current ${compact ? 'h-5' : 'hidden h-[1.15rem] min-[350px]:block sm:h-6'}`}
      style={maskStyle('/brand/logo-hat@4x.png')}
    />
    <span
      aria-hidden="true"
      className={`block aspect-[571/206] bg-current ${compact ? 'h-8' : 'h-9 sm:h-11'}`}
      style={maskStyle('/brand/logo-word@4x.png')}
    />
  </span>
);

// ─── MOTION PRIMITIVES ─────────────────────────────────────────────────────
export const Reveal = ({ children, delay = 0, y = 28, className = '', as = 'div', once = true, amount = 0.2 }) => {
  const reduce = useReducedMotion();
  const Comp = motion[as] || motion.div;
  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration: 0.9, ease: EASE, delay }}
    >
      {children}
    </Comp>
  );
};

// Image that unveils with a clip-path wipe, then settles from a slight zoom.
export const RevealImage = ({ src, srcSet, sizes, alt, className = '', imgClassName = '', delay = 0, eager = false, direction = 'up' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });
  const reduce = useReducedMotion();
  const hidden = direction === 'left' ? 'inset(0 100% 0 0)' : direction === 'right' ? 'inset(0 0 0 100%)' : 'inset(100% 0 0 0)';
  const show = reduce || inView;
  return (
    <div ref={ref} className={`relative overflow-hidden bg-sand ${className}`}>
      <motion.div
        className="h-full w-full"
        initial={false}
        animate={{ clipPath: show ? 'inset(0 0 0 0)' : hidden }}
        transition={{ duration: reduce ? 0 : 1.25, ease: EASE, delay }}
      >
        <motion.img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={eager ? 'high' : undefined}
          className={`img-cover ${imgClassName}`}
          initial={false}
          animate={{ scale: show ? 1 : 1.18 }}
          transition={{ duration: reduce ? 0 : 1.8, ease: EASE, delay }}
        />
      </motion.div>
    </div>
  );
};

// Headline that rises line-by-line from behind a mask.
export const MaskText = ({ lines, className = '', lineClassName = '', delay = 0, as = 'h2', animateOnMount = false }) => {
  const reduce = useReducedMotion();
  const Tag = motion[as] || motion.h2;
  const variants = {
    hidden: reduce ? { y: 0, opacity: 1 } : { y: '125%', opacity: 1 },
    show: (i) => ({ y: 0, opacity: 1, transition: { duration: 1.1, ease: EASE, delay: delay + i * 0.09 } }),
  };
  // The trigger lives on the (unclipped) heading itself; lines inherit it.
  const trigger = animateOnMount ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.3 } };
  return (
    <Tag className={className} initial="hidden" {...trigger}>
      {lines.map((line, i) => (
        <span key={i} className="-mb-[0.12em] block overflow-hidden pb-[0.2em]">
          <motion.span className={`block ${lineClassName}`} custom={i} variants={variants}>
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
};

// ─── SMALL PIECES ──────────────────────────────────────────────────────────
export const Stars = ({ value = 0, size = 12 }) => (
  <span className="inline-flex items-center gap-0.5" aria-label={`Rated ${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} size={size} strokeWidth={1.4} className={i <= Math.round(value) ? 'fill-champagne text-champagne' : 'text-line'} />
    ))}
  </span>
);

export const SectionHeading = ({ eyebrow, title, children, align = 'left', className = '' }) => (
  <div className={`${align === 'center' ? 'mx-auto max-w-2xl text-center' : ''} ${className}`}>
    {eyebrow && (
      <Reveal>
        <p className={`eyebrow mb-5 flex items-center gap-3 ${align === 'center' ? 'justify-center' : ''}`}>
          <span className="h-px w-8 bg-champagne" />
          {eyebrow}
        </p>
      </Reveal>
    )}
    <MaskText lines={Array.isArray(title) ? title : [title]} className="display-lg text-espresso" />
    {children && (
      <Reveal delay={0.15}>
        <div className="mt-6 max-w-xl text-[0.95rem] leading-relaxed text-walnut">{children}</div>
      </Reveal>
    )}
  </div>
);

// Magazine chapter opener: outlined numeral beside the headline, one line tall.
export const Chapter = ({ n, kicker, title, children, dark = false, className = '' }) => (
  <div className={`flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between ${className}`}>
    <div className="flex items-end gap-4 sm:gap-6">
      <Reveal y={30}>
        <span aria-hidden="true" className={`text-outline block font-display text-[4.2rem] leading-[0.78] sm:text-[5.5rem] lg:text-[6.5rem] ${dark ? 'text-champagne' : 'text-mocha'}`}>{n}</span>
      </Reveal>
      <div>
        <Reveal delay={0.05}>
          <p className={`text-[0.6rem] font-semibold uppercase tracking-[0.32em] ${dark ? 'text-champagne' : 'text-mocha'}`}>Chapter {n} · {kicker}</p>
        </Reveal>
        <MaskText lines={Array.isArray(title) ? title : [title]} className={`display-md mt-2 ${dark ? 'text-ivory' : 'text-espresso'}`} />
      </div>
    </div>
    {children && (
      <Reveal delay={0.15} className={`max-w-sm text-[0.92rem] leading-relaxed ${dark ? 'text-ivory/60' : 'text-walnut'}`}>{children}</Reveal>
    )}
  </div>
);

export const PageHeader = ({ eyebrow, title, children }) => (
  <header className="frame pb-10 pt-32 sm:pt-36 lg:pb-14 lg:pt-44">
    {eyebrow && <p className="eyebrow mb-5">{eyebrow}</p>}
    <MaskText as="h1" lines={Array.isArray(title) ? title : [title]} className="display-lg" animateOnMount />
    {children && <div className="mt-6 max-w-2xl text-walnut">{children}</div>}
  </header>
);

export const Spinner = ({ className = '' }) => (
  <span className={`inline-block h-4 w-4 animate-spin rounded-full border-[1.5px] border-current border-r-transparent ${className}`} aria-hidden="true" />
);

// ─── OVERLAYS ──────────────────────────────────────────────────────────────
const useLockScroll = (open) => {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);
};

const useEscape = (open, onClose) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
};

export const Drawer = ({ open, onClose, side = 'right', label, children, widthClass = 'w-full sm:w-[440px]' }) => {
  useLockScroll(open);
  useEscape(open, onClose);
  const from = side === 'right' ? '100%' : '-100%';
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={label}>
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 h-full w-full cursor-default bg-espresso/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            onClick={onClose}
          />
          <motion.aside
            className={`absolute top-0 ${side === 'right' ? 'right-0' : 'left-0'} flex h-full flex-col bg-ivory shadow-luxury ${widthClass}`}
            initial={{ x: from }}
            animate={{ x: 0 }}
            exit={{ x: from }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

export const Modal = ({ open, onClose, label, children, className = 'max-w-4xl' }) => 
  {
  useLockScroll(open);
  useEscape(open, onClose);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={label}>
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 h-full w-full cursor-default bg-espresso/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className={`relative max-h-[92svh] w-full overflow-y-auto bg-ivory shadow-luxury ${className}`}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center bg-ivory/80 text-espresso transition-colors hover:bg-sand">
              <X size={18} strokeWidth={1.5} />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const Toast = ({ toast }) => (
  <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] flex justify-center px-4" aria-live="polite">
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.key}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="flex items-center gap-3 bg-espresso px-6 py-4 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-ivory shadow-luxury"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
          {toast.message}
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);
