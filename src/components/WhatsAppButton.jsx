import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const PHONE = '919000000000'; // 91 + 10-digit business WhatsApp number
const MESSAGE = "Hello Caballero! I'm interested in your premium collection.";

const WhatsAppButton = () => {
  const { pathname } = useLocation();
  // True while the dark site footer is on screen: the dark button would vanish
  // against it so it steps aside there, and does not sit on the newsletter card
  // or "Back to top".
  const [overFooter, setOverFooter] = useState(false);
  useEffect(() => {
    const check = () => {
      const footers = document.querySelectorAll('footer');
      const footer = footers[footers.length - 1];
      setOverFooter(!!footer && footer.getBoundingClientRect().top < window.innerHeight - 40);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [pathname]);

  // Keep purchase areas uncluttered (product pages have a sticky bar on mobile).
  if (pathname.startsWith('/checkout')) return null;
  const onProduct = pathname.startsWith('/product/');
  const visibility = overFooter ? 'hidden' : onProduct ? 'hidden lg:grid' : 'grid';
  return (
    <a
      href={`https://wa.me/${PHONE}?text=${encodeURIComponent(MESSAGE)}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`fixed bottom-4 right-3 z-40 h-11 w-11 place-items-center sm:bottom-5 sm:right-5 sm:h-12 sm:w-12 rounded-full shadow-luxury transition-colors duration-300 bg-espresso text-ivory hover:bg-mocha ${visibility}`}
    >
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M16 2C8.268 2 2 8.268 2 16c0 2.52.666 4.884 1.83 6.93L2 30l7.304-1.814A13.916 13.916 0 0016 30c7.732 0 14-6.268 14-14S23.732 2 16 2zm0 25.5a11.43 11.43 0 01-5.832-1.598l-.418-.248-4.332 1.076 1.094-4.216-.274-.434A11.46 11.46 0 014.5 16C4.5 9.649 9.649 4.5 16 4.5S27.5 9.649 27.5 16 22.351 27.5 16 27.5zm6.292-8.584c-.344-.172-2.036-1.004-2.352-1.118-.316-.114-.546-.172-.776.172-.23.344-.89 1.118-1.09 1.348-.2.23-.4.258-.744.086-.344-.172-1.452-.536-2.766-1.708-1.022-.912-1.712-2.038-1.912-2.382-.2-.344-.022-.53.15-.7.154-.154.344-.402.516-.602.172-.2.23-.344.344-.574.114-.23.058-.43-.028-.602-.086-.172-.776-1.87-1.064-2.562-.28-.674-.564-.582-.776-.592l-.66-.012a1.27 1.27 0 00-.92.43c-.316.344-1.206 1.178-1.206 2.872s1.234 3.332 1.406 3.562c.172.23 2.428 3.708 5.882 5.198.822.354 1.464.566 1.964.724.824.262 1.574.224 2.168.136.66-.098 2.036-.832 2.322-1.634.286-.802.286-1.49.2-1.634-.086-.144-.316-.23-.66-.402z" />
      </svg>
    </a>
  );
};

export default WhatsAppButton;
