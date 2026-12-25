import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { EASE, Logo, MaskText } from './ui';
import { unsplash, EDITORIAL } from '../lib/images';

const AuthLayout = ({ eyebrow, title, children, image = EDITORIAL.suit }) => (
  <main className="grid min-h-[100svh] lg:grid-cols-12">
    <div className="relative hidden overflow-hidden lg:col-span-6 lg:block xl:col-span-7">
      <motion.img initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.2, ease: EASE }} src={unsplash(image, 1400)} alt="" className="img-cover absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-espresso/70 via-espresso/5 to-espresso/45" />
      <div className="absolute left-10 top-10"><Link to="/" aria-label="Home"><Logo light /></Link></div>
      <p className="absolute bottom-12 left-10 max-w-sm font-display text-3xl italic leading-snug text-ivory">“Elegance is not standing out, but being remembered.”</p>
    </div>
    <div className="flex flex-col justify-center px-6 pb-16 pt-10 sm:px-12 lg:col-span-6 lg:px-16 lg:pt-16 xl:col-span-5 xl:px-20">
      <Link to="/" aria-label="Home" className="mb-14 self-start lg:hidden"><Logo /></Link>
      <p className="eyebrow">{eyebrow}</p>
      <MaskText as="h1" lines={[title]} className="display-md mt-4" animateOnMount />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }} className="mt-10 w-full max-w-md">
        {children}
      </motion.div>
    </div>
  </main>
);

export default AuthLayout;
