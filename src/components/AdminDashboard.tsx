import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FolderKanban,
  IndianRupee,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import {
  ORDER_STATUS_META,
  fetchAdminOrders,
  loadAdminOrders,
  resetDemoAdminOrders,
  updateOrderStatusInStore,
  type AdminOrder,
  type OrderStatus,
  type OrderType,
} from '../data/adminOrders';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { STORE_NAME } from '../config';
import { useEscapeKey } from '../hooks/useEscapeKey';
import type { CategoryTile, Product } from '../data/products';
import { AdminCatalogSection } from './AdminCatalogSection';

interface AdminDashboardProps {
  onBackToStore: () => void;
  products: Product[];
  categories: CategoryTile[];
  onCatalogUpdated: (next: { categories?: CategoryTile[]; products?: Product[] }) => void;
}

const ALL_STATUSES: OrderStatus[] = [
  'new',
  'confirmed',
  'making',
  'shipped',
  'delivered',
  'cancelled',
];

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function AdminDashboard({
  onBackToStore,
  products,
  categories,
  onCatalogUpdated,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'categories'>('orders');
  const [orders, setOrders] = useState<AdminOrder[]>(() =>
    isSupabaseConfigured ? [] : loadAdminOrders()
  );
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | OrderType>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelReasonDraft, setCancelReasonDraft] = useState('');

  const refreshOrders = useCallback(async () => {
    setIsLoadingOrders(true);
    setOrdersError(null);
    try {
      const data = await fetchAdminOrders();
      setOrders(data);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to load orders.');
    } finally {
      setIsLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthChecking(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setAuthChecking(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || session) {
      void refreshOrders();
    }
  }, [session, refreshOrders]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setIsLoggingIn(true);
    setLoginError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim(),
      password: loginPassword,
    });
    if (error) {
      setLoginError(error.message);
    } else {
      setLoginPassword('');
    }
    setIsLoggingIn(false);
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setOrders([]);
    setSelectedOrderId(null);
  };

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  useEscapeKey(Boolean(selectedOrder), () => setSelectedOrderId(null));

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const newOrders = orders.filter((o) => o.status === 'new').length;
    const activeOrders = orders.filter((o) =>
      ['confirmed', 'making', 'shipped'].includes(o.status)
    ).length;
    const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;
    const cancelledOrders = orders.filter((o) => o.status === 'cancelled');
    const netRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const deliveredRevenue = orders
      .filter((o) => o.status === 'delivered')
      .reduce((sum, o) => sum + o.total, 0);
    const cancelledAmount = cancelledOrders.reduce((sum, o) => sum + o.total, 0);

    return {
      totalOrders,
      newOrders,
      activeOrders,
      deliveredOrders,
      cancelledCount: cancelledOrders.length,
      netRevenue,
      deliveredRevenue,
      cancelledAmount,
    };
  }, [orders]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: orders.length,
      new: 0,
      confirmed: 0,
      making: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const order of orders) {
      counts[order.status] += 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (typeFilter !== 'all' && order.orderType !== typeFilter) return false;
      if (!q) return true;
      const inItems = order.items.some((i) => i.name.toLowerCase().includes(q));
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        inItems
      );
    });
  }, [orders, searchQuery, statusFilter, typeFilter]);

  const updateOrderStatus = async (
    orderId: string,
    nextStatus: OrderStatus,
    reason?: string
  ) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: nextStatus,
              cancelReason:
                nextStatus === 'cancelled'
                  ? reason?.trim() || order.cancelReason || 'Cancelled by admin'
                  : undefined,
              updatedAt: new Date().toISOString(),
            }
          : order
      )
    );
    try {
      const updated = await updateOrderStatusInStore(orderId, nextStatus, reason);
      if (updated) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      }
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to update order status.');
      void refreshOrders();
    }
  };

  const handleOpenOrder = (order: AdminOrder) => {
    setSelectedOrderId(order.id);
    setCancelReasonDraft(order.cancelReason ?? '');
  };

  const handleExportCsv = () => {
    const headers = [
      'Order Number',
      'Date',
      'Type',
      'Status',
      'Customer',
      'Phone',
      'Address',
      'Items',
      'Total (INR)',
      'Cancel Reason',
    ];
    const rows = filteredOrders.map((o) => [
      o.orderNumber,
      formatDate(o.createdAt),
      o.orderType,
      ORDER_STATUS_META[o.status].label,
      o.customerName,
      o.phone,
      o.address.replace(/\n/g, ' '),
      o.items.map((i) => `${i.name} (${i.color}) x${i.quantity}`).join('; '),
      String(o.total),
      o.cancelReason ?? '',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hunarkaar-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleResetDemo = () => {
    const fresh = resetDemoAdminOrders();
    setOrders(fresh);
    setSelectedOrderId(null);
  };

  const openCustomerWhatsApp = (order: AdminOrder) => {
    const waDigits = normalizePhoneForWhatsApp(order.phone);
    if (!waDigits) return;
    const statusLabel = ORDER_STATUS_META[order.status].label;
    const text = `Hello ${order.customerName}! Update from ${STORE_NAME} regarding your order ${order.orderNumber}: Current status is *${statusLabel}*.`;
    window.open(
      `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  if (authChecking) {
    return (
      <main className="admin-page">
        <div className="container">
          <div className="admin-auth-card">
            <p>Checking admin session...</p>
          </div>
        </div>
      </main>
    );
  }

  if (isSupabaseConfigured && !session) {
    return (
      <main className="admin-page">
        <div className="container">
          <div className="admin-auth-card">
            <div className="admin-auth-icon">
              <Lock size={24} />
            </div>
            <h1>{STORE_NAME} Admin Login</h1>
            <p className="admin-sub-note">
              Sign in with your Supabase admin email &amp; password to view and manage live orders.
            </p>
            <form onSubmit={handleLogin} className="form-grid" style={{ marginTop: '18px' }}>
              <div className="field">
                <label htmlFor="admin-email">Admin Email</label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="admin@hunarkaar.in"
                />
              </div>
              <div className="field">
                <label htmlFor="admin-password">Password</label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              {loginError && <p className="admin-auth-error">{loginError}</p>}
              <button type="submit" className="btn btn-brown" disabled={isLoggingIn}>
                {isLoggingIn ? 'Signing in...' : 'Sign In to Admin Panel'}
              </button>
              <button type="button" className="btn btn-outline" onClick={onBackToStore}>
                <ArrowLeft size={16} /> Back to Store
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <div className="container">
        {/* Top Bar */}
        <header className="admin-topbar">
          <div>
            <div className="admin-badge-row">
              <span className="admin-pill">
                {isSupabaseConfigured
                  ? 'Live Supabase Connected'
                  : 'Local Prototype · Add .env.local for Live Supabase'}
              </span>
              <span className="admin-sub-note">
                {isSupabaseConfigured
                  ? `Signed in as ${session?.user.email ?? 'Admin'}`
                  : 'New store & custom orders placed on this browser appear here automatically'}
              </span>
            </div>
            <h1 className="admin-title">{STORE_NAME} Store Admin</h1>
          </div>

          <div className="admin-topbar-actions">
            {activeTab === 'orders' && (
              <button type="button" className="btn btn-outline" onClick={handleExportCsv}>
                <Download size={16} /> Export CSV
              </button>
            )}
            {isSupabaseConfigured ? (
              <>
                {activeTab === 'orders' && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => void refreshOrders()}
                    disabled={isLoadingOrders}
                  >
                    <RefreshCw size={16} /> {isLoadingOrders ? 'Syncing...' : 'Refresh'}
                  </button>
                )}
                <button type="button" className="btn btn-outline" onClick={handleLogout}>
                  <LogOut size={16} /> Sign Out
                </button>
              </>
            ) : (
              activeTab === 'orders' && (
                <button type="button" className="btn btn-outline" onClick={handleResetDemo}>
                  <RotateCcw size={16} /> Reset Demo
                </button>
              )
            )}
            <button type="button" className="btn btn-brown" onClick={onBackToStore}>
              <ArrowLeft size={16} /> Back to Store
            </button>
          </div>
        </header>

        <nav className="admin-section-tabs" aria-label="Admin sections">
          <button
            type="button"
            className={`admin-section-tab ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <Package size={16} /> Orders &amp; Hisab ({orders.length})
          </button>
          <button
            type="button"
            className={`admin-section-tab ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <ShoppingBag size={16} /> Products ({products.length})
          </button>
          <button
            type="button"
            className={`admin-section-tab ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            <FolderKanban size={16} /> Categories ({categories.length})
          </button>
        </nav>

        {activeTab !== 'orders' ? (
          <AdminCatalogSection
            mode={activeTab}
            products={products}
            categories={categories}
            onCatalogUpdated={onCatalogUpdated}
          />
        ) : (
          <>

        {ordersError && (
          <div className="admin-error-banner" role="alert">
            <span>{ordersError}</span>
            <button type="button" onClick={() => void refreshOrders()}>
              Retry
            </button>
          </div>
        )}

        {/* Summary / Hisab Cards */}
        <section className="admin-stats-grid" aria-label="Order summary">
          <div className="admin-stat-card">
            <div className="admin-stat-head">
              <span>Total Orders</span>
              <Package size={18} />
            </div>
            <strong className="admin-stat-value">{stats.totalOrders}</strong>
            <span className="admin-stat-foot">All recorded orders</span>
          </div>

          <div className="admin-stat-card is-highlight">
            <div className="admin-stat-head">
              <span>New Orders</span>
              <Clock size={18} />
            </div>
            <strong className="admin-stat-value">{stats.newOrders}</strong>
            <span className="admin-stat-foot">Waiting for confirmation</span>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-head">
              <span>In Progress / Shipped</span>
              <Truck size={18} />
            </div>
            <strong className="admin-stat-value">{stats.activeOrders}</strong>
            <span className="admin-stat-foot">Confirmed, making, or shipped</span>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-head">
              <span>Delivered</span>
              <CheckCircle2 size={18} />
            </div>
            <strong className="admin-stat-value">{stats.deliveredOrders}</strong>
            <span className="admin-stat-foot">₹{stats.deliveredRevenue} settled</span>
          </div>

          <div className="admin-stat-card is-danger">
            <div className="admin-stat-head">
              <span>Cancelled</span>
              <XCircle size={18} />
            </div>
            <strong className="admin-stat-value">{stats.cancelledCount}</strong>
            <span className="admin-stat-foot">₹{stats.cancelledAmount} cancelled value</span>
          </div>

          <div className="admin-stat-card is-revenue">
            <div className="admin-stat-head">
              <span>Net Hisab (Active + Done)</span>
              <IndianRupee size={18} />
            </div>
            <strong className="admin-stat-value">₹{stats.netRevenue}</strong>
            <span className="admin-stat-foot">Excludes cancelled orders</span>
          </div>
        </section>

        {/* Filters */}
        <section className="admin-controls-card">
          <div className="admin-search-row">
            <div className="admin-search-box">
              <Search size={16} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order # (e.g. #HK-1048), customer name, phone, or item..."
                aria-label="Search orders"
              />
            </div>

            <select
              className="admin-type-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | OrderType)}
              aria-label="Filter by order type"
            >
              <option value="all">All Order Types</option>
              <option value="standard">Standard Store Orders</option>
              <option value="custom">Custom Orders</option>
            </select>
          </div>

          <div className="admin-status-tabs" role="tablist" aria-label="Filter by status">
            <button
              type="button"
              className={`admin-status-tab ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              All ({statusCounts.all})
            </button>
            {ALL_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                className={`admin-status-tab ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {ORDER_STATUS_META[st].label} ({statusCounts[st]})
              </button>
            ))}
          </div>
        </section>

        {/* Orders Table */}
        <section className="admin-table-card">
          {filteredOrders.length === 0 ? (
            <div className="admin-empty-state">
              <Package size={36} />
              <h3>No matching orders found</h3>
              <p>Try clearing your search or switching the status filter.</p>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Quick Update</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => {
                    const meta = ORDER_STATUS_META[order.status];
                    const itemSummary =
                      order.items.length === 1
                        ? `${order.items[0].name} × ${order.items[0].quantity}`
                        : `${order.items[0].name} + ${order.items.length - 1} more`;
                    return (
                      <tr
                        key={order.id}
                        className="admin-table-row"
                        onClick={() => handleOpenOrder(order)}
                      >
                        <td>
                          <div className="admin-order-num">
                            <strong>{order.orderNumber}</strong>
                            {order.orderType === 'custom' && (
                              <span className="admin-custom-tag">
                                <Sparkles size={11} /> Custom
                              </span>
                            )}
                          </div>
                          <span className="admin-muted-small">{formatDate(order.createdAt)}</span>
                        </td>
                        <td>
                          <div className="admin-customer-name">{order.customerName}</div>
                          <span className="admin-muted-small">{order.phone}</span>
                        </td>
                        <td>
                          <div>{itemSummary}</div>
                          {order.cancelReason && order.status === 'cancelled' && (
                            <span className="admin-cancel-note">Reason: {order.cancelReason}</span>
                          )}
                        </td>
                        <td>
                          <strong>₹{order.total}</strong>
                          {order.discount > 0 && (
                            <div className="admin-muted-small">-₹{order.discount} off</div>
                          )}
                        </td>
                        <td>
                          <span
                            className="admin-status-badge"
                            style={{
                              background: meta.bg,
                              color: meta.color,
                              borderColor: meta.border,
                            }}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <select
                            className="admin-inline-select"
                            value={order.status}
                            aria-label={`Update status for ${order.orderNumber}`}
                            onChange={(e) =>
                              updateOrderStatus(order.id, e.target.value as OrderStatus)
                            }
                          >
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
          </>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrderId(null)}>
          <div
            className="modal-card admin-detail-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Order ${selectedOrder.orderNumber} details`}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelectedOrderId(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="admin-detail-head">
              <div>
                <span className="admin-muted-small">
                  {selectedOrder.orderType === 'custom' ? 'Custom Crochet Request' : 'Store Order'}{' '}
                  · {formatDate(selectedOrder.createdAt)}
                </span>
                <h2>{selectedOrder.orderNumber}</h2>
              </div>
              <span
                className="admin-status-badge"
                style={{
                  background: ORDER_STATUS_META[selectedOrder.status].bg,
                  color: ORDER_STATUS_META[selectedOrder.status].color,
                  borderColor: ORDER_STATUS_META[selectedOrder.status].border,
                }}
              >
                {ORDER_STATUS_META[selectedOrder.status].label}
              </span>
            </div>

            <div className="admin-detail-grid">
              <div className="admin-detail-box">
                <h3>Customer Details</h3>
                <p>
                  <strong>{selectedOrder.customerName}</strong>
                </p>
                <p>{selectedOrder.phone}</p>
                <p>{selectedOrder.email}</p>
                <p className="admin-detail-address">{selectedOrder.address}</p>
              </div>

              <div className="admin-detail-box">
                <h3>Hisab Breakdown</h3>
                <div className="admin-hisab-row">
                  <span>Subtotal</span>
                  <span>₹{selectedOrder.subtotal}</span>
                </div>
                {selectedOrder.discount > 0 && (
                  <div className="admin-hisab-row">
                    <span>Discount</span>
                    <span>-₹{selectedOrder.discount}</span>
                  </div>
                )}
                <div className="admin-hisab-row">
                  <span>Shipping</span>
                  <span>{selectedOrder.shipping === 0 ? 'FREE' : `₹${selectedOrder.shipping}`}</span>
                </div>
                <div className="admin-hisab-row total">
                  <span>Total</span>
                  <strong>₹{selectedOrder.total}</strong>
                </div>
              </div>
            </div>

            <div className="admin-detail-box" style={{ marginTop: '14px' }}>
              <h3>Items Ordered</h3>
              <ul className="admin-items-list">
                {selectedOrder.items.map((item, idx) => (
                  <li key={`${item.name}-${idx}`}>
                    <span>
                      {item.name} ({item.color}) × {item.quantity}
                    </span>
                    <strong>₹{item.price * item.quantity}</strong>
                  </li>
                ))}
              </ul>
              {selectedOrder.customNotes && (
                <p className="admin-custom-notes">
                  <strong>Custom Notes:</strong> {selectedOrder.customNotes}
                </p>
              )}
            </div>

            <div className="admin-detail-box" style={{ marginTop: '14px' }}>
              <h3>Update Status</h3>
              <div className="admin-status-btn-row">
                {ALL_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`admin-status-tab ${selectedOrder.status === st ? 'active' : ''}`}
                    onClick={() => updateOrderStatus(selectedOrder.id, st, cancelReasonDraft)}
                  >
                    {ORDER_STATUS_META[st].label}
                  </button>
                ))}
              </div>

              {selectedOrder.status === 'cancelled' && (
                <div className="admin-cancel-box">
                  <label htmlFor="admin-cancel-reason">Cancellation Reason</label>
                  <div className="admin-cancel-input-row">
                    <input
                      id="admin-cancel-reason"
                      value={cancelReasonDraft}
                      onChange={(e) => setCancelReasonDraft(e.target.value)}
                      placeholder="e.g. Customer cancelled on WhatsApp"
                    />
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() =>
                        updateOrderStatus(selectedOrder.id, 'cancelled', cancelReasonDraft)
                      }
                    >
                      Save Reason
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-detail-actions">
              <button
                type="button"
                className="btn btn-brown"
                onClick={() => openCustomerWhatsApp(selectedOrder)}
              >
                <MessageCircle size={16} /> WhatsApp Status Update
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSelectedOrderId(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
