import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'making'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type OrderType = 'standard' | 'custom';

export interface AdminOrderItem {
  name: string;
  color: string;
  quantity: number;
  price: number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  orderType: OrderType;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  items: AdminOrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  cancelReason?: string;
  customNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; bg: string; color: string; border: string }
> = {
  new: {
    label: 'New Order',
    bg: '#FCEEEF',
    color: '#B8425B',
    border: '#F2C6CF',
  },
  confirmed: {
    label: 'Confirmed',
    bg: '#EEF4FF',
    color: '#2B59A2',
    border: '#C9DAFA',
  },
  making: {
    label: 'In Making',
    bg: '#FFF6E5',
    color: '#9A5B13',
    border: '#F5DCB0',
  },
  shipped: {
    label: 'Shipped',
    bg: '#F1EEFF',
    color: '#5B3FA6',
    border: '#D6CCF7',
  },
  delivered: {
    label: 'Delivered',
    bg: '#EAF7EE',
    color: '#216E39',
    border: '#BCE3C8',
  },
  cancelled: {
    label: 'Cancelled',
    bg: '#F7ECEC',
    color: '#8E2B2B',
    border: '#E5C3C3',
  },
};

const STORAGE_KEY = 'hunarkaar_admin_orders_v1';

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

export const DEMO_ADMIN_ORDERS: AdminOrder[] = [
  {
    id: 'ord-1048',
    orderNumber: '#HK-1048',
    orderType: 'standard',
    customerName: 'Ananya Sharma',
    phone: '+91 98290 44120',
    email: 'ananya.s@example.com',
    address: '42, Malviya Nagar, Jaipur, Rajasthan 302017',
    items: [
      { name: 'Sunflower Tote Bag', color: 'Buttercream', quantity: 1, price: 899 },
      { name: 'Tulip Coaster Set', color: 'Blush Pink', quantity: 1, price: 349 },
    ],
    subtotal: 1248,
    discount: 125,
    shipping: 0,
    total: 1123,
    status: 'new',
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
  },
  {
    id: 'ord-1047',
    orderNumber: '#HK-1047',
    orderType: 'custom',
    customerName: 'Riya Patel',
    phone: '+91 97123 88210',
    email: 'WhatsApp Custom Request',
    address: 'Navrangpura, Ahmedabad, Gujarat 380009',
    items: [
      { name: 'Custom: Monogram Keychain', color: 'Sage & Cream', quantity: 2, price: 299 },
    ],
    subtotal: 598,
    discount: 0,
    shipping: 69,
    total: 667,
    status: 'new',
    customNotes: 'Initials "R" & "K" in gold thread border, gift wrap needed.',
    createdAt: hoursAgo(5),
    updatedAt: hoursAgo(5),
  },
  {
    id: 'ord-1046',
    orderNumber: '#HK-1046',
    orderType: 'standard',
    customerName: 'Meera Nair',
    phone: '+91 98451 22019',
    email: 'meera.nair@example.com',
    address: '18, Indiranagar 2nd Stage, Bengaluru 560038',
    items: [
      { name: 'Cozy Granny Square Cardigan', color: 'Warm Oat', quantity: 1, price: 2199 },
    ],
    subtotal: 2199,
    discount: 0,
    shipping: 0,
    total: 2199,
    status: 'making',
    createdAt: hoursAgo(28),
    updatedAt: hoursAgo(12),
  },
  {
    id: 'ord-1045',
    orderNumber: '#HK-1045',
    orderType: 'standard',
    customerName: 'Kavya Verma',
    phone: '+91 99102 67341',
    email: 'kavya.v@example.com',
    address: 'Sector 15, Noida, Uttar Pradesh 201301',
    items: [
      { name: 'Daisy Bucket Hat', color: 'Lavender Mist', quantity: 1, price: 699 },
    ],
    subtotal: 699,
    discount: 0,
    shipping: 69,
    total: 768,
    status: 'cancelled',
    cancelReason: 'Customer requested cancellation — wanted delivery within 2 days.',
    createdAt: hoursAgo(40),
    updatedAt: hoursAgo(30),
  },
  {
    id: 'ord-1044',
    orderNumber: '#HK-1044',
    orderType: 'standard',
    customerName: 'Sneha Joshi',
    phone: '+91 98220 11904',
    email: 'sneha.j@example.com',
    address: 'Kothrud, Pune, Maharashtra 411038',
    items: [
      { name: 'Strawberry Plushie', color: 'Berry Red', quantity: 2, price: 449 },
      { name: 'Mini Rose Bouquet', color: 'Soft Peach', quantity: 1, price: 549 },
    ],
    subtotal: 1447,
    discount: 145,
    shipping: 0,
    total: 1302,
    status: 'shipped',
    createdAt: hoursAgo(65),
    updatedAt: hoursAgo(18),
  },
  {
    id: 'ord-1043',
    orderNumber: '#HK-1043',
    orderType: 'standard',
    customerName: 'Pooja Malhotra',
    phone: '+91 98111 55392',
    email: 'pooja.m@example.com',
    address: 'Greater Kailash I, New Delhi 110048',
    items: [
      { name: 'Pastel Patchwork Cushion', color: 'Blush & Cream', quantity: 2, price: 799 },
    ],
    subtotal: 1598,
    discount: 0,
    shipping: 0,
    total: 1598,
    status: 'delivered',
    createdAt: hoursAgo(120),
    updatedAt: hoursAgo(48),
  },
  {
    id: 'ord-1042',
    orderNumber: '#HK-1042',
    orderType: 'standard',
    customerName: 'Diya Kulkarni',
    phone: '+91 97654 32109',
    email: 'diya.k@example.com',
    address: 'Bandra West, Mumbai 400050',
    items: [
      { name: 'Heart Bow Hair Clip', color: 'Rose Pink', quantity: 3, price: 199 },
    ],
    subtotal: 597,
    discount: 0,
    shipping: 69,
    total: 666,
    status: 'cancelled',
    cancelReason: 'Duplicate order placed by mistake.',
    createdAt: hoursAgo(140),
    updatedAt: hoursAgo(135),
  },
];

export function loadAdminOrders(): AdminOrder[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_ADMIN_ORDERS));
      return DEMO_ADMIN_ORDERS;
    }
    const parsed = JSON.parse(raw) as AdminOrder[];
    return Array.isArray(parsed) ? parsed : DEMO_ADMIN_ORDERS;
  } catch {
    return DEMO_ADMIN_ORDERS;
  }
}

export function saveAdminOrders(orders: AdminOrder[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // ignore storage errors
  }
}

export function addOrderToAdminStore(order: AdminOrder): void {
  const existing = loadAdminOrders();
  saveAdminOrders([order, ...existing]);
}

export function resetDemoAdminOrders(): AdminOrder[] {
  saveAdminOrders(DEMO_ADMIN_ORDERS);
  return DEMO_ADMIN_ORDERS;
}

interface SupabaseOrderRow {
  id: string;
  order_number: string;
  order_type: OrderType;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  items: AdminOrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  cancel_reason: string | null;
  custom_notes: string | null;
  created_at: string;
  updated_at: string;
}

function mapRowToOrder(row: SupabaseOrderRow): AdminOrder {
  return {
    id: row.id,
    orderNumber: row.order_number,
    orderType: row.order_type,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email,
    address: row.address,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: row.subtotal,
    discount: row.discount,
    shipping: row.shipping,
    total: row.total,
    status: row.status,
    cancelReason: row.cancel_reason ?? undefined,
    customNotes: row.custom_notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchAdminOrders(): Promise<AdminOrder[]> {
  if (!isSupabaseConfigured || !supabase) {
    return loadAdminOrders();
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data as SupabaseOrderRow[]).map(mapRowToOrder);
}

export async function createOrderInStore(order: AdminOrder): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    addOrderToAdminStore(order);
    return;
  }

  const { error } = await supabase.from('orders').insert({
    order_number: order.orderNumber,
    order_type: order.orderType,
    customer_name: order.customerName,
    phone: order.phone,
    email: order.email,
    address: order.address,
    items: order.items,
    subtotal: order.subtotal,
    discount: order.discount,
    shipping: order.shipping,
    total: order.total,
    status: 'new',
    custom_notes: order.customNotes ?? null,
  });

  if (error) {
    console.error('Failed to save order to Supabase:', error.message);
    addOrderToAdminStore(order);
  }
}

export async function updateOrderStatusInStore(
  orderId: string,
  nextStatus: OrderStatus,
  reason?: string
): Promise<AdminOrder | null> {
  if (!isSupabaseConfigured || !supabase) {
    const existing = loadAdminOrders();
    let updatedOrder: AdminOrder | null = null;
    const nextOrders = existing.map((order) => {
      if (order.id !== orderId) return order;
      updatedOrder = {
        ...order,
        status: nextStatus,
        cancelReason:
          nextStatus === 'cancelled'
            ? reason?.trim() || order.cancelReason || 'Cancelled by admin'
            : undefined,
        updatedAt: new Date().toISOString(),
      };
      return updatedOrder;
    });
    saveAdminOrders(nextOrders);
    return updatedOrder;
  }

  const cancelReason =
    nextStatus === 'cancelled' ? reason?.trim() || 'Cancelled by admin' : null;

  const { data, error } = await supabase
    .from('orders')
    .update({
      status: nextStatus,
      cancel_reason: cancelReason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapRowToOrder(data as SupabaseOrderRow);
}
