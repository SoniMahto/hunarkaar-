import { useState } from 'react';
import { Heart, Menu, ShoppingBag, X } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  isIntroPage?: boolean;
  onOpenCart: () => void;
  onOpenCustomOrder: () => void;
  onToggleWishlistFilter: () => void;
  onNavigate: (sectionId?: string) => void;
  showingWishlistOnly: boolean;
}

export function Navbar({
  cartCount,
  wishlistCount,
  isIntroPage = false,
  onOpenCart,
  onOpenCustomOrder,
  onToggleWishlistFilter,
  onNavigate,
  showingWishlistOnly,
}: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleNavClick = (sectionId?: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    closeMobileMenu();
    onNavigate(sectionId);
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#top" className="brand-logo" onClick={handleNavClick('top')}>
          <img src="/images/hunarkaar-logo.png" alt="Hunarkaar" className="brand-logo-img" />
        </a>

        <nav className="nav-links" aria-label="Primary">
          <a
            href="#top"
            className={`nav-link ${!isIntroPage ? 'active' : ''}`}
            onClick={handleNavClick('top')}
          >
            Home
          </a>
          <a href="#categories" className="nav-link" onClick={handleNavClick('categories')}>
            Categories
          </a>
          <a href="#shop" className="nav-link" onClick={handleNavClick('shop')}>
            Shop
          </a>
          <a href="#story" className="nav-link" onClick={handleNavClick('story')}>
            About
          </a>
          <button type="button" className="nav-link" onClick={onOpenCustomOrder}>
            Custom Orders
          </button>
          <a href="#footer" className="nav-link" onClick={handleNavClick('footer')}>
            Contact
          </a>
        </nav>

        <div className="nav-actions">
          {!isIntroPage && (
            <>
              <button
                type="button"
                className="icon-btn"
                aria-label="Toggle wishlist filter"
                onClick={onToggleWishlistFilter}
                style={
                  showingWishlistOnly ? { background: '#FCEEEF', color: '#D96E83' } : undefined
                }
              >
                <Heart size={19} fill={showingWishlistOnly ? 'currentColor' : 'none'} />
                {wishlistCount > 0 && <span className="badge-count">{wishlistCount}</span>}
              </button>

              <button
                type="button"
                className="icon-btn"
                aria-label="Open shopping cart"
                onClick={onOpenCart}
              >
                <ShoppingBag size={19} />
                {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
              </button>
            </>
          )}

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          >
            {isMobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <div className="container mobile-nav-links">
            <a href="#top" className="mobile-nav-link" onClick={handleNavClick('top')}>
              Home
            </a>
            <a
              href="#categories"
              className="mobile-nav-link"
              onClick={handleNavClick('categories')}
            >
              Categories
            </a>
            <a href="#shop" className="mobile-nav-link" onClick={handleNavClick('shop')}>
              Shop
            </a>
            <a href="#story" className="mobile-nav-link" onClick={handleNavClick('story')}>
              About
            </a>
            <button
              type="button"
              className="mobile-nav-link"
              onClick={() => {
                closeMobileMenu();
                onOpenCustomOrder();
              }}
            >
              Custom Orders
            </button>
            <a href="#footer" className="mobile-nav-link" onClick={handleNavClick('footer')}>
              Contact
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
