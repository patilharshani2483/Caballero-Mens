# 🤠 Caballero Casual – Men's Premium Fashion

A luxury e-commerce website for **Caballero Mens Fashion Wear**, built with React + TailwindCSS (frontend) and Node.js + Express (backend).

---

## 📁 Project Structure

```
caballero-mens/
├── frontend/                 # React + Vite + TailwindCSS
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── context/
│   │   │   └── StoreContext.jsx       # THE ENGINE (Context + LocalStorage)
│   │   ├── components/
│   │   │   ├── Navbar.jsx             # Sticky transparent-to-cream navbar
│   │   │   ├── Footer.jsx             # Dark footer with links & contact
│   │   │   ├── ProductCard.jsx        # Premium card with Quick View
│   │   │   ├── QuickViewModal.jsx     # Product quick-view modal
│   │   │   └── ProtectedRoute.jsx     # Admin auth guard
│   │   ├── pages/
│   │   │   ├── Home.jsx               # Hero + Categories + Featured
│   │   │   ├── Shop.jsx               # Filterable product gallery
│   │   │   ├── Admin.jsx              # Owner Portal (CRUD)
│   │   │   ├── AdminLogin.jsx         # Admin login page
│   │   │   ├── Cart.jsx               # Shopping cart page
│   │   │   ├── About.jsx              # Brand story page
│   │   │   └── Contact.jsx            # Contact form & info
│   │   ├── App.jsx                    # Router & layouts
│   │   ├── main.jsx                   # Entry point
│   │   └── index.css                  # Global styles + Tailwind
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
│
└── backend/                  # Node.js + Express REST API
    ├── data/
    │   └── products.json              # JSON file-based persistence
    ├── server.js                      # Main API server
    └── package.json
```

---

## 🚀 Getting Started

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs at: **http://localhost:5173**

### Backend (Optional – App works with LocalStorage)

```bash
cd backend
npm start
```

Runs at: **http://localhost:5000**

---

## 🔐 Admin Access

- **URL:** http://localhost:5173/admin-portal
- **Username:** `caballero_admin`
- **Password:** `Caballero@2025`

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🏠 Home | Animated hero + 6-category grid + featured products |
| 🛍️ Shop | Filter by category, search, sort, price range |
| 👁️ Quick View | Modal with size selection and add to cart |
| 🛒 Cart | Quantity controls, order summary, free shipping threshold |
| 🔐 Admin Portal | Password-protected CRUD: Add, Edit, Delete products |
| 💾 LocalStorage | All changes persist across page refreshes |
| 📱 Responsive | Mobile-first design with hamburger menu |

---

## 🎨 Brand Colors

| Color | Hex |
|-------|-----|
| Beige | `#F5F5DC` |
| Cream | `#FFFDD0` |
| Charcoal | `#2C2C2C` |
| Soft Brown | `#8B4513` |
