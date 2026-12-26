export const STORE_NAME = 'Hunarkaar';
export const STORE_EMAIL = 'hello@hunarkaar.in';
export const STORE_PHONE_DISPLAY = '+91 78630 00821';
export const STORE_WHATSAPP_NUMBER = '917863000821';
export const STORE_INSTAGRAM_URL =
  'https://www.instagram.com/hunarkaar_?hvrq=ODQ0OGViejVkYmdz';
export const COUPON_CODE = 'HUNAR10';
export const COUPON_DISCOUNT_RATE = 0.1;
export const FREE_SHIPPING_THRESHOLD = 999;
export const SHIPPING_FEE = 69;

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(message: string): void {
  window.open(buildWhatsAppUrl(message), '_blank', 'noopener,noreferrer');
}
