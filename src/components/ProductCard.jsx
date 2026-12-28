import { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, ArrowUpRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { productImage, productSrcSet } from '../lib/images';
import { availableSizesFor, categoryLabel, colorSiblings, colorsFor, discountPct, formatPrice, priceRangeFor, productId, sizeRangeFor } from '../lib/catalog';
import { EASE } from './ui';
import { revealImage } from './motion';

const ProductCard = ({ product, index = 0, priority = false }) => {
  const { wishlist, toggleWishlist, products } = useStore();
  const [hover, setHover] = useState(false);
  const [color, setColor] = useState(0);
  const id = productId(product);
  const wished = wishlist.includes(id);
  const sizes = sizeRangeFor(product);
  const available = availableSizesFor(product);
  const colors = colorsFor(product);
  const family = colorSiblings(product, products);
  const range = priceRangeFor(product);
  const off = discountPct(product, range.min);
  const soldOut = product.inStock === false;
  const second = Array.isArray(product.images) && product.images[1];
  const mrp = Number(product.originalPrice || product.mrp);
  const reduce = useReducedMotion();

  return (
    <motion.article
      className="group relative flex h-full flex-col rounded-[22px] border border-espresso/10 bg-ivory p-2 transition-[transform,box-shadow,border-color] duration-500 ease-lux hover:-translate-y-1.5 hover:border-espresso/25 hover:shadow-[0_26px_50px_-28px_rgba(20,18,16,0.45)] sm:p-2.5"
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      whileTap={reduce ? undefined : { scale: 0.98 }}
      viewport={{ once: true, amount: 0.15 }}
      variants={{
        hidden: { opacity: 0, y: 30 },
        show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: EASE, delay: (index % 4) * 0.07 } },
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="sheen relative aspect-[4/5] overflow-hidden rounded-[16px] bg-sand">
        <Link to={`/product/${id}`} aria-label={product.name} className="absolute inset-0">
          <motion.div variants={revealImage} className="absolute inset-0">
          <img
            src={productImage(product.image, 700)}
            srcSet={productSrcSet(product.image)}
            sizes="(min-width:1280px) 22vw, (min-width:768px) 30vw, 48vw"
            alt={product.name}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            className={`img-cover object-[50%_18%] transition-[transform,opacity] duration-[1400ms] ease-lux ${second && hover ? 'opacity-0' : 'opacity-100'} ${hover ? 'scale-[1.07]' : 'scale-100'}`}
          />
          {second && (
            <img
              src={productImage(second, 700)}
              alt=""
              loading="lazy"
              className={`img-cover absolute inset-0 object-[50%_18%] transition-opacity duration-700 ease-lux ${hover ? 'opacity-100' : 'opacity-0'}`}
            />
          )}
          </motion.div>
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent" />
          {/* one light sweep as the card arrives — the touch-screen stand-in for the hover sheen */}
          {!reduce && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              variants={{
                hidden: { x: '-110%', skewX: -18 },
                show: { x: '260%', skewX: -18, transition: { duration: 1.4, ease: [0.65, 0, 0.35, 1], delay: (index % 4) * 0.07 + 0.5 } },
              }}
            />
          )}
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-2.5 right-12 top-2.5 flex flex-col items-start gap-1.5">
          {soldOut ? (
            <span className="rounded-full bg-espresso px-2.5 py-1 text-[0.55rem] font-semibold uppercase tracking-[0.2em] text-ivory">Sold out</span>
          ) : (
            product.badge && <span className="max-w-full truncate rounded-full bg-ivory/95 px-2 py-1 text-[0.5rem] font-semibold uppercase tracking-[0.14em] text-espresso shadow-sm sm:px-2.5 sm:text-[0.55rem] sm:tracking-[0.2em]">{product.badge}</span>
          )}
          {off > 0 && !soldOut && <span className="rounded-full bg-mocha px-2 py-0.5 text-[0.55rem] font-semibold text-ivory sm:hidden">−{off}%</span>}
        </div>

        {/* Wishlist */}
        <motion.button
          type="button"
          onClick={() => toggleWishlist(id)}
          whileTap={{ scale: 0.82 }}
          aria-pressed={wished}
          aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center text-espresso"
        >
          <motion.span
            key={wished ? 'on' : 'off'}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            className="grid h-9 w-9 place-items-center rounded-full bg-ivory/90 shadow-sm backdrop-blur"
          >
            <Heart size={16} strokeWidth={1.5} className={wished ? 'fill-mocha text-mocha' : ''} />
          </motion.span>
        </motion.button>

        {/* Hang-tag: price pinned to the photo */}
        <div className={`pointer-events-none absolute bottom-2.5 left-2 flex items-center gap-1.5 rounded-[10px] bg-ivory py-1 pl-1.5 pr-2 sm:bottom-2.5 sm:left-2.5 sm:gap-2 sm:py-1.5 sm:pl-2 sm:pr-3 shadow-[0_8px_20px_-10px_rgba(0,0,0,0.5)] transition-all duration-500 ease-lux`}>
          <span className="hidden h-2 w-2 shrink-0 rounded-full border sm:block border-espresso/30 bg-sand" aria-hidden="true" />
          {range.min !== range.max && <span className="text-[0.55rem] font-semibold uppercase tracking-[0.14em] text-taupe">From</span>}
          <span data-price className="text-[0.72rem] font-semibold text-espresso sm:text-[0.8rem]">{formatPrice(range.min)}</span>
          {off > 0 && !soldOut && <span className="hidden rounded-full bg-mocha px-1.5 py-0.5 text-[0.55rem] font-semibold text-ivory sm:inline">−{off}%</span>}
        </div>

        {/* Touch: open the product page */}
        <Link
          to={`/product/${id}`}
          className="absolute bottom-1 right-1 grid h-11 w-11 place-items-center lg:hidden"
          aria-label={`View ${product.name}`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-espresso text-ivory shadow-md">
            <ArrowUpRight size={17} strokeWidth={1.6} />
          </span>
        </Link>
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-3 sm:px-2">
        <p className="text-[0.56rem] font-semibold uppercase tracking-[0.22em] text-taupe">{categoryLabel(product.category)}{family.length > 1 && <span className="text-mocha"> · {family.length} colours</span>}</p>
        <h3 className="mb-2.5 mt-1 line-clamp-2 min-h-[2.6em] font-display text-[1.12rem] font-semibold leading-snug sm:line-clamp-1 sm:min-h-0 sm:truncate text-espresso sm:text-[1.25rem]">
          <Link to={`/product/${id}`} className="transition-colors hover:text-mocha">{product.name}</Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-espresso/15 pt-2.5">
          <p className="min-w-0 truncate text-[0.72rem] tracking-wide text-taupe" aria-label={available.length ? `Sizes available: ${available.join(', ')}` : 'Sold out'}>
            {sizes.map((s, i) => (
              <span key={s}>{i > 0 && ' · '}<span className={available.includes(s) ? '' : 'size-x'}>{s}</span></span>
            ))}
          </p>
          {colors.length === 0 ? (
            mrp > product.price ? <span className="shrink-0 text-[0.7rem] text-taupe line-through">{formatPrice(mrp)}</span> : null
          ) : (
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1" role="radiogroup" aria-label="Colour">
            {colors.slice(0, 4).map((c, i) => (
              <button
                type="button"
                key={c.name}
                role="radio"
                aria-checked={color === i}
                aria-label={c.name}
                title={c.name}
                onClick={() => setColor(i)}
                className={`grid h-5 w-5 place-items-center rounded-full transition-shadow sm:h-6 sm:w-6 ${color === i ? 'ring-1 ring-espresso' : ''}`}
              >
                <span className="h-3 w-3 rounded-full border border-espresso/15 sm:h-3.5 sm:w-3.5" style={{ background: c.hex }} />
              </button>
            ))}
          </div>
          )}
        </div>
      </div>
    </motion.article>
  );
};

export default memo(ProductCard);
