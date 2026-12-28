import { Link, Navigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useStore } from '../context/StoreContext';
import { EASE, Logo, MaskText, useSeo } from '../components/ui';
import { productImage, unsplash, EDITORIAL } from '../lib/images';
import { formatPrice } from '../lib/catalog';

const OrderSuccess = () => {
  const { state } = useLocation();
  const { user } = useStore();
  useSeo('Order confirmed');
  const order = state?.order;
  if (!order) return <Navigate to="/" replace />;
  const addr = order.shippingAddress;
  const cod = order.paymentMethod === 'COD';

  return (
    <main className="grid min-h-[100svh] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <motion.img initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.2, ease: EASE }} src={unsplash(EDITORIAL.atelier, 1400)} alt="" className="img-cover absolute inset-0" />
        <div className="absolute inset-0 bg-espresso/25" />
        <div className="absolute left-10 top-10"><Link to="/"><Logo light /></Link></div>
      </div>
      <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-20">
        <div className="mb-10 lg:hidden"><Link to="/"><Logo /></Link></div>
        <motion.svg viewBox="0 0 52 52" className="h-14 w-14 text-mocha" initial="hidden" animate="show" aria-hidden="true">
          <motion.circle cx="26" cy="26" r="24" fill="none" stroke="currentColor" strokeWidth="1.2" variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { duration: 1, ease: EASE } } }} />
          <motion.path d="M15 27l7 7 15-16" fill="none" stroke="currentColor" strokeWidth="1.6" variants={{ hidden: { pathLength: 0 }, show: { pathLength: 1, transition: { duration: 0.6, delay: 0.8, ease: EASE } } }} />
        </motion.svg>
        <p className="eyebrow mt-8">Order {order.id}</p>
        <MaskText as="h1" lines={['Thank you.', <span key="b" className="italic text-mocha">It is yours.</span>]} className="display-lg mt-4" animateOnMount delay={0.3} />
        <p className="mt-6 max-w-md text-walnut">
          {cod ? <>Your order is confirmed. Please keep <span className="font-semibold text-espresso">{formatPrice(order.total)}</span> ready to pay on delivery, in cash or by UPI.</> : 'Your payment has been received and your order is being prepared.'} {addr?.phone && <>We will send delivery updates to {addr.phone}.</>}
        </p>

        <div className="mt-10 max-w-lg border-y border-line py-6">
          <ul className="space-y-4">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-4 text-sm">
                <div className="h-16 w-12 shrink-0 overflow-hidden bg-sand"><img src={productImage(i.image, 120)} alt="" className="img-cover" /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base">{i.name}</p>
                  <p className="text-xs text-walnut">{[i.size && `Size ${i.size}`, i.color, `Qty ${i.quantity}`].filter(Boolean).join(' · ')}</p>
                </div>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 text-sm">
            {order.discount > 0 && <div className="flex justify-between"><dt className="text-walnut">Offer</dt><dd>−{formatPrice(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-walnut">Shipping</dt><dd>{order.shipping ? formatPrice(order.shipping) : 'Complimentary'}</dd></div>
            <div className="flex items-baseline justify-between pt-2"><dt className="text-[0.7rem] font-semibold uppercase tracking-[0.2em]">{cod ? 'To pay on delivery' : 'Total paid'}</dt><dd className="font-display text-2xl">{formatPrice(order.total)}</dd></div>
          </dl>
          {addr && <p className="mt-6 text-sm text-walnut"><span className="font-semibold text-espresso">Delivering to:</span> {addr.fullName}, {addr.address}, {addr.city}, {addr.state} – {addr.pincode}</p>}
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          {user && <Link to="/account?tab=orders" className="btn-dark">View my orders</Link>}
          <Link to="/shop" className="btn-outline">Continue shopping</Link>
        </div>
      </div>
    </main>
  );
};

export default OrderSuccess;
