/* eslint-disable react-refresh/only-export-components */
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Ruler } from 'lucide-react';
import { availableSizesFor, colorsFor, formatPrice, hasSizePricing, priceFor, productId, sizeGuideFor, sizeRangeFor } from '../lib/catalog';
import { Modal } from './ui';

export const SizeGuide = ({ product, open, onClose }) => {
  const guide = sizeGuideFor(product);
  return (
    <Modal open={open} onClose={onClose} label="Size guide" className="max-w-xl">
      <div className="p-7 sm:p-10">
        <p className="eyebrow">Fit &amp; Measurements</p>
        <h2 className="mt-3 font-display text-3xl">{guide === product?.sizeChart ? 'Size Chart' : 'Size Guide'}</h2>
        {guide === product?.sizeChart && <p className="mt-1 text-sm font-medium text-espresso">{product?.name}</p>}
        <p className="mt-3 text-sm text-walnut">{guide.note || 'Garment measurements in inches. Between sizes? Choose the larger size for a relaxed fit.'}</p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[22rem] text-left text-sm">
            <thead>
              <tr className="border-b border-espresso">
                {guide.head.map((h) => <th key={h} className="py-3 pr-4 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-walnut">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {guide.rows.map((r) => (
                <tr key={r[0]} className="border-b border-line">
                  {r.map((c, i) => <td key={i} className={`py-3 pr-4 ${i === 0 ? 'font-semibold' : 'text-walnut'}`}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
};

// Shared size + colour selectors for Quick View and the product page.
export const useProductOptions = (product, initialSize = null) => {
  const sizes = sizeRangeFor(product);
  const available = availableSizesFor(product);
  const colors = colorsFor(product);
  // A size chosen on a product card arrives preselected (only if it's in stock).
  const [size, setSize] = useState(() => (initialSize && available.includes(String(initialSize)) ? String(initialSize) : null));
  const [color, setColor] = useState(colors[0]?.name);
  const [error, setError] = useState('');
  return { sizes, available, colors, size, setSize, color, setColor, error, setError };
};

export const OptionPickers = ({ product, opts }) => {
  const [guide, setGuide] = useState(false);
  const { sizes, available, colors, size, setSize, color, setColor, error, setError } = opts;
  const priced = hasSizePricing(product);
  const pid = productId(product);
  return (
    <div className="space-y-7">
      {colors.length > 0 && <fieldset>
        <legend className="mb-3 text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-walnut">
          Colour — <span className="text-espresso">{color}</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => (
            <button
              type="button"
              key={c.name}
              onClick={() => setColor(c.name)}
              aria-pressed={color === c.name}
              aria-label={c.name}
              title={c.name}
              className={`grid h-11 w-11 place-items-center rounded-full border transition-colors ${color === c.name ? 'border-espresso' : 'border-transparent hover:border-line'}`}
            >
              <span className="h-8 w-8 rounded-full border border-espresso/15" style={{ background: c.hex }} />
            </button>
          ))}
        </div>
      </fieldset>}
      <fieldset>
        <div className="mb-3 flex items-center justify-between">
          <legend className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-walnut">
            Size {size && <>— <span className="text-espresso">{size}</span></>}
          </legend>
          <button type="button" onClick={() => setGuide(true)} className="flex items-center gap-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-espresso underline-offset-4 hover:underline">
            <Ruler size={13} strokeWidth={1.5} /> {product?.sizeChart?.rows ? 'Size chart' : 'Size guide'}
          </button>
        </div>
        <div className={`grid gap-2 ${priced ? 'grid-cols-3 sm:grid-cols-[repeat(var(--n),minmax(0,1fr))]' : 'grid-cols-5 sm:grid-cols-6'}`} style={{ '--n': Math.min(sizes.length, 6) }}>
          {sizes.map((s) => {
            const na = !available.includes(s);
            const on = size === s;
            return (
              <motion.button
                type="button"
                key={s}
                aria-pressed={on}
                disabled={na}
                aria-label={na ? `Size ${s}, not available` : `Size ${s}`}
                title={na ? 'Not available' : undefined}
                onClick={() => { setSize(s); setError(''); }}
                whileTap={na ? undefined : { scale: 0.94 }}
                className={`chip relative overflow-hidden ${priced ? 'min-h-[3.4rem] flex-col gap-0.5' : ''} ${na ? 'size-na' : on ? 'border-espresso text-ivory' : ''}`}
              >
                {on && <motion.span layoutId={`size-pick-${pid}`} className="absolute inset-0 bg-espresso" transition={{ type: 'spring', stiffness: 520, damping: 38 }} />}
                <span className="relative">{s}</span>
                {priced && !na && <span className={`relative text-[0.64rem] font-medium tracking-normal ${on ? 'text-champagne' : 'text-taupe'}`}>{formatPrice(priceFor(product, s))}</span>}
              </motion.button>
            );
          })}
        </div>
        {available.length > 0 && available.length < sizes.length && <p className="mt-2.5 text-[0.7rem] text-taupe">Crossed-out sizes are not available right now.</p>}
        {error && <p className="field-error" role="alert">{error}</p>}
      </fieldset>
      <SizeGuide product={product} open={guide} onClose={() => setGuide(false)} />
    </div>
  );
};
