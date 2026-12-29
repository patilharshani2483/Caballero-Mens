import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { EASE, Logo, MaskText } from './ui';
import { unsplash, EDITORIAL } from '../lib/images';

const TABS = [
  { to: '/login', label: 'Sign in' },
  { to: '/signup', label: 'Create account' },
];

// Boxed field whose label floats up on focus or once filled; a champagne
// rule draws across the bottom edge while the field has focus.
export const AuthField = ({ label, error, className = '', children, ...props }) => {
  const id = useId();
  return (
    <div className={className}>
      <div className="relative">
        <input
          id={id}
          placeholder=" "
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          {...props}
          className={`peer block h-14 w-full border bg-white/55 px-4 pb-1.5 pt-6 text-[0.95rem] text-espresso transition-colors duration-300 focus:bg-white focus:outline-none focus:ring-0 ${children ? 'pr-12' : ''} ${error ? 'border-mocha' : 'border-line hover:border-taupe focus:border-espresso/40'}`}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-4 top-1/2 origin-left -translate-y-1/2 text-[0.9rem] text-taupe transition-all duration-300 ease-lux peer-focus:top-[1.05rem] peer-focus:text-[0.6rem] peer-focus:font-semibold peer-focus:uppercase peer-focus:tracking-[0.2em] peer-focus:text-mocha peer-[:not(:placeholder-shown)]:top-[1.05rem] peer-[:not(:placeholder-shown)]:text-[0.6rem] peer-[:not(:placeholder-shown)]:font-semibold peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.2em] peer-[:not(:placeholder-shown)]:text-walnut"
        >
          {label}
        </label>
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-champagne transition-transform duration-500 ease-lux peer-focus:scale-x-100" />
        {children}
      </div>
      {error && <p id={`${id}-err`} className="field-error">{error}</p>}
    </div>
  );
};

export const PasswordField = (props) => {
  const [show, setShow] = useState(false);
  return (
    <AuthField {...props} type={show ? 'text' : 'password'}>
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-walnut transition-colors hover:text-espresso"
      >
        {show ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
      </button>
    </AuthField>
  );
};

export const FormError = ({ children }) =>
  children ? <p className="border-l-2 border-mocha bg-sand/70 px-4 py-3 text-sm" role="alert">{children}</p> : null;

// focus: object-position that keeps the model's face in frame at every crop.
const AuthLayout = ({ title, subtitle, children, image = EDITORIAL.office, focus = '50% 0%', quote = 'Elegance is not standing out, but being remembered.' }) => {
  const { pathname, state } = useLocation();
  const reduce = useReducedMotion();
  return (
    <main className="min-h-[100svh] bg-ivory lg:grid lg:grid-cols-12">
      {/* Photo: a panel beside the form on desktop only. */}
      <div className="relative hidden overflow-hidden bg-espresso lg:sticky lg:block lg:top-0 lg:col-span-5 lg:h-[100svh] xl:col-span-6">
        <motion.div
          className="absolute inset-0"
          initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)' }}
          animate={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 1.1, ease: EASE }}
        >
          <motion.img
            key={image}
            initial={reduce ? false : { scale: 1.18 }}
            animate={{ scale: 1.04 }}
            transition={{ duration: 2.4, ease: EASE }}
            src={unsplash(image, 1200)}
            alt=""
            className="img-cover absolute inset-0"
            style={{ objectPosition: focus }}
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-espresso/60 via-espresso/10 to-espresso/75" />
        <Link to="/" aria-label="Caballero Casual home" className="absolute left-5 top-5 sm:left-8 sm:top-7 lg:left-10 lg:top-10"><Logo light /></Link>
        <motion.figure
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.7 }}
          className="absolute bottom-10 left-10 right-10 hidden max-w-md lg:block"
        >
          <span className="mb-5 block h-px w-12 bg-champagne" />
          <blockquote className="font-display text-[1.9rem] italic leading-snug text-ivory xl:text-[2.2rem]">“{quote}”</blockquote>
          <figcaption className="mt-4 text-[0.6rem] font-semibold uppercase tracking-[0.32em] text-champagne">Caballero Casual · Dress Beyond Ordinary</figcaption>
        </motion.figure>
      </div>

      <div className="relative flex min-h-[100svh] flex-col justify-center bg-ivory px-5 py-10 min-[400px]:px-7 sm:px-12 lg:col-span-7 lg:px-16 lg:py-12 xl:col-span-6 xl:px-24">
        <div className="mx-auto w-full max-w-[27rem]">
          {/* Phones and tablets: no photo, just the logo above the centred form. */}
          <Link to="/" aria-label="Caballero Casual home" className="mb-8 flex justify-center sm:mb-10 lg:hidden"><Logo /></Link>
          {/* Sliding switch between the two pages. */}
          <nav aria-label="Account" className="relative grid grid-cols-2 border border-line p-1">
            {TABS.map((t) => {
              const active = pathname === t.to;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  state={state}
                  replace
                  aria-current={active ? 'page' : undefined}
                  className={`relative z-10 py-2.5 text-center text-[0.6rem] font-semibold uppercase tracking-[0.14em] transition-colors min-[360px]:text-[0.65rem] min-[360px]:tracking-[0.22em] duration-500 ${active ? 'text-ivory' : 'text-walnut hover:text-espresso'}`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab"
                      className="absolute inset-0 -z-10 bg-espresso"
                      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 34 }}
                    />
                  )}
                  {t.label}
                </Link>
              );
            })}
          </nav>

          <MaskText as="h1" lines={[title]} className="mt-7 text-center font-display text-[2.1rem] leading-[1.05] text-espresso sm:mt-8 sm:text-[2.7rem] lg:text-left" animateOnMount />
          {subtitle && (
            <motion.p initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.25 }} className="mt-2 text-center text-sm leading-relaxed text-walnut lg:text-left">
              {subtitle}
            </motion.p>
          )}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}
            className="mt-5 sm:mt-7"
          >
            {children}
          </motion.div>
        </div>
      </div>
    </main>
  );
};

export default AuthLayout;
