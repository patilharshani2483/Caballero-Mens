import React, { useState, useEffect } from 'react';
import { adminFetch } from '../lib/api';
import { 
  Plus, Pencil, Trash2, X, Check, LogOut, 
  Package, TrendingUp, Star, ShoppingBag, AlertCircle, ChevronDown, Ticket, ClipboardList, Eye, MessageSquare, Menu, Clock
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Logo } from '../components/ui';
import { useNavigate } from 'react-router-dom';
import AdminUsers from '../components/AdminUsers';
import AdminGallery from '../components/AdminGallery';
import { galleryFromProduct } from '../lib/gallery';
import { allSizesFor, sizeOptionsFor } from '../lib/catalog';

const CATEGORIES = ['Formal Pants', 'Tshirt', 'Shirt', 'Blazers', 'Kurta', 'Track Pants', 'Pajama'];

const emptyForm = {
  name: '', category: 'Shirt', price: '', originalPrice: '',
  description: '', badge: '', inStock: true, image: null, noOffers: false,
  applicableCoupon: '', isBestseller: false, sizes: null, sizePrices: {},
  gallery: [], colorFamily: '', colorName: '', colorHex: '#1f1f1f'
};

const Admin = () => {
  const { products, fetchProducts, addProduct, updateProduct, deleteProduct, adminLogout, deleteReview } = useStore();
  const navigate = useNavigate();

  // --- STATES ---
  const [view, setView] = useState('table'); // 'table', 'marketing', 'coupons', 'orders', 'reviews'
  const [showForm, setShowForm] = useState(false);
  const [marketingUsers, setMarketingUsers] = useState([]); 
  const [coupons, setCoupons] = useState([]);
  const [orders, setOrders] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [success, setSuccess] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Coupon Form State
  const [couponForm, setCouponForm] = useState({ code: '', discount: '', type: 'percentage' });
  const [showCouponForm, setShowCouponForm] = useState(false);

  // --- AUTO FETCH (FAST POLLING for REAL-TIME feel) ---
  useEffect(() => {
    const loadAll = () => {
      fetchProducts?.();
      fetchAvailableCoupons();
      fetchOrders();
      if (view === 'marketing') fetchMarketingData();
    };

    loadAll();

    // Polling every 5 seconds for "Real-time" feel without refresh
    const interval = setInterval(loadAll, 5000);
    return () => clearInterval(interval);
  }, [view, fetchProducts]);

  // --- ACTIONS ---
  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3000);
  };

  const openAdd = () => {
    setForm({ ...emptyForm, gallery: [] });
    setEditingId(null);
    setSaveError('');
    setShowForm(true);
    setMobileMenuOpen(false);
  };

  const openEdit = (p) => {
    setForm({ 
      ...emptyForm, 
      ...p, 
      isBestseller: p.badge === 'Bestseller',
      sizes: Array.isArray(p.sizes) ? p.sizes.map(String) : null,
      sizePrices: p.sizePrices && typeof p.sizePrices === 'object' ? { ...p.sizePrices } : {},
      gallery: galleryFromProduct(p),
      colorFamily: p.colorFamily || '', colorName: p.colorName || '', colorHex: p.colorHex || '#1f1f1f'
    });
    setSaveError('');
    setEditingId(p._id || p.id);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!form.gallery.length) { setSaveError('Add at least one photo.'); return; }
    setSaveError('');
    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('category', form.category);
    formData.append('price', form.price);
    formData.append('originalPrice', form.originalPrice || '');
    formData.append('description', form.description || '');
    formData.append('inStock', form.inStock);
    formData.append('noOffers', form.noOffers);
    const inStockSizes = form.sizes ?? allSizesFor(form.category);
    formData.append('sizes', JSON.stringify(inStockSizes));
    // Only prices for sizes in stock, and only real positive amounts.
    const sizePrices = Object.fromEntries(Object.entries(form.sizePrices || {}).filter(([k, v]) => inStockSizes.includes(k) && Number(v) > 0).map(([k, v]) => [k, Math.round(Number(v))]));
    formData.append('sizePrices', JSON.stringify(sizePrices));
    formData.append('applicableCoupon', form.applicableCoupon || '');
    
    const finalBadge = form.isBestseller ? 'Bestseller' : form.badge;
    formData.append('badge', finalBadge || '');

    // Photos in display order: kept ones by URL, new ones as numbered "images" files.
    let fileNo = 0;
    const gallery = form.gallery.map((g) => {
      if (g.file) { formData.append('images', g.file); return { file: fileNo++, label: g.label }; }
      return { url: g.url, label: g.label };
    });
    formData.append('gallery', JSON.stringify(gallery));

    const family = form.colorFamily.trim();
    formData.append('colorFamily', family);
    formData.append('colorName', family ? form.colorName.trim() : '');
    formData.append('colorHex', family ? form.colorHex : '');

    setSaving(true);
    const res = editingId ? await updateProduct(editingId, formData) : await addProduct(formData);
    setSaving(false);
    if (!res.success) { setSaveError(res.message || 'Could not save. Please try again.'); return; }
    showSuccess(editingId ? 'Product Updated' : 'Product Added');
    fetchProducts?.(); // Immediate refresh
    setShowForm(false);
  };

  const colourGroups = [...new Set((products || []).map((p) => p.colorFamily).filter(Boolean))];

  const fetchMarketingData = async () => {
    try {
      const res = await adminFetch(`/admin/users`);
      const result = await res.json();
      if (result.success) setMarketingUsers(result.data);
    } catch (err) { console.error(err); }
  };

  const fetchAvailableCoupons = async () => {
    try {
      const res = await adminFetch(`/coupons`);
      const result = await res.json();
      if (result.success) setCoupons(result.data);
    } catch (err) { console.error(err); }
  };

  const fetchOrders = async () => {
    try {
      const res = await adminFetch(`/orders`);
      const result = await res.json();
      if (result.success) setOrders(result.data);
    } catch (err) { console.error(err); }
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      const res = await adminFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const result = await res.json();
      if (result.success) {
        showSuccess(`Order marked as ${newStatus}`);
        fetchOrders(); // Refresh
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm('Delete this order?')) return;
    try {
      const res = await adminFetch(`/orders/${orderId}`, { method: 'DELETE' });
      const result = await res.json();
      if (result.success) {
        showSuccess('Order Deleted');
        fetchOrders();
      }
    } catch (err) { console.error(err); }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      const res = await adminFetch(`/coupons`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(couponForm)
      });
      const result = await res.json();
      if (result.success) {
        setCouponForm({ code: '', discount: '', type: 'percentage' });
        setShowCouponForm(false);
        showSuccess('Coupon Created');
        fetchAvailableCoupons();
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteReview = async (productId, reviewId) => {
    if (!window.confirm('Remove this review?')) return;
    const res = await deleteReview(productId, reviewId);
    if (res.success) {
      showSuccess('Review Removed');
      fetchProducts?.();
    }
  };

  const handleLogout = () => {
    navigate('/', { replace: true });
    setTimeout(adminLogout, 0); // after leaving, so the guard doesn't bounce to the login page
  };

  const allReviews = products.flatMap(p => 
    (p.reviewList || []).map(r => ({ ...r, productId: p.id || p._id, productName: p.name, productImage: p.image }))
  ).sort((a,b) => new Date(b.date) - new Date(a.date));

  const navItems = [
    { id: 'table', label: 'Inventory', icon: Package },
    { id: 'marketing', label: 'Users', icon: ClipboardList, action: fetchMarketingData },
    { id: 'coupons', label: 'Coupons', icon: Ticket, action: fetchAvailableCoupons },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, action: fetchOrders },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare }
  ];

  return (
    <main className="min-h-screen bg-ivory pb-20 md:pb-0">
      {/* Admin Header */}
      <header className="sticky top-0 z-[110] border-b border-line bg-ivory/95 text-espresso backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:h-20 md:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="Open menu" className="-ml-2 p-2 md:hidden">
              <Menu size={22} />
            </button>
            <button onClick={() => setView('table')} className="flex items-center gap-3" aria-label="Owner panel home">
              <Logo compact />
              <span className="hidden border-l border-line pl-3 text-[0.6rem] font-semibold uppercase tracking-label text-mocha sm:inline">Owner</span>
            </button>
          </div>

          <nav className="hidden items-center gap-7 md:flex">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => { setView(item.id); item.action?.(); }}
                className={`nav-link flex items-center gap-2 ${view === item.id ? 'active text-espresso' : 'text-walnut hover:text-espresso'}`}
              >
                <item.icon size={13} /> {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <a href="/" target="_blank" rel="noreferrer" className="link-line hidden text-walnut hover:text-espresso lg:inline-flex">View store</a>
            <button onClick={handleLogout} aria-label="Logout" className="btn-outline !min-h-[2.5rem] !px-5">
              <LogOut size={14} /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Sidebar Navigation */}
      <div className={`fixed inset-0 z-[120] transition-transform duration-300 md:hidden ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
         <div className="absolute inset-0 bg-espresso/60 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
         <aside className="relative bg-[#FBF9F5] w-3/4 h-full shadow-luxury p-6">
            <div className="flex justify-between items-center mb-8">
               <h2 className="text-xl font-serif font-semibold text-mocha">Owner Panel</h2>
               <button onClick={() => setMobileMenuOpen(false)}><X size={20} className="text-taupe" /></button>
            </div>
            <div className="space-y-2">
               {navItems.map(item => (
                 <button 
                   key={item.id} 
                   onClick={() => { setView(item.id); item.action?.(); setMobileMenuOpen(false); }} 
                   className={`w-full flex items-center gap-4 p-4 rounded-xl text-sm font-semibold transition-all ${view === item.id ? 'bg-espresso text-white shadow-lg shadow-espresso/20' : 'text-walnut hover:bg-sand/50'}`}
                 >
                    <item.icon size={20} /> {item.label}
                 </button>
               ))}
            </div>
            <div className="absolute bottom-8 left-6 right-6">
               <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 p-4 rounded-xl bg-mocha/10 text-mocha text-sm font-semibold">
                  <LogOut size={20} /> Sign Out
               </button>
            </div>
         </aside>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-8">
        {success && <div className="fixed top-24 right-4 md:right-6 bg-espresso text-ivory px-6 py-3 rounded-full shadow-luxury z-[130] animate-fade-in font-semibold text-xs uppercase tracking-[0.22em]">{success}</div>}

        {showForm && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-2 md:p-4">
            <div className="absolute inset-0 bg-espresso/40 backdrop-blur-sm" onClick={() => setShowForm(false)} />
            <form onSubmit={handleSave} className="relative bg-[#FBF9F5] w-full max-w-2xl rounded-[22px] p-6 md:p-8 shadow-luxury overflow-y-auto max-h-[95vh] custom-scrollbar">
              <div className="flex justify-between items-center mb-6 border-b border-line pb-4">
                <h2 className="text-2xl md:text-3xl font-serif text-espresso">{editingId ? 'Update Design' : 'New Collection'}</h2>
                <button type="button" onClick={() => setShowForm(false)} className="p-2 hover:bg-sand/50 rounded-full"><X size={24} className="text-taupe" /></button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-label font-semibold text-taupe px-1">Product Name</label>
                  <input className="w-full p-4 bg-ivory border border-line rounded-xl outline-none focus:border-espresso transition-all text-sm" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-label font-semibold text-taupe px-1">Category</label>
                  <select className="w-full p-4 bg-ivory border border-line rounded-xl outline-none focus:border-espresso transition-all cursor-pointer text-sm" value={form.category} onChange={e => setForm({...form, category: e.target.value, sizes: null, sizePrices: {}})}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-label font-semibold text-taupe px-1">Offer Price (₹)</label>
                  <input className="w-full p-4 bg-ivory border border-line rounded-xl outline-none focus:border-espresso transition-all text-sm" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-label font-semibold text-taupe px-1">Regular Price (₹)</label>
                  <input className="w-full p-4 bg-ivory border border-line rounded-xl outline-none focus:border-espresso transition-all font-normal text-sm" type="number" value={form.originalPrice} onChange={e => setForm({...form, originalPrice: e.target.value})} />
                </div>
                <div className="md:col-span-2">
                  <AdminGallery items={form.gallery} onChange={(gallery) => setForm((f) => ({ ...f, gallery }))} />
                </div>
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-[1.4fr_1fr_auto] gap-3 p-4 bg-ivory rounded-[22px] border border-line">
                  <div className="sm:col-span-3 text-[11px] text-walnut">
                    <span className="text-[10px] uppercase tracking-label font-semibold text-taupe">Colour options</span> — same group = shown as colour swatches of each other. Leave blank if there is only one colour.
                  </div>
                  <input list="colour-groups" placeholder="Group, e.g. notch-blazer-2026" value={form.colorFamily} onChange={e => setForm({...form, colorFamily: e.target.value})} className="w-full p-3 bg-[#FBF9F5] border border-line rounded-xl outline-none focus:border-espresso text-sm" aria-label="Colour group" />
                  <datalist id="colour-groups">{colourGroups.map(g => <option key={g} value={g} />)}</datalist>
                  <input placeholder="Colour name, e.g. Wine" value={form.colorName} maxLength={30} onChange={e => setForm({...form, colorName: e.target.value})} disabled={!form.colorFamily.trim()} className="w-full p-3 bg-[#FBF9F5] border border-line rounded-xl outline-none focus:border-espresso text-sm disabled:opacity-50" aria-label="Colour name" />
                  <input type="color" value={form.colorHex} onChange={e => setForm({...form, colorHex: e.target.value})} disabled={!form.colorFamily.trim()} className="h-12 w-full sm:w-14 cursor-pointer rounded-xl border border-line bg-[#FBF9F5] p-1 disabled:opacity-50" aria-label="Swatch colour" />
                </div>
                <div className="md:col-span-2 space-y-3">
                  <label className="text-[10px] uppercase tracking-label font-semibold text-taupe px-1">Sizes in stock <span className="normal-case tracking-normal font-normal">(tap to tick / untick)</span></label>
                  <div className="flex flex-wrap gap-2">
                    {sizeOptionsFor(form.category).map(s => {
                      const current = form.sizes ?? allSizesFor(form.category);
                      const on = current.includes(s);
                      const order = sizeOptionsFor(form.category);
                      return (
                        <label key={s} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${on ? 'border-espresso bg-espresso text-white' : 'border-line bg-ivory text-taupe line-through'}`}>
                          <input type="checkbox" className="sr-only" checked={on} onChange={() => setForm({ ...form, sizes: on ? current.filter(x => x !== s) : order.filter(x => x === s || current.includes(x)) })} />
                          {s}
                        </label>
                      );
                    })}
                  </div>
                  <div className="rounded-xl border border-line bg-ivory p-4">
                    <p className="text-[10px] uppercase tracking-label font-semibold text-taupe">Price per size (₹) <span className="normal-case tracking-normal font-normal">— leave blank to use the offer price{form.price ? ` (₹${form.price})` : ''}</span></p>
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(form.sizes ?? allSizesFor(form.category)).map(s => (
                        <label key={s} className="flex items-center gap-2 rounded-xl border border-line bg-[#FBF9F5] px-3 py-2 text-xs font-semibold text-walnut">
                          <span className="w-10 shrink-0">{s}</span>
                          <input
                            type="number"
                            min="1"
                            inputMode="numeric"
                            aria-label={`Price for size ${s}`}
                            placeholder={form.price || '—'}
                            value={form.sizePrices?.[s] ?? ''}
                            onChange={e => setForm({ ...form, sizePrices: { ...form.sizePrices, [s]: e.target.value } })}
                            className="w-full min-w-0 bg-transparent font-normal outline-none"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] uppercase tracking-label font-semibold text-taupe px-1">Description</label>
                  <textarea rows="3" className="w-full p-4 bg-ivory border border-line rounded-xl outline-none focus:border-espresso resize-none text-sm" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
                </div>
                <div className="md:col-span-2 space-y-1">
                  <label className="text-[10px] uppercase tracking-label font-semibold text-taupe px-1">Assigned Coupon Special</label>
                   <select className="w-full p-4 bg-ivory border border-line rounded-xl outline-none focus:border-espresso text-sm" value={form.applicableCoupon} onChange={e => setForm({...form, applicableCoupon: e.target.value})}>
                    <option value="">No Special Discount</option>
                    {coupons.map(c => <option key={c.id} value={c.code}>{c.code} ({c.discount}{c.type === 'percentage' ? '%' : ' OFF'})</option>)}
                  </select>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3 p-5 bg-ivory rounded-[22px] border border-line">
                 <div className="flex items-center gap-4">
                    <input type="checkbox" id="best" checked={form.isBestseller} onChange={e => setForm({...form, isBestseller: e.target.checked})} className="w-5 h-5 accent-mocha rounded-lg" />
                    <label htmlFor="best" className="text-xs font-semibold text-espresso">Assign Bestseller Badge ⭐</label>
                 </div>
                 <div className="flex items-center gap-4">
                    <input type="checkbox" id="nooff" checked={form.noOffers} onChange={e => setForm({...form, noOffers: e.target.checked})} className="w-5 h-5 accent-mocha rounded-lg" />
                    <label htmlFor="nooff" className="text-xs font-semibold text-walnut">Disable all discounts for this product</label>
                 </div>
              </div>

              {saveError && <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{saveError}</p>}
              <button type="submit" disabled={saving} className="w-full mt-6 bg-espresso text-white py-5 rounded-[22px] font-semibold uppercase tracking-[0.22em] hover:bg-mocha transition-all shadow-xl hover:-translate-y-1 disabled:opacity-60 disabled:hover:translate-y-0">
                {saving ? 'Uploading photos…' : editingId ? 'Confirm Updates' : 'Add to Collection'}
              </button>
            </form>
          </div>
        )}

        {/* Views */}
        {view === 'marketing' ? <AdminUsers /> : 
         view === 'coupons' ? (
           <div className="bg-[#FBF9F5] rounded-[22px] p-6 md:p-8 shadow-card border border-line animate-fade-in">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 pb-4 border-b border-line gap-4">
                 <div>
                    <h2 className="text-2xl md:text-3xl font-serif">Coupons</h2>
                    <p className="text-[10px] text-taupe font-semibold uppercase tracking-[0.22em] mt-1">Discount codes for checkout</p>
                 </div>
                 <button onClick={() => setShowCouponForm(true)} className="w-full sm:w-auto bg-espresso text-white px-6 py-3 rounded-xl text-[10px] font-semibold uppercase tracking-[0.22em] shadow-lg shadow-espresso/20">+ New Voucher</button>
              </div>
              {showCouponForm && (
                <form onSubmit={handleCreateCoupon} className="mb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-6 bg-ivory rounded-[22px] animate-fade-down items-end border border-line">
                   <div className="space-y-1">
                      <label className="text-[9px] font-semibold uppercase text-taupe ml-1">Code</label>
                      <input placeholder="CABALLERO60" className="w-full p-4 rounded-xl border border-line bg-[#FBF9F5] shadow-card text-sm" value={couponForm.code} onChange={e => setCouponForm({...couponForm, code: e.target.value.toUpperCase()})} required />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[9px] font-semibold uppercase text-taupe ml-1">Discount Value</label>
                      <input type="number" placeholder="Value" className="w-full p-4 rounded-xl border border-line bg-[#FBF9F5] shadow-card text-sm" value={couponForm.discount} onChange={e => setCouponForm({...couponForm, discount: e.target.value})} required />
                   </div>
                   <div className="space-y-1">
                      <label className="text-[9px] font-semibold uppercase text-taupe ml-1">Type</label>
                      <select className="w-full p-4 rounded-xl border border-line bg-[#FBF9F5] shadow-card text-sm" value={couponForm.type} onChange={e => setCouponForm({...couponForm, type: e.target.value})}>
                         <option value="percentage">% Percentage</option>
                         <option value="flat">₹ Flat Price</option>
                      </select>
                   </div>
                   <button type="submit" className="bg-espresso text-white p-4 rounded-xl font-semibold uppercase text-[10px] tracking-[0.22em] shadow-xl">Create</button>
                </form>
              )}
              
              <div className="overflow-x-auto">
                 <table className="w-full text-left">
                    <thead className="text-[10px] uppercase font-semibold text-taupe">
                       <tr><th className="p-4">Voucher</th><th className="p-4">Benefit</th><th className="p-4">Type</th><th className="p-4 text-right">Delete</th></tr>
                    </thead>
                    <tbody>
                       {coupons.map(c => (
                         <tr key={c.id} className="border-b border-line hover:bg-sand/50/30 transition-colors group">
                           <td className="p-4 font-semibold text-espresso">{c.code}</td>
                           <td className="p-4 text-walnut font-medium">{c.discount}</td>
                           <td className="p-4 text-[9px] font-semibold text-taupe uppercase tracking-tighter">{c.type}</td>
                           <td className="p-4 text-right">
                              <button onClick={() => handleDeleteOrder(c.id)} className="p-2 text-taupe hover:text-mocha hover:bg-mocha/10 rounded-lg transition-all"><Trash2 size={16} /></button>
                           </td>
                         </tr>
                       ))}
                    </tbody>
                 </table>
                 {coupons.length === 0 && <p className="text-center py-12 text-taupe italic text-sm">No vouchers active.</p>}
              </div>
           </div>
         ) : 
         view === 'orders' ? (
           <div className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 px-2 mb-8">
                 <div>
                    <p className="text-[10px] uppercase tracking-[0.4em] font-semibold text-taupe mb-2">Sales</p>
                    <h2 className="text-3xl font-serif">Orders</h2>
                 </div>
                 <div className="bg-[#FBF9F5] px-6 py-4 rounded-[22px] border border-line shadow-card flex items-center gap-6">
                    <div className="text-center">
                       <p className="text-[9px] font-semibold text-taupe uppercase">Volume</p>
                       <p className="text-xl font-serif font-semibold">{orders.length}</p>
                    </div>
                    <div className="w-px h-8 bg-sand/60" />
                    <div className="text-center">
                       <p className="text-[9px] font-semibold text-taupe uppercase">Income</p>
                       <p className="text-xl font-serif font-semibold text-espresso">₹{orders.reduce((s,o)=>s+o.total,0).toLocaleString()}</p>
                    </div>
                 </div>
              </div>
              
              {orders.length === 0 ? <p className="text-center py-20 text-taupe italic">No sales recorded yet.</p> : 
               orders.map(order => (
                 <div key={order.id} className="bg-[#FBF9F5] rounded-[22px] p-6 md:p-8 shadow-card border border-line hover:shadow-card transition-all group">
                    <div className="flex justify-between gap-4 flex-wrap pb-6 border-b border-line mb-6">
                       <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-espresso text-white rounded-[22px] flex items-center justify-center font-semibold text-lg shadow-lg">{order.userName?.charAt(0)}</div>
                          <div>
                             <p className="font-semibold text-espresso uppercase tracking-tight">{order.userName}</p>
                             <p className="text-[10px] text-taupe font-semibold uppercase tracking-[0.22em] mt-0.5">{new Date(order.createdAt).toLocaleString()} • {order.id}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-4 md:gap-8">
                          <div className="text-right">
                             <p className="text-2xl font-serif font-semibold text-espresso">₹{order.total.toLocaleString()}</p>
                             <span className={`text-[9px] font-semibold uppercase tracking-[0.22em] px-3 py-1 rounded-full ${order.status === 'Pending' ? 'bg-champagne/25 text-[#6B4F1D]' : order.status === 'Cancelled' ? 'bg-mocha/10 text-mocha' : order.status === 'Shipped' ? 'bg-sand text-espresso' : 'bg-espresso text-ivory'}`}>{order.status}</span>
                             {order.testPayment && <span className="text-[9px] font-semibold uppercase tracking-[0.22em] px-3 py-1 ml-2 rounded-full bg-sand text-walnut" title="Test payment – no real money was received">Test</span>}
                          </div>
                          <button onClick={() => handleDeleteOrder(order.id)} className="p-3 text-line hover:text-mocha hover:bg-mocha/10 rounded-xl transition-all group-hover:text-taupe"><Trash2 size={20} /></button>
                       </div>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                       <div className="space-y-4">
                          <p className="text-[10px] font-semibold text-taupe uppercase tracking-[0.22em] pl-1">Items</p>
                          <div className="space-y-3">
                             {order.items.map((it, i) => (
                                <div key={i} className="flex justify-between items-center p-3 bg-ivory/50 rounded-xl border border-line/50">
                                   <div className="flex items-center gap-3">
                                      <img src={it.image} className="w-10 h-10 rounded-lg object-cover" alt="" />
                                      <span className="text-sm font-semibold text-walnut">{it.name} <span className="text-taupe ml-1">x{it.quantity}</span></span>
                                   </div>
                                   <span className="text-sm font-semibold text-espresso">₹{(it.price * it.quantity).toLocaleString()}</span>
                                </div>
                             ))}
                          </div>
                       </div>
                       
                       <div className="space-y-4">
                          <p className="text-[10px] font-semibold text-taupe uppercase tracking-[0.22em] pl-1">Payment</p>
                          <div className="bg-ivory p-6 rounded-[22px] text-xs space-y-3 border border-line shadow-inner">
                             <div className="flex justify-between items-center">
                                <span className="text-taupe font-semibold uppercase tracking-tighter">Payment method</span>
                                <span className="font-semibold text-espresso">{order.paymentMethod === 'COD' ? 'Cash on Delivery' : order.paymentMethod}</span>
                             </div>
                             {order.couponCode && (
                                <div className="flex justify-between items-center text-espresso">
                                   <span className="font-semibold uppercase tracking-tighter">Voucher Benefit ({order.couponCode})</span>
                                   <span className="font-semibold">-₹{order.discount.toLocaleString()}</span>
                                </div>
                             )}
                             <hr className="border-line" />
                             <div className="flex justify-between items-center pt-2">
                                <span className="text-espresso font-semibold uppercase tracking-[0.22em] text-[10px]">Total</span>
                                <span className="text-2xl font-serif font-semibold text-mocha">₹{order.total.toLocaleString()}</span>
                             </div>
                             {order.status === 'Cancelled' ? (
                                <div className="mt-4 rounded-xl bg-mocha/5 border border-mocha/20 p-4 space-y-1 text-[11px] text-mocha">
                                   <p className="font-semibold uppercase tracking-[0.22em] text-[10px]">Cancelled by {order.cancelledBy || 'admin'}{order.cancelledAt ? ` · ${new Date(order.cancelledAt).toLocaleString()}` : ''}</p>
                                   {order.cancelReason && <p>Reason: {order.cancelReason}</p>}
                                   {order.refund && <p>Refund: <span className="font-semibold">{order.refund.status}</span>{order.refund.id ? ` (${order.refund.id})` : ''}{order.refund.note ? ` – ${order.refund.note}` : ''}</p>}
                                </div>
                             ) : (
                                <label className="block mt-4">
                                   <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-taupe pl-1">Update status</span>
                                   <select
                                     value={order.status}
                                     onChange={(e) => {
                                       const next = e.target.value;
                                       if (next === 'Cancelled' && !window.confirm(`Cancel order ${order.id}?${order.paymentMethod === 'Razorpay' && order.status !== 'Pending' ? ' The online payment will be refunded.' : ''}`)) return;
                                       handleUpdateStatus(order.id, next);
                                     }}
                                     className="mt-1 w-full p-3 rounded-xl border-2 border-line bg-[#FBF9F5] text-xs font-semibold uppercase tracking-[0.22em] text-espresso cursor-pointer focus:border-espresso outline-none"
                                   >
                                      {['Pending', 'Paid', 'Shipped', 'Delivered', 'Cancelled'].map((st) => <option key={st} value={st}>{st === 'Paid' && order.paymentMethod === 'COD' ? 'Paid (cash collected)' : st}</option>)}
                                   </select>
                                </label>
                             )}
                          </div>
                       </div>
                    </div>
                 </div>
               ))}
           </div>
         ) : 
         view === 'reviews' ? (
           <div className="bg-[#FBF9F5] rounded-[22px] p-6 md:p-8 shadow-card border border-line animate-fade-in">
              <div className="mb-8 pb-4 border-b border-line flex justify-between items-end">
                 <div>
                    <h2 className="text-2xl md:text-3xl font-serif">Customer Feedback</h2>
                    <p className="text-[10px] text-taupe font-semibold uppercase tracking-[0.22em] mt-1">Real-time engagement portal</p>
                 </div>
                 <div className="bg-ivory px-4 py-2 rounded-xl border border-line text-[10px] font-semibold text-walnut uppercase">
                    Total: {allReviews.length}
                 </div>
              </div>
              {allReviews.length === 0 ? <p className="text-center py-20 text-taupe italic">No feedback stories yet.</p> : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                   {allReviews.map((r, i) => (
                      <div key={i} className="flex flex-col sm:flex-row gap-6 p-6 rounded-[22px] bg-ivory/50 border border-transparent hover:border-line hover:bg-[#FBF9F5] transition-all group shadow-card hover:shadow-xl hover:-translate-y-1">
                         <div className="w-full sm:w-24 h-32 sm:h-32 rounded-xl overflow-hidden shrink-0 shadow-card">
                            <img src={r.productImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="" />
                         </div>
                         <div className="flex-1 flex flex-col justify-between">
                            <div>
                               <div className="flex justify-between items-start mb-2">
                                  <div>
                                     <p className="font-semibold text-espresso group-hover:text-mocha transition-colors">{r.userName}</p>
                                     <p className="text-[9px] text-taupe uppercase tracking-label font-semibold mt-0.5">{r.productName}</p>
                                  </div>
                                  <button onClick={() => handleDeleteReview(r.productId, r.id)} className="p-2 text-taupe hover:text-mocha hover:bg-mocha/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>
                               </div>
                               <div className="flex gap-1 mb-3">
                                  {[...Array(5)].map((_, starIdx) => <Star key={starIdx} size={10} className={starIdx < r.rating ? 'fill-champagne text-champagne' : 'text-taupe'} />)}
                               </div>
                               <p className="text-sm text-walnut italic leading-relaxed">"{r.comment}"</p>
                            </div>
                            <p className="text-[8px] text-taupe mt-4 font-semibold uppercase tracking-tight">{new Date(r.date).toLocaleString()}</p>
                         </div>
                      </div>
                   ))}
                </div>
              )}
           </div>
         ) :
         (
           <>
              {/* Analytics Summary */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8 md:mb-12">
                 {[
                   { label: 'Inventory Total', val: products.length, icon: Package, color: 'text-mocha' },
                   { label: 'Unchecked Feedback', val: allReviews.length, icon: MessageSquare, color: 'text-espresso' },
                   { label: 'Pending Sales', val: orders.filter(o=>o.status==='Pending').length, icon: Clock, color: 'text-champagne' },
                   { label: 'Total Earnings', val: `₹${orders.reduce((s,o)=>s+o.total,0).toLocaleString()}`, icon: TrendingUp, color: 'text-espresso' }
                 ].map((stat, i) => (
                   <div key={i} className="bg-[#FBF9F5] p-5 md:p-6 rounded-[22px] shadow-card border border-line hover:shadow-lg transition-all group">
                      <div className="flex justify-between items-center mb-3">
                         <stat.icon size={20} className="text-taupe group-hover:text-mocha transition-colors" />
                         <span className="text-[8px] font-semibold uppercase tracking-[0.22em] text-taupe">Live</span>
                      </div>
                      <p className="text-[9px] md:text-[10px] uppercase tracking-[0.22em] text-taupe mb-1 font-semibold">{stat.label}</p>
                      <p className={`text-xl md:text-3xl font-serif font-semibold ${stat.color}`}>{stat.val}</p>
                   </div>
                 ))}
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 px-2 gap-4">
                 <div>
                    <p className="eyebrow mb-2">Inventory</p>
                    <h2 className="display-md text-espresso">The Collection</h2>
                 </div>
                 <button onClick={openAdd} className="w-full sm:w-auto bg-espresso text-white px-8 py-5 rounded-[22px] flex items-center gap-3 hover:bg-mocha transition-all font-semibold tracking-label uppercase text-[10px] shadow-luxury shadow-espresso/20 justify-center group">
                    <Plus size={18} className="group-hover:rotate-90 transition-transform" /> Add New Product
                 </button>
              </div>

              {/* Responsive Cards for Mobile, Table for Desktop */}
              <div className="bg-[#FBF9F5] rounded-[22px] shadow-xl border border-line overflow-hidden">
                 {/* Desktop View (Table) */}
                 <table className="w-full text-left hidden md:table">
                    <thead className="bg-ivory border-b border-line text-[10px] uppercase font-semibold text-taupe tracking-[0.22em]">
                       <tr><th className="p-6">Product</th><th className="p-6">Status</th><th className="p-6">Coupon</th><th className="p-6">Price</th><th className="p-6 text-right">Actions</th></tr>
                    </thead>
                    <tbody>
                       {products.map(p => (
                         <tr key={p._id || p.id} className="border-b border-line hover:bg-ivory/60 transition-colors group">
                            <td className="p-6 flex items-center gap-5">
                               <div className="relative">
                                  <img src={p.image} className="w-16 h-16 rounded-xl object-cover shadow-card group-hover:scale-110 transition-transform duration-500" alt="" />
                                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                               </div>
                               <div>
                                  <p className="font-semibold text-espresso uppercase tracking-tight">{p.name}</p>
                                  <p className="text-[9px] text-taupe uppercase font-black tracking-[0.22em] mt-0.5">{p.category}</p>
                               </div>
                            </td>
                            <td className="p-6">
                               {p.badge === 'Bestseller' ? <span className="text-[#6B4F1D] bg-champagne/20 px-3 py-1.5 rounded-full text-[9px] font-semibold uppercase tracking-tight border border-champagne/40">Bestseller ⭐</span> : 
                                p.noOffers ? <span className="text-mocha text-[10px] font-semibold uppercase tracking-tighter italic">Signature Piece</span> : 
                                <span className="text-taupe text-[9px] uppercase font-semibold tracking-[0.3em]">Classical</span>}
                            </td>
                            <td className="p-6">
                               {p.applicableCoupon ? <span className="text-mocha bg-champagne/10 px-3 py-1.5 rounded-xl text-[10px] font-semibold border border-champagne/40 shadow-card">{p.applicableCoupon}</span> : <span className="text-taupe text-[10px] italic font-medium">Standard Pricing</span>}
                            </td>
                            <td className="p-6 font-serif text-lg font-semibold text-espresso italic">₹{p.price.toLocaleString()}</td>
                            <td className="p-6 text-right flex items-center justify-end gap-2">
                               <button onClick={() => openEdit(p)} className="p-4 text-taupe hover:text-mocha hover:bg-sand/50 rounded-xl transition-all"><Pencil size={20} /></button>
                               <button onClick={() => deleteProduct(p._id || p.id)} className="p-4 text-taupe hover:text-mocha hover:bg-mocha/10 rounded-xl transition-all"><Trash2 size={20} /></button>
                            </td>
                         </tr>
                       ))}
                    </tbody>
                 </table>

                 {/* Mobile View (Cards) */}
                 <div className="md:hidden grid grid-cols-1 gap-4 p-4">
                    {products.map(p => (
                      <div key={p._id || p.id} className="bg-ivory/60 p-4 rounded-[22px] border border-line space-y-4">
                         <div className="flex items-center gap-4">
                            <img src={p.image} className="w-20 h-24 rounded-xl object-cover shadow-lg" alt="" />
                            <div className="flex-1">
                               <p className="text-[10px] text-mocha font-semibold uppercase tracking-[0.22em]">{p.category}</p>
                               <h3 className="text-base font-serif font-semibold text-espresso">{p.name}</h3>
                               <p className="text-xl font-serif font-semibold text-espresso mt-2">₹{p.price.toLocaleString()}</p>
                               <div className="mt-2 flex gap-2 flex-wrap">
                                  {p.badge && <span className="text-[8px] bg-champagne/20 text-[#6B4F1D] px-2 py-1 rounded-lg border border-champagne/40 font-semibold uppercase">{p.badge}</span>}
                                  {p.applicableCoupon && <span className="text-[8px] bg-espresso text-white px-2 py-1 rounded-lg font-semibold uppercase">{p.applicableCoupon}</span>}
                               </div>
                            </div>
                         </div>
                         <div className="flex gap-2 pt-2 border-t border-line/50">
                            <button onClick={() => openEdit(p)} className="flex-1 bg-[#FBF9F5] border border-line text-walnut py-3 rounded-xl text-[10px] font-semibold uppercase tracking-[0.22em] flex items-center justify-center gap-2">
                               <Pencil size={14} /> Edit
                            </button>
                            <button onClick={() => deleteProduct(p._id || p.id)} className="flex-1 bg-mocha/10 text-mocha py-3 rounded-xl text-[10px] font-semibold uppercase tracking-[0.22em] flex items-center justify-center gap-2">
                               <Trash2 size={14} /> Delete
                            </button>
                         </div>
                      </div>
                    ))}
                 </div>
              </div>
           </>
         )
        }
      </div>
    </main>
  );
};

export default Admin;