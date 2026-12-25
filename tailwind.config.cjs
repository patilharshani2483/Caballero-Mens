/** @type {import('tailwindcss').Config} */
// Caballero Casual design tokens. Only the brand palette lives here.
// Legacy token names (beige, cream, brown, charcoal, muted) are kept and
// remapped onto the new palette so older screens (Admin) stay consistent.
const palette = {
  ivory: '#F2EEE6',     // bone — primary background
  sand: '#E4DDD0',      // stone — secondary background
  espresso: '#141210',  // ink — primary text / dark sections
  walnut: '#5E564C',    // secondary text
  mocha: { DEFAULT: '#7A2B22', dark: '#141210' }, // oxblood CTA / ink hover
  champagne: '#C4A26A', // antique gold accent
  line: '#D5CDBF',      // borders
  taupe: '#948B7F',     // secondary details
};

module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ...palette,
        beige: palette.sand,
        cream: palette.ivory,
        charcoal: palette.espresso,
        muted: palette.walnut,
        brown: { DEFAULT: palette.mocha.DEFAULT, light: palette.champagne, dark: palette.mocha.dark },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        label: '0.28em',
        wideish: '0.12em',
      },
      maxWidth: {
        frame: '1440px',
      },
      transitionTimingFunction: {
        lux: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      boxShadow: {
        luxury: '0 24px 60px -30px rgba(20,18,16,0.35)',
        card: '0 2px 16px rgba(20,18,16,0.06)',
        'card-hover': '0 18px 40px -20px rgba(20,18,16,0.3)',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(24px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideIn: { '0%': { opacity: '0', transform: 'translateX(-16px)' }, '100%': { opacity: '1', transform: 'translateX(0)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        scrollcue: { '0%': { transform: 'scaleY(0)', transformOrigin: 'top' }, '45%': { transform: 'scaleY(1)', transformOrigin: 'top' }, '55%': { transform: 'scaleY(1)', transformOrigin: 'bottom' }, '100%': { transform: 'scaleY(0)', transformOrigin: 'bottom' } },
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'fade-up': 'fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) forwards',
        'slide-in': 'slideIn 0.4s ease-out forwards',
        marquee: 'marquee 40s linear infinite',
        scrollcue: 'scrollcue 2.4s cubic-bezier(0.65,0,0.35,1) infinite',
      },
    },
  },
  plugins: [],
};
