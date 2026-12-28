import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, X } from 'lucide-react';
import { MAX_PHOTOS, galleryItem } from '../lib/gallery';

const LABELS = ['Front view', 'Back view', 'Side view', 'Button & cuff detail', 'Lapel & pocket', 'Fabric close-up', 'Model shot', 'Actual product photo'];
const defaultLabel = (i) => (i === 0 ? 'Front view' : i === 1 ? 'Back view' : '');
// Phone photos are often 3–8 MB: shrink to 1600px WebP in the browser so uploads stay quick
// and under the server's 4 MB per-photo limit.
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.88));
    if (blob && blob.type === 'image/webp') return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
  } catch { /* browser can't decode it: fall back to the original file */ }
  return file;
}

export default function AdminGallery({ items, onChange }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);

  const addFiles = async (fileList) => {
    setError('');
    const files = [...fileList].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return setError('Please choose image files (JPG, PNG or WebP).');
    const room = MAX_PHOTOS - items.length;
    if (room <= 0) return setError(`You can add up to ${MAX_PHOTOS} photos.`);
    setBusy(true);
    const added = [];
    for (const f of files.slice(0, room)) {
      const file = await shrink(f);
      if (file.size > 4 * 1024 * 1024) { setError(`"${f.name}" is too large. Use a photo under 4 MB.`); continue; }
      added.push(file);
    }
    onChange([
      ...items,
      ...added.map((file, i) => galleryItem({ file, preview: URL.createObjectURL(file), label: defaultLabel(items.length + i) })),
    ]);
    if (files.length > room) setError(`Only ${MAX_PHOTOS} photos fit — the extra ones were skipped.`);
    setBusy(false);
  };

  const move = (i, d) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  const remove = (i) => {
    if (items[i].file) URL.revokeObjectURL(items[i].preview);
    onChange(items.filter((_, k) => k !== i));
  };
  const setLabel = (i, label) => onChange(items.map((it, k) => (k === i ? { ...it, label } : it)));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <label className="text-[10px] font-semibold uppercase tracking-label text-taupe">Product photos ({items.length}/{MAX_PHOTOS})</label>
        <span className="text-[11px] text-taupe">1st photo shows on the card · 2nd shows on hover (use the back view)</span>
      </div>

      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((it, i) => (
            <li key={it.key} className="overflow-hidden rounded-xl border border-line bg-ivory">
              <div className="relative aspect-[3/4] bg-[#FBF9F5]">
                <img src={it.preview} alt={it.label || `Photo ${i + 1}`} className="h-full w-full object-contain" />
                {i < 2 && (
                  <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-white ${i === 0 ? 'bg-espresso' : 'bg-espresso'}`}>
                    {i === 0 ? 'Card' : 'Hover'}
                  </span>
                )}
                {it.file && <span className="absolute bottom-2 left-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-white">New</span>}
                <button type="button" onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`} className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-walnut shadow hover:text-red-600">
                  <X size={14} />
                </button>
              </div>
              <div className="space-y-2 p-2">
                <input
                  list="photo-labels"
                  value={it.label}
                  onChange={(e) => setLabel(i, e.target.value)}
                  placeholder="Label, e.g. Back view"
                  maxLength={60}
                  className="w-full rounded-xl border border-line bg-[#FBF9F5] px-3 py-2 text-xs outline-none focus:border-espresso"
                />
                <div className="flex items-center justify-between">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move left" className="rounded-lg p-1.5 text-walnut hover:bg-[#FBF9F5] disabled:opacity-30"><ArrowLeft size={14} /></button>
                  <span className="text-[10px] font-semibold text-taupe">{i + 1}</span>
                  <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="Move right" className="rounded-lg p-1.5 text-walnut hover:bg-[#FBF9F5] disabled:opacity-30"><ArrowRight size={14} /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <datalist id="photo-labels">{LABELS.map((l) => <option key={l} value={l} />)}</datalist>

      {items.length < MAX_PHOTOS && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}
          className={`flex w-full flex-col items-center gap-2 rounded-[22px] border-2 border-dashed p-8 transition-all ${over ? 'border-champagne bg-champagne/10' : 'border-line bg-ivory hover:border-champagne'}`}
        >
          {busy ? <Loader2 className="animate-spin text-mocha" size={28} /> : <ImagePlus className="text-taupe" size={28} />}
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-walnut">
            {busy ? 'Preparing photos…' : items.length ? 'Add more photos' : 'Upload photos — front, back, details'}
          </span>
          <span className="text-[11px] text-taupe">Tap to choose or drag &amp; drop · select several at once</span>
        </button>
      )}
      <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
      {error && <p role="alert" className="px-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
