require('dotenv').config(); // Must be at the very top

const express = require('express');
const cors = require('cors');
const path = require('path');
const { existsSync } = require('fs');
const multer = require('multer');
const Razorpay = require('razorpay');
const crypto = require('crypto');

const db = require('./server/db');
const auth = require('./server/auth');
const { saveUpload, UPLOAD_DIR } = require('./server/uploads');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ─────────────────────────────────────────────────────────
app.use(cors());
// Keep the raw body so the Razorpay webhook signature can be verified.
app.use(express.json({ limit: '10mb', verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use('/uploads', express.static(UPLOAD_DIR));

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Async route helper: errors reach the error handler instead of crashing.
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ── Razorpay Initialization (with graceful fallback) ───────────────────
let razorpay = null;
try {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    console.log('✅ Razorpay initialized');
  } else {
    console.warn('⚠️ Razorpay keys missing – payment endpoints will run in MOCK mode');
  }
} catch (err) {
  console.error('❌ Failed to initialize Razorpay:', err.message);
}

// Without Razorpay keys, payments are simulated. On a hosted (public) site
// that would record unpaid orders as paid, so it must be switched on
// deliberately with ALLOW_MOCK_PAYMENTS=true (for a demo).
const mockMode = !process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET;
const paymentsDisabled = mockMode && auth.IS_HOSTED && process.env.ALLOW_MOCK_PAYMENTS !== 'true';
if (paymentsDisabled) console.warn('⛔ Payments are not set up: add Razorpay keys (or ALLOW_MOCK_PAYMENTS=true for a demo)');
else if (mockMode) console.log('🔧 Running in MOCK PAYMENT mode – no real charges will be made');
else console.log('✅ Real Razorpay mode – payments will be processed');
const PAYMENTS_OFF_MESSAGE = 'Online payment is not available yet. Please try again later.';

// ── Server-side pricing (never trust amounts sent by the browser) ──────
const FREE_SHIPPING_THRESHOLD = 1999;
const SHIPPING_FEE = 99;
// Size-based price; a size without its own price sells at the base price.
const priceFor = (product, size) => {
  const v = Number(product?.sizePrices?.[size]);
  return size && v > 0 ? v : Number(product?.price) || 0;
};
const priceCart = async (items = [], couponCode) => {
  const [products, coupons] = await Promise.all([db.list('products'), db.list('coupons')]);
  let subtotal = 0;
  for (const item of items) {
    const product = products.find(p => p.id === item.id);
    const qty = Math.max(1, Math.min(20, parseInt(item.quantity, 10) || 1));
    // Never trust a client-sent price: unknown products are priced at 0 and refused by stockProblem.
    const unit = product ? priceFor(product, item.size) : 0;
    subtotal += unit * qty;
  }
  let discount = 0;
  const coupon = couponCode ? coupons.find(c => c.code === String(couponCode).toUpperCase()) : null;
  if (coupon && !(coupon.expiryDate && new Date(coupon.expiryDate) < new Date())) {
    discount = coupon.type === 'percentage' ? Math.round(subtotal * (coupon.discount / 100)) : Number(coupon.discount);
    discount = Math.min(discount, subtotal);
  }
  const shipping = subtotal > FREE_SHIPPING_THRESHOLD ? 0 : (subtotal > 0 ? SHIPPING_FEE : 0);
  const total = Math.max(0, subtotal - discount + shipping);
  return { subtotal, discount, shipping, total, couponCode: coupon ? coupon.code : null };
};

// Sizes arrive as an array, a JSON string or "S,M,L" (multipart forms).
const parseSizes = (v) => {
  if (v === undefined || v === null || v === '') return undefined;
  let list = v;
  if (typeof v === 'string') { try { list = JSON.parse(v); } catch { list = v.split(','); } }
  return Array.isArray(list) ? [...new Set(list.map((s) => String(s).trim()).filter(Boolean))] : undefined;
};
// { "XL": 999 } as an object or JSON string; blank / invalid prices are dropped.
const parseSizePrices = (v) => {
  if (v === undefined || v === null) return undefined;
  let obj = v;
  if (typeof v === 'string') { if (!v.trim()) return {}; try { obj = JSON.parse(v); } catch { return undefined; } }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
  const out = {};
  for (const [k, val] of Object.entries(obj)) { const n = Math.round(Number(val)); if (String(k).trim() && n > 0) out[String(k).trim()] = n; }
  return out;
};
// Returns a message when an item can't be sold (sold out / size not stocked).
const stockProblem = async (items = []) => {
  const products = await db.list('products');
  for (const item of items) {
    const product = products.find(p => p.id === item.id);
    if (!product) return 'An item in your bag is no longer available.';
    if (product.sizePrices && Object.keys(product.sizePrices).length && !item.size) return `Please choose a size for ${product.name}.`;
    if (product.inStock === false) return `${product.name} is sold out.`;
    if (Array.isArray(product.sizes) && item.size && !product.sizes.map(String).includes(String(item.size)))
      return `Size ${item.size} of ${product.name} is not available.`;
  }
  return null;
};

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', role: u.role });
// Everything about a user except the password (for the admin list).
const safeUser = ({ password, ...rest }) => rest; // eslint-disable-line no-unused-vars
const userSession = (u) => ({ success: true, user: publicUser(u), token: auth.issueToken({ sub: u.id, role: 'user' }) });
const findByEmail = async (email) => (await db.list('users')).find(u => String(u.email).toLowerCase() === String(email || '').trim().toLowerCase()) || null;

// ──────────────────────────────── AUTH ROUTES ────────────────────────────────
app.post('/api/auth/signup', h(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }
  if (await findByEmail(email)) {
    return res.status(400).json({ success: false, message: 'Email already exists.' });
  }
  const newUser = { id: `user-${Date.now()}`, name, email: String(email).trim(), password: auth.hashPassword(password), phone: phone || '', role: 'user', createdAt: new Date().toISOString() };
  await db.insert('users', newUser);
  res.status(201).json(userSession(newUser));
}));

app.post('/api/auth/login', h(async (req, res) => {
  const { email, password } = req.body;
  const user = await findByEmail(email);
  if (!user || !auth.checkPassword(password, user.password)) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
  if (auth.needsRehash(user.password)) user.password = auth.hashPassword(password); // upgrade old plain-text passwords
  user.lastLogin = new Date().toISOString();
  await db.replace('users', user.id, user);
  res.json(userSession(user));
}));

// Admin sign-in is checked here, against ADMIN_USERNAME / ADMIN_PASSWORD.
app.post('/api/admin/login', (req, res) => {
  const account = auth.adminAccount();
  if (!account || !auth.secret()) {
    return res.status(503).json({ success: false, message: 'The admin login is not set up on this server yet (ADMIN_USERNAME, ADMIN_PASSWORD and AUTH_SECRET).' });
  }
  const { username, password } = req.body || {};
  const ok = auth.safeEqual(username || '', account.username) & auth.safeEqual(password || '', account.password);
  if (!ok) return res.status(401).json({ success: false, message: 'Invalid Admin Credentials.' });
  res.json({ success: true, token: auth.issueToken({ sub: 'admin', role: 'admin' }, 7) });
});

app.get('/api/admin/users', auth.requireAdmin, h(async (req, res) => {
  res.json({ success: true, data: (await db.list('users')).map(safeUser) });
}));

app.delete('/api/admin/users/:id', auth.requireAdmin, h(async (req, res) => {
  await db.remove('users', req.params.id);
  res.json({ success: true });
}));

// ──────────────────────────────── ACCOUNT ROUTES ─────────────────────────────
// Every /api/users/:id route needs that customer's own sign-in token.
const findUser = async (req, res) => {
  const user = await db.get('users', req.params.id);
  if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return null; }
  return user;
};

app.get('/api/users/:id', auth.requireSelf, h(async (req, res) => {
  const user = await findUser(req, res); if (!user) return;
  res.json({ success: true, user: publicUser(user) });
}));

app.put('/api/users/:id', auth.requireSelf, h(async (req, res) => {
  const user = await findUser(req, res); if (!user) return;
  const { name, phone } = req.body;
  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ success: false, message: 'Name cannot be empty.' });
    user.name = String(name).trim();
  }
  if (phone !== undefined) {
    if (phone && !/^\d{10}$/.test(String(phone).trim())) return res.status(400).json({ success: false, message: 'Enter a valid 10-digit phone number.' });
    user.phone = String(phone).trim();
  }
  await db.replace('users', user.id, user);
  res.json({ success: true, user: publicUser(user) });
}));

const ADDRESS_FIELDS = ['label', 'fullName', 'phone', 'pincode', 'address', 'city', 'state'];
const cleanAddress = (body) => {
  const a = {};
  ADDRESS_FIELDS.forEach(f => { a[f] = String(body[f] || '').trim(); });
  if (!a.fullName || !/^\d{10}$/.test(a.phone) || !/^\d{6}$/.test(a.pincode) || !a.address || !a.city || !a.state) return null;
  return a;
};

app.get('/api/users/:id/addresses', auth.requireSelf, h(async (req, res) => {
  const user = await findUser(req, res); if (!user) return;
  res.json({ success: true, data: user.addresses || [] });
}));

app.post('/api/users/:id/addresses', auth.requireSelf, h(async (req, res) => {
  const user = await findUser(req, res); if (!user) return;
  const addr = cleanAddress(req.body);
  if (!addr) return res.status(400).json({ success: false, message: 'Please complete all address fields correctly.' });
  user.addresses = user.addresses || [];
  const isDefault = req.body.isDefault === true || user.addresses.length === 0;
  if (isDefault) user.addresses.forEach(a => { a.isDefault = false; });
  const newAddr = { id: `addr-${Date.now()}`, ...addr, isDefault };
  user.addresses.push(newAddr);
  await db.replace('users', user.id, user);
  res.status(201).json({ success: true, data: newAddr, addresses: user.addresses });
}));

app.put('/api/users/:id/addresses/:addrId', auth.requireSelf, h(async (req, res) => {
  const user = await findUser(req, res); if (!user) return;
  const list = user.addresses || [];
  const idx = list.findIndex(a => a.id === req.params.addrId);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Address not found' });
  const addr = cleanAddress({ ...list[idx], ...req.body });
  if (!addr) return res.status(400).json({ success: false, message: 'Please complete all address fields correctly.' });
  if (req.body.isDefault === true) list.forEach(a => { a.isDefault = false; });
  list[idx] = { ...list[idx], ...addr, isDefault: req.body.isDefault === true ? true : list[idx].isDefault };
  user.addresses = list;
  await db.replace('users', user.id, user);
  res.json({ success: true, data: list[idx], addresses: list });
}));

app.delete('/api/users/:id/addresses/:addrId', auth.requireSelf, h(async (req, res) => {
  const user = await findUser(req, res); if (!user) return;
  const list = (user.addresses || []).filter(a => a.id !== req.params.addrId);
  if (list.length && !list.some(a => a.isDefault)) list[0].isDefault = true;
  user.addresses = list;
  await db.replace('users', user.id, user);
  res.json({ success: true, addresses: list });
}));

app.get('/api/users/:id/orders', auth.requireSelf, h(async (req, res) => {
  res.json({ success: true, data: (await db.list('orders')).filter(o => o.userId === req.params.id) });
}));

// ──────────────────────────────── PRODUCT ROUTES ─────────────────────────────
// Files stay in memory and are handed to saveUpload (disk locally, Vercel Blob when hosted).
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

app.get('/api/products', h(async (req, res) => {
  const products = await db.list('products');
  res.json({ success: true, data: products, total: products.length });
}));

app.get('/api/products/:id', h(async (req, res) => {
  const product = await db.get('products', req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: product });
}));

app.post('/api/products', auth.requireAdmin, upload.single('image'), h(async (req, res) => {
  const { name, category, price, originalPrice, description, badge, inStock, noOffers, applicableCoupon } = req.body;
  const sizes = parseSizes(req.body.sizes);
  const sizePrices = parseSizePrices(req.body.sizePrices);
  const imageUrl = (await saveUpload(req.file)) || '';
  const newProduct = {
    id: `prod-${Date.now()}`,
    name, category,
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : null,
    image: imageUrl,
    description: description || '',
    badge: badge || '',
    inStock: inStock !== undefined ? (inStock === 'true' || inStock === true) : true,
    noOffers: noOffers === 'true' || noOffers === true,
    applicableCoupon: applicableCoupon || '',
    ...(sizes ? { sizes } : {}),
    ...(sizePrices && Object.keys(sizePrices).length ? { sizePrices } : {}),
    rating: 4.5,
    reviews: 0,
    reviewList: [],
    createdAt: new Date().toISOString(),
  };
  await db.insert('products', newProduct);
  res.status(201).json({ success: true, data: newProduct });
}));

app.put('/api/products/:id', auth.requireAdmin, upload.single('image'), h(async (req, res) => {
  const existing = await db.get('products', req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Product not found' });
  const updates = { ...req.body };
  delete updates.id;
  if (updates.price) updates.price = Number(updates.price);
  if (updates.originalPrice) updates.originalPrice = Number(updates.originalPrice);
  if (updates.noOffers !== undefined) updates.noOffers = updates.noOffers === 'true' || updates.noOffers === true;
  if (updates.inStock !== undefined) updates.inStock = updates.inStock === 'true' || updates.inStock === true;
  if (updates.sizePrices !== undefined) { const sp = parseSizePrices(updates.sizePrices); if (sp) updates.sizePrices = sp; else delete updates.sizePrices; }
  if (updates.sizes !== undefined) { const s = parseSizes(updates.sizes); if (s) updates.sizes = s; else delete updates.sizes; }
  if (req.file) updates.image = await saveUpload(req.file);
  else if (updates.imageUrl) updates.image = updates.imageUrl;
  const product = { ...existing, ...updates, updatedAt: new Date().toISOString() };
  await db.replace('products', product.id, product);
  res.json({ success: true, data: product });
}));

app.delete('/api/products/:id', auth.requireAdmin, h(async (req, res) => {
  const deleted = await db.remove('products', req.params.id);
  if (!deleted) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: deleted });
}));

// Review endpoints
app.post('/api/products/:id/review', h(async (req, res) => {
  const { userName, rating, comment } = req.body;
  const product = await db.get('products', req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  if (!product.reviewList) product.reviewList = [];
  const stars = Math.max(1, Math.min(5, Math.round(Number(rating)) || 5));
  const newReview = { id: Date.now().toString(), userName: String(userName || 'Anonymous').slice(0, 80), rating: stars, comment: String(comment || '').slice(0, 2000), date: new Date().toISOString() };
  product.reviewList = [newReview, ...product.reviewList];
  product.reviews = product.reviewList.length;
  const totalRating = product.reviewList.reduce((sum, r) => sum + r.rating, 0);
  product.rating = Number((totalRating / product.reviewList.length).toFixed(1));
  await db.replace('products', product.id, product);
  res.status(201).json({ success: true, data: newReview });
}));

app.delete('/api/products/:id/review/:reviewId', auth.requireAdmin, h(async (req, res) => {
  const product = await db.get('products', req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  if (!product.reviewList) return res.status(404).json({ success: false });
  product.reviewList = product.reviewList.filter(r => r.id !== req.params.reviewId);
  product.reviews = product.reviewList.length;
  if (product.reviewList.length > 0) {
    const total = product.reviewList.reduce((s, r) => s + r.rating, 0);
    product.rating = Number((total / product.reviewList.length).toFixed(1));
  } else product.rating = 4.5;
  await db.replace('products', product.id, product);
  res.json({ success: true });
}));

// ──────────────────────────────── COUPON ROUTES ──────────────────────────────
app.get('/api/coupons', h(async (req, res) => {
  res.json({ success: true, data: await db.list('coupons') });
}));

app.post('/api/coupons', auth.requireAdmin, h(async (req, res) => {
  const { code, discount, type, expiryDate } = req.body;
  if (!code || !discount) return res.status(400).json({ success: false, message: 'Code and discount are required.' });
  const newCoupon = { id: Date.now().toString(), code: code.toUpperCase(), discount: Number(discount), type: type || 'percentage', expiryDate: expiryDate || null, createdAt: new Date().toISOString() };
  await db.insert('coupons', newCoupon);
  res.status(201).json({ success: true, data: newCoupon });
}));

app.post('/api/coupons/validate', h(async (req, res) => {
  const coupon = (await db.list('coupons')).find(c => c.code === req.body.code?.toUpperCase());
  if (!coupon) return res.status(404).json({ success: false, message: 'Invalid coupon code.' });
  if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date())
    return res.status(400).json({ success: false, message: 'Coupon expired.' });
  res.json({ success: true, data: coupon });
}));

app.delete('/api/coupons/:id', auth.requireAdmin, h(async (req, res) => {
  const gone = await db.remove('coupons', req.params.id);
  if (!gone) return res.status(404).json({ success: false });
  res.json({ success: true });
}));

// ──────────────────────────────── ORDER ROUTES ───────────────────────────────
app.get('/api/orders', auth.requireAdmin, h(async (req, res) => {
  res.json({ success: true, data: await db.list('orders') });
}));

app.post('/api/orders', h(async (req, res) => {
  const { userId, userName, items, couponCode, paymentMethod, paymentDetails, shippingAddress } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ success: false, message: 'No items' });
  if (paymentsDisabled) return res.status(503).json({ success: false, message: PAYMENTS_OFF_MESSAGE });
  // An order can only be filed under the account that is signed in.
  if (userId && auth.userFromToken(req) !== userId) return res.status(401).json({ success: false, message: 'Please sign in again to place this order.' });
  const problem = await stockProblem(items);
  if (problem) return res.status(400).json({ success: false, message: problem });
  // Razorpay orders are only recorded as Paid after the signature checks out.
  if (paymentMethod === 'Razorpay' && !mockMode) {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = paymentDetails || {};
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (!razorpay_signature || expected !== razorpay_signature)
      return res.status(400).json({ success: false, message: 'Payment could not be verified.' });
  }
  const { subtotal, discount, shipping, total } = await priceCart(items, couponCode);
  // Store each line at the server's size price, not the browser's.
  const products = await db.list('products');
  const pricedItems = items.map((i) => { const p = products.find((x) => x.id === i.id); return p ? { ...i, price: priceFor(p, i.size) } : i; });
  // Simulate card decline for specific card
  if (paymentMethod === 'Card' && paymentDetails?.number === '1111222233334444')
    return res.status(400).json({ success: false, message: 'Card declined by bank.' });
  if (paymentMethod === 'Card' && paymentDetails?.cvv === '000')
    return res.status(400).json({ success: false, message: 'Invalid CVV.' });
  const newOrder = {
    id: 'ORD-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 100),
    userId, userName, items: pricedItems, subtotal, discount, shipping, total, couponCode: couponCode || null,
    paymentMethod: paymentMethod || 'Card',
    paymentDetails: paymentDetails ? { paymentId: paymentDetails.razorpay_payment_id || paymentDetails.paymentId || null, orderId: paymentDetails.razorpay_order_id || paymentDetails.orderId || null } : null,
    shippingAddress: shippingAddress || null,
    ...(mockMode ? { testPayment: true } : {}),
    status: 'Paid', createdAt: new Date().toISOString()
  };
  await db.insert('orders', newOrder);
  res.status(201).json({ success: true, data: newOrder });
}));

app.patch('/api/orders/:id/status', auth.requireAdmin, h(async (req, res) => {
  const order = await db.get('orders', req.params.id);
  if (!order) return res.status(404).json({ success: false });
  order.status = req.body.status;
  await db.replace('orders', order.id, order);
  res.json({ success: true });
}));

app.delete('/api/orders/:id', auth.requireAdmin, h(async (req, res) => {
  const gone = await db.remove('orders', req.params.id);
  if (!gone) return res.status(404).json({ success: false });
  res.json({ success: true });
}));

// ──────────────────────────────── MOCK / REAL PAYMENT ROUTES ─────────────────
// Create order endpoint
app.post('/api/create-order', h(async (req, res) => {
  if (paymentsDisabled) return res.status(503).json({ error: PAYMENTS_OFF_MESSAGE, message: PAYMENTS_OFF_MESSAGE });
  const problem = req.body.items ? await stockProblem(req.body.items) : null;
  if (problem) return res.status(400).json({ error: problem, message: problem });
  if (mockMode) {
    const { currency } = req.body;
    const amount = req.body.items ? (await priceCart(req.body.items, req.body.couponCode)).total : Number(req.body.amount) || 0;
    console.log(`[MOCK] Creating order for ₹${amount}`);
    return res.json({
      id: `mock_order_${Date.now()}`,
      mock: true,
      amount: Math.round(amount * 100),
      currency: currency || 'INR',
      receipt: `receipt_${Date.now()}`
    });
  }

  // Real Razorpay order creation
  try {
    const { currency, receipt } = req.body;
    const amount = req.body.items ? (await priceCart(req.body.items, req.body.couponCode)).total : Number(req.body.amount) || 0;
    if (amount <= 0) return res.status(400).json({ error: 'Invalid amount' });
    const options = {
      amount: Math.round(amount * 100),
      currency: currency || 'INR',
      receipt: receipt || `receipt_${Date.now()}`,
    };
    const order = await razorpay.orders.create(options);
    res.json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
}));

// Verify payment endpoint
app.post('/api/verify-payment', (req, res) => {
  if (paymentsDisabled) return res.status(503).json({ success: false, message: PAYMENTS_OFF_MESSAGE });
  if (mockMode) {
    console.log('[MOCK] Verifying payment – always successful');
    return res.json({ success: true, message: 'Mock payment verified' });
  }

  // Real verification logic
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');
    if (expectedSignature === razorpay_signature) {
      res.json({ success: true, message: 'Payment verified' });
    } else {
      res.status(400).json({ success: false, message: 'Invalid signature' });
    }
  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Webhook endpoint (real only, but we can keep it available)
app.post('/api/payment/webhook', (req, res) => {
  if (mockMode) {
    console.log('[MOCK] Webhook received – ignoring');
    return res.status(200).send('Mock webhook received');
  }

  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) return res.status(503).send('Webhook secret not configured');
    const signature = req.headers['x-razorpay-signature'];
    const expectedSignature = crypto.createHmac('sha256', webhookSecret).update(req.rawBody || '').digest('hex');
    if (expectedSignature === signature) {
      const event = req.body;
      if (event.event === 'payment.captured') {
        console.log(`Payment captured for order: ${event.payload.payment.entity.order_id}`);
      }
      res.status(200).send('Webhook received');
    } else {
      res.status(400).send('Invalid signature');
    }
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Internal server error');
  }
});

// ──────────────────────────────── NEWSLETTER ────────────────────────────────
app.post('/api/newsletter', h(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  if (await db.get('subscribers', email)) return res.json({ success: true, message: 'You are already on the list — thank you.' });
  try {
    await db.insert('subscribers', { email, createdAt: new Date().toISOString() });
  } catch (e) {
    if (e?.code === 11000) return res.json({ success: true, message: 'You are already on the list — thank you.' }); // signed up twice at once
    throw e;
  }
  res.status(201).json({ success: true, message: 'Welcome to the Caballero circle.' });
}));
// ──────────────────────────────── CONTACT ───────────────────────────────────
app.post('/api/contact', h(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim();
  const subject = String(req.body.subject || '').trim();
  const message = String(req.body.message || '').trim();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5)
    return res.status(400).json({ success: false, message: 'Please share your name, a valid email and a message.' });
  await db.insert('messages', { id: `msg-${Date.now()}`, name: name.slice(0, 120), email: email.slice(0, 200), subject: subject.slice(0, 200), message: message.slice(0, 4000), createdAt: new Date().toISOString() });
  res.status(201).json({ success: true, message: 'Thank you — we will reply within 24 hours.' });
}));
app.get('/api/admin/messages', auth.requireAdmin, h(async (req, res) => res.json({ success: true, data: await db.list('messages') })));
app.get('/api/admin/subscribers', auth.requireAdmin, h(async (req, res) => res.json({ success: true, data: await db.list('subscribers') })));

// Pricing preview so the UI shows exactly what the server will charge
app.post('/api/cart/quote', h(async (req, res) => {
  res.json({ success: true, data: await priceCart(req.body.items || [], req.body.couponCode) });
}));

// ──────────────────────────────── HEALTH CHECK ──────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true, message: 'Caballero API running ✓', timestamp: new Date().toISOString(),
    storage: db.kind, payments: paymentsDisabled ? 'off' : mockMode ? 'mock' : 'razorpay',
    adminLogin: !!auth.adminAccount() && !!auth.secret(), uploads: process.env.BLOB_READ_WRITE_TOKEN ? 'vercel-blob' : process.env.VERCEL ? 'off' : 'disk',
  });
});

app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Not found' }));

// Errors: a short message for the shopper, the details in the server log.
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err instanceof multer.MulterError) return res.status(400).json({ success: false, message: err.code === 'LIMIT_FILE_SIZE' ? 'Images must be 4 MB or smaller.' : err.message });
  if (err.status && err.status < 500) return res.status(err.status).json({ success: false, message: err.message });
  console.error('Server error:', err);
  res.status(err.status || 500).json({ success: false, message: err.status === 503 ? err.message : 'Something went wrong. Please try again.' });
});

// Serve the production build (npm run build) from the same server, if present
const DIST_DIR = path.join(__dirname, 'dist');
if (!process.env.VERCEL && existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get(/^(?!\/api|\/uploads).*/, (req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
}

// ──────────────────────────────── START SERVER ──────────────────────────────
// Run directly with `npm run server`; on Vercel the app is exported instead (api/index.js).
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🤠 Caballero Backend running at http://localhost:${PORT}`);
  });
}

module.exports = app;
