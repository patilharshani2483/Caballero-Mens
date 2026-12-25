import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductCard from './ProductCard';
import { bestsellers, productId } from '../lib/catalog';

// A row of real bestsellers for empty states, so an empty bag or wishlist
// still leads somewhere.
const Suggestions = ({ title = 'You may like', exclude = [] }) => {
  const { products } = useStore();
  const list = bestsellers(products).filter((p) => !exclude.includes(productId(p))).slice(0, 4);
  if (list.length === 0) return null;
  return (
    <section className="frame border-t border-line pt-10" aria-label={title}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="font-display text-[2rem] leading-none text-espresso sm:text-[2.4rem]">{title}</h2>
        <Link to="/shop" className="link-line shrink-0 text-espresso">View all <ArrowRight size={13} /></Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 lg:grid-cols-4 lg:gap-x-6">
        {list.map((p, i) => <ProductCard key={productId(p)} product={p} index={i} />)}
      </div>
    </section>
  );
};

export default Suggestions;
