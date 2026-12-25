/* eslint-disable react-refresh/only-export-components */
// Signature motion pieces. Everything here uses transform/opacity only and
// falls back to a static render when the visitor prefers reduced motion.
import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from 'framer-motion';
import { EASE, HatMark } from './ui';

// True on devices with a real mouse (no hover effects on touch).
export const useFinePointer = () => {
  const [fine, setFine] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const on = () => setFine(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return fine;
};

// ─── Magnetic: child drifts toward the cursor, springs back on leave ───────
export const Magnetic = ({ children, strength = 0.35, className = '' }) => {
  const reduce = useReducedMotion();
  const fine = useFinePointer();
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 });
  const active = fine && !reduce;
  const move = (e) => {
    if (!active) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const leave = () => { x.set(0); y.set(0); };
  return (
    <motion.div className={`inline-block ${className}`} style={{ x, y }} onPointerMove={move} onPointerLeave={leave}>
      {children}
    </motion.div>
  );
};

// ─── Letters rise one by one from behind a mask ─────────────────────────────
export const SplitWord = ({ text, delay = 0, stagger = 0.045, className = '', letterClassName = '' }) => {
  const reduce = useReducedMotion();
  return (
    <span className={`inline-flex overflow-hidden pb-[0.06em] ${className}`} aria-hidden="true">
      {text.split('').map((ch, i) => (
        <motion.span
          key={i}
          className={`inline-block ${letterClassName}`}
          initial={reduce ? false : { y: '115%', rotate: 8 }}
          animate={{ y: '0%', rotate: 0 }}
          transition={{ duration: 1.1, ease: EASE, delay: delay + i * stagger }}
        >
          {ch === ' ' ? '\u00A0' : ch}
        </motion.span>
      ))}
    </span>
  );
};

// ─── Marquee whose speed and direction follow your scroll ──────────────────
export const VelocityMarquee = ({ items, baseVelocity = -2.2, className = '', itemClassName = '', separator }) => {
  const reduce = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [0, 1000], [0, 5], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-25, -50, v)}%`);
  const dir = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    let move = dir.current * baseVelocity * (delta / 1000);
    const f = factor.get();
    if (f < 0) dir.current = -1;
    else if (f > 0) dir.current = 1;
    move += dir.current * move * f;
    baseX.set(baseX.get() + move);
  });

  const row = (
    <span className="flex shrink-0 items-center">
      {items.map((w, i) => (
        <span key={i} className={`flex items-center whitespace-nowrap ${itemClassName}`}>
          <span className="px-6 sm:px-10">{w}</span>
          {separator}
        </span>
      ))}
    </span>
  );

  return (
    <div className={`overflow-hidden ${className}`} aria-hidden="true">
      <motion.div className="flex w-max will-change-transform" style={{ x: reduce ? 0 : x }}>
        {row}{row}{row}{row}
      </motion.div>
    </div>
  );
};

// ─── Intro curtain: ink panel with the mark, lifts away once per session ───
export const useIntro = () => {
  const reduce = useReducedMotion();
  const [show] = useState(() => {
    try { return !sessionStorage.getItem('cc-intro'); } catch { return false; }
  });
  useEffect(() => {
    try { sessionStorage.setItem('cc-intro', '1'); } catch { /* storage unavailable */ }
  }, []);
  return show && !reduce;
};

export const IntroCurtain = ({ show }) => {
  if (!show) return null;
  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-espresso text-ivory"
      initial={{ y: '0%' }}
      animate={{ y: '-100%' }}
      transition={{ duration: 1, ease: [0.76, 0, 0.24, 1], delay: 1.05 }}
      aria-hidden="true"
    >
      <motion.div
        className="flex flex-col items-center gap-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: [0, 1, 1, 0], y: [20, 0, 0, -30] }}
        transition={{ duration: 1.5, times: [0, 0.3, 0.7, 1], ease: EASE }}
      >
        <HatMark className="h-7 w-auto text-champagne" />
        <span className="font-display text-2xl tracking-[0.42em]">CABALLERO</span>
        <motion.span className="h-px w-40 origin-left bg-champagne" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, ease: EASE }} />
      </motion.div>
    </motion.div>
  );
};


// Touch-friendly card reveal: hover effects can't fire on a phone, so the card
// rises in, its photo settles from a zoom and a light sweep crosses it once as
// it scrolls into view, and it presses in on tap. Works with the mouse too.
const SETTLE = [0.22, 1, 0.36, 1];
export const revealImage = {
  hidden: { scale: 1.18 },
  show: { scale: 1, transition: { duration: 1.6, ease: SETTLE } },
};
export const RevealCard = ({ children, className = '', delay = 0 }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`relative isolate overflow-hidden ${className}`}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      whileTap={reduce ? undefined : { scale: 0.97 }}
      viewport={{ once: true, amount: 0.25 }}
      variants={{
        hidden: { opacity: 0, y: 34 },
        show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: SETTLE, delay } },
      }}
    >
      {children}
      {!reduce && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
          variants={{
            hidden: { x: '-110%', skewX: -18 },
            show: { x: '260%', skewX: -18, transition: { duration: 1.4, ease: [0.65, 0, 0.35, 1], delay: delay + 0.45 } },
          }}
        />
      )}
    </motion.div>
  );
};
