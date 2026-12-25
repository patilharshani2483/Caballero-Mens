import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { productImage, productSrcSet } from '../lib/images';
import { categoryLabel, discountPct, formatPrice, priceFor, priceRangeFor, productId } from '../lib/catalog';
import { Modal, Stars } from './ui';
import { OptionPickers, useProductOptions } from './ProductOptions';

const QuickViewBody = ({ product, onClose }) => {
  const { addToCart, wishlist, toggleWishlist } = useStore();
  const opts = useProductOptions(product);
  const id = productId(product);
  const range = priceRangeFor(product);
  const unit = opts.size ? priceFor(product, opts.size) : range.min;
  const showRange = !opts.size && range.min !== range.max;
  const off = discountPct(product, unit);
  const mrp = Number(product.originalPrice || product.mrp);
  const soldOut = product.inStock === false;

  const add = () => {
    if (!opts.size) { opts.setError('Please select a size.'); return; }
    onClose();
    addToCart(product, 1, { size: opts.size, color: opts.color });
  };

  return (
    <div className="grid md:grid-cols-2">
      <div className="aspect-[4/5] bg-sand md:aspect-auto md:min-h-[600px]">
        <img src={productImage(product.image, 900)} srcSet={productSrcSet(product.image)} sizes="(min-width:768px) 448px, 100vw" alt={product.name} className="img-cover" />
      </div>
      <div className="flex flex-col p-6 sm:p-10">
        <p className="eyebrow">{categoryLabel(product.category)}</p>
        <h2 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">{product.name}</h2>
        <div className="mt-3 flex items-center gap-3 text-xs text-walnut">
          <Stars value={product.rating || 0} /> <span>{product.reviews || 0} reviews</span>
        </div>
        <p className="mt-5 flex items-baseline gap-3">
          <span className="text-xl font-semibold">{showRange ? `${formatPrice(range.min)} – ${formatPrice(range.max)}` : formatPrice(unit)}</span>
          {!showRange && mrp > unit && <span className="text-sm text-taupe line-through">{formatPrice(mrp)}</span>}
          {off > 0 && <span className="text-xs font-semibold uppercase tracking-[0.15em] text-mocha">{off}% off</span>}
        </p>
        {product.description && <p className="mt-5 line-clamp-3 text-sm leading-relaxed text-walnut">{product.description}</p>}
        <div className="mt-7"><OptionPickers product={product} opts={opts} /></div>
        <div className="mt-8 flex gap-3">
          <button type="button" onClick={add} disabled={soldOut} className="btn-primary flex-1">{soldOut ? 'Sold out' : 'Add to bag'}</button>
          <button
            type="button"
            onClick={() => toggleWishlist(id)}
            aria-pressed={wishlist.includes(id)}
            aria-label="Save to wishlist"
            className="grid h-[3.25rem] w-[3.25rem] shrink-0 place-items-center border border-line transition-colors hover:border-espresso"
          >
            <Heart size={18} strokeWidth={1.4} className={wishlist.includes(id) ? 'fill-mocha text-mocha' : ''} />
          </button>
        </div>
        <Link to={`/product/${id}`} onClick={onClose} className="link-line mt-6 self-start text-walnut">
          View full details <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  );
};

const QuickViewModal = () => {
  const { quickViewProduct, setQuickViewProduct } = useStore();
  const close = () => setQuickViewProduct(null);
  return (
    <Modal open={!!quickViewProduct} onClose={close} label="Quick view">
      {quickViewProduct && <QuickViewBody key={productId(quickViewProduct)} product={quickViewProduct} onClose={close} />}
    </Modal>
  );
};

export default QuickViewModal;
