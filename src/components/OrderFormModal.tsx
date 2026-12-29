import { useState } from 'react';
import { X } from 'lucide-react';
import { CANONICAL_ORDER_STATUSES, OrderInput, Product } from '../types';
import { formatCurrency, suggestNextOrderId, todayIsoDate } from '../utils/format';

interface OrderFormModalProps {
  existingOrderIds: string[];
  products: Product[];
  onClose: () => void;
  onSubmit: (input: OrderInput) => void;
}

export function OrderFormModal({
  existingOrderIds,
  products,
  onClose,
  onSubmit,
}: OrderFormModalProps) {
  const [orderId, setOrderId] = useState(suggestNextOrderId(existingOrderIds));
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [items, setItems] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [orderStatus, setOrderStatus] = useState('Pending');
  const [orderDate, setOrderDate] = useState(todayIsoDate());
  const [address, setAddress] = useState('');
  const [selectedSku, setSelectedSku] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handlePickProduct = (sku: string) => {
    setSelectedSku(sku);
    const prod = products.find((p) => p.productId === sku);
    if (!prod) return;
    setItems((prev) =>
      prev.trim() ? `${prev.trim()}, ${prod.productName} (x1)` : `${prod.productName} (x1)`
    );
    const currentTotal = Number.parseFloat(totalAmount);
    const nextTotal = Number.isFinite(currentTotal)
      ? currentTotal + prod.price
      : prod.price;
    setTotalAmount(String(nextTotal));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!orderId.trim() || !customerName.trim()) {
      setError('Order ID and Customer Name are required.');
      return;
    }
    const parsedTotal = Number.parseFloat(totalAmount);
    if (!Number.isFinite(parsedTotal) || parsedTotal < 0) {
      setError('Enter a valid non-negative total amount.');
      return;
    }

    onSubmit({
      orderId: orderId.trim(),
      customerName: customerName.trim(),
      phone: phone.trim(),
      items: items.trim(),
      totalAmount: parsedTotal,
      orderStatus: orderStatus.trim() || 'Pending',
      orderDate: orderDate || todayIsoDate(),
      address: address.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-form-title"
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/30 bg-[#12100D] overflow-hidden animate-sheet-up">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#D4AF37]/15 shrink-0">
          <h2
            id="order-form-title"
            className="font-display text-2xl font-semibold text-[#F7F3EA]"
          >
            New Customer Order
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order form"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#8E826E] hover:text-[#F7F3EA] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#E38C8C]/35 bg-[#E38C8C]/10 px-3.5 py-2.5 text-xs text-[#F2BDBD]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Order ID</span>
              <input
                type="text"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3 font-mono text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Order Date</span>
              <input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3 text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Customer Name</span>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer full name"
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 text-sm text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Phone</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 font-mono text-sm text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
          </div>

          {products.length > 0 && (
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">
                Quick-add from catalog
              </span>
              <select
                value={selectedSku}
                onChange={(e) => handlePickProduct(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3 text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="">Select a piece to append…</option>
                {products.map((p) => (
                  <option key={`${p.productId}-${p.rowNumber}`} value={p.productId}>
                    {p.productName} ({formatCurrency(p.price)})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            <span className="text-xs font-medium text-[#D6CBB8]">Items</span>
            <input
              type="text"
              value={items}
              onChange={(e) => setItems(e.target.value)}
              placeholder="e.g., Temple Necklace (x1), Jhumka Pair (x1)"
              className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 text-sm text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Total Amount (₹)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="2500"
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 font-mono text-sm text-[#F7F3EA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Order Status</span>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3 text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
              >
                {CANONICAL_ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#D6CBB8]">Delivery Address</span>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, city, PIN code"
              className="mt-1.5 w-full rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 py-2.5 text-sm text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none resize-none"
            />
          </label>

          <div className="pt-2 pb-safe flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-lg border border-[#D4AF37]/20 text-sm font-medium text-[#D6CBB8] hover:bg-[#1A1713] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908] font-semibold text-sm cursor-pointer"
            >
              Review & Add Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
