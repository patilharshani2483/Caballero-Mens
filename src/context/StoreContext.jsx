import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { API_URL, apiFetch, TOKEN_KEYS, ADMIN_EXPIRED_EVENT } from '../lib/api';
import { shippingFor, priceFor } from '../lib/catalog';

const StoreContext = createContext(null);

const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

// Cart lines are unique per product + size + colour.
const lineKey = (id, size, color) => [id, size || '', color || ''].join('::');

export const StoreProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [loadFailures, setLoadFailures] = useState(0); // drives the automatic retry
  // Signed-in state only counts with a server-issued token. Sessions saved by
  // older versions of the site (no token) are cleared, so they sign in again.
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    localStorage.removeItem('caballero_admin_auth');
    return !!localStorage.getItem(TOKEN_KEYS.admin);
  });
  const [user, setUser] = useState(() => {
    if (localStorage.getItem(TOKEN_KEYS.user)) return read('caballero_user', null);
    localStorage.removeItem('caballero_user');
    return null;
  });
  const [cart, setCart] = useState(() =>
    read('caballero_cart', []).map((item) => ({ ...item, lineId: item.lineId || lineKey(item.id, item.size, item.color) }))
  );
  const [wishlist, setWishlist] = useState(() => read('caballero_wishlist', []));
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const toastTimer = useRef(null);
  const lastFetch = useRef(0);

  // ─── FEEDBACK ────────────────────────────────────────────────────────────
  const notify = useCallback((message, tone = 'default') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone, key: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // ─── PRODUCTS ────────────────────────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    try {
      const data = await apiFetch('/products');
      if (data.success) {
        setProducts(data.data);
        setProductsError('');
        setLoadFailures(0);
      } else {
        setProductsError('We could not load the collection.');
        setLoadFailures((n) => n + 1);
      }
    } catch {
      setProductsError('The store is temporarily unavailable. Please try again shortly.');
      setLoadFailures((n) => n + 1);
    }
    lastFetch.current = Date.now();
    setLoading(false);
  }, []);

  const fetchAvailableCoupons = useCallback(async () => {
    try {
      const data = await apiFetch('/coupons');
      if (data.success) setAvailableCoupons(data.data);
    } catch { /* coupons are optional */ }
  }, []);

  useEffect(() => {
    // Initial catalogue load; state is only set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProducts();
    fetchAvailableCoupons();
  }, [fetchProducts, fetchAvailableCoupons]);

  // If the catalogue failed to load (backend still starting, network blip),
  // keep retrying quietly — 3s, 6s, 9s… up to every 15s — and right away when
  // the connection comes back, so the shop recovers without a manual refresh.
  useEffect(() => {
    if (!loadFailures) return undefined;
    const timer = setTimeout(fetchProducts, Math.min(15000, 3000 * loadFailures));
    const onOnline = () => fetchProducts();
    window.addEventListener('online', onOnline);
    return () => { clearTimeout(timer); window.removeEventListener('online', onOnline); };
  }, [loadFailures, fetchProducts]);

  // Refresh when the shopper returns to the tab (replaces 5-second polling).
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetch.current > 30000) {
        fetchProducts();
        fetchAvailableCoupons();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [fetchProducts, fetchAvailableCoupons]);

  useEffect(() => { localStorage.setItem('caballero_cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('caballero_wishlist', JSON.stringify(wishlist)); }, [wishlist]);

  // ─── ADMIN AUTH (checked by the server) ──────────────────────────────────
  const adminLogin = async (email, password) => {
    try {
      const data = await apiFetch('/admin/login', { method: 'POST', body: { email: String(email).trim(), password } });
      if (data.success && data.token) {
        localStorage.setItem(TOKEN_KEYS.admin, data.token);
        setIsAdminLoggedIn(true);
        return { success: true };
      }
      return { success: false, status: data.status, message: data.message || 'Invalid email or password.' };
    } catch {
      return { success: false, message: 'We could not reach the server. Please try again.' };
    }
  };

  const adminLogout = useCallback(() => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem(TOKEN_KEYS.admin);
  }, []);

  useEffect(() => {
    window.addEventListener(ADMIN_EXPIRED_EVENT, adminLogout);
    return () => window.removeEventListener(ADMIN_EXPIRED_EVENT, adminLogout);
  }, [adminLogout]);

  // ─── CUSTOMER AUTH ───────────────────────────────────────────────────────
  const persistUser = (u, token) => {
    setUser(u);
    if (u) localStorage.setItem('caballero_user', JSON.stringify(u));
    else localStorage.removeItem('caballero_user');
    if (token) localStorage.setItem(TOKEN_KEYS.user, token);
    else if (!u) localStorage.removeItem(TOKEN_KEYS.user);
  };

  const login = async (email, password) => {
    try {
      const data = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
      if (data.success && data.role === 'admin' && data.token) {
        localStorage.setItem(TOKEN_KEYS.admin, data.token);
        setIsAdminLoggedIn(true);
        return { success: true, admin: true };
      }
      if (data.success) { persistUser(data.user, data.token); return { success: true }; }
      return { success: false, message: data.message || 'Invalid email or password.' };
    } catch {
      return { success: false, message: 'We could not reach the server. Please try again.' };
    }
  };

  const signup = async (userData) => {
    try {
      const data = await apiFetch('/auth/signup', { method: 'POST', body: userData });
      if (data.success) { persistUser(data.user, data.token); return { success: true }; }
      return { success: false, message: data.message || 'Could not create your account.' };
    } catch {
      return { success: false, message: 'We could not reach the server. Please try again.' };
    }
  };

  const logout = () => {
    persistUser(null);
    setCart([]);
    setAddresses([]);
    localStorage.removeItem('caballero_cart');
  };

  const updateProfile = async (updates) => {
    if (!user) return { success: false, message: 'Please sign in.' };
    try {
      const data = await apiFetch(`/users/${user.id}`, { method: 'PUT', body: updates });
      if (data.success) { persistUser({ ...user, ...data.user }); return { success: true }; }
      return { success: false, message: data.message };
    } catch {
      return { success: false, message: 'Server error' };
    }
  };

  // ─── ADDRESSES ───────────────────────────────────────────────────────────
  const fetchAddresses = useCallback(async () => {
    if (!user) return [];
    try {
      const data = await apiFetch(`/users/${user.id}/addresses`);
      if (data.success) { setAddresses(data.data); return data.data; }
    } catch { /* ignore */ }
    return [];
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    apiFetch(`/users/${user.id}/addresses`)
      .then((data) => { if (live && data.success) setAddresses(data.data); })
      .catch(() => {});
    return () => { live = false; };
  }, [user]);

  const saveAddress = async (address, addressId) => {
    if (!user) return { success: false, message: 'Please sign in.' };
    try {
      const data = await apiFetch(`/users/${user.id}/addresses${addressId ? `/${addressId}` : ''}`, {
        method: addressId ? 'PUT' : 'POST',
        body: address,
      });
      if (data.success) { setAddresses(data.addresses); return { success: true, address: data.data }; }
      return { success: false, message: data.message };
    } catch {
      return { success: false, message: 'Server error' };
    }
  };

  const deleteAddress = async (addressId) => {
    if (!user) return { success: false };
    try {
      const data = await apiFetch(`/users/${user.id}/addresses/${addressId}`, { method: 'DELETE' });
      if (data.success) { setAddresses(data.addresses); return { success: true }; }
    } catch { /* ignore */ }
    return { success: false };
  };

  // ─── PRODUCT CRUD (used by Admin) ────────────────────────────────────────
  const addProduct = async (formData) => {
    try {
      const data = await apiFetch('/products', { method: 'POST', body: formData });
      if (data.success) { setProducts((prev) => [data.data, ...prev]); return { success: true, data: data.data }; }
      return { success: false, message: data.message };
    } catch (err) {
      console.error(err);
      return { success: false, message: 'Could not reach the server.' };
    }
  };

  const updateProduct = async (id, updates) => {
    try {
      const data = await apiFetch(`/products/${id}`, { method: 'PUT', body: updates });
      if (data.success) {
        setProducts((prev) => prev.map((p) => (p._id === id || p.id === id ? data.data : p)));
        return { success: true };
      }
      return { success: false, message: data.message };
    } catch {
      return { success: false, message: 'Could not reach the server.' };
    }
  };

  const deleteProduct = async (id) => {
    try {
      const data = await apiFetch(`/products/${id}`, { method: 'DELETE' });
      if (data.success) {
        setProducts((prev) => prev.filter((p) => p._id !== id && p.id !== id));
        return { success: true };
      }
      return { success: false };
    } catch {
      return { success: false };
    }
  };

  // The API returns the new review, so merge it into the product locally.
  const submitReview = async (productId, reviewData) => {
    try {
      const data = await apiFetch(`/products/${productId}/review`, { method: 'POST', body: reviewData });
      if (data.success) {
        let updated = null;
        setProducts((prev) => prev.map((p) => {
          if (p.id !== productId && p._id !== productId) return p;
          const reviewList = [data.data, ...(p.reviewList || [])];
          const rating = Number((reviewList.reduce((s, r) => s + Number(r.rating || 0), 0) / reviewList.length).toFixed(1));
          updated = { ...p, reviewList, reviews: reviewList.length, rating };
          return updated;
        }));
        return { success: true, product: updated, review: data.data };
      }
      return { success: false, message: data.message };
    } catch {
      return { success: false, message: 'Review submission failed' };
    }
  };

  const deleteReview = async (productId, reviewId) => {
    try {
      const data = await apiFetch(`/products/${productId}/review/${reviewId}`, { method: 'DELETE' });
      if (data.success) { await fetchProducts(); return { success: true }; }
      return { success: false };
    } catch {
      return { success: false };
    }
  };

  const fetchUserOrders = async (userId) => {
    try {
      const data = await apiFetch(`/users/${userId}/orders`);
      return data.success ? data.data : [];
    } catch {
      return [];
    }
  };

  const cancelOrder = async (orderId, reason) => {
    if (!user) return { success: false, message: 'Please sign in again.' };
    try {
      const data = await apiFetch(`/users/${user.id}/orders/${orderId}/cancel`, { method: 'POST', body: { reason } });
      return data.success ? { success: true, order: data.data } : { success: false, message: data.message || 'We could not cancel this order.' };
    } catch {
      return { success: false, message: 'We could not reach the store. Please try again.' };
    }
  };

  // ─── WISHLIST ────────────────────────────────────────────────────────────
  const toggleWishlist = (id) => {
    const adding = !wishlist.includes(id);
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    notify(adding ? 'Saved to your wishlist' : 'Removed from your wishlist');
  };

  // ─── CART ────────────────────────────────────────────────────────────────
  const addToCart = (product, quantity = 1, { size, color, openDrawer = true } = {}) => {
    const id = product.id ?? product._id;
    const lineId = lineKey(id, size, color);
    setCart((prev) => {
      const existing = prev.find((item) => item.lineId === lineId);
      if (existing) return prev.map((item) => (item.lineId === lineId ? { ...item, quantity: Math.min(20, item.quantity + quantity) } : item));
      const { reviewList: _r, ...rest } = product;
      return [...prev, { ...rest, id, price: priceFor(product, size), size: size || null, color: color || null, lineId, quantity }];
    });
    if (openDrawer) setCartOpen(true);
    else notify(`${product.name} added to your bag`);
  };

  const removeFromCart = (lineId) => setCart((prev) => prev.filter((item) => item.lineId !== lineId && item.id !== lineId));

  const updateCartQuantity = (lineId, quantity) => {
    if (quantity <= 0) { removeFromCart(lineId); return; }
    setCart((prev) => prev.map((item) => (item.lineId === lineId ? { ...item, quantity: Math.min(20, quantity) } : item)));
  };

  const clearCart = () => {
    setCart([]);
    localStorage.removeItem('caballero_cart');
  };

  // ─── COUPONS ─────────────────────────────────────────────────────────────
  const applyCoupon = async (code) => {
    try {
      const data = await apiFetch('/coupons/validate', { method: 'POST', body: { code } });
      if (data.success) { setAppliedCoupon(data.data); return { success: true, message: 'Coupon applied.' }; }
      return { success: false, message: data.message || 'Invalid coupon.' };
    } catch {
      return { success: false, message: 'Server error' };
    }
  };
  const removeCoupon = () => setAppliedCoupon(null);

  // Bag lines always show the current size price from the catalogue (the server re-prices at checkout too).
  const pricedCart = useMemo(() => cart.map((item) => {
    const p = products.find((x) => (x.id ?? x._id) === item.id);
    const price = p ? priceFor(p, item.size) : item.price;
    return price === item.price ? item : { ...item, price };
  }), [cart, products]);
  const cartTotal = pricedCart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartCount = pricedCart.reduce((sum, item) => sum + item.quantity, 0);
  const discountAmount = appliedCoupon
    ? Math.min(cartTotal, appliedCoupon.type === 'percentage' ? Math.round(cartTotal * (appliedCoupon.discount / 100)) : Number(appliedCoupon.discount))
    : 0;
  const shippingAmount = shippingFor(cartTotal);
  const grandTotal = Math.max(0, cartTotal - discountAmount + shippingAmount);

  // ─── ORDERS ──────────────────────────────────────────────────────────────
  // Totals are recalculated by the server from catalogue prices.
  const placeOrder = async ({ paymentDetails, shippingAddress, paymentMethod = 'Razorpay' }) => {
    try {
      const data = await apiFetch('/orders', {
        method: 'POST',
        body: {
          userId: user?.id || 'guest',
          userName: shippingAddress?.fullName || user?.name,
          items: pricedCart.map(({ lineId: _l, ...item }) => item),
          couponCode: appliedCoupon?.code,
          paymentMethod,
          paymentDetails,
          shippingAddress,
        },
      });
      if (data.success) return { success: true, order: data.data };
      return { success: false, message: data.message || 'We could not place your order.' };
    } catch {
      return { success: false, message: 'Server error' };
    }
  };

  const finishOrder = () => {
    clearCart();
    removeCoupon();
  };

  const categories = useMemo(() => {
    const base = ['Shirt', 'Tshirt', 'Formal Pants', 'Blazers', 'Kurta', 'Track Pants', 'Pajama'];
    const extra = [...new Set(products.map((p) => p.category).filter(Boolean))].filter((c) => !base.includes(c));
    return [...base, ...extra];
  }, [products]);

  return (
    <StoreContext.Provider
      value={{
        API_URL,
        products, categories, loading, productsError, fetchProducts,
        addProduct, updateProduct, deleteProduct,
        isAdminLoggedIn, adminLogin, adminLogout,
        user, login, signup, logout, updateProfile,
        addresses, fetchAddresses, saveAddress, deleteAddress,
        cart: pricedCart, addToCart, removeFromCart, updateCartQuantity, clearCart,
        cartTotal, cartCount, shippingAmount, grandTotal,
        cartOpen, setCartOpen,
        wishlist, toggleWishlist,
        appliedCoupon, applyCoupon, removeCoupon, discountAmount,
        availableCoupons, fetchAvailableCoupons,
        placeOrder, finishOrder, submitReview,
        quickViewProduct, setQuickViewProduct,
        deleteReview, fetchUserOrders, cancelOrder,
        toast, notify,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within a StoreProvider');
  return ctx;
};

export default StoreContext;
