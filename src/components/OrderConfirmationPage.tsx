import { ArrowLeft, MessageCircle } from 'lucide-react';
import { STORE_PHONE_DISPLAY, openWhatsApp } from '../config';

export interface OrderConfirmationData {
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  itemCount: number;
  total: number;
  shipping: number;
  whatsappMessage: string;
}

interface OrderConfirmationPageProps {
  order: OrderConfirmationData;
  onContinueShopping: () => void;
}

export function OrderConfirmationPage({
  order,
  onContinueShopping,
}: OrderConfirmationPageProps) {
  return (
    <main className="order-confirm-page">
      <div className="container">
        <nav className="order-breadcrumb" aria-label="Breadcrumb">
          <button type="button" className="order-breadcrumb-link" onClick={onContinueShopping}>
            <ArrowLeft size={14} /> Main page
          </button>
          <span aria-hidden="true">|</span>
          <span>Cart</span>
          <span aria-hidden="true">|</span>
          <strong>Order Confirmed</strong>
        </nav>

        <div className="order-confirm-grid">
          <div className="order-confirm-visual">
            <img
              src="/images/banner-giftbox.jpg"
              alt="Hunarkaar handmade crochet gift box with Thank You card"
            />
          </div>

          <div className="order-confirm-summary">
            <h1 className="order-confirm-title">
              Thank you for <br />
              your order, {order.customerName}
            </h1>
            <p className="order-confirm-subtitle">
              Your order has been placed successfully. Your details are ready on WhatsApp and
              dispatch updates will be shared on <strong>{order.email}</strong> &amp;{' '}
              <strong>{order.phone}</strong>.
            </p>

            <div className="order-details-card">
              <h2>Order details</h2>

              <div className="order-detail-row">
                <span>Order number</span>
                <strong>{order.orderNumber}</strong>
              </div>
              <div className="order-detail-row">
                <span>Order total</span>
                <strong>₹{order.total}</strong>
              </div>
              <div className="order-detail-row">
                <span>Items</span>
                <strong>
                  {order.itemCount} handmade {order.itemCount === 1 ? 'piece' : 'pieces'}
                </strong>
              </div>
              <div className="order-detail-row">
                <span>Delivery</span>
                <strong>
                  {order.shipping === 0
                    ? 'Complimentary free delivery'
                    : `₹${order.shipping} · Pan-India delivery`}
                </strong>
              </div>
              <div className="order-detail-row">
                <span>Estimated dispatch</span>
                <strong>2–4 business days</strong>
              </div>
            </div>

            <div className="order-confirm-actions">
              <button type="button" className="btn btn-brown" onClick={onContinueShopping}>
                Continue Shopping
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => openWhatsApp(order.whatsappMessage)}
              >
                <MessageCircle size={16} /> Open WhatsApp Order
              </button>
            </div>

            <p className="order-support-note">
              Questions about your order? Contact us at {STORE_PHONE_DISPLAY} and include order{' '}
              {order.orderNumber}.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
