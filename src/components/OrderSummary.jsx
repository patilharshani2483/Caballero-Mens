/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react';
import { Tag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { formatPrice } from '../lib/catalog';
import { Spinner } from './ui';

// Fetches the authoritative server quote so the shopper sees exactly what will be charged.
export const useServerQuote = () => {
  const { cart, appliedCoupon, cartTotal, discountAmount, shippingAmount, grandTotal } = useStore();
  const [quote, setQuote] = useState(null);
  const sig = JSON.stringify([cart.map((i) => [i.id, i.size, i.quantity]), appliedCoupon?.code]);
  useEffect(() => {
    let live = true;
    if (!cart.length) return undefined;
    apiFetch('/cart/quote', { method: 'POST', body: { items: cart.map(({ id, quantity, size }) => ({ id, quantity, size })), couponCode: appliedCoupon?.code } })
      .then((r) => { if (live && r.success) setQuote(r.data); })
      .catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  const fallback = { subtotal: cartTotal, discount: discountAmount, shipping: shippingAmount, total: grandTotal };
  return cart.length ? (quote || fallback) : fallback;
};

export const CouponField = () => {
  const { appliedCoupon, applyCoupon, removeCoupon, availableCoupons } = useStore();
  const [code, setCode] = useState('');
  const [state, setState] = useState({ busy: false, msg: '', err: false });

  const apply = async (value = code) => {
    if (!value.trim()) return;
    setState({ busy: true, msg: '', err: false });
    const res = await applyCoupon(value.trim());
    setState({ busy: false, msg: res.message, err: !res.success });
    if (res.success) setCode('');
  };

  if (appliedCoupon) {
    return (
      <div className="flex items-center justify-between border border-dashed border-champagne bg-champagne/10 px-4 py-3 text-sm">
        <span className="flex items-center gap-2"><Tag size={14} strokeWidth={1.5} className="text-mocha" /><span className="font-semibold">{appliedCoupon.code}</span> applied</span>
        <button type="button" onClick={removeCoupon} aria-label="Remove coupon" className="grid h-8 w-8 place-items-center text-walnut hover:text-espresso"><X size={14} /></button>
      </div>
    );
  }
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); apply(); }} className="flex items-end gap-3">
        <label className="flex-1">
          <span className="field-label">Offer code</span>
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter code" className="field uppercase" />
        </label>
        <button type="submit" disabled={state.busy || !code.trim()} className="btn-outline min-h-[2.75rem] px-5">{state.busy ? <Spinner /> : 'Apply'}</button>
      </form>
      {state.msg && <p className={`mt-2 text-xs ${state.err ? 'text-mocha' : 'text-walnut'}`} role="status">{state.msg}</p>}
      {availableCoupons.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {availableCoupons.slice(0, 3).map((c) => (
            <button type="button" key={c.id} onClick={() => apply(c.code)} className="border border-line px-2.5 py-1.5 text-[0.65rem] font-semibold tracking-[0.12em] text-walnut hover:border-espresso hover:text-espresso">
              {c.code} · {c.type === 'percentage' ? `${c.discount}% off` : `${formatPrice(c.discount)} off`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const Totals = ({ quote }) => (
  <dl className="space-y-3 text-sm">
    <div className="flex justify-between"><dt className="text-walnut">Subtotal</dt><dd>{formatPrice(quote.subtotal)}</dd></div>
    {quote.discount > 0 && <div className="flex justify-between"><dt className="text-walnut">Offer</dt><dd className="text-mocha">−{formatPrice(quote.discount)}</dd></div>}
    <div className="flex justify-between"><dt className="text-walnut">Shipping</dt><dd>{quote.shipping === 0 ? 'Complimentary' : formatPrice(quote.shipping)}</dd></div>
    <div className="flex items-baseline justify-between border-t border-line pt-4">
      <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.2em]">Total</dt>
      <dd className="font-display text-2xl">{formatPrice(quote.total)}</dd>
    </div>
    <p className="text-xs text-taupe">Inclusive of all taxes.</p>
  </dl>
);
