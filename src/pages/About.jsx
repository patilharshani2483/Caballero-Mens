import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Gem, Leaf, Ruler, Scissors } from 'lucide-react';
import { Chapter, MaskText, Reveal, useSeo } from '../components/ui';
import { RevealCard, revealImage } from '../components/motion';
import { useStore } from '../context/StoreContext';
import { EDITORIAL, unsplash, unsplashSet } from '../lib/images';

const PRINCIPLES = [
  { icon: Scissors, t: 'Restraint', d: 'We remove before we add. Every seam, button and stitch has to earn its place.' },
  { icon: Leaf, t: 'Material honesty', d: 'Cottons that breathe, linens that soften, blends that hold their shape.' },
  { icon: Ruler, t: 'The right fit', d: 'Cleaner shoulders, considered rises, tapers that move with you.' },
  { icon: Gem, t: 'Lasting value', d: 'Designed to outlive trends, priced so quality feels within reach.' },
];

const About = () => {
  useSeo('Our Story', 'Caballero Casual — confidence, tailored. The story and principles behind our premium menswear.');
  const { products } = useStore();
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '18%']);

  return (
    <main>
      {/* Cover */}
      <section ref={ref} className="relative h-[min(78svh,720px)] min-h-[480px] overflow-hidden bg-espresso">
        <motion.img style={{ y, scale: 1.1 }} src={unsplash(EDITORIAL.tailor, 1800)} srcSet={unsplashSet(EDITORIAL.tailor, [800, 1200, 1800, 2400])} sizes="100vw" alt="A tailor at his sewing machine" className="img-cover absolute inset-0 object-[50%_30%] opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/35 to-espresso/20" />
        <div className="frame relative flex h-full flex-col justify-end pb-12 lg:pb-16">
          <p className="mb-4 text-[0.6rem] font-semibold uppercase tracking-[0.32em] text-champagne">Our story · Est. Surat</p>
          <MaskText
            as="h1"
            lines={['Confidence,', <span key="t" className="italic text-champagne">Tailored.</span>]}
            className="font-display text-ivory leading-[0.92] [font-size:clamp(3.2rem,8vw,7.5rem)]"
            animateOnMount
            delay={0.2}
          />
        </div>
      </section>

      {/* The beginning — photos and words side by side */}
      <section className="frame grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div className="grid h-[min(70svh,600px)] min-h-[380px] grid-cols-[1.2fr_1fr] grid-rows-[1.3fr_1fr] gap-2">
          <RevealCard className="row-span-2 rounded-[22px] bg-sand">
            <motion.img variants={revealImage} src={unsplash(EDITORIAL.atelier, 1000)} alt="Racks of neutral-toned garments in the atelier" loading="lazy" className="img-cover photo-grade" />
          </RevealCard>
          <RevealCard delay={0.1} className="rounded-[22px] bg-sand">
            <motion.img variants={revealImage} src={unsplash(EDITORIAL.shirtsFlat, 700)} alt="Folded shirts in navy, ivory and burgundy" loading="lazy" className="img-cover photo-grade" />
          </RevealCard>
          <Reveal delay={0.2} className="flex flex-col justify-center rounded-[22px] bg-espresso p-5 text-ivory sm:p-7">
            <p className="font-display text-[1.6rem] italic leading-tight text-champagne sm:text-[2rem]">“Fewer, better things.”</p>
            <p className="mt-2 text-xs leading-relaxed text-ivory/60 sm:text-sm">Our design rule — and why our collections stay small.</p>
          </Reveal>
        </div>

        <div>
          <Chapter n="01" kicker="The beginning" title={['Comfort and polish,', <span key="i" className="italic text-mocha">never a choice.</span>]} />
          <Reveal delay={0.1}>
            <p className="mt-8 text-[1.02rem] leading-relaxed text-walnut">
              Caballero began in Surat with a simple belief: a man should never have to choose between comfort and polish. The word <em>caballero</em> describes a gentleman — not by birth or wealth, but by the way he carries himself.
            </p>
            <p className="mt-4 text-[1.02rem] leading-relaxed text-walnut">
              We work with a small circle of mills and makers and take our time. Each piece is sampled, worn and refined until the fit feels inevitable.
            </p>
          </Reveal>
          <Reveal delay={0.2} className="mt-8 grid grid-cols-3 border-y border-espresso/10 py-5 text-center">
            {[
              [products.length || '—', 'Pieces in the edit'],
              ['30', 'Day easy returns'],
              ['Surat', 'Designed in'],
            ].map(([v, l]) => (
              <div key={l} className="px-2 [&+&]:border-l [&+&]:border-espresso/10">
                <p className="font-display text-[2rem] leading-none text-espresso sm:text-[2.4rem]">{v}</p>
                <p className="mt-2 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-taupe">{l}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Principles */}
      <section className="bg-espresso py-14 text-ivory lg:py-20">
        <div className="frame">
          <Chapter n="02" kicker="What we stand for" title="Four principles." dark>
            The rules every Caballero piece is made against.
          </Chapter>
          <div className="mt-8 grid grid-cols-2 gap-2 sm:gap-3 lg:mt-10 lg:grid-cols-4">
            {PRINCIPLES.map(({ icon: Icon, t, d }, i) => (
              <Reveal key={t} delay={i * 0.08} className="group rounded-[20px] border border-ivory/10 p-4 transition-colors sm:p-6 duration-500 hover:border-champagne/50 hover:bg-ivory/[0.03] lg:p-7">
                <span className="grid h-11 w-11 place-items-center rounded-full border border-champagne/40 text-champagne transition-transform duration-500 group-hover:rotate-12">
                  <Icon size={18} strokeWidth={1.4} />
                </span>
                <p className="mt-4 font-display text-[1.3rem] leading-tight sm:mt-6 sm:text-[1.7rem]">{t}</p>
                <p className="mt-2 text-xs leading-relaxed text-ivory/60 sm:text-sm">{d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Close */}
      <section className="frame flex flex-col items-center gap-6 py-16 text-center sm:flex-row sm:justify-between sm:text-left lg:py-20">
        <MaskText lines={['Dress beyond', <span key="o" className="italic text-mocha">ordinary.</span>]} className="display-md" />
        <Reveal delay={0.15}>
          <Link to="/shop" className="btn-primary">Discover the collection <ArrowRight size={15} /></Link>
        </Reveal>
      </section>
    </main>
  );
};

export default About;
