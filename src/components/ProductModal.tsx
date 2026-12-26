import { useEffect, useState } from 'react';
import { ShoppingBag, Star, X } from 'lucide-react';
import type { Product } from '../data/products';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, color: string, quantity: number) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedColor(product.colors[0] ?? '');
      setQty(1);
    }
  }, [product]);

  useEscapeKey(Boolean(product), onClose);

  if (!product) return null;

  const activeColor = selectedColor || product.colors[0];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
          <X size={18} />
        </button>

        <div className="quickview-grid">
          <div className="quickview-img">
            <img src={product.image} alt={product.name} />
          </div>

          <div className="quickview-body">
            <span className="eyebrow" style={{ marginBottom: 0 }}>
              {product.category}
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--brown)' }}>
              {product.name}
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.84rem' }}>
              <span className="rating-pill">
                <Star size={14} fill="#F4BE37" color="#F4BE37" /> {product.rating}
              </span>
              <span style={{ color: 'var(--ink-muted)' }}>({product.reviews} happy buyers)</span>
            </div>

            <div className="price-wrap">
              <span className="price-now" style={{ fontSize: '1.35rem' }}>
                ₹{product.price}
              </span>
              {product.originalPrice && (
                <span className="price-old">₹{product.originalPrice}</span>
              )}
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>{product.description}</p>

            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px' }}>
                Yarn Shade
              </div>
              <div className="chip-row">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`chip ${activeColor === color ? 'selected' : ''}`}
                    onClick={() => setSelectedColor(color)}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', lineHeight: 1.6 }}>
              <div>
                <strong>Material:</strong> {product.yarnDetails}
              </div>
              <div>
                <strong>Size:</strong> {product.dimensions}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <div className="qty-controls">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  -
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => q + 1)}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="btn btn-brown"
                style={{ flex: 1 }}
                onClick={() => {
                  onAddToCart(product, activeColor, qty);
                  onClose();
                }}
              >
                <ShoppingBag size={16} /> Add to Bag · ₹{product.price * qty}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
