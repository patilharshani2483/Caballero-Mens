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
const { emailError, passwordError, newPasswordError } = require('./server/validate');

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
// rzp_test_ keys take Razorpay test payments: no real money moves.
const testKeys = !mockMode && String(process.env.RAZORPAY_KEY_ID).startsWith('rzp_test_');
if (testKeys) console.log('🧪 Razorpay TEST keys – use Razorpay test cards/UPI, no real money moves');
// Constant-time compare for Razorpay signatures.
const sameSig = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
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
  const { name, email, password, phone } = req.body || {};
  const problem = (!String(name || '').trim() && 'Please enter your name.') || (String(name).trim().length > 60 && 'Name is too long.')
    || emailError(email) || newPasswordError(password)
    || (phone && !/^\d{10}$/.test(String(phone).trim()) && 'Enter a valid 10-digit mobile number.');
  if (problem) return res.status(400).json({ success: false, message: problem });
  if (await findByEmail(email)) {
    return res.status(400).json({ success: false, message: 'Email already exists.' });
  }
  const newUser = { id: `user-${Date.now()}`, name: String(name).trim(), email: String(email).trim(), password: auth.hashPassword(password), phone: phone || '', role: 'user', createdAt: new Date().toISOString() };
  await db.insert('users', newUser);
  res.status(201).json(userSession(newUser));
}));

app.post('/api/auth/login', h(async (req, res) => {
  const { email, password } = req.body || {};
  const problem = emailError(email) || passwordError(password);
  if (problem) return res.status(400).json({ success: false, message: problem });
  const user = await findByEmail(email);
  if (!user || !auth.checkPassword(password, user.password)) {
    // The store owner can sign in from the same page: one request, no failed call first.
    if (!user && isAdminLogin(email, password)) return res.json({ success: true, role: 'admin', token: adminToken() });
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
  if (auth.needsRehash(user.password)) user.password = auth.hashPassword(password); // upgrade old plain-text passwords
  user.lastLogin = new Date().toISOString();
  await db.replace('users', user.id, user);
  res.json(userSession(user));
}));

// Admin sign-in is checked against ADMIN_EMAIL / ADMIN_PASSWORD (constant-time compare).
const isAdminLogin = (email, password) => {
  const account = auth.adminAccount();
  if (!account || !auth.secret()) return false;
  return Boolean(auth.safeEqual(String(email).trim().toLowerCase(), account.email) & auth.safeEqual(String(password), account.password));
};
const adminToken = () => auth.issueToken({ sub: 'admin', role: 'admin' }, 7);

// Admin sign-in is checked here, against ADMIN_EMAIL / ADMIN_PASSWORD.
app.post('/api/admin/login', (req, res) => {
  const account = auth.adminAccount();
  if (!account || !auth.secret()) {
    return res.status(503).json({ success: false, message: 'The admin login is not set up on this server yet (ADMIN_EMAIL, ADMIN_PASSWORD and AUTH_SECRET).' });
  }
  const { email, password } = req.body || {};
  const problem = emailError(email) || passwordError(password);
  if (problem) return res.status(400).json({ success: false, message: problem });
  if (!isAdminLogin(email, password)) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  res.json({ success: true, token: adminToken() });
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

// A customer can cancel their own order until it ships.
app.post('/api/users/:id/orders/:orderId/cancel', auth.requireSelf, h(async (req, res) => {
  const order = await db.get('orders', req.params.orderId);
  if (!order || order.userId !== req.params.id) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (!CANCELLABLE.includes(order.status))
    return res.status(409).json({ success: false, message: order.status === 'Cancelled' ? 'This order is already cancelled.' : 'This order has already shipped, so it can no longer be cancelled. Please contact us for a return.' });
  const updated = await cancelOrder(order, 'customer', req.body?.reason);
  res.json({ success: true, data: updated });
}));

// ──────────────────────────────── PRODUCT ROUTES ─────────────────────────────
// Files stay in memory and are handed to saveUpload (disk locally, Vercel Blob when hosted).
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });
const MAX_PHOTOS = 8;
const productUpload = upload.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: MAX_PHOTOS }]);
const badRequest = (message) => Object.assign(new Error(message), { status: 400 });

// An existing photo kept in the gallery: only site images, uploads or https links.
const safeImageRef = (u) => typeof u === 'string' && u.length < 600 &&
  (/^\/(products|uploads)\/[\w./-]+$/.test(u) || /^https:\/\/[^\s"'<>]+$/.test(u) || /^http:\/\/localhost:5000\/uploads\/[\w./-]+$/.test(u));

// gallery = JSON list in display order: { url } keeps a photo, { file: n } is the n-th uploaded "images" file.
async function buildGallery(req) {
  if (req.body.gallery === undefined) return null;
  let list;
  try { list = JSON.parse(req.body.gallery); } catch { throw badRequest('Photo list is invalid.'); }
  if (!Array.isArray(list) || list.length > MAX_PHOTOS) throw badRequest(`Add up to ${MAX_PHOTOS} photos.`);
  const files = req.files?.images || [];
  const images = [], imageLabels = [];
  for (const g of list) {
    let url;
    if (Number.isInteger(g?.file) && files[g.file]) url = await saveUpload(files[g.file]);
    else if (safeImageRef(g?.url)) url = g.url;
    else throw badRequest('One of the photos could not be read. Please add it again.');
    images.push(url);
    imageLabels.push(String(g?.label || '').trim().slice(0, 60));
  }
  return { images, imageLabels };
}

// Colour variants: products sharing a colour group show as swatches of each other.
function colourFields(body) {
  const out = {};
  if (body.colorFamily !== undefined) {
    const f = String(body.colorFamily).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    out.colorFamily = f || undefined;
  }
  if (body.colorName !== undefined) out.colorName = String(body.colorName).trim().slice(0, 30) || undefined;
  if (body.colorHex !== undefined) out.colorHex = /^#[0-9a-f]{6}$/i.test(body.colorHex) ? body.colorHex : undefined;
  return out;
}

app.get('/api/products', h(async (req, res) => {
  const products = await db.list('products');
  res.json({ success: true, data: products, total: products.length });
}));

app.get('/api/products/:id', h(async (req, res) => {
  const product = await db.get('products', req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: product });
}));

app.post('/api/products', auth.requireAdmin, productUpload, h(async (req, res) => {
  const { name, category, price, originalPrice, description, badge, inStock, noOffers, applicableCoupon } = req.body;
  if (!String(name || '').trim() || !(Number(price) > 0)) throw badRequest('Name and a price are required.');
  const sizes = parseSizes(req.body.sizes);
  const sizePrices = parseSizePrices(req.body.sizePrices);
  const gallery = await buildGallery(req);
  const imageUrl = gallery?.images[0] || (await saveUpload(req.files?.image?.[0])) || '';
  if (!imageUrl) throw badRequest('Add at least one photo.');
  const colour = Object.fromEntries(Object.entries(colourFields(req.body)).filter(([, v]) => v !== undefined));
  const newProduct = {
    id: `prod-${Date.now()}`,
    name, category,
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : null,
    image: imageUrl,
    ...(gallery && gallery.images.length > 1 ? gallery : {}),
    ...colour,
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

app.put('/api/products/:id', auth.requireAdmin, productUpload, h(async (req, res) => {
  const existing = await db.get('products', req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Product not found' });
  const updates = { ...req.body, ...colourFields(req.body) };
  delete updates.id;
  delete updates.gallery;
  const gallery = await buildGallery(req);
  if (gallery) {
    if (!gallery.images.length) throw badRequest('Keep at least one photo.');
    updates.image = gallery.images[0];
    updates.images = gallery.images.length > 1 ? gallery.images : undefined;
    updates.imageLabels = gallery.images.length > 1 ? gallery.imageLabels : undefined;
    delete updates.imageUrl;
  }
  req.file = req.files?.image?.[0];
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
const ORDER_STATUSES = ['Pending', 'Paid', 'Shipped', 'Delivered', 'Cancelled'];
const CANCELLABLE = ['Pending', 'Paid'];

// Marks an order Cancelled and, for a real online payment, asks Razorpay to refund it.
const cancelOrder = async (order, by, reason) => {
  const paymentId = order.paymentDetails?.paymentId;
  let refund = null;
  if (order.paymentMethod === 'Razorpay' && order.status !== 'Pending') {
    if (mockMode || !paymentId || String(paymentId).startsWith('mock_')) {
      refund = { status: 'Not needed', note: 'Test payment – no real money was taken.' };
    } else {
      try {
        const r = await razorpay.payments.refund(paymentId, { amount: Math.round(order.total * 100), notes: { order: order.id } });
        refund = { status: 'Started', id: r.id, amount: order.total, at: new Date().toISOString() };
      } catch (err) {
        console.error('Razorpay refund failed:', err?.error?.description || err?.message);
        refund = { status: 'Pending', amount: order.total, note: 'Automatic refund failed – refund it from the Razorpay dashboard.' };
      }
    }
  }
  const updated = {
    ...order, status: 'Cancelled', cancelledAt: new Date().toISOString(), cancelledBy: by,
    cancelReason: String(reason || '').trim().slice(0, 200) || null,
    ...(refund ? { refund } : {}),
  };
  await db.replace('orders', order.id, updated);
  return updated;
};
app.get('/api/orders', auth.requireAdmin, h(async (req, res) => {
  res.json({ success: true, data: await db.list('orders') });
}));

app.post('/api/orders', h(async (req, res) => {
  const { userId, userName, items, couponCode, paymentMethod, paymentDetails, shippingAddress } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ success: false, message: 'No items' });
  // Cash on Delivery needs no online payment: it works even before Razorpay is set up.
  const cod = paymentMethod === 'COD';
  const codAddress = cod ? cleanAddress(shippingAddress || {}) : null;
  if (cod && !codAddress) return res.status(400).json({ success: false, message: 'Cash on Delivery needs a full delivery address with a 10-digit phone number and 6-digit pincode.' });
  if (paymentsDisabled && !cod) return res.status(503).json({ success: false, message: PAYMENTS_OFF_MESSAGE });
  // An order can only be filed under the account that is signed in.
  // Guests check out as 'guest'; anyone else must hold that account's token.
  if (userId && userId !== 'guest' && auth.userFromToken(req) !== userId) return res.status(401).json({ success: false, message: 'Please sign in again to place this order.' });
  const problem = await stockProblem(items);
  if (problem) return res.status(400).json({ success: false, message: problem });
  const { subtotal, discount, shipping, total } = await priceCart(items, couponCode);
  // With Razorpay keys set, every order must carry a verified Razorpay payment
  // for exactly this order's total, and a payment can be used only once.
  if (!mockMode && !cod) {
    if (paymentMethod !== 'Razorpay') return res.status(400).json({ success: false, message: 'Please pay online to place this order.' });
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = paymentDetails || {};
    const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (!razorpay_order_id || !razorpay_payment_id || !sameSig(expected, razorpay_signature))
      return res.status(400).json({ success: false, message: 'Payment could not be verified.' });
    const used = (await db.list('orders')).some((o) => o.paymentDetails?.paymentId === razorpay_payment_id);
    if (used) return res.status(409).json({ success: false, message: 'This payment is already linked to an order.' });
    let rzpOrder;
    try { rzpOrder = await razorpay.orders.fetch(razorpay_order_id); } catch (err) {
      console.error('Razorpay order lookup failed:', err?.error || err?.message);
      return res.status(502).json({ success: false, message: 'We could not confirm your payment with Razorpay. Please contact us with your payment ID.' });
    }
    if (Number(rzpOrder.amount) !== Math.round(total * 100))
      return res.status(400).json({ success: false, message: 'The amount paid does not match this order. Please contact us with your payment ID.' });
  }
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
    paymentDetails: !cod && paymentDetails ? { paymentId: paymentDetails.razorpay_payment_id || paymentDetails.paymentId || null, orderId: paymentDetails.razorpay_order_id || paymentDetails.orderId || null } : null,
    shippingAddress: codAddress || shippingAddress || null,
    ...(!cod && (mockMode || testKeys) ? { testPayment: true } : {}),
    // COD orders stay Pending until the cash is collected (Admin → Mark as Delivered & Settled).
    status: cod ? 'Pending' : 'Paid', createdAt: new Date().toISOString()
  };
  await db.insert('orders', newOrder);
  res.status(201).json({ success: true, data: newOrder });
}));

app.patch('/api/orders/:id/status', auth.requireAdmin, h(async (req, res) => {
  const order = await db.get('orders', req.params.id);
  if (!order) return res.status(404).json({ success: false });
  const status = req.body.status;
  if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Unknown status.' });
  if (order.status === 'Cancelled' && status !== 'Cancelled') return res.status(409).json({ success: false, message: 'A cancelled order cannot be reopened.' });
  if (status === 'Cancelled') {
    if (order.status !== 'Cancelled') await cancelOrder(order, 'admin', req.body.reason);
    return res.json({ success: true });
  }
  order.status = status;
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
    // The key id is public; sending it lets the browser open checkout without a build-time setting.
    res.json({ ...order, key: process.env.RAZORPAY_KEY_ID, test: testKeys });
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
    if (sameSig(expectedSignature, razorpay_signature)) {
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
    if (sameSig(expectedSignature, signature)) {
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
    storage: db.kind, payments: paymentsDisabled ? 'off' : mockMode ? 'mock' : testKeys ? 'razorpay-test' : 'razorpay',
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
