# Caballero Casual — Dress Beyond Ordinary.

Premium menswear e-commerce: React 19 + Vite + Tailwind CSS + Framer Motion on the front end, Node/Express with JSON-file storage and Razorpay on the back end.

## Run locally

```bash
npm install
cp .env.example .env      # add Razorpay keys if you have them
npm run server            # API  → http://localhost:5000
npm run dev               # site → http://localhost:5173
```

Production: `npm run build`, then `npm run server` also serves the built site from `dist/` on port 5000.

## Payments (Razorpay)

| Variable | Where | Purpose |
|---|---|---|
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | server `.env` | Creates orders and verifies signatures. The secret never reaches the browser. |
| `RAZORPAY_WEBHOOK_SECRET` | server `.env` | Verifies `/api/payment/webhook`. |
| `VITE_RAZORPAY_KEY_ID` | front-end `.env` | Public key that opens the Razorpay checkout. |

- Order amounts are calculated **on the server** from catalogue prices, coupons and shipping. Prices sent by the browser are ignored.
- In live mode an order is saved as *Paid* only after the Razorpay signature checks out.
- Without keys the server runs in **test mode**. Checkout then shows a clearly labelled "Simulated payment" window and no money moves.

## Structure

```
server.js                 Express API (products, auth, account, coupons, orders, payments, newsletter, contact)
data/*.json               File storage (products, users, orders, coupons; subscribers/messages are created when first used)
src/
  lib/                    api.js · catalog.js (sizes, colours, collections, occasions, sorting) · images.js · journal.js
  context/StoreContext    Catalogue, auth, cart (size/colour lines), wishlist, addresses, coupons, orders
  components/             Navbar (mega menu, search), CartDrawer, ProductCard, QuickView, ProductOptions (size guide),
                          RazorpayCheckout, OrderSummary, Footer (newsletter), ui.jsx (motion primitives, modal, drawer)
  pages/                  Home, Shop, ProductDetail, Cart, Checkout, OrderSuccess, Wishlist, Login, Signup,
                          Account (orders · addresses · profile), About, Contact, JournalArticle, legal pages, Admin
```

## Design system

| Role | Token | Colour |
|---|---|---|
| Bone (primary background) | `ivory` | `#F2EEE6` |
| Stone (secondary background) | `sand` | `#E4DDD0` |
| Ink (text, dark sections) | `espresso` | `#141210` |
| Secondary text | `walnut` | `#5E564C` |
| Oxblood (CTA) / Ink (hover) | `mocha` | `#7A2B22` / `#141210` |
| Antique gold (accent) | `champagne` | `#C4A26A` |
| Borders | `line` | `#D5CDBF` |
| Details | `taupe` | `#948B7F` |

Fonts: Cormorant Garamond for headlines, Jost for body text. The tokens are in `tailwind.config.cjs`.

## Admin

`/admin-login` · username `caballero_admin` · password `Caballero@2025` (unchanged from before).

## API additions in this version

`GET/PUT /api/users/:id` · `GET/POST/PUT/DELETE /api/users/:id/addresses[/:addrId]` · `GET /api/users/:id/orders` · `POST /api/cart/quote` · `POST /api/newsletter` · `POST /api/contact` · `GET /api/admin/subscribers` · `GET /api/admin/messages`
