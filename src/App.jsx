import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { StoreProvider, useStore } from './context/StoreContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import QuickViewModal from './components/QuickViewModal';
import ProtectedRoute from './components/ProtectedRoute';
import WhatsAppButton from './components/WhatsAppButton';
import { Logo, Toast } from './components/ui';
import Home from './pages/Home';

// Route-level code splitting: only the homepage ships in the first bundle.
const Shop = lazy(() => import('./pages/Shop'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const Account = lazy(() => import('./pages/Account'));
const JournalArticle = lazy(() => import('./pages/JournalArticle'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const Admin = lazy(() => import('./pages/Admin'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const PageLoader = () => (
  <div className="grid min-h-[100svh] place-items-center bg-ivory" aria-busy="true" aria-label="Loading">
    <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.6, repeat: Infinity }}><Logo /></motion.div>
  </div>
);

const Page = ({ children }) => {
  const { pathname } = useLocation();
  return (
    <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      {children}
    </motion.div>
  );
};

const Overlays = () => {
  const { toast } = useStore();
  return (
    <>
      <CartDrawer />
      <QuickViewModal />
      <Toast toast={toast} />
    </>
  );
};

const MainLayout = ({ children }) => (
  <>
    <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-espresso focus:px-4 focus:py-3 focus:text-ivory">Skip to content</a>
    <Navbar />
    <div id="content"><Page>{children}</Page></div>
    <Footer />
    <Overlays />
    <WhatsAppButton />
  </>
);

const BareLayout = ({ children }) => (
  <>
    <Page>{children}</Page>
    <Overlays />
  </>
);

const NotFound = () => (
  <main className="frame flex min-h-[80svh] flex-col items-start justify-center pt-32">
    <p className="eyebrow">404</p>
    <h1 className="display-lg mt-4">This page has moved on.</h1>
    <p className="mt-4 text-walnut">The piece you are looking for is not here — but plenty of others are.</p>
    <Link to="/shop" className="btn-dark mt-10">Explore the collection</Link>
  </main>
);

const main = (el) => <MainLayout>{el}</MainLayout>;

const AppRoutes = () => (
  <Suspense fallback={<PageLoader />}>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={main(<Home />)} />
      <Route path="/shop" element={main(<Shop />)} />
      <Route path="/product/:id" element={main(<ProductDetail />)} />
      <Route path="/about" element={main(<About />)} />
      <Route path="/contact" element={main(<Contact />)} />
      <Route path="/cart" element={main(<Cart />)} />
      <Route path="/checkout" element={main(<Checkout />)} />
      <Route path="/wishlist" element={main(<Wishlist />)} />
      <Route path="/account" element={main(<Account />)} />
      <Route path="/my-orders" element={<Navigate to="/account?tab=orders" replace />} />
      <Route path="/journal/:slug" element={main(<JournalArticle />)} />
      <Route path="/privacy-policy" element={main(<PrivacyPolicy />)} />
      <Route path="/terms-of-service" element={main(<TermsOfService />)} />

      <Route path="/login" element={<BareLayout><Login /></BareLayout>} />
      <Route path="/signup" element={<BareLayout><Signup /></BareLayout>} />
      <Route path="/order-success" element={<BareLayout><OrderSuccess /></BareLayout>} />

      {/* Admin (unchanged behaviour) */}
      <Route path="/admin-login" element={<AdminLogin />} />
      <Route path="/admin-portal" element={<ProtectedRoute><Admin /><QuickViewModal /></ProtectedRoute>} />

      <Route path="*" element={main(<NotFound />)} />
    </Routes>
  </Suspense>
);

const App = () => (
  <BrowserRouter>
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <AppRoutes />
      </StoreProvider>
    </MotionConfig>
  </BrowserRouter>
);

export default App;
