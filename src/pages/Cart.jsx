import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CartLine, FreeShippingMeter } from '../components/CartDrawer';
import { CouponField, Totals, useServerQuote } from '../components/OrderSummary';
import { PageHeader, useSeo } from '../components/ui';
import Suggestions from '../components/Suggestions';

const Cart = () => {
  const { cart, cartCount, cartTotal } = useStore();
  const quote = useServerQuote();
  const navigate = useNavigate();
  useSeo('Your Bag');

  if (cart.length === 0) {
    return (
      <main className="pb-20">
        <PageHeader eyebrow="Your Bag" title="Your bag is empty.">
          <p>Considered pieces are waiting for you.</p>
          <Link to="/shop" className="btn-dark mt-8">Explore the collection</Link>
        </PageHeader>
        <Suggestions title="Start with a bestseller" />
      </main>
    );
  }

  return (
    <main className="pb-24">
      <PageHeader eyebrow={`Your Bag · ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`} title="Shopping Bag" />
      <div className="frame grid gap-12 lg:grid-cols-12">
        <section className="min-w-0 lg:col-span-7" aria-label="Items">
          <FreeShippingMeter subtotal={cartTotal} />
          <ul className="mt-4 border-t border-line">
            <AnimatePresence initial={false}>
              {cart.map((item) => <CartLine key={item.lineId} item={item} />)}
            </AnimatePresence>
          </ul>
          <Link to="/shop" className="link-line mt-8 text-walnut">Continue shopping</Link>
        </section>
        <aside className="min-w-0 lg:col-span-4 lg:col-start-9">
          <div className="sticky top-28 bg-sand/60 p-6 sm:p-8">
            <h2 className="font-display text-2xl">Order Summary</h2>
            <div className="mt-6"><CouponField /></div>
            <div className="mt-8"><Totals quote={quote} /></div>
            <button type="button" onClick={() => navigate('/checkout')} className="btn-primary mt-8 w-full">
              Proceed to checkout <ArrowRight size={15} />
            </button>
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-walnut">
              <ShieldCheck size={14} strokeWidth={1.5} /> Secure checkout · UPI · Cards · Netbanking
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default Cart;
