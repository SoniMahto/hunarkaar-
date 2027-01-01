import { useState, type FormEvent } from 'react';
import { CheckCircle2, MessageCircle, Sparkles, X } from 'lucide-react';
import { STORE_NAME, openWhatsApp } from '../config';
import { createOrderInStore } from '../data/adminOrders';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface CustomOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CustomOrderModal({ isOpen, onClose }: CustomOrderModalProps) {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [itemType, setItemType] = useState('Monogram Keychain');
  const [colors, setColors] = useState('');
  const [notes, setNotes] = useState('');
  const [lastMessage, setLastMessage] = useState('');
  const [lastCustomer, setLastCustomer] = useState('');

  const handleClose = () => {
    setSubmitted(false);
    onClose();
  };

  useEscapeKey(isOpen, handleClose);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const message = [
      `Hello ${STORE_NAME}! I'd like to request a custom crochet piece:`,
      '',
      `Name & Contact: ${name.trim()}`,
      `Item Type: ${itemType}`,
      `Preferred Colors: ${colors.trim() || 'Open to suggestions'}`,
      `Details / Message: ${notes.trim() || 'None'}`,
    ].join('\n');

    setLastMessage(message);
    setLastCustomer(name.trim());
    openWhatsApp(message);
    const nowIso = new Date().toISOString();
    void createOrderInStore({
      id: `ord-${Date.now()}`,
      orderNumber: `#HK-C${Math.floor(100 + Math.random() * 900)}`,
      orderType: 'custom',
      customerName: name.trim(),
      phone: name.trim(),
      email: 'WhatsApp Custom Request',
      address: 'To be confirmed over WhatsApp',
      items: [
        {
          name: `Custom: ${itemType}`,
          color: colors.trim() || 'Open to suggestions',
          quantity: 1,
          price: 0,
        },
      ],
      subtotal: 0,
      discount: 0,
      shipping: 0,
      total: 0,
      status: 'new',
      customNotes: notes.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setSubmitted(true);
    setName('');
    setColors('');
    setNotes('');
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-card"
        style={{ width: 'min(520px, 100%)', padding: '30px' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Request a Custom Crochet Piece"
      >
        <button type="button" className="modal-close" onClick={handleClose} aria-label="Close">
          <X size={18} />
        </button>

        {submitted ? (
          <div style={{ textAlign: 'center', padding: '24px 8px' }}>
            <CheckCircle2 size={48} color="#D96E83" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontFamily: 'var(--font-display)', color: 'var(--brown)' }}>
              Custom Request Ready!
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', margin: '10px 0 20px' }}>
              Thank you, {lastCustomer || 'dear'}! Your custom <strong>{itemType}</strong> request
              has been formatted for WhatsApp so our studio can share yarn swatches &amp; timeline.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {lastMessage && (
                <button
                  type="button"
                  className="btn btn-brown"
                  onClick={() => openWhatsApp(lastMessage)}
                >
                  <MessageCircle size={16} /> Send on WhatsApp
                </button>
              )}
              <button type="button" className="btn btn-pink" onClick={handleClose}>
                Back to Store
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form-grid">
            <div>
              <span
                className="eyebrow"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Sparkles size={13} /> Made Just For You
              </span>
              <h2 style={{ fontFamily: 'var(--font-display)', color: 'var(--brown)' }}>
                Request a Custom Crochet Piece
              </h2>
            </div>

            <div className="field">
              <label htmlFor="custom-name">Your Name &amp; WhatsApp</label>
              <input
                id="custom-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Riya · +91 98xxxxxx10"
              />
            </div>

            <div className="field">
              <label htmlFor="custom-type">What would you like us to crochet?</label>
              <select
                id="custom-type"
                value={itemType}
                onChange={(e) => setItemType(e.target.value)}
              >
                <option>Monogram Keychain</option>
                <option>Custom Flower Bouquet</option>
                <option>Baby Gift Hamper</option>
                <option>Amigurumi Character Plush</option>
                <option>Coaster / Table Runner Set</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="custom-colors">Preferred Yarn Colors</label>
              <input
                id="custom-colors"
                value={colors}
                onChange={(e) => setColors(e.target.value)}
                placeholder="e.g. Blush Pink, Cream, Sage Green"
              />
            </div>

            <div className="field">
              <label htmlFor="custom-notes">Custom Letter, Size, or Gift Message</label>
              <textarea
                id="custom-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tell us the initials, occasion, or delivery date..."
              />
            </div>

            <button type="submit" className="btn btn-brown">
              <MessageCircle size={16} /> Send Custom Request on WhatsApp
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
