import { useEffect, useState, type FormEvent } from 'react';
import {
  Award,
  Check,
  Gift,
  Heart,
  Instagram,
  Leaf,
  Mail,
  MapPin,
  Palette,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import {
  CATEGORY_TILES,
  PRODUCTS,
  type CategoryTile,
  type Product,
  type ProductCategory,
} from './data/products';
import { fetchCatalog } from './data/catalogStore';
import { Navbar } from './components/Navbar';
import { CartDrawer, type CartItem } from './components/CartDrawer';
import { ProductModal } from './components/ProductModal';
import { CustomOrderModal } from './components/CustomOrderModal';
import { PolicyModal, type PolicyType } from './components/PolicyModal';
import { IntroPage } from './components/Intro/IntroPage';
import {
  OrderConfirmationPage,
  type OrderConfirmationData,
} from './components/OrderConfirmationPage';
import { AdminDashboard } from './components/AdminDashboard';
import { STORE_EMAIL, STORE_INSTAGRAM_URL, STORE_PHONE_DISPLAY } from './config';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

const STORAGE_KEYS = {
  cart: 'hunarkaar_cart_v1',
  wishlist: 'hunarkaar_wishlist_v1',
  newsletter: 'hunarkaar_newsletter_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [categories, setCategories] = useState<CategoryTile[]>(CATEGORY_TILES);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [showStore, setShowStore] = useState(false);
  const [isOpeningShutter, setIsOpeningShutter] = useState(false);
  const [showAdmin, setShowAdmin] = useState(
    () => window.location.hash === '#admin' || window.location.pathname === '/admin'
  );
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [cart, setCart] = useState<CartItem[]>(() => readStorage(STORAGE_KEYS.cart, []));
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.wishlist, [])
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showingWishlistOnly, setShowingWishlistOnly] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyType | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderConfirmationData | null>(null);
  const [cartToast, setCartToast] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterJoined, setNewsletterJoined] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.newsletter, false)
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.newsletter, JSON.stringify(newsletterJoined));
    } catch {
      // Ignore storage quota errors
    }
  }, [newsletterJoined]);

  useEffect(() => {
    let mounted = true;
    void fetchCatalog().then(({ categories: nextCats, products: nextProds }) => {
      if (!mounted) return;
      setCategories(nextCats);
      setProducts(nextProds);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const categoryTabs: ProductCategory[] = [
    'All',
    ...Array.from(
      new Set([
        ...categories.map((c) => c.title),
        ...products.map((p) => p.category),
      ])
    ),
  ];

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === 'All' || product.category === selectedCategory;
    const matchesWishlist = !showingWishlistOnly || wishlist.includes(product.id);
    const q = searchQuery.trim().toLowerCase();
    const matchesWordPrefix = (text: string) =>
      text
        .toLowerCase()
        .split(/[\s'"-]+/)
        .some((word) => word.startsWith(q));

    const matchesSearch =
      !q ||
      product.name.toLowerCase().startsWith(q) ||
      matchesWordPrefix(product.name) ||
      matchesWordPrefix(product.category) ||
      product.colors.some((color) => matchesWordPrefix(color)) ||
      (q.length >= 2 &&
        (product.name.toLowerCase().includes(q) ||
          product.category.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          product.yarnDetails.toLowerCase().includes(q)));
    return matchesCategory && matchesWishlist && matchesSearch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    if (sortBy === 'rating') return b.rating - a.rating || b.reviews - a.reviews;
    return 0;
  });

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = (product: Product, color = product.colors[0], quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.color === color
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.color === color
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, color, quantity }];
    });
    setCartToast(`${product.name} added to bag`);
  };

  useEffect(() => {
    if (!cartToast) return;
    const timer = window.setTimeout(() => setCartToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [cartToast]);

  const handleUpdateQty = (id: string, color: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === id && item.color === color
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (id: string, color: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === id && item.color === color))
    );
  };

  const handleToggleWishlist = (id: string) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectCategoryTile = (category: string) => {
    setSelectedCategory(category);
    setShowingWishlistOnly(false);
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNewsletter = (e: FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterJoined(true);
    setNewsletterEmail('');
  };

  useEffect(() => {
    if (!isOpeningShutter) return;
    const timer = window.setTimeout(() => {
      setShowStore(true);
      setIsOpeningShutter(false);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [isOpeningShutter]);

  const openStore = () => {
    if (showStore || isOpeningShutter) return;
    window.scrollTo({ top: 0 });
    setIsOpeningShutter(true);
  };

  const handleNavigate = (sectionId?: string) => {
    setShowAdmin(false);
    setConfirmedOrder(null);
    if (!showStore) {
      setIsOpeningShutter(false);
      setShowStore(true);
      window.setTimeout(() => {
        if (sectionId && sectionId !== 'top') {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 60);
      return;
    }

    if (sectionId && sectionId !== 'top') {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div id="top">
      <Navbar
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        isIntroPage={!showStore && !isOpeningShutter}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenCustomOrder={() => setIsCustomModalOpen(true)}
        onNavigate={handleNavigate}
        onToggleWishlistFilter={() => {
          setConfirmedOrder(null);
          setShowingWishlistOnly((prev) => !prev);
          if (!showStore) {
            setIsOpeningShutter(false);
            setShowStore(true);
          } else {
            document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
          }
        }}
        showingWishlistOnly={showingWishlistOnly}
      />

      {showAdmin ? (
        <AdminDashboard
          products={products}
          categories={categories}
          onCatalogUpdated={(next) => {
            if (next.categories) setCategories(next.categories);
            if (next.products) setProducts(next.products);
          }}
          onBackToStore={() => {
            setShowAdmin(false);
            if (window.location.hash === '#admin') {
              window.location.hash = '';
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : confirmedOrder ? (
        <OrderConfirmationPage
          order={confirmedOrder}
          onContinueShopping={() => {
            setConfirmedOrder(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      ) : (
        <>
          {!showStore && (
            <IntroPage
              isOpening={isOpeningShutter}
              onExploreMore={openStore}
              products={products}
            />
          )}
          {(showStore || isOpeningShutter) && (
            <>
              <main>
        {/* Hero Section */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow">Crafted By Hand</span>
              <h1 className="hero-title">
                Crochet That <br />
                <span className="accent">Feels Like Home.</span>
              </h1>
              <p className="hero-subtitle">
                Unique handmade creations designed to make everyday moments a little more special —
                stitched slowly with soft combed cotton and heartfelt detail.
              </p>
              <div className="hero-actions">
                <a href="#shop" className="btn btn-brown">
                  Shop Now
                </a>
                <a href="#categories" className="btn btn-pink">
                  Explore Categories
                </a>
              </div>
            </div>

            <div className="hero-visual">
              <img
                src="/images/hero-bunny.jpg"
                alt="Handmade crochet amigurumi bunny with pink scarf and yarn basket"
              />
            </div>
          </div>
        </section>

        {/* 4-Column Trust Strip */}
        <section className="trust-strip" aria-label="Brand promises">
          <div className="container trust-grid">
            <div className="trust-item">
              <div className="trust-icon">
                <Heart size={19} />
              </div>
              <div>
                <h3>Handmade With Love</h3>
                <p>Each piece is carefully crafted stitch by stitch.</p>
              </div>
            </div>
            <div className="trust-item">
              <div className="trust-icon">
                <Sparkles size={19} />
              </div>
              <div>
                <h3>Premium Quality Yarn</h3>
                <p>Soft, durable combed cotton made for everyday joy.</p>
              </div>
            </div>
            <div className="trust-item">
              <div className="trust-icon">
                <Gift size={19} />
              </div>
              <div>
                <h3>Perfect for Gifting</h3>
                <p>Thoughtful handmade gifts with complimentary wrap.</p>
              </div>
            </div>
            <div className="trust-item">
              <div className="trust-icon">
                <Leaf size={19} />
              </div>
              <div>
                <h3>Made Sustainably</h3>
                <p>Eco-friendly natural yarns & zero-plastic packaging.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Shop Our Categories */}
        <section className="categories-section" id="categories">
          <div className="container">
            <div className="section-header-center">
              <span className="eyebrow">Shop By Category</span>
              <h2 className="section-title">Shop Our Categories</h2>
            </div>

            <div className="categories-grid">
              {categories.map((tile) => (
                <button
                  key={tile.id ?? tile.title}
                  type="button"
                  className={`category-card ${selectedCategory === tile.title ? 'active' : ''}`}
                  onClick={() => handleSelectCategoryTile(tile.title)}
                >
                  <div className="category-img-wrap">
                    <img src={tile.image} alt={tile.title} />
                  </div>
                  <div className="category-pill">{tile.title}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* What Makes Hunarkaar Special? */}
        <section className="why-section">
          <div className="container">
            <div className="section-header-center">
              <span className="eyebrow">Why Shop With Us</span>
              <h2 className="section-title">What Makes Hunarkaar Special?</h2>
            </div>

            <div className="why-grid">
              <div className="why-card">
                <div className="why-icon">
                  <Palette size={22} />
                </div>
                <h3>Unique Designs</h3>
                <p>Thoughtful patterns made to stand out in any room.</p>
              </div>
              <div className="why-card">
                <div className="why-icon">
                  <Award size={22} />
                </div>
                <h3>Custom &amp; Personalised</h3>
                <p>Monograms &amp; palettes tailored just for you.</p>
              </div>
              <div className="why-card">
                <div className="why-icon">
                  <Store size={22} />
                </div>
                <h3>Small Business</h3>
                <p>Supporting independent women-led craft artisans.</p>
              </div>
              <div className="why-card">
                <div className="why-icon">
                  <Leaf size={22} />
                </div>
                <h3>Sustainable</h3>
                <p>Slow-crafted with mindful, plastic-free packaging.</p>
              </div>
              <div className="why-card">
                <div className="why-icon">
                  <Heart size={22} />
                </div>
                <h3>Made With Care</h3>
                <p>Every stitch checked for lasting softness &amp; joy.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Newsletter / Gift Promo Banner */}
        <section className="promo-banner-wrap">
          <div className="container">
            <div className="promo-banner">
              <div className="promo-copy">
                <span className="eyebrow">Handcrafted Happiness</span>
                <h2 className="promo-title">
                  Handmade Happiness <br />
                  Just For You!
                </h2>
                <p>
                  Join our cozy community to receive exclusive drop previews, seasonal gift boxes,
                  and 10% off your first handmade order.
                </p>
                {newsletterJoined ? (
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      color: '#D96E83',
                      fontWeight: 700,
                      fontSize: '0.92rem',
                    }}
                  >
                    <Check size={18} /> Welcome to Hunarkaar! Check your inbox for HUNAR10.
                  </div>
                ) : (
                  <form className="newsletter-form" onSubmit={handleNewsletter}>
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address"
                      aria-label="Email address"
                    />
                    <button type="submit" className="btn btn-brown">
                      Subscribe
                    </button>
                  </form>
                )}
              </div>

              <div className="promo-visual">
                <img
                  src="/images/banner-giftbox.jpg"
                  alt="Handmade crochet gift box with Thank You card and pink beanie"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Popular Handmade Creations (E-Commerce Product Grid) */}
        <section className="shop-section" id="shop">
          <div className="container">
            <div className="shop-header">
              <div>
                <span className="eyebrow">Handcrafted Favorites</span>
                <h2 className="section-title">Popular Handmade Creations</h2>
              </div>
              <div className="shop-controls">
                <select
                  className="sort-select"
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setSelectedCategory('All');
                    setShowingWishlistOnly(false);
                    setSearchQuery('');
                    setSortBy('featured');
                  }}
                >
                  View All ({products.length})
                </button>
              </div>
            </div>

            <div className="filter-bar-row">
              <div className="filter-tabs" role="tablist" aria-label="Product categories">
                {categoryTabs.map((category) => (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === category}
                    className={`filter-tab ${selectedCategory === category ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory(category);
                      setShowingWishlistOnly(false);
                    }}
                  >
                    {category}
                  </button>
                ))}
                {showingWishlistOnly && (
                  <button
                    type="button"
                    className="filter-tab active"
                    onClick={() => setShowingWishlistOnly(false)}
                  >
                    Saved Wishlist ({wishlist.length}) ×
                  </button>
                )}
              </div>

              {isSearchOpen ? (
                <div className="inline-search-form">
                  <Search size={16} color="#7B6258" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type a letter or product name..."
                    aria-label="Search products"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setIsSearchOpen(false);
                    }}
                    aria-label="Close search"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Search products"
                  onClick={() => setIsSearchOpen(true)}
                  style={{ background: '#FFFFFF', border: '1.5px solid var(--border)' }}
                >
                  <Search size={18} />
                </button>
              )}
            </div>

            {sortedProducts.length === 0 ? (
              <div className="empty-state">
                <p>No crochet pieces matched your filter. Try clearing search or selecting All!</p>
              </div>
            ) : (
              <div className="products-grid">
                {sortedProducts.map((product) => {
                  const isLiked = wishlist.includes(product.id);
                  return (
                    <article className="product-card" key={product.id}>
                      <div
                        className="product-media"
                        role="button"
                        tabIndex={0}
                        aria-label={`Quick view ${product.name}`}
                        onClick={() => setQuickViewProduct(product)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setQuickViewProduct(product);
                          }
                        }}
                      >
                        <img src={product.image} alt={product.name} />
                        {product.badge && <span className="product-badge">{product.badge}</span>}
                        <button
                          type="button"
                          className={`wishlist-btn ${isLiked ? 'liked' : ''}`}
                          aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleWishlist(product.id);
                          }}
                        >
                          <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      <div className="product-body">
                        <div className="product-meta">
                          <span>{product.category}</span>
                          <span className="rating-pill">
                            <Star size={13} fill="#F4BE37" color="#F4BE37" />
                            {product.rating}
                          </span>
                        </div>

                        <h3
                          className="product-title"
                          onClick={() => setQuickViewProduct(product)}
                        >
                          {product.name}
                        </h3>

                        <div className="product-footer">
                          <div className="price-wrap">
                            <span className="price-now">₹{product.price}</span>
                            {product.originalPrice && (
                              <span className="price-old">₹{product.originalPrice}</span>
                            )}
                          </div>

                          <button
                            type="button"
                            className="add-cart-btn"
                            onClick={() => handleAddToCart(product)}
                          >
                            <ShoppingBag size={14} /> + CART
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Made by Hand, Made to Keep Story Banner */}
        <section className="story-section" id="story">
          <div className="container">
            <div className="story-card">
              <div className="story-copy">
                <span className="eyebrow">Crafted With Love</span>
                <h2 className="story-title">
                  Made by <span className="accent">Hand</span>,<br />
                  Made to <span className="accent">Keep</span>
                </h2>
                <p>
                  Every Hunarkaar piece begins with a single loop of soft cotton yarn and hours of
                  patient handwork. From tiny pocket plushies to heirloom baby gifts, we craft
                  keepsakes meant to be cherished for years.
                </p>
                <button
                  type="button"
                  className="btn btn-brown"
                  onClick={() => setIsCustomModalOpen(true)}
                >
                  Request Custom Piece
                </button>
              </div>

              <div className="story-visual">
                <img
                  src="/images/banner-story.jpg"
                  alt="Kraft tag reading made with love beside pink yarn and crochet lace"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="footer" id="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <a href="#top" className="brand-logo">
                <img src="/images/hunarkaar-logo.png" alt="Hunarkaar" className="brand-logo-img" />
              </a>
              <p className="footer-desc">
                Warm, handcrafted crochet plushies, florals, baby keepsakes, and custom gifts made
                slowly with love.
              </p>
              <div className="social-row">
                <a
                  href={STORE_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-pill"
                  aria-label="Instagram"
                >
                  <Instagram size={16} />
                </a>
                <a href={`mailto:${STORE_EMAIL}`} className="social-pill" aria-label="Email">
                  <Mail size={16} />
                </a>
                <a
                  href={`tel:${STORE_PHONE_DISPLAY.replace(/\s+/g, '')}`}
                  className="social-pill"
                  aria-label="Phone"
                >
                  <Phone size={16} />
                </a>
              </div>
            </div>

            <div className="footer-col">
              <h4>Quick Links</h4>
              <ul>
                <li>
                  <a href="#top">Home</a>
                </li>
                <li>
                  <a href="#categories">Categories</a>
                </li>
                <li>
                  <a href="#shop">Shop All</a>
                </li>
                <li>
                  <a href="#story">Our Story</a>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Help &amp; Policies</h4>
              <ul>
                <li>
                  <button type="button" onClick={() => setActivePolicy('care')}>
                    Care Instructions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setActivePolicy('shipping')}>
                    Shipping &amp; Delivery
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setIsCustomModalOpen(true)}>
                    Custom Order Guide
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setActivePolicy('returns')}>
                    Return Policy
                  </button>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Categories</h4>
              <ul>
                {categories.slice(0, 5).map((cat) => (
                  <li key={cat.id ?? cat.title}>
                    <button type="button" onClick={() => handleSelectCategoryTile(cat.title)}>
                      {cat.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Get In Touch</h4>
              <ul>
                <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={14} /> <a href={`mailto:${STORE_EMAIL}`}>{STORE_EMAIL}</a>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Phone size={14} />{' '}
                  <a href={`tel:${STORE_PHONE_DISPLAY.replace(/\s+/g, '')}`}>
                    {STORE_PHONE_DISPLAY}
                  </a>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin size={14} /> Jaipur, India · Ships Pan-India
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 Hunarkaar Crochet Studio. Handcrafted with love.</span>
            <span className="footer-legal-links">
              <button type="button" onClick={() => setActivePolicy('privacy')}>
                Privacy Policy
              </button>
              {' · '}
              <button type="button" onClick={() => setActivePolicy('terms')}>
                Terms of Service
              </button>
              {' · '}
              <button
                type="button"
                onClick={() => {
                  setShowAdmin(true);
                  window.location.hash = 'admin';
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                Admin Panel
              </button>
              {' · '}Made-to-Order Craft
            </span>
          </div>
        </div>
      </footer>
            </>
          )}
        </>
      )}

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onOrderConfirmed={(order) => {
          setConfirmedOrder(order);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <ProductModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CustomOrderModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
      />

      <PolicyModal policy={activePolicy} onClose={() => setActivePolicy(null)} />

      {showStore && !showAdmin && !isCartOpen && !confirmedOrder && (
        <div className="floating-cart-wrap">
          {cartToast && (
            <div className="cart-toast" role="status">
              {cartToast}
            </div>
          )}
          <button
            type="button"
            className="floating-cart-btn"
            aria-label={`Open crochet bag (${cartCount} items)`}
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingBag size={22} />
            {cartCount > 0 && <span className="floating-cart-badge">{cartCount}</span>}
          </button>
        </div>
      )}
    </div>
  );
}
export default App;
