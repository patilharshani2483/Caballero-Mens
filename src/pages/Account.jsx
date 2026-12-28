import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Pencil, Trash2, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AddressFields, validateAddress } from '../components/AddressFields';
import { EASE, Spinner, useSeo } from '../components/ui';
import { productImage } from '../lib/images';
import { formatPrice } from '../lib/catalog';

const TABS = [
  { key: 'orders', label: 'Orders' },
  { key: 'addresses', label: 'Addresses' },
  { key: 'profile', label: 'Profile' },
];

const Profile = () => {
  const { user, updateProfile } = useStore();
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' });
  const [state, setState] = useState({ busy: false, msg: '', err: false });
  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setState({ msg: 'Name cannot be empty.', err: true }); return; }
    if (form.phone && !/^\d{10}$/.test(form.phone)) { setState({ msg: 'Enter a valid 10-digit mobile number.', err: true }); return; }
    setState({ busy: true });
    const res = await updateProfile({ name: form.name.trim(), phone: form.phone });
    setState({ busy: false, msg: res.success ? 'Profile updated.' : res.message || 'Could not update profile.', err: !res.success });
  };
  return (
    <form onSubmit={submit} className="max-w-lg space-y-7" noValidate>
      <label className="block"><span className="field-label">Full name</span><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" autoComplete="name" /></label>
      <label className="block"><span className="field-label">Email</span><input value={user.email} disabled className="field cursor-not-allowed text-walnut" /></label>
      <label className="block"><span className="field-label">Mobile number</span><input value={form.phone} inputMode="numeric" onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="field" autoComplete="tel-national" /></label>
      <button type="submit" disabled={state.busy} className="btn-dark">{state.busy ? <Spinner /> : 'Save changes'}</button>
      {state.msg && <p className={`text-sm ${state.err ? 'text-mocha' : 'text-walnut'}`} role="status">{state.msg}</p>}
    </form>
  );
};

const EMPTY = { label: 'Home', fullName: '', phone: '', pincode: '', address: '', city: '', state: '' };

const Addresses = () => {
  const { user, addresses, saveAddress, deleteAddress } = useStore();
  const [editing, setEditing] = useState(null); // null | 'new' | id
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const start = (a) => {
    setEditing(a ? a.id : 'new');
    setForm(a ? { ...EMPTY, ...a } : { ...EMPTY, fullName: user.name, phone: user.phone || '' });
    setErrors({});
    setMsg('');
  };
  const submit = async (e) => {
    e.preventDefault();
    const errs = validateAddress(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await saveAddress(form, editing === 'new' ? undefined : editing);
    setBusy(false);
    if (res.success) setEditing(null);
    else setMsg(res.message || 'Could not save address.');
  };

  if (editing) {
    return (
      <form onSubmit={submit} className="max-w-2xl" noValidate>
        <h3 className="font-display text-2xl">{editing === 'new' ? 'New address' : 'Edit address'}</h3>
        <label className="mt-6 block max-w-xs"><span className="field-label">Label</span><input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Home, Office…" className="field" /></label>
        <div className="mt-6"><AddressFields value={form} errors={errors} onChange={(k, v) => setForm((f) => ({ ...f, [k]: v }))} /></div>
        {msg && <p className="mt-4 text-sm text-mocha">{msg}</p>}
        <div className="mt-8 flex gap-3">
          <button type="submit" disabled={busy} className="btn-dark">{busy ? <Spinner /> : 'Save address'}</button>
          <button type="button" onClick={() => setEditing(null)} className="btn-outline">Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {addresses.map((a) => (
        <div key={a.id} className="flex flex-col border border-line p-6 text-sm">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-walnut">{a.label || 'Address'}{a.isDefault && ' · Default'}</p>
          <p className="mt-3 font-semibold">{a.fullName}</p>
          <p className="mt-1 leading-relaxed text-walnut">{a.address}, {a.city}, {a.state} – {a.pincode}</p>
          <p className="mt-1 text-walnut">{a.phone}</p>
          <div className="mt-auto flex flex-wrap gap-4 pt-6 text-[0.65rem] font-semibold uppercase tracking-[0.18em]">
            <button type="button" onClick={() => start(a)} className="flex items-center gap-1.5 hover:text-mocha"><Pencil size={12} /> Edit</button>
            {!a.isDefault && <button type="button" onClick={() => saveAddress({ ...a, isDefault: true }, a.id)} className="hover:text-mocha">Set default</button>}
            <button type="button" onClick={() => deleteAddress(a.id)} className="flex items-center gap-1.5 text-walnut hover:text-mocha"><Trash2 size={12} /> Remove</button>
          </div>
        </div>
      ))}
      <button type="button" onClick={() => start(null)} className="grid min-h-[12rem] place-items-center border border-dashed border-line text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-walnut hover:border-espresso hover:text-espresso">
        + Add new address
      </button>
    </div>
  );
};

const REASONS = ['Changed my mind', 'Ordered the wrong size', 'Found a better price', 'Delivery is taking too long', 'Other'];

const statusLabel = (o) => (o.paymentMethod === 'COD' && o.status === 'Pending' ? 'Confirmed · Pay on delivery' : o.status);

const refundNote = (o) => {
  if (o.status !== 'Cancelled') return null;
  if (o.refund?.status === 'Started') return `Refund of ${formatPrice(o.refund.amount)} started. It reaches your original payment method in 5–7 working days.`;
  if (o.refund?.status === 'Pending') return `Your refund of ${formatPrice(o.refund.amount)} is being processed. We will update you shortly.`;
  if (o.refund?.status === 'Not needed') return 'Test payment – no money was taken.';
  return o.paymentMethod === 'COD' ? 'Nothing to pay – this was a Cash on Delivery order.' : null;
};

// Inline "are you sure?" panel with a reason, shown under the order.
const CancelPanel = ({ order, onDone, onClose }) => {
  const { cancelOrder, notify } = useStore();
  const [reason, setReason] = useState(REASONS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirm = async () => {
    setBusy(true);
    setError('');
    const res = await cancelOrder(order.id, reason);
    setBusy(false);
    if (!res.success) { setError(res.message); return; }
    notify(`Order ${order.id} cancelled`);
    onDone(res.order);
  };
  return (
    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
      <div className="border-t border-line bg-sand/30 px-5 py-5">
        <p className="font-display text-xl">Cancel this order?</p>
        <p className="mt-1 text-sm text-walnut">
          {order.paymentMethod === 'COD' || order.status === 'Pending' ? 'Nothing has been charged, so there is nothing to refund.' : `We will refund ${formatPrice(order.total)} to your original payment method.`}
        </p>
        <label className="mt-4 block max-w-sm">
          <span className="field-label">Reason</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="field cursor-pointer">
            {REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        {error && <p className="mt-3 border-l-2 border-mocha bg-sand/70 px-4 py-2 text-sm" role="alert">{error}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={confirm} disabled={busy} className="btn-primary">{busy ? <Spinner /> : 'Yes, cancel order'}</button>
          <button type="button" onClick={onClose} disabled={busy} className="btn-outline">Keep order</button>
        </div>
      </div>
    </motion.div>
  );
};

const Orders = () => {
  const { user, fetchUserOrders } = useStore();
  const [cancelling, setCancelling] = useState(null);
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    let live = true;
    fetchUserOrders(user.id).then((o) => live && setOrders(o));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  if (!orders) return <div className="space-y-4">{[0, 1].map((i) => <div key={i} className="h-40 animate-pulse bg-sand" />)}</div>;
  if (!orders.length) {
    return (
      <div className="py-12">
        <Package size={30} strokeWidth={1} className="text-taupe" />
        <p className="mt-5 font-display text-3xl">No orders yet.</p>
        <p className="mt-2 text-walnut">When you place an order, it will appear here.</p>
        <Link to="/shop" className="btn-dark mt-8">Start shopping</Link>
      </div>
    );
  }
  return (
    <ul className="space-y-6">
      {orders.map((o) => (
        <li key={o.id} className="border border-line">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-sand/40 px-5 py-4 text-sm">
            <div className="flex flex-wrap gap-x-8 gap-y-1">
              <p><span className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-walnut">Order</span><br />{o.id}</p>
              <p><span className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-walnut">Placed</span><br />{new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              <p><span className="text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-walnut">Total</span><br />{formatPrice(o.total)}</p>
            </div>
            <span className={`px-3 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.2em] ${o.status === 'Delivered' ? 'bg-espresso text-ivory' : o.status === 'Cancelled' ? 'border border-mocha/40 text-mocha' : 'bg-champagne/40 text-espresso'}`}>{statusLabel(o)}</span>
          </div>
          {refundNote(o) && <p className="border-b border-line px-5 py-3 text-sm text-walnut">{refundNote(o)}</p>}
          <ul className="divide-y divide-line px-5">
            {o.items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-4 py-4 text-sm">
                <div className="h-20 w-16 shrink-0 overflow-hidden bg-sand"><img src={productImage(i.image, 140)} alt="" loading="lazy" className="img-cover" /></div>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${i.id}`} className="block truncate font-display text-base hover:text-mocha">{i.name}</Link>
                  <p className="text-xs text-walnut">{[i.size && `Size ${i.size}`, i.color, `Qty ${i.quantity}`].filter(Boolean).join(' · ')}</p>
                </div>
                <p>{formatPrice(i.price * i.quantity)}</p>
              </li>
            ))}
          </ul>
          {['Pending', 'Paid'].includes(o.status) && cancelling !== o.id && (
            <div className="border-t border-line px-5 py-3 text-right">
              <button type="button" onClick={() => setCancelling(o.id)} className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-walnut underline underline-offset-4 transition-colors hover:text-mocha">Cancel order</button>
            </div>
          )}
          <AnimatePresence initial={false}>
            {cancelling === o.id && (
              <CancelPanel
                order={o}
                onClose={() => setCancelling(null)}
                onDone={(updated) => { setOrders((list) => list.map((x) => (x.id === updated.id ? updated : x))); setCancelling(null); }}
              />
            )}
          </AnimatePresence>
        </li>
      ))}
    </ul>
  );
};

const Account = () => {
  const { user, logout } = useStore();
  const navigate = useNavigate();
  // Leave the page first: signing out here would otherwise bounce to the sign-in screen.
  const signOut = () => { navigate('/', { replace: true }); setTimeout(logout, 0); };
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'orders';
  useSeo('My account');
  if (!user && !window.location.pathname.startsWith('/account')) return null; // signed out and already leaving
  if (!user) return <Navigate to="/login" replace state={{ from: `/account${tab !== 'orders' ? `?tab=${tab}` : ''}` }} />;

  return (
    <main className="min-h-[80svh] pb-24 pt-[6.75rem] lg:pt-[7.5rem]">
      <div className="frame">
        <div className="flex flex-col gap-6 border-b border-line py-10 sm:flex-row sm:items-end sm:justify-between lg:py-14">
          <div>
            <p className="eyebrow">My account</p>
            <h1 className="display-md mt-4">Hello, {user.name.split(' ')[0]}.</h1>
          </div>
          <button type="button" onClick={signOut} className="flex items-center gap-2 self-start text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-walnut hover:text-espresso sm:self-auto"><LogOut size={14} /> Sign out</button>
        </div>
        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <nav className="flex gap-1 overflow-x-auto scrollbar-none lg:col-span-3 lg:flex-col" aria-label="Account sections">
            {TABS.map((t) => (
              <button
                type="button"
                key={t.key}
                onClick={() => setParams(t.key === 'orders' ? {} : { tab: t.key }, { replace: true })}
                aria-current={tab === t.key}
                className={`relative shrink-0 px-4 py-3 text-left text-[0.7rem] font-semibold uppercase tracking-[0.2em] transition-colors lg:px-0 ${tab === t.key ? 'text-espresso' : 'text-taupe hover:text-walnut'}`}
              >
                {t.label}
                {tab === t.key && <motion.span layoutId="acct-tab" className="absolute bottom-1 left-4 right-4 h-px bg-espresso lg:left-0 lg:right-auto lg:w-8" />}
              </button>
            ))}
          </nav>
          <section className="lg:col-span-9">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                {tab === 'orders' && <Orders />}
                {tab === 'addresses' && <Addresses />}
                {tab === 'profile' && <Profile />}
              </motion.div>
            </AnimatePresence>
          </section>
        </div>
      </div>
    </main>
  );
};

export default Account;
