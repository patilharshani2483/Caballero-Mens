import { EDITORIAL } from './images';

export const JOURNAL = [
  {
    slug: 'the-five-piece-wardrobe',
    kicker: 'Wardrobe',
    title: 'The Five-Piece Wardrobe',
    dek: 'Fewer, better things — and how to make them work every day of the week.',
    image: EDITORIAL.atelier,
    read: '4 min read',
    shop: '/shop?collection=everyday',
    body: [
      'A wardrobe that works hard is rarely a large one. It is built on a handful of pieces that agree with each other: a white shirt, a well-cut trouser, a soft tee, a knit or polo, and one jacket that lifts everything else.',
      'Start with colour. Ivory, sand, navy and espresso sit together without effort, which means every morning becomes a question of mood rather than matching. Add a single accent — camel, olive, or a muted stripe — and you have range without noise.',
      'Then consider fit. A trouser that breaks cleanly over the shoe and a shirt that sits close at the shoulder will always look more expensive than a louder piece that fits poorly. Spend your attention there first.',
      'Finally, rotate. Five pieces give you more than twenty combinations. Wear them, care for them, and let them soften into something that is unmistakably yours.',
    ],
  },
  {
    slug: 'how-a-shirt-should-fit',
    kicker: 'Fit Notes',
    title: 'How a Shirt Should Fit',
    dek: 'Shoulder, collar, cuff: the three details that decide everything.',
    image: EDITORIAL.shirtsFlat,
    read: '3 min read',
    shop: '/shop?collection=shirts',
    body: [
      'The shoulder seam is the foundation. It should sit exactly where your shoulder bone ends — not drooping down the arm, not pulling toward the neck.',
      'At the collar, you should be able to slide two fingers in comfortably when buttoned. Any tighter and it will crease; any looser and it will collapse under a jacket.',
      'Cuffs should meet the base of the thumb with your arms relaxed, showing a sliver of cotton beneath a blazer sleeve. Through the body, look for a clean line from chest to waist, without the fabric billowing when tucked.',
      'If you are between sizes, choose by the shoulder. Length and body can be adjusted by a tailor; shoulders rarely can.',
    ],
  },
  {
    slug: 'dressing-for-the-in-between',
    kicker: 'Style',
    title: 'Dressing for the In-Between',
    dek: 'Smart casual, decoded — for days that move from desk to dinner.',
    image: EDITORIAL.leather,
    read: '5 min read',
    shop: '/shop?occasion=smart-casual',
    body: [
      'Smart casual is less a dress code than a balance. Pair one structured piece with one relaxed piece, and the outfit almost always lands.',
      'A tailored trouser with a fine-gauge polo. A crisp shirt, sleeves turned once, over a tapered chino. A soft blazer thrown over a plain tee. Each pairing holds tension between formal and easy — that is the point.',
      'Shoes do the quiet work. Leather loafers or clean derbies keep things polished; minimal white sneakers relax them. Keep the belt and shoes in the same family of tones.',
      'Above all, keep the palette calm. When colours are restrained, the cut and the fabric are what people notice — and that is where confidence lives.',
    ],
  },
];

export const findArticle = (slug) => JOURNAL.find((a) => a.slug === slug);
