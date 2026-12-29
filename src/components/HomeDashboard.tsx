import { ArrowRight, Package, AlertTriangle, ShoppingBag, Plus } from 'lucide-react';
import { Order, Product } from '../types';
import {
  formatCurrency,
  formatReadableDate,
  getOrderStatusStyle,
  getStockMeta,
} from '../utils/format';

interface HomeDashboardProps {
  products: Product[];
  orders: Order[];
  isLoading: boolean;
  isAdmin: boolean;
  sheetTitle: string;
  onNavigateProducts: () => void;
  onNavigateOrders: () => void;
  onSelectOrder: (order: Order) => void;
  onSelectProduct: (product: Product) => void;
  onOpenAddProduct: () => void;
}

export function HomeDashboard({
  products,
  orders,
  isLoading,
  isAdmin,
  sheetTitle,
  onNavigateProducts,
  onNavigateOrders,
  onSelectOrder,
  onSelectProduct,
  onOpenAddProduct,
}: HomeDashboardProps) {
  const totalProducts = products.length;
  const totalUnits = products.reduce((sum, p) => sum + p.stockQuantity, 0);
  const lowStockItems = products.filter(
    (p) => p.stockQuantity > 0 && p.stockQuantity <= 5
  );
  const outOfStockItems = products.filter((p) => p.stockQuantity <= 0);

  // Dynamic category stock breakdown from real spreadsheet rows
  const categoryMap = new Map<string, { items: number; units: number }>();
  for (const p of products) {
    const key = p.category || 'General';
    const existing = categoryMap.get(key) ?? { items: 0, units: 0 };
    categoryMap.set(key, {
      items: existing.items + 1,
      units: existing.units + p.stockQuantity,
    });
  }
  const categories = Array.from(categoryMap.entries())
    .map(([name, counts]) => ({ name, ...counts }))
    .sort((a, b) => b.units - a.units);
  const maxCategoryUnits = Math.max(
    1,
    ...categories.map((c) => c.units)
  );

  // Sort latest orders by parsed date desc, falling back to latest rowNumber desc
  const latestOrders = [...orders]
    .sort((a, b) => {
      const da = a.orderDate ? new Date(a.orderDate).getTime() : NaN;
      const db = b.orderDate ? new Date(b.orderDate).getTime() : NaN;
      if (Number.isFinite(da) && Number.isFinite(db) && db !== da) {
        return db - da;
      }
      return b.rowNumber - a.rowNumber;
    })
    .slice(0, 5);

  const inventoryValue = products.reduce(
    (sum, p) => sum + p.price * p.stockQuantity,
    0
  );

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-2xl bg-[#151310] border border-[#D4AF37]/10" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-[#151310] border border-[#D4AF37]/10" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-[#151310] border border-[#D4AF37]/10" />
      </div>
    );
  }

  return (
    <div className="space-y-7 sm:space-y-8">
      {/* Boutique Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-[#12100D]">
        <img
          src="/src/assets/images/sri_jewelry_craft_1798543819079.jpg"
          alt="Handcrafted gold covering bangles on dark slate"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0908]/95 via-[#0A0908]/80 to-[#0A0908]/40" />
        <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#E0BF67] tracking-wide truncate max-w-md">
              {sheetTitle}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F7F3EA] mt-1 text-balance">
              Store Overview
            </h1>
            <p className="mt-1.5 text-sm text-[#C8BFA9]">
              {totalProducts === 0
                ? 'Your sheet is connected and ready for your first piece.'
                : `Stock value ${formatCurrency(inventoryValue)} across ${totalProducts} catalog ${
                    totalProducts === 1 ? 'item' : 'items'
                  }.`}
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] active:scale-[0.99] text-[#0A0908] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Product
            </button>
          )}
        </div>
      </section>

      {/* Stock Level Summary Row */}
      <section aria-label="Stock levels">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#D4AF37]/20 rounded-2xl overflow-hidden bg-[#12100D] divide-x divide-y lg:divide-y-0 divide-[#D4AF37]/15">
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#B5AB99]">Catalog Pieces</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-medium text-[#F7F3EA] tabular-nums">
              {totalProducts}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#B5AB99]">Units in Stock</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-medium text-[#E0BF67] tabular-nums">
              {totalUnits}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#B5AB99]">Low Stock (1–5)</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-medium text-[#E8C56C] tabular-nums">
              {lowStockItems.length}
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#B5AB99]">Out of Stock</div>
            <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-medium text-[#E38C8C] tabular-nums">
              {outOfStockItems.length}
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Content: Stock Levels & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start">
        {/* Stock by Category & Attention Items */}
        <section className="lg:col-span-5 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-2xl font-semibold text-[#F7F3EA]">
                Stock by Category
              </h2>
              <button
                type="button"
                onClick={onNavigateProducts}
                className="min-h-[36px] text-xs font-medium text-[#E0BF67] hover:text-[#ECD28B] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                Catalog
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {categories.length === 0 ? (
              <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] p-6 text-center">
                <Package className="h-6 w-6 text-[#D4AF37]/60 mx-auto" aria-hidden="true" />
                <p className="mt-2.5 text-sm text-[#D6CBB8]">No products yet</p>
                <p className="mt-1 text-xs text-[#8E826E]">
                  Add jewelry pieces to see live stock distribution by category.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] p-5 space-y-4">
                {categories.map((cat) => {
                  const pct = Math.max(4, Math.round((cat.units / maxCategoryUnits) * 100));
                  return (
                    <div key={cat.name}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-[#F7F3EA] truncate">
                          {cat.name}
                        </span>
                        <span className="text-xs text-[#B5AB99] font-mono tabular-nums whitespace-nowrap shrink-0">
                          {cat.units} units · {cat.items} {cat.items === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-[#242019] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#B89128] to-[#ECD28B] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-[#E8C56C]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold text-[#F7F3EA]">
                  Restock Attention
                </h2>
              </div>
              <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] divide-y divide-[#D4AF37]/10">
                {[...outOfStockItems, ...lowStockItems].slice(0, 5).map((item) => {
                  const stock = getStockMeta(item.stockQuantity);
                  return (
                    <button
                      key={`${item.productId}-${item.rowNumber}`}
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#191612] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#F7F3EA] truncate">
                          {item.productName}
                        </div>
                        <div className="text-xs text-[#8E826E] truncate">
                          {item.coveringType} · {item.productId}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-medium whitespace-nowrap shrink-0 tabular-nums ${stock.textClass}`}
                      >
                        {stock.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Recent / Latest Orders */}
        <section className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-2xl font-semibold text-[#F7F3EA]">
              Latest Orders
            </h2>
            <button
              type="button"
              onClick={onNavigateOrders}
              className="min-h-[36px] text-xs font-medium text-[#E0BF67] hover:text-[#ECD28B] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              View all ({orders.length})
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {latestOrders.length === 0 ? (
            <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] p-8 text-center">
              <ShoppingBag className="h-6 w-6 text-[#D4AF37]/60 mx-auto" aria-hidden="true" />
              <p className="mt-2.5 text-sm text-[#D6CBB8]">No orders recorded yet</p>
              <p className="mt-1 text-xs text-[#8E826E] max-w-xs mx-auto">
                Orders added to the Orders tab in your Google Sheet will appear here automatically.
              </p>
              <button
                type="button"
                onClick={onNavigateOrders}
                className="mt-4 min-h-[40px] px-4 rounded-lg border border-[#D4AF37]/30 bg-[#1B1814] hover:bg-[#231F1A] text-xs font-medium text-[#F7F3EA] cursor-pointer"
              >
                Open Orders Tab
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] divide-y divide-[#D4AF37]/10">
              {latestOrders.map((order) => {
                const statusStyle = getOrderStatusStyle(order.orderStatus);
                return (
                  <button
                    key={`${order.orderId}-${order.rowNumber}`}
                    type="button"
                    onClick={() => onSelectOrder(order)}
                    className="w-full min-h-[68px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#191612] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-[#B5AB99]">
                        <span className="font-mono text-[#E0BF67] tabular-nums">
                          {order.orderId}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">
                          {formatReadableDate(order.orderDate)}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-[#F7F3EA] truncate">
                        {order.customerName}
                      </div>
                      {order.items && (
                        <div className="text-xs text-[#8E826E] truncate mt-0.5">
                          {order.items}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-medium text-[#F7F3EA] tabular-nums">
                        {formatCurrency(order.totalAmount)}
                      </div>
                      <div className={`text-xs mt-1 font-medium ${statusStyle.textClass}`}>
                        {statusStyle.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
