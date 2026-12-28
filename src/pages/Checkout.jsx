import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, Check, ChevronLeft, CreditCard, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import RazorpayCheckout from '../components/RazorpayCheckout';
import { CouponField, Totals, useServerQuote } from '../components/OrderSummary';
import { EASE, Spinner, useSeo } from '../components/ui';
import { AddressFields, validateAddress } from '../components/AddressFields';
import { productImage } from '../lib/images';
import { formatPrice } from '../lib/catalog';

const EMPTY = { label: 'Home', fullName: '', phone: '', pincode: '', address: '', city: '', state: '' };

const Step = ({ n, title, active, done }) => (
  <div className={`flex items-center gap-3 ${active || done ? 'text-espresso' : 'text-taupe'}`}>
    <span className={`grid h-7 w-7 place-items-center rounded-full border text-[0.7rem] font-semibold ${active ? 'border-espresso bg-espresso text-ivory' : done ? 'border-mocha bg-mocha text-ivory' : 'border-line'}`}>
      {done ? <Check size={13} /> : n}
    </span>
    <span className="text-[0.68rem] font-semibold uppercase tracking-[0.22em]">{title}</span>
  </div>
);

const Checkout = () => {
  const { cart, user, addresses, saveAddress, placeOrder, finishOrder, appliedCoupon } = useStore();
  const quote = useServerQuote();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [completed, setCompleted] = useState(false);
  const [chosen, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ ...EMPTY, fullName: user?.name || '', phone: user?.phone || '' });
  const [errors, setErrors] = useState({});
  const [saveToAccount, setSaveToAccount] = useState(true);
  const [payError, setPayError] = useState('');
  const [shipping, setShipping] = useState(null);
  const [method, setMethod] = useState('online');
  const [placing, setPlacing] = useState(false);
  useSeo('Checkout');

  // Default to the saved default address until the shopper picks another.
  const selected = chosen ?? (adding ? null : (addresses.find((a) => a.isDefault) || addresses[0])?.id ?? null);

  if (!completed && cart.length === 0) return <Navigate to="/cart" replace />;

  const showForm = !user || adding || addresses.length === 0;

  const continueToPayment = async (e) => {
    e.preventDefault();
    if (!showForm) {
      const a = addresses.find((x) => x.id === selected);
      if (!a) return;
      setShipping(a);
      setStep(2);
      return;
    }
    const errs = validateAddress(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (user && saveToAccount) await saveAddress(form);
    setShipping(form);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const done = (order) => {
    setCompleted(true);
    finishOrder();
    navigate('/order-success', { replace: true, state: { order } });
  };

  const placeCod = async () => {
    setPayError('');
    setPlacing(true);
    const res = await placeOrder({ paymentDetails: null, shippingAddress: shipping, paymentMethod: 'COD' });
    setPlacing(false);
    if (!res.success) { setPayError(res.message); return; }
    done(res.order);
  };

  const onPaid = async (payment) => {
    setPayError('');
    const res = await placeOrder({ paymentDetails: payment, shippingAddress: shipping, paymentMethod: 'Razorpay' });
    if (!res.success) {
      setPayError(`${res.message} Payment reference: ${payment.razorpay_payment_id}. Please contact us so we can resolve this immediately.`);
      return;
    }
    done(res.order);
  };

  const METHODS = [
    { id: 'online', icon: CreditCard, title: 'Pay online', text: 'UPI, cards, netbanking or wallets via Razorpay' },
    { id: 'cod', icon: Banknote, title: 'Cash on Delivery', text: 'Pay in cash or UPI when your order arrives' },
  ];

  return (
    <main className="min-h-screen bg-ivory pb-24 pt-[6.75rem] lg:pt-[7.5rem]">
      <div className="frame">
        <div className="flex flex-col gap-6 border-b border-line py-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link to="/cart" className="mb-4 inline-flex items-center gap-1 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-walnut hover:text-espresso"><ChevronLeft size={14} /> Back to bag</Link>
            <h1 className="display-md">Checkout</h1>
          </div>
          <div className="flex items-center gap-6">
            <Step n={1} title="Delivery" active={step === 1} done={step > 1} />
            <span className="h-px w-8 bg-line" />
            <Step n={2} title="Payment" active={step === 2} />
          </div>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.form key="addr" onSubmit={continueToPayment} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.5, ease: EASE }} noValidate>
                  <h2 className="font-display text-2xl">Delivery address</h2>
                  {!user && (
                    <p className="mt-3 text-sm text-walnut">
                      Checking out as a guest. <Link to="/login" state={{ from: '/checkout' }} className="font-semibold text-espresso underline underline-offset-4">Sign in</Link> to use saved addresses and track orders.
                    </p>
                  )}

                  {user && addresses.length > 0 && !adding && (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Saved addresses">
                      {addresses.map((a) => (
                        <button
                          type="button"
                          key={a.id}
                          role="radio"
                          aria-checked={selected === a.id}
                          onClick={() => setSelected(a.id)}
                          className={`relative border p-5 text-left text-sm transition-colors ${selected === a.id ? 'border-espresso bg-sand/40' : 'border-line hover:border-taupe'}`}
                        >
                          <span className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-walnut">{a.label || 'Address'}{a.isDefault && ' · Default'}</span>
                          <span className="mt-2 block font-semibold">{a.fullName}</span>
                          <span className="mt-1 block leading-relaxed text-walnut">{a.address}, {a.city}, {a.state} – {a.pincode}</span>
                          <span className="mt-1 block text-walnut">{a.phone}</span>
                          {selected === a.id && <span className="absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full bg-espresso text-ivory"><Check size={12} /></span>}
                        </button>
                      ))}
                      <button type="button" onClick={() => { setAdding(true); setSelected(null); }} className="grid min-h-[8rem] place-items-center border border-dashed border-line text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-walnut hover:border-espresso hover:text-espresso">
                        + Add new address
                      </button>
                    </div>
                  )}

                  {showForm && (
                    <div className="mt-8">
                      <AddressFields value={form} errors={errors} onChange={(k, v) => { setForm((f) => ({ ...f, [k]: v })); if (errors[k]) setErrors((e) => ({ ...e, [k]: '' })); }} />
                      {user && (
                        <label className="mt-6 flex cursor-pointer items-center gap-3 text-sm text-walnut">
                          <input type="checkbox" checked={saveToAccount} onChange={(e) => setSaveToAccount(e.target.checked)} className="h-4 w-4 accent-mocha" />
                          Save this address to my account
                        </label>
                      )}
                      {user && addresses.length > 0 && (
                        <button type="button" onClick={() => setAdding(false)} className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-walnut underline underline-offset-4">Use a saved address</button>
                      )}
                    </div>
                  )}

                  <button type="submit" className="btn-dark mt-10 w-full sm:w-auto">Continue to payment</button>
                </motion.form>
              ) : (
                <motion.div key="pay" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.5, ease: EASE }}>
                  <div className="flex items-start justify-between gap-4 border border-line p-5 text-sm">
                    <div>
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-walnut">Delivering to</p>
                      <p className="mt-2 font-semibold">{shipping.fullName} · {shipping.phone}</p>
                      <p className="mt-1 text-walnut">{shipping.address}, {shipping.city}, {shipping.state} – {shipping.pincode}</p>
                    </div>
                    <button type="button" onClick={() => setStep(1)} className="shrink-0 text-xs font-semibold uppercase tracking-[0.18em] underline underline-offset-4">Change</button>
                  </div>

                  <h2 className="mt-10 font-display text-2xl">Payment method</h2>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
                    {METHODS.map((m) => {
                      const on = method === m.id;
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => { setMethod(m.id); setPayError(''); }}
                          className={`relative flex items-start gap-4 border p-5 text-left transition-colors duration-300 ${on ? 'border-espresso bg-sand/40' : 'border-line hover:border-taupe'}`}
                        >
                          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors duration-300 ${on ? 'bg-espresso text-ivory' : 'bg-sand text-walnut'}`}><Icon size={17} strokeWidth={1.5} /></span>
                          <span className="min-w-0 pr-6">
                            <span className="block text-sm font-semibold text-espresso">{m.title}</span>
                            <span className="mt-1 block text-xs leading-relaxed text-walnut">{m.text}</span>
                          </span>
                          <span className={`absolute right-4 top-4 grid h-5 w-5 place-items-center rounded-full border transition-colors ${on ? 'border-espresso bg-espresso text-ivory' : 'border-line'}`}>{on && <Check size={11} />}</span>
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence mode="wait">
                  {method === 'online' ? (
                  <motion.div key="online" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE }} className="mt-8">
                    <p className="mb-5 text-sm leading-relaxed text-walnut">You will pay securely through Razorpay. Your order is confirmed once the payment is verified.</p>
                    <RazorpayCheckout
                      items={cart}
                      couponCode={appliedCoupon?.code}
                      amount={quote.total}
                      prefill={{ name: shipping.fullName, email: user?.email, phone: shipping.phone }}
                      onSuccess={onPaid}
                      onError={setPayError}
                    />
                  </motion.div>
                  ) : (
                  <motion.div key="cod" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE }} className="mt-8">
                    <p className="mb-5 text-sm leading-relaxed text-walnut">Pay <span className="font-semibold text-espresso">{formatPrice(quote.total)}</span> in cash or by UPI to the delivery partner when your order arrives. Nothing is charged now.</p>
                    <button type="button" onClick={placeCod} disabled={placing} className="btn-dark w-full">
                      {placing ? <Spinner /> : <>Place order · pay on delivery</>}
                    </button>
                  </motion.div>
                  )}
                  </AnimatePresence>
                  {payError && <p className="mt-4 border-l-2 border-mocha bg-sand/50 px-4 py-3 text-sm text-espresso" role="alert">{payError}</p>}
                  {method === 'online' && <p className="mt-5 flex items-center gap-2 text-xs text-walnut"><ShieldCheck size={14} strokeWidth={1.5} /> 256-bit encrypted. We never see or store your card details.</p>}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <aside className="min-w-0 lg:col-span-4 lg:col-start-9">
            <div className="sticky top-28 bg-sand/60 p-6 sm:p-8">
              <h2 className="font-display text-2xl">Your order</h2>
              <ul className="mt-6 max-h-72 space-y-4 overflow-y-auto pr-1">
                {cart.map((i) => (
                  <li key={i.lineId} className="flex gap-4">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-sand">
                      <img src={productImage(i.image, 160)} alt="" className="img-cover" />
                      <span className="absolute right-0 top-0 grid h-5 min-w-[1.25rem] place-items-center bg-espresso px-1 text-[0.6rem] font-bold text-ivory">{i.quantity}</span>
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-display text-base">{i.name}</p>
                      <p className="text-xs text-walnut">{[i.size && `Size ${i.size}`, i.color].filter(Boolean).join(' · ')}</p>
                    </div>
                    <p className="text-sm">{formatPrice(i.price * i.quantity)}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-6 border-t border-line pt-6"><CouponField /></div>
              <div className="mt-6"><Totals quote={quote} /></div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};

export default Checkout;
