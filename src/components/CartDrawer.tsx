import { useState, type FormEvent } from 'react';
import {
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { Product } from '../data/products';
import {
  COUPON_CODE,
  COUPON_DISCOUNT_RATE,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
  STORE_NAME,
  openWhatsApp,
} from '../config';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { createOrderInStore } from '../data/adminOrders';
import type { OrderConfirmationData } from './OrderConfirmationPage';

export interface CartItem {
  product: Product;
  color: string;
  quantity: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (id: string, color: string, delta: number) => void;
  onRemove: (id: string, color: string) => void;
  onClearCart: () => void;
  onOrderConfirmed: (order: OrderConfirmationData) => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onClearCart,
  onOrderConfirmed,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const handleClose = () => {
    setStep('cart');
    onClose();
  };

  useEscapeKey(isOpen, handleClose);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const discount = appliedCoupon ? Math.round(subtotal * COUPON_DISCOUNT_RATE) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shipping =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : SHIPPING_FEE;
  const total = discountedSubtotal + shipping;
  const progress = Math.min(
    100,
    Math.round((discountedSubtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const handleApplyCoupon = () => {
    const normalized = couponInput.trim().toUpperCase();
    if (!normalized) return;
    if (normalized === COUPON_CODE) {
      setAppliedCoupon(COUPON_CODE);
      setCouponError(null);
      setCouponInput('');
    } else {
      setCouponError(`Invalid code. Use ${COUPON_CODE} for 10% off.`);
    }
  };

  const buildOrderMessage = (orderNumber: string) => {
    const itemLines = items
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.product.name} (${item.color}) × ${item.quantity} = ₹${
            item.product.price * item.quantity
          }`
      )
      .join('\n');

    const lines = [
      `Hello ${STORE_NAME}! I would like to place a crochet order (${orderNumber}):`,
      '',
      `*Items:*`,
      itemLines,
      '',
      `Subtotal: ₹${subtotal}`,
      ...(discount > 0 ? [`Discount (${appliedCoupon}): -₹${discount}`] : []),
      `Shipping: ${shipping === 0 ? 'FREE' : `₹${shipping}`}`,
      `*Total: ₹${total}*`,
      '',
      `*Delivery Details:*`,
      `Name: ${customerName.trim()}`,
      `Phone: ${phone.trim()}`,
      `Email: ${email.trim()}`,
      `Address: ${address.trim()}`,
    ];

    return lines.join('\n');
  };

  const handlePlaceOrder = (e: FormEvent) => {
    e.preventDefault();
    const orderNumber = `#HK-${Math.floor(1000 + Math.random() * 9000)}`;
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const message = buildOrderMessage(orderNumber);

    const confirmationData: OrderConfirmationData = {
      orderNumber,
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      itemCount,
      total,
      shipping,
      whatsappMessage: message,
    };

    openWhatsApp(message);
    const nowIso = new Date().toISOString();
    void createOrderInStore({
      id: `ord-${Date.now()}`,
      orderNumber,
      orderType: 'standard',
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      items: items.map((item) => ({
        name: item.product.name,
        color: item.color,
        quantity: item.quantity,
        price: item.product.price,
      })),
      subtotal,
      discount,
      shipping,
      total,
      status: 'new',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    onClearCart();
    setCustomerName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setCouponInput('');
    setAppliedCoupon(null);
    setCouponError(null);
    setStep('cart');
    onClose();
    onOrderConfirmed(confirmationData);
  };

  return (
    <div className="overlay" onClick={handleClose}>
      <aside
        className="drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="Shopping Bag"
        role="dialog"
        aria-modal="true"
      >
        <div className="drawer-header">
          <h2>{step === 'cart' ? 'Your Crochet Bag' : 'Delivery Details'}</h2>
          <button type="button" className="icon-btn" onClick={handleClose} aria-label="Close bag">
            <X size={20} />
          </button>
        </div>

        {step === 'cart' && (
          <>
            <div className="shipping-bar">
              {discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? (
                <span>
                  You unlocked <strong>FREE shipping</strong> on this order!
                </span>
              ) : (
                <span>
                  Add <strong>₹{FREE_SHIPPING_THRESHOLD - discountedSubtotal}</strong> more for free
                  shipping
                </span>
              )}
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="drawer-body">
              {items.length === 0 ? (
                <div className="empty-state">
                  <ShoppingBag size={36} style={{ margin: '0 auto 12px', opacity: 0.45 }} />
                  <p>Your crochet bag is empty. Add some handmade goodness!</p>
                </div>
              ) : (
                items.map((item) => (
                  <div className="cart-item" key={`${item.product.id}-${item.color}`}>
                    <img src={item.product.image} alt={item.product.name} />
                    <div className="cart-item-info">
                      <h4>{item.product.name}</h4>
                      <div className="cart-item-color">Shade: {item.color}</div>
                      <div className="qty-row">
                        <div className="qty-controls">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.color, -1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.id, item.color, 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <strong>₹{item.product.price * item.quantity}</strong>
                        <button
                          type="button"
                          onClick={() => onRemove(item.product.id, item.color)}
                          aria-label="Remove item"
                          style={{ color: '#9B7A6F' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="drawer-footer">
                <div className="coupon-box">
                  {appliedCoupon ? (
                    <div className="coupon-applied">
                      <span>
                        Code <strong>{appliedCoupon}</strong> applied (10% off)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponError(null);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="coupon-input-group">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value);
                            if (couponError) setCouponError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleApplyCoupon();
                            }
                          }}
                          placeholder={`Promo code (e.g. ${COUPON_CODE})`}
                          aria-label="Promo code"
                        />
                        <button type="button" className="btn btn-outline" onClick={handleApplyCoupon}>
                          Apply
                        </button>
                      </div>
                      {couponError && <p className="coupon-error">{couponError}</p>}
                    </>
                  )}
                </div>

                <div className="subtotal-row">
                  <span>Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                {discount > 0 && (
                  <div
                    className="subtotal-row"
                    style={{ fontSize: '0.84rem', fontWeight: 600, color: '#D96E83' }}
                  >
                    <span>Discount ({appliedCoupon})</span>
                    <span>-₹{discount}</span>
                  </div>
                )}
                <div className="subtotal-row" style={{ fontSize: '0.84rem', fontWeight: 500 }}>
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-brown"
                  style={{ width: '100%' }}
                  onClick={() => setStep('checkout')}
                >
                  Proceed to Checkout · ₹{total}
                </button>
              </div>
            )}
          </>
        )}

        {step === 'checkout' && items.length > 0 && (
          <form className="drawer-body" onSubmit={handlePlaceOrder}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="cust-name">Full Name</label>
                <input
                  id="cust-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                />
              </div>
              <div className="field">
                <label htmlFor="cust-phone">WhatsApp / Phone Number</label>
                <input
                  id="cust-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter your 10-digit WhatsApp number"
                />
              </div>
              <div className="field">
                <label htmlFor="cust-email">Email Address</label>
                <input
                  id="cust-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                />
              </div>
              <div className="field">
                <label htmlFor="cust-address">Delivery Address & Pincode</label>
                <textarea
                  id="cust-address"
                  rows={3}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter house/flat no, street, city & pincode"
                />
              </div>
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button type="submit" className="btn btn-brown" style={{ width: '100%' }}>
                <MessageCircle size={16} /> Order on WhatsApp · ₹{total}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%' }}
                onClick={() => setStep('cart')}
              >
                Back to Bag
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
