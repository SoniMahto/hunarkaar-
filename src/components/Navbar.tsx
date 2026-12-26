import { useState } from 'react';
import { Heart, Menu, ShoppingBag, X } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  isIntroPage?: boolean;
  onOpenCart: () => void;
  onOpenCustomOrder: () => void;
  onToggleWishlistFilter: () => void;
  showingWishlistOnly: boolean;
}

export function Navbar({
  cartCount,
  wishlistCount,
  isIntroPage = false,
  onOpenCart,
  onOpenCustomOrder,
  onToggleWishlistFilter,
  showingWishlistOnly,
}: NavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#top" className="brand-logo" onClick={closeMobileMenu}>
          <img src="/images/hunarkaar-logo.png" alt="Hunarkaar" className="brand-logo-img" />
        </a>

        <nav className="nav-links" aria-label="Primary">
          <a href="#top" className="nav-link active">
            Home
          </a>
          <a href="#categories" className="nav-link">
            Categories
          </a>
          <a href="#shop" className="nav-link">
            Shop
          </a>
          <a href="#story" className="nav-link">
            About
          </a>
          <button type="button" className="nav-link" onClick={onOpenCustomOrder}>
            Custom Orders
          </button>
          <a href="#footer" className="nav-link">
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
            <a href="#top" className="mobile-nav-link" onClick={closeMobileMenu}>
              Home
            </a>
            <a href="#categories" className="mobile-nav-link" onClick={closeMobileMenu}>
              Categories
            </a>
            <a href="#shop" className="mobile-nav-link" onClick={closeMobileMenu}>
              Shop
            </a>
            <a href="#story" className="mobile-nav-link" onClick={closeMobileMenu}>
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
            <a href="#footer" className="mobile-nav-link" onClick={closeMobileMenu}>
              Contact
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
