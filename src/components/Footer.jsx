import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUp, ArrowUpRight, Instagram, Facebook, Mail, Phone, MapPin, ShieldCheck, Truck, RotateCcw, Scissors } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { COLLECTIONS } from '../lib/catalog';
import { EDITORIAL, unsplash } from '../lib/images';
import { EASE, Logo, Reveal, Spinner } from './ui';

// ─── Newsletter card ───────────────────────────────────────────────────────
const Newsletter = () => {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setState({ status: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    setState({ status: 'loading', message: '' });
    try {
      const res = await apiFetch('/newsletter', { method: 'POST', body: { email } });
      if (res.success) {
        setState({ status: 'done', message: res.message || 'Welcome to the Caballero circle.' });
        setEmail('');
      } else setState({ status: 'error', message: res.message || 'Please try again.' });
    } catch {
      setState({ status: 'error', message: 'We could not reach the server. Please try again.' });
    }
  };

  return (
    <Reveal>
      <section aria-labelledby="newsletter-title" className="grid overflow-hidden rounded-[28px] bg-[#1d1a17] ring-1 ring-ivory/10 md:grid-cols-[0.9fr_1.4fr]">
        <div className="relative hidden min-h-[260px] md:block">
          <img src={unsplash(EDITORIAL.atelier, 800)} alt="" loading="lazy" className="img-cover photo-grade" />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#1d1a17]" />
        </div>
        <div className="p-7 sm:p-10 lg:p-12">
          <p className="text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-champagne">The Caballero Letter</p>
          <h2 id="newsletter-title" className="mt-3 font-display text-[2rem] leading-[1.05] text-ivory sm:text-[2.6rem]">
            First access. <span className="italic text-champagne">Quiet privileges.</span>
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ivory/60">New collections, private previews and style notes — sent rarely, written carefully.</p>
          <form onSubmit={submit} noValidate className="mt-7">
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (state.status === 'error') setState({ status: 'idle', message: '' }); }}
                placeholder="Your email address"
                className="h-[3.25rem] w-full min-w-0 rounded-full sm:flex-1 border border-ivory/20 bg-ivory/[0.06] px-6 text-[0.95rem] text-ivory placeholder:text-ivory/40 transition-colors focus:border-champagne focus:outline-none"
              />
              <button type="submit" disabled={state.status === 'loading'} className="btn group bg-champagne text-espresso hover:bg-ivory">
                {state.status === 'loading' ? <Spinner /> : <>Subscribe <ArrowRight size={14} className="transition-transform duration-500 group-hover:translate-x-1" /></>}
              </button>
            </div>
            <p className={`mt-3 min-h-[1.25rem] pl-2 text-xs ${state.status === 'error' ? 'text-champagne' : 'text-ivory/60'}`} role="status">{state.message}</p>
          </form>
        </div>
      </section>
    </Reveal>
  );
};

// Link with a sliding arrow on hover.
const FooterLink = ({ to, children }) => (
  <Link to={to} className="group inline-flex items-center gap-1.5 text-sm text-ivory/60 transition-colors duration-300 hover:text-ivory">
    <span className="relative">
      {children}
      <span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-champagne transition-transform duration-500 ease-lux group-hover:origin-left group-hover:scale-x-100" />
    </span>
    <ArrowUpRight size={12} className="-translate-x-1 opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100" />
  </Link>
);

const PROMISES = [
  { Icon: Truck, t: 'Free shipping', d: 'On orders over ₹1,999' },
  { Icon: RotateCcw, t: '30-day returns', d: 'Easy, no questions asked' },
  { Icon: ShieldCheck, t: 'Secure checkout', d: 'Payments by Razorpay' },
  { Icon: Scissors, t: 'Crafted in India', d: 'Designed in Surat' },
];

const Footer = () => {
  const year = new Date().getFullYear();
  const reduce = useReducedMotion();
  const cols = [
    { title: 'Shop', links: [{ to: '/shop', label: 'All products' }, { to: '/shop?sort=newest', label: 'New arrivals' }, ...COLLECTIONS.slice(1, 5).map((c) => ({ to: `/shop?collection=${c.key}`, label: c.title }))] },
    { title: 'Client Care', links: [{ to: '/account', label: 'My account' }, { to: '/account?tab=orders', label: 'Order history' }, { to: '/wishlist', label: 'Wishlist' }, { to: '/contact', label: 'Contact us' }] },
    { title: 'The House', links: [{ to: '/about', label: 'Our story' }, { to: '/privacy-policy', label: 'Privacy policy' }, { to: '/terms-of-service', label: 'Terms of service' }] },
  ];
  const toTop = () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });

  return (
    <footer className="relative overflow-hidden bg-espresso text-ivory">
      {/* Promise strip */}
      <div className="border-b border-ivory/10">
        <ul className="frame grid grid-cols-2 gap-x-4 gap-y-6 py-8 lg:grid-cols-4">
          {PROMISES.map(({ Icon, t, d }, i) => (
            <Reveal as="li" key={t} delay={i * 0.06} className="flex items-center gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-champagne/40 text-champagne"><Icon size={17} strokeWidth={1.5} /></span>
              <span>
                <span className="block text-[0.66rem] font-semibold uppercase tracking-[0.2em]">{t}</span>
                <span className="mt-0.5 block text-xs text-ivory/50">{d}</span>
              </span>
            </Reveal>
          ))}
        </ul>
      </div>

      <div className="frame pt-12 lg:pt-14">
        <Newsletter />
      </div>

      {/* Main grid */}
      <div className="frame grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-12 lg:gap-x-8 lg:py-14">
        <div className="col-span-2 sm:col-span-3 lg:col-span-3">
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-ivory/55">Refined essentials for the modern man. Designed with restraint, made to be lived in.</p>
          <div className="mt-6 flex gap-2">
            {[{ Icon: Instagram, href: 'https://www.instagram.com', label: 'Instagram' }, { Icon: Facebook, href: 'https://www.facebook.com', label: 'Facebook' }, { Icon: Mail, href: 'mailto:hello@caballerocasual.com', label: 'Email us' }].map(({ Icon, href, label }) => (
              <a
                key={label}
                href={href}
                target={href.startsWith('http') ? '_blank' : undefined}
                rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                aria-label={label}
                className="grid h-11 w-11 place-items-center rounded-full border border-ivory/20 text-ivory/75 transition-all duration-500 ease-lux hover:-translate-y-1 hover:border-champagne hover:bg-champagne hover:text-espresso"
              >
                <Icon size={16} strokeWidth={1.5} />
              </a>
            ))}
          </div>
        </div>

        {cols.map((col) => (
          <nav key={col.title} aria-label={col.title} className="lg:col-span-2">
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.26em] text-champagne">{col.title}</p>
            <ul className="mt-5 space-y-3">
              {col.links.map((l) => <li key={l.label}><FooterLink to={l.to}>{l.label}</FooterLink></li>)}
            </ul>
          </nav>
        ))}

        <div className="col-span-2 sm:col-span-3 lg:col-span-3">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.26em] text-champagne">Visit &amp; Talk</p>
          <ul className="mt-5 space-y-3.5 text-sm text-ivory/60">
            <li className="flex gap-2.5"><MapPin size={15} strokeWidth={1.4} className="mt-0.5 shrink-0 text-champagne" /><span>123 Fashion Street, Ring Road, Surat, Gujarat 395007</span></li>
            <li><a href="tel:+919876543210" className="flex gap-2.5 transition-colors hover:text-ivory"><Phone size={15} strokeWidth={1.4} className="shrink-0 text-champagne" />+91 98765 43210</a></li>
            <li><a href="mailto:hello@caballerocasual.com" className="flex gap-2.5 transition-colors hover:text-ivory"><Mail size={15} strokeWidth={1.4} className="shrink-0 text-champagne" />hello@caballerocasual.com</a></li>
          </ul>
        </div>
      </div>

      {/* Wordmark */}
      <div className="frame overflow-hidden pb-2 pt-4 sm:pb-0" aria-hidden="true">
        <motion.p
          className="select-none whitespace-nowrap bg-gradient-to-b from-champagne/55 to-champagne/[0.12] bg-clip-text text-center font-display leading-[0.95] sm:leading-[0.8] text-transparent"
          style={{ fontSize: 'min(19vw, 13.5rem)', letterSpacing: '-0.02em' }}
          initial={reduce ? false : { y: '60%', opacity: 0 }}
          whileInView={{ y: '0%', opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.3, ease: EASE }}
        >
          Caballero
        </motion.p>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-ivory/10">
        <div className="frame flex flex-col items-center gap-4 py-6 text-[0.72rem] text-ivory/45 sm:flex-row sm:justify-between">
          <p>© {year} Caballero Casual. All rights reserved.</p>
          <p>
            Designed &amp; developed by{' '}
            <a href="https://logicmindsbyparii.com" target="_blank" rel="noopener noreferrer" className="text-champagne/85 transition-colors hover:text-champagne">Logic Minds by Parii</a>
          </p>
          <button type="button" onClick={toTop} className="group flex items-center gap-2 text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-ivory/70 transition-colors hover:text-ivory">
            Back to top
            <span className="grid h-9 w-9 place-items-center rounded-full border border-ivory/20 transition-all duration-500 group-hover:-translate-y-1 group-hover:border-champagne group-hover:bg-champagne group-hover:text-espresso">
              <ArrowUp size={14} strokeWidth={1.6} />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
