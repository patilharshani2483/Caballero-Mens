import { useEffect, useState } from 'react';
import { Lock, FlaskConical } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatPrice } from '../lib/catalog';
import { Modal, Spinner } from './ui';

// Only the PUBLIC key id is ever used in the browser. The secret stays on the server.
// The server sends the key id with each order; this build-time value is a fallback.
const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID;

const loadScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const existing = document.querySelector('script[data-razorpay]');
    const script = existing || document.createElement('script');
    script.addEventListener('load', () => resolve(true));
    script.addEventListener('error', () => resolve(false));
    if (!existing) {
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.dataset.razorpay = 'true';
      document.body.appendChild(script);
    }
  });

/**
 * Starts payment for the given cart lines. The server prices the order,
 * creates the Razorpay order and verifies the signature.
 * onSuccess receives { razorpay_order_id, razorpay_payment_id, razorpay_signature }.
 */
const RazorpayCheckout = ({ items, couponCode, amount, prefill, onSuccess, onError, disabled }) => {
  const [busy, setBusy] = useState(false);
  const [testOrder, setTestOrder] = useState(null);

  useEffect(() => { loadScript(); }, []);

  const pay = async () => {
    setBusy(true);
    try {
      const order = await apiFetch('/create-order', {
        method: 'POST',
        body: { items: items.map(({ id, quantity, size }) => ({ id, quantity, size })), couponCode, currency: 'INR' },
      });
      if (!order?.id) throw new Error(order?.error || 'Could not start payment.');

      // Server without Razorpay keys runs in test mode.
      if (order.mock) {
        setTestOrder(order);
        setBusy(false);
        return;
      }
      const key = order.key || RAZORPAY_KEY_ID;
      if (!key) throw new Error('Online payment is not configured yet.');

      const ok = await loadScript();
      if (!ok) throw new Error('The payment window could not be loaded. Check your connection and try again.');

      const rzp = new window.Razorpay({
        key,
        amount: order.amount,
        currency: order.currency,
        name: 'Caballero Casual',
        description: order.test ? 'Test payment – no real money' : 'Premium menswear',
        image: '/favicon.svg',
        order_id: order.id,
        prefill: { name: prefill?.name, email: prefill?.email, contact: prefill?.phone },
        theme: { color: '#7A2B22' },
        handler: async (response) => {
          setBusy(true);
          const verify = await apiFetch('/verify-payment', { method: 'POST', body: response });
          if (verify.success) await onSuccess(response);
          else onError?.('We could not verify your payment. If money was debited, please contact us with your payment ID.');
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on('payment.failed', (r) => { onError?.(r.error?.description || 'Payment failed. Please try again.'); setBusy(false); });
      rzp.open();
    } catch (err) {
      onError?.(err.message || 'Could not start payment. Please try again.');
      setBusy(false);
    }
  };

  const simulate = async (success) => {
    const order = testOrder;
    setTestOrder(null);
    if (!success) { onError?.('Test payment was declined. No money was charged.'); return; }
    setBusy(true);
    await onSuccess({ razorpay_order_id: order.id, razorpay_payment_id: `mock_pay_${Date.now()}`, razorpay_signature: 'test-mode' });
    setBusy(false);
  };

  return (
    <>
      <button type="button" onClick={pay} disabled={disabled || busy} className="btn-primary w-full">
        {busy ? <Spinner /> : <><Lock size={14} strokeWidth={1.6} /> Pay {formatPrice(amount)} securely</>}
      </button>

      <Modal open={!!testOrder} onClose={() => setTestOrder(null)} label="Test payment" className="max-w-md">
        <div className="p-8 sm:p-10">
          <FlaskConical size={26} strokeWidth={1.2} className="text-mocha" />
          <p className="eyebrow mt-5">Test mode</p>
          <h2 className="mt-3 font-display text-3xl">Simulated payment</h2>
          <p className="mt-4 text-sm leading-relaxed text-walnut">
            Razorpay keys are not configured on this server, so no real money can be charged. Choose an outcome to test the order flow.
          </p>
          <p className="mt-6 flex items-baseline justify-between border-y border-line py-4">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-walnut">Amount</span>
            <span className="font-display text-2xl">{formatPrice((testOrder?.amount || 0) / 100)}</span>
          </p>
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={() => simulate(true)} className="btn-dark">Simulate successful payment</button>
            <button type="button" onClick={() => simulate(false)} className="btn-outline">Simulate failure</button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default RazorpayCheckout;
