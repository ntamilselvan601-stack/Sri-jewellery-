import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  X,
  Phone,
  MapPin,
  Calendar,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { CANONICAL_ORDER_STATUSES, Order } from '../types';
import {
  formatCurrency,
  formatReadableDate,
  getOrderStatusStyle,
} from '../utils/format';

interface OrdersViewProps {
  orders: Order[];
  isLoading: boolean;
  isAdmin: boolean;
  selectedOrder: Order | null;
  onSelectOrder: (order: Order | null) => void;
  onOpenNewOrder: () => void;
  onUpdateOrderStatus: (order: Order, nextStatus: string) => void;
  onDeleteOrder: (order: Order) => void;
}

export function OrdersView({
  orders,
  isLoading,
  isAdmin,
  selectedOrder,
  onSelectOrder,
  onOpenNewOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
}: OrdersViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Include canonical workflow statuses plus any custom statuses present in the Google Sheet
  const allStatuses = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of CANONICAL_ORDER_STATUSES) {
      map.set(s.toLowerCase(), s);
    }
    for (const o of orders) {
      const cleaned = o.orderStatus.trim();
      if (cleaned && !map.has(cleaned.toLowerCase())) {
        map.set(cleaned.toLowerCase(), cleaned);
      }
    }
    return ['All', ...Array.from(map.values())];
  }, [orders]);

  const statusCounts = useMemo(() => {
    const counts = new Map<string, number>();
    counts.set('all', orders.length);
    for (const o of orders) {
      const key = o.orderStatus.trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => {
        const da = a.orderDate ? new Date(a.orderDate).getTime() : NaN;
        const db = b.orderDate ? new Date(b.orderDate).getTime() : NaN;
        if (Number.isFinite(da) && Number.isFinite(db) && db !== da) {
          return db - da;
        }
        return b.rowNumber - a.rowNumber;
      })
      .filter((o) => {
        if (
          statusFilter !== 'All' &&
          o.orderStatus.trim().toLowerCase() !== statusFilter.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        return (
          o.orderId.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.phone.toLowerCase().includes(q) ||
          o.items.toLowerCase().includes(q) ||
          o.address.toLowerCase().includes(q) ||
          o.orderStatus.toLowerCase().includes(q)
        );
      });
  }, [orders, search, statusFilter]);

  if (isLoading) {
    return (
      <div className="space-y-3 animate-pulse">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-[#151310] border border-[#D4AF37]/10" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F7F3EA]">
            Orders
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#B5AB99]">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'} synced from Orders sheet
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewOrder}
          className="min-h-[44px] px-5 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Order
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          className="h-4 w-4 text-[#8E826E] absolute left-3.5 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Order ID, customer, phone, item, or address…"
          className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#D4AF37]/20 bg-[#12100D] text-sm text-[#F7F3EA] placeholder:text-[#786E5E] focus:border-[#D4AF37] focus:outline-none"
        />
      </div>

      {/* Filter by Order Status (All statuses) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" role="tablist" aria-label="Filter orders by status">
        {allStatuses.map((status) => {
          const isActive = statusFilter.toLowerCase() === status.toLowerCase();
          const count =
            status === 'All'
              ? statusCounts.get('all') ?? 0
              : statusCounts.get(status.toLowerCase()) ?? 0;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setStatusFilter(status)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#D4AF37] text-[#0A0908]'
                  : 'bg-[#151310] text-[#C8BFA9] hover:bg-[#1E1A14] border border-[#D4AF37]/15'
              }`}
            >
              {status} <span className="font-mono tabular-nums opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Orders List / Responsive Table */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] py-14 px-6 text-center">
          <ShoppingBag className="h-7 w-7 text-[#D4AF37]/55 mx-auto" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-[#F7F3EA]">
            {orders.length === 0 ? 'No orders yet' : 'No matching orders'}
          </p>
          <p className="mt-1 text-xs text-[#8E826E] max-w-sm mx-auto">
            {orders.length === 0
              ? 'Record your first customer order or add rows to the Orders tab in Google Sheets.'
              : 'Try clearing your search or picking a different order status.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile List */}
          <div className="md:hidden rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] divide-y divide-[#D4AF37]/10">
            {filteredOrders.map((order) => {
              const style = getOrderStatusStyle(order.orderStatus);
              return (
                <button
                  key={`${order.orderId}-${order.rowNumber}`}
                  type="button"
                  onClick={() => onSelectOrder(order)}
                  className="w-full min-h-[76px] px-4 py-3.5 flex items-start justify-between gap-3 text-left hover:bg-[#191612] active:bg-[#1F1B15] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-[#9E9482]">
                      <span className="font-mono text-[#E0BF67] tabular-nums">
                        {order.orderId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatReadableDate(order.orderDate)}</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#F7F3EA] truncate">
                      {order.customerName}
                    </div>
                    <div className="text-xs text-[#8E826E] truncate mt-0.5">
                      {order.items || order.phone || 'Tap for details'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-medium text-[#F7F3EA] tabular-nums">
                      {formatCurrency(order.totalAmount)}
                    </div>
                    <div className={`text-xs mt-1 font-medium ${style.textClass}`}>
                      {style.label}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-2xl border border-[#D4AF37]/20 bg-[#12100D] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D4AF37]/15 text-[11px] font-medium text-[#9E9482] tracking-wide">
                    <th className="py-3.5 px-5">Order ID</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Items</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/10 text-sm">
                  {filteredOrders.map((order) => {
                    const style = getOrderStatusStyle(order.orderStatus);
                    return (
                      <tr
                        key={`${order.orderId}-${order.rowNumber}`}
                        onClick={() => onSelectOrder(order)}
                        className="hover:bg-[#191612] transition-colors cursor-pointer"
                      >
                        <td className="py-4 px-5 font-mono text-xs text-[#E0BF67] whitespace-nowrap tabular-nums">
                          {order.orderId}
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-medium text-[#F7F3EA]">
                            {order.customerName}
                          </div>
                          {order.phone && (
                            <div className="font-mono text-xs text-[#8E826E] tabular-nums">
                              {order.phone}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4 text-xs text-[#C8BFA9] max-w-xs truncate">
                          {order.items || '—'}
                        </td>
                        <td className="py-4 px-4 text-xs text-[#B5AB99] whitespace-nowrap tabular-nums">
                          {formatReadableDate(order.orderDate)}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className={`text-xs font-medium ${style.textClass}`}>
                            {style.label}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right font-mono text-sm font-medium text-[#F7F3EA] whitespace-nowrap tabular-nums">
                          {formatCurrency(order.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Order Detail Bottom Sheet / Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectOrder(null);
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/30 bg-[#12100D] overflow-hidden animate-sheet-up">
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-[#D4AF37]/35" />
            </div>

            <div className="flex items-start justify-between px-5 sm:px-6 py-4 border-b border-[#D4AF37]/15">
              <div>
                <div className="font-mono text-xs text-[#E0BF67] tabular-nums">
                  {selectedOrder.orderId}
                </div>
                <h2
                  id="order-detail-title"
                  className="font-display text-3xl font-semibold text-[#F7F3EA] mt-0.5"
                >
                  {selectedOrder.customerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectOrder(null)}
                aria-label="Close order details"
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#8E826E] hover:text-[#F7F3EA] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 pb-safe">
              <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#D4AF37]/12">
                <span className="text-xs text-[#B5AB99]">Total Amount</span>
                <span className="font-mono text-2xl font-medium text-[#E0BF67] tabular-nums">
                  {formatCurrency(selectedOrder.totalAmount)}
                </span>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <Calendar className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-xs text-[#8E826E]">Order Date</div>
                    <div className="text-[#F7F3EA]">
                      {formatReadableDate(selectedOrder.orderDate)}
                    </div>
                  </div>
                </div>
                {selectedOrder.phone && (
                  <div className="flex items-start gap-3">
                    <Phone className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="text-xs text-[#8E826E]">Phone</div>
                      <a
                        href={`tel:${selectedOrder.phone}`}
                        className="font-mono text-[#F7F3EA] hover:text-[#E0BF67] tabular-nums"
                      >
                        {selectedOrder.phone}
                      </a>
                    </div>
                  </div>
                )}
                {selectedOrder.address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="text-xs text-[#8E826E]">Address</div>
                      <div className="text-[#F7F3EA] leading-relaxed">
                        {selectedOrder.address}
                      </div>
                    </div>
                  </div>
                )}
                {selectedOrder.items && (
                  <div className="pt-2">
                    <div className="text-xs text-[#8E826E] mb-1">Items</div>
                    <div className="text-sm text-[#E9E2D4] leading-relaxed">
                      {selectedOrder.items}
                    </div>
                  </div>
                )}
              </div>

              {/* Status Update Controls */}
              <div className="pt-4 border-t border-[#D4AF37]/15">
                <div className="text-xs font-medium text-[#B5AB99] mb-2.5">
                  Update Order Status
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {CANONICAL_ORDER_STATUSES.map((status) => {
                    const isCurrent =
                      selectedOrder.orderStatus.trim().toLowerCase() ===
                      status.toLowerCase();
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => {
                          if (!isCurrent) onUpdateOrderStatus(selectedOrder, status);
                        }}
                        disabled={isCurrent}
                        className={`min-h-[40px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:cursor-default ${
                          isCurrent
                            ? 'bg-[#D4AF37] text-[#0A0908]'
                            : 'border border-[#D4AF37]/20 bg-[#1A1713] text-[#D6CBB8] hover:border-[#D4AF37]/50 hover:text-[#F7F3EA]'
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onDeleteOrder(selectedOrder)}
                  className="w-full min-h-[44px] rounded-lg border border-[#E38C8C]/30 bg-[#E38C8C]/10 hover:bg-[#E38C8C]/20 text-sm font-medium text-[#F2BDBD] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Delete Order from Sheet
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
