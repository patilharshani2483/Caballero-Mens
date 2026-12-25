import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import ProductCard from '../components/ProductCard';
import { PageHeader, useSeo } from '../components/ui';
import { productId } from '../lib/catalog';
import Suggestions from '../components/Suggestions';

const Wishlist = () => {
  const { products, wishlist, loading } = useStore();
  const items = products.filter((p) => wishlist.includes(productId(p)));
  useSeo('Wishlist');

  return (
    <main className="min-h-[80svh] pb-24">
      <PageHeader eyebrow="Saved for later" title="Your Wishlist">
        {items.length > 0 ? <p>{items.length} {items.length === 1 ? 'piece' : 'pieces'} you have your eye on.</p> : null}
      </PageHeader>
      <div className="frame">
        {loading ? null : items.length === 0 ? (
          <div className="border-t border-line py-10">
            <p className="font-display text-3xl">Nothing saved yet.</p>
            <p className="mt-3 max-w-md text-walnut">Tap the heart on any piece to keep it here while you decide.</p>
            <Link to="/shop" className="btn-dark mt-8">Explore the collection</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-7 lg:grid-cols-4 lg:gap-x-6">
            {items.map((p, i) => <ProductCard key={productId(p)} product={p} index={i} />)}
          </div>
        )}
      </div>
      {!loading && items.length === 0 && <div className="mt-6"><Suggestions title="Pieces worth saving" /></div>}
    </main>
  );
};

export default Wishlist;
