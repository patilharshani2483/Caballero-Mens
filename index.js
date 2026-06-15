// server/index.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ Caballero Database Connected"))
    .catch(err => console.error("❌ Connection Error:", err));

// Product Schema
const productSchema = new mongoose.Schema({
    name: String,
    category: String,
    price: Number,
    originalPrice: Number,
    image: String,
    description: String,
    badge: String,
    inStock: { type: Boolean, default: true }
});

// User Schema (For Marketing)
const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    phone: String,
    isSubscribed: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

const Product = mongoose.model('Product', productSchema);
const User = mongoose.model('User', userSchema);

// Increase the limit to 50mb so large images can pass through
app.use(express.json({ limit: '512mb' }));
app.use(express.urlencoded({ limit: '512mb', extended: true }));

// --- API ROUTES ---

// Get all products
app.get('/api/products', async (req, res) => {
    const products = await Product.find().sort({ _id: -1 });
    res.json({ success: true, data: products });
});

// Add product
app.post('/api/products', async (req, res) => {
    const newProduct = new Product(req.body);
    await newProduct.save();
    res.json({ success: true, data: newProduct });
});

// Update product
app.put('/api/products/:id', async (req, res) => {
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: updated });
});

// Delete product
app.delete('/api/products/:id', async (req, res) => {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
});

// Marketing: Get all registered users
app.get('/api/admin/users', async (req, res) => {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, data: users });
});

app.listen(5000, () => console.log("🚀 Server running on port 5000"));