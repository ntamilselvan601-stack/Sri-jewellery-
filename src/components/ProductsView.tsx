import { useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Upload,
  Pencil,
  Trash2,
  X,
  Minus,
  Loader2,
  Package,
  Lock,
} from 'lucide-react';
import { Product, ProductInput } from '../types';
import { formatCurrency, getStockMeta } from '../utils/format';
import { ProductImage } from './ProductImage';

interface ProductsViewProps {
  products: Product[];
  isLoading: boolean;
  isAdmin: boolean;
  selectedProduct: Product | null;
  onSelectProduct: (product: Product | null) => void;
  onOpenAdd: () => void;
  onOpenEdit: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
  onUpdateStock: (product: Product, nextStock: number) => void;
  onQuickPhotoUpload: (product: Product, file: File) => Promise<void>;
  onSaveProductPhotoUrl?: (input: ProductInput, rowNumber: number) => void;
}

type StockFilter = 'all' | 'in' | 'low' | 'out';

export function ProductsView({
  products,
  isLoading,
  isAdmin,
  selectedProduct,
  onSelectProduct,
  onOpenAdd,
  onOpenEdit,
  onDeleteProduct,
  onUpdateStock,
  onQuickPhotoUpload,
}: ProductsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);
  const quickFileRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return ['All', ...Array.from(set).sort()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (stockFilter === 'in' && p.stockQuantity <= 5) return false;
      if (stockFilter === 'low' && !(p.stockQuantity >= 1 && p.stockQuantity <= 5)) {
        return false;
      }
      if (stockFilter === 'out' && p.stockQuantity > 0) return false;
      if (!q) return true;
      return (
        p.productName.toLowerCase().includes(q) ||
        p.productId.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.coveringType.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, stockFilter]);

  const handleQuickFileChange = async (file: File | undefined) => {
    if (!file || !selectedProduct || !isAdmin) return;
    setUploadingProductId(selectedProduct.productId);
    try {
      await onQuickPhotoUpload(selectedProduct, file);
    } finally {
      setUploadingProductId(null);
      if (quickFileRef.current) quickFileRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-72 rounded-2xl bg-[#151310] border border-[#D4AF37]/10" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Admin Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F7F3EA]">
            Products Catalog
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#B5AB99]">
            {products.length} {products.length === 1 ? 'piece' : 'pieces'} synced from Products sheet
            {!isAdmin && ' · View-only mode'}
          </p>
        </div>

        {isAdmin ? (
          <button
            type="button"
            onClick={onOpenAdd}
            className="min-h-[44px] px-5 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Product
          </button>
        ) : (
          <div className="text-xs text-[#8E826E] inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#D4AF37]/70" aria-hidden="true" />
            Photo uploads require Admin role
          </div>
        )}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="h-4 w-4 text-[#8E826E] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, SKU, category, or covering type…"
            className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#D4AF37]/20 bg-[#12100D] text-sm text-[#F7F3EA] placeholder:text-[#786E5E] focus:border-[#D4AF37] focus:outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Category Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#D4AF37] text-[#0A0908]'
                    : 'bg-[#151310] text-[#C8BFA9] hover:bg-[#1E1A14] border border-[#D4AF37]/15'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Stock Availability Filter */}
          <div className="flex items-center gap-1 bg-[#12100D] p-1 rounded-lg border border-[#D4AF37]/15 self-start sm:self-auto">
            {(
              [
                ['all', 'All'],
                ['in', 'Healthy'],
                ['low', 'Low'],
                ['out', 'Out'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStockFilter(key)}
                className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  stockFilter === key
                    ? 'bg-[#26211A] text-[#E0BF67]'
                    : 'text-[#9B9180] hover:text-[#F7F3EA]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] py-14 px-6 text-center">
          <Package className="h-7 w-7 text-[#D4AF37]/55 mx-auto" aria-hidden="true" />
          <p className="mt-3 text-base font-medium text-[#F7F3EA]">
            {products.length === 0 ? 'Your catalog is empty' : 'No matching jewelry pieces'}
          </p>
          <p className="mt-1 text-xs text-[#8E826E] max-w-sm mx-auto">
            {products.length === 0
              ? 'Add your first product to populate the Products tab in Google Sheets.'
              : 'Try adjusting your search query or stock filter.'}
          </p>
          {products.length === 0 && isAdmin && (
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-5 min-h-[44px] px-5 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908] font-semibold text-sm cursor-pointer"
            >
              Add First Product
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredProducts.map((product) => {
            const stock = getStockMeta(product.stockQuantity);
            return (
              <button
                key={`${product.productId}-${product.rowNumber}`}
                type="button"
                onClick={() => onSelectProduct(product)}
                className="group flex flex-col text-left rounded-2xl border border-[#D4AF37]/20 hover:border-[#D4AF37]/50 bg-[#12100D] overflow-hidden transition-all duration-200 cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D0B09]">
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.productName}
                    fallbackLabel={product.category}
                    className="h-full w-full group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>

                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9E9482]">
                      <span className="truncate">{product.coveringType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono shrink-0">{product.productId}</span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#F7F3EA] line-clamp-1">
                      {product.productName}
                    </h3>
                  </div>

                  <div className="flex items-baseline justify-between gap-3 pt-2 border-t border-[#D4AF37]/10">
                    <span className="font-mono text-base font-medium text-[#E0BF67] tabular-nums">
                      {formatCurrency(product.price)}
                    </span>
                    <span
                      className={`text-xs font-medium tabular-nums whitespace-nowrap ${stock.textClass}`}
                    >
                      {stock.label}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Product Detail Bottom Sheet / Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onSelectProduct(null);
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/30 bg-[#12100D] overflow-hidden animate-sheet-up">
            {/* Grab bar for mobile */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-[#D4AF37]/35" />
            </div>

            <div className="overflow-y-auto">
              <div className="relative aspect-[4/3] w-full bg-[#0D0B09]">
                <ProductImage
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.productName}
                  fallbackLabel={selectedProduct.category}
                  className="h-full w-full"
                />
                <button
                  type="button"
                  onClick={() => onSelectProduct(null)}
                  aria-label="Close product details"
                  className="absolute top-3 right-3 h-10 w-10 rounded-full bg-[#0A0908]/80 backdrop-blur-sm border border-[#D4AF37]/30 flex items-center justify-center text-[#F7F3EA] hover:bg-[#191612] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-5 pb-safe">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#B5AB99]">
                    <span className="font-mono text-[#E0BF67]">
                      {selectedProduct.productId}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProduct.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedProduct.coveringType}</span>
                  </div>
                  <h2
                    id="product-detail-title"
                    className="font-display text-3xl font-semibold text-[#F7F3EA] mt-1.5"
                  >
                    {selectedProduct.productName}
                  </h2>

                  <div className="mt-3 flex items-baseline justify-between gap-4">
                    <span className="font-mono text-2xl font-medium text-[#E0BF67] tabular-nums">
                      {formatCurrency(selectedProduct.price)}
                    </span>
                    <span
                      className={`text-sm font-medium tabular-nums ${
                        getStockMeta(selectedProduct.stockQuantity).textClass
                      }`}
                    >
                      {getStockMeta(selectedProduct.stockQuantity).label}
                    </span>
                  </div>
                </div>

                {selectedProduct.description && (
                  <p className="text-sm text-[#C8BFA9] leading-relaxed">
                    {selectedProduct.description}
                  </p>
                )}

                {isAdmin && (
                  <div className="space-y-3 pt-3 border-t border-[#D4AF37]/15">
                    {/* Quick Stock Adjustment */}
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-medium text-[#B5AB99]">
                        Quick stock update
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStock(
                              selectedProduct,
                              Math.max(0, selectedProduct.stockQuantity - 1)
                            )
                          }
                          disabled={selectedProduct.stockQuantity <= 0}
                          aria-label="Decrease stock by 1"
                          className="h-10 w-10 rounded-lg border border-[#D4AF37]/25 bg-[#1A1713] hover:bg-[#24201A] flex items-center justify-center text-[#F7F3EA] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-10 text-center font-mono text-sm font-medium text-[#F7F3EA] tabular-nums">
                          {selectedProduct.stockQuantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStock(
                              selectedProduct,
                              selectedProduct.stockQuantity + 1
                            )
                          }
                          aria-label="Increase stock by 1"
                          className="h-10 w-10 rounded-lg border border-[#D4AF37]/25 bg-[#1A1713] hover:bg-[#24201A] flex items-center justify-center text-[#F7F3EA] cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Direct Admin Photo Upload */}
                    <input
                      ref={quickFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleQuickFileChange(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      onClick={() => quickFileRef.current?.click()}
                      disabled={uploadingProductId === selectedProduct.productId}
                      className="w-full min-h-[44px] px-4 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/12 hover:bg-[#D4AF37]/22 text-sm font-medium text-[#F7F3EA] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {uploadingProductId === selectedProduct.productId ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-4 w-4 text-[#E0BF67]" aria-hidden="true" />
                      )}
                      {uploadingProductId === selectedProduct.productId
                        ? 'Uploading to Drive…'
                        : selectedProduct.imageUrl
                        ? 'Replace Product Photo'
                        : 'Upload Product Photo'}
                    </button>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const p = selectedProduct;
                          onSelectProduct(null);
                          onOpenEdit(p);
                        }}
                        className="min-h-[44px] px-4 rounded-lg border border-[#D4AF37]/25 bg-[#1A1713] hover:bg-[#24201A] text-sm font-medium text-[#F7F3EA] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                        Edit Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(selectedProduct)}
                        className="min-h-[44px] px-4 rounded-lg border border-[#E38C8C]/30 bg-[#E38C8C]/10 hover:bg-[#E38C8C]/20 text-sm font-medium text-[#F2BDBD] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
