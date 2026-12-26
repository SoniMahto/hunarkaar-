import { X } from 'lucide-react';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { STORE_EMAIL, STORE_NAME, STORE_PHONE_DISPLAY } from '../config';

export type PolicyType = 'care' | 'shipping' | 'returns' | 'privacy' | 'terms';

interface PolicyModalProps {
  policy: PolicyType | null;
  onClose: () => void;
}

const POLICY_CONTENT: Record<
  PolicyType,
  { eyebrow: string; title: string; points: string[] }
> = {
  care: {
    eyebrow: 'Yarn Care Guide',
    title: 'Care Instructions',
    points: [
      'Hand wash gently in cool or lukewarm water using a mild liquid detergent.',
      'Do not wring, twist, or scrub crocheted stitches — gently press out excess water in a clean towel.',
      'Dry flat in shade away from direct harsh sunlight to preserve natural yarn colors and shape.',
      'Avoid machine washing, tumble drying, or ironing directly on plushies and delicate florals.',
    ],
  },
  shipping: {
    eyebrow: 'Pan-India Dispatch',
    title: 'Shipping & Delivery',
    points: [
      'Ready-to-ship pieces are dispatched within 2–3 business days from our Jaipur studio.',
      'Custom & made-to-order creations typically take 5–8 days of handcrafting before dispatch.',
      'Enjoy FREE shipping on all orders above ₹999 (₹69 flat shipping below ₹999).',
      'Tracking details are shared directly on your WhatsApp number once your parcel is shipped.',
    ],
  },
  returns: {
    eyebrow: 'Handmade Promise',
    title: 'Return & Exchange Policy',
    points: [
      'Because every piece is handcrafted, slight variations in stitch and size are part of its charm.',
      'If your order arrives damaged or incorrect, please share an unboxing photo/video within 48 hours of delivery for a free replacement or refund.',
      'Customised monogram pieces and bespoke color orders are non-returnable unless damaged in transit.',
    ],
  },
  privacy: {
    eyebrow: 'Your Data',
    title: 'Privacy Policy',
    points: [
      `${STORE_NAME} collects only the name, phone number, and delivery address you share to fulfill your crochet orders.`,
      'Your cart and wishlist preferences are saved locally in your browser (localStorage) for convenience.',
      `We never sell or share your personal details with third-party marketers. For data requests, email ${STORE_EMAIL}.`,
    ],
  },
  terms: {
    eyebrow: 'Store Guidelines',
    title: 'Terms of Service',
    points: [
      'All prices are listed in Indian Rupees (₹) and include complimentary eco-friendly gift wrapping.',
      'Custom order timelines are confirmed over WhatsApp before we begin crocheting your piece.',
      `For bulk gifting or urgent delivery enquiries, reach out at ${STORE_PHONE_DISPLAY} or ${STORE_EMAIL}.`,
    ],
  },
};

export function PolicyModal({ policy, onClose }: PolicyModalProps) {
  useEscapeKey(Boolean(policy), onClose);

  if (!policy) return null;

  const content = POLICY_CONTENT[policy];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        style={{ width: 'min(540px, 100%)', padding: '30px' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="policy-modal-title"
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close policy">
          <X size={18} />
        </button>

        <span className="eyebrow">{content.eyebrow}</span>
        <h2
          id="policy-modal-title"
          style={{ fontFamily: 'var(--font-display)', color: 'var(--brown)', marginBottom: '14px' }}
        >
          {content.title}
        </h2>

        <ul className="policy-list">
          {content.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>

        <div style={{ marginTop: '22px', display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-brown" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
