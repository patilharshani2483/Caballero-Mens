import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, X, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { productImage } from '../lib/images';
import { FREE_SHIPPING_THRESHOLD, formatPrice } from '../lib/catalog';
import { Drawer, EASE } from './ui';

export const QtyStepper = ({ value, onChange, small = false }) => (
  <div className={`inline-flex items-center border border-line ${small ? 'h-9' : 'h-12'}`}>
    <button type="button" onClick={() => onChange(value - 1)} aria-label="Decrease quantity" className={`grid h-full place-items-center text-espresso hover:bg-sand ${small ? 'w-9' : 'w-12'}`}>
      <Minus size={13} strokeWidth={1.6} />
    </button>
    <span className={`text-center text-sm font-semibold ${small ? 'w-7' : 'w-10'}`} aria-live="polite">{value}</span>
    <button type="button" onClick={() => onChange(value + 1)} disabled={value >= 20} aria-label="Increase quantity" className={`grid h-full place-items-center text-espresso hover:bg-sand disabled:opacity-40 ${small ? 'w-9' : 'w-12'}`}>
      <Plus size={13} strokeWidth={1.6} />
    </button>
  </div>
);

export const CartLine = ({ item, compact = false }) => {
  const { updateCartQuantity, removeFromCart } = useStore();
  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24, transition: { duration: 0.3 } }}
      transition={{ duration: 0.5, ease: EASE }}
      className="flex gap-3 border-b border-line py-5 min-[360px]:gap-4"
    >
      <Link to={`/product/${item.id}`} className={`shrink-0 overflow-hidden bg-sand ${compact ? 'h-28 w-[5.25rem]' : 'h-32 w-24 min-[360px]:h-36 min-[360px]:w-28 sm:h-44 sm:w-36'}`}>
        <img src={productImage(item.image, 300)} alt={item.name} loading="lazy" className="img-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/product/${item.id}`} className={`block truncate font-display text-espresso hover:text-mocha ${compact ? 'text-base' : 'text-lg'}`}>{item.name}</Link>
            <p className="mt-1 text-xs text-walnut">
              {[item.size && `Size ${item.size}`, item.color].filter(Boolean).join(' · ') || item.category}
            </p>
          </div>
          <button type="button" onClick={() => removeFromCart(item.lineId)} aria-label={`Remove ${item.name}`} className="-mr-2 -mt-2 grid h-10 w-10 shrink-0 place-items-center text-taupe transition-colors hover:text-espresso">
            <X size={15} strokeWidth={1.5} />
          </button>
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <QtyStepper small value={item.quantity} onChange={(q) => updateCartQuantity(item.lineId, q)} />
          <p className="text-sm font-semibold text-espresso">{formatPrice(item.price * item.quantity)}</p>
        </div>
      </div>
    </motion.li>
  );
};

export const FreeShippingMeter = ({ subtotal }) => 
  {
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD + 1 - subtotal);
  const pct = Math.min(100, (subtotal / (FREE_SHIPPING_THRESHOLD + 1)) * 100);
  return (
    <div>
      <p className="text-xs text-walnut">
        {remaining > 0 ? <>You are <span className="font-semibold text-espresso">{formatPrice(remaining)}</span> away from complimentary shipping.</> : 'Your order ships complimentary.'}
      </p>
      <div className="mt-2.5 h-[2px] w-full bg-line">
        <motion.div className="h-full origin-left bg-mocha" initial={false} animate={{ scaleX: pct / 100 }} transition={{ duration: 0.8, ease: EASE }} />
      </div>
    </div>
  );
};

const CartDrawer = () => 
  {
  const { cart, cartOpen, setCartOpen, cartTotal, cartCount } = useStore();
  const navigate = useNavigate();
  const close = () => setCartOpen(false);
  const go = (path) => { close(); navigate(path); };

  return (
    <Drawer open={cartOpen} onClose={close} label="Shopping bag">
      <div className="flex items-center justify-between border-b border-line px-6 py-5">
        <h2 className="font-display text-2xl">Your Bag <span className="align-top font-sans text-xs text-walnut">({cartCount})</span></h2>
        <button type="button" onClick={close} aria-label="Close bag" className="-mr-2 grid h-11 w-11 place-items-center"><X size={20} strokeWidth={1.4} /></button>
      </div>

      {cart.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <ShoppingBag size={36} strokeWidth={1} className="text-taupe" />
          <p className="mt-6 font-display text-2xl">Your bag is empty</p>
          <p className="mt-2 text-sm text-walnut">Considered pieces are waiting for you.</p>
          <button type="button" onClick={() => go('/shop')} className="btn-dark mt-8">Explore the collection</button>
        </div>
      ) : (
        <>
          <div className="border-b border-line px-6 py-4"><FreeShippingMeter subtotal={cartTotal} /></div>
          <ul className="flex-1 overflow-y-auto overscroll-contain px-6">
            <AnimatePresence initial={false}>
              {cart.map((item) => <CartLine key={item.lineId} item={item} compact />)}
            </AnimatePresence>
          </ul>
          <div className="border-t border-line bg-ivory px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-walnut">Subtotal</span>
              <span className="font-display text-2xl">{formatPrice(cartTotal)}</span>
            </div>
            <p className="mt-1 text-xs text-taupe">Shipping and offers are calculated at checkout.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => go('/cart')} className="btn-outline px-4">View bag</button>
              <button type="button" onClick={() => go('/checkout')} className="btn-primary px-4">Checkout</button>
            </div>
          </div>
        </>
      )}
    </Drawer>
  );
};

export default CartDrawer;
