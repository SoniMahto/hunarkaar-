import { useEffect, useRef } from 'react';
import { ArrowDown, Star } from 'lucide-react';
import { PRODUCTS, type Product } from '../../data/products';
import { STORE_NAME } from '../../config';

interface IntroPageProps {
  onExploreMore: () => void;
  isOpening?: boolean;
  products?: Product[];
}

const CLIENT_AVATARS = [
  { initials: 'AS', bg: '#F4C2CC', label: 'Ananya S.' },
  { initials: 'RK', bg: '#E6D5C3', label: 'Riya K.' },
  { initials: 'PM', bg: '#D7E3D4', label: 'Priya M.' },
];

export function IntroPage({
  onExploreMore,
  isOpening = false,
  products = PRODUCTS,
}: IntroPageProps) {
  const sourceProducts = products.length > 0 ? products : PRODUCTS;
  const minHalfCount = 8;
  const repeatedHalf: Product[] = [];
  while (repeatedHalf.length < minHalfCount) {
    repeatedHalf.push(...sourceProducts);
  }
  const marqueeProducts = [...repeatedHalf, ...repeatedHalf];
  const hasTriggeredRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const triggerExplore = () => {
      if (hasTriggeredRef.current) return;
      hasTriggeredRef.current = true;
      onExploreMore();
    };

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY > 15) {
        triggerExplore();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    };

    const handleTouchMove = (e: TouchEvent) => {
      const start = touchStartRef.current;
      const touch = e.touches[0];
      if (!start || !touch) return;

      const deltaY = start.y - touch.clientY;
      const deltaX = Math.abs(start.x - touch.clientX);
      if (deltaY > 35 && deltaY > deltaX) {
        triggerExplore();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        triggerExplore();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onExploreMore]);

  return (
    <main className={`intro-showcase ${isOpening ? 'is-opening' : ''}`}>
      <video
        className="intro-bg-video"
        src="/videos/intro-bg.mp4"
        autoPlay
        loop
        muted
        playsInline
        aria-hidden="true"
      />
      <div className="intro-bg-scrim" aria-hidden="true" />

      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <clipPath id="intro-ribbon-clip" clipPathUnits="objectBoundingBox">
            <path d="M 0,0.04 Q 0.5,0.20 1,0.04 L 1,0.96 Q 0.5,0.80 0,0.96 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Centered Hero Headline */}
      <section className="container intro-hero-center">
        <h1 className="intro-display-title">
          Express Your Warmth with <br />
          <span>Our Handmade Crochet</span>
        </h1>
        <p className="intro-display-subtitle">
          Showcase your love for slow craft with {STORE_NAME}&apos;s cozy collection of handmade
          plushies, everlasting florals, and personalised keepsakes.
        </p>
      </section>

      {/* Curved Panoramic Left-to-Right Scrolling Product Strip */}
      <section className="intro-curved-stage" aria-label="Handmade crochet showcase">
        <div className="intro-marquee-viewport">
          <div className="intro-marquee-track">
            {marqueeProducts.map((product, index) => (
              <div className="intro-marquee-card" key={`${product.id}-${index}`}>
                <img src={product.image} alt={product.name} />
                <div className="intro-marquee-caption">
                  <span>{product.name}</span>
                  <strong>₹{product.price}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Bar: Fake Client Reviews + Explore More + Circular Craft Badge */}
      <section className="container intro-bottom-bar">
        <div className="intro-reviews-widget" aria-label="Customer reviews">
          <div className="intro-avatar-stack">
            {CLIENT_AVATARS.map((client) => (
              <span
                key={client.initials}
                className="intro-avatar-circle"
                style={{ backgroundColor: client.bg }}
                title={client.label}
              >
                {client.initials}
              </span>
            ))}
          </div>
          <div className="intro-reviews-meta">
            <div className="intro-reviews-count">
              <strong>1.2K+ Reviews</strong>
              <span className="intro-stars" aria-label="4.9 out of 5 stars">
                <Star size={12} fill="#F4BE37" color="#F4BE37" />
                4.9
              </span>
            </div>
            <p>Customers are satisfied</p>
          </div>
        </div>

        <button type="button" className="intro-explore-btn" onClick={onExploreMore}>
          <span>Explore More</span>
          <span className="intro-explore-circle">
            <ArrowDown size={17} />
          </span>
        </button>

        <div className="intro-stamp-wrap" aria-hidden="true">
          <svg viewBox="0 0 100 100" className="intro-stamp-svg">
            <defs>
              <path
                id="hunarkaar-stamp-path"
                d="M 50, 50 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
              />
            </defs>
            <text className="intro-stamp-text">
              <textPath href="#hunarkaar-stamp-path" startOffset="0%">
                BEST QUALITY • HANDMADE • HUNARKAAR •
              </textPath>
            </text>
          </svg>
          <span className="intro-stamp-dot" />
        </div>
      </section>
    </main>
  );
}
