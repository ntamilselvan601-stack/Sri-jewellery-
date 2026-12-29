import { useState, useRef } from 'react';
import { X, Upload, Loader2, Camera, Link as LinkIcon } from 'lucide-react';
import { Product, ProductInput } from '../types';
import { suggestNextProductId } from '../utils/format';
import { ProductImage } from './ProductImage';
import { normalizeDisplayImageUrl } from '../services/googleWorkspace';

interface ProductFormModalProps {
  mode: 'create' | 'edit';
  initialProduct?: Product | null;
  existingProducts: Product[];
  isAdmin: boolean;
  onClose: () => void;
  onUploadPhoto: (file: File, productLabel: string) => Promise<string>;
  onSubmit: (input: ProductInput, existingRowNumber?: number) => void;
}

const DEFAULT_CATEGORIES = [
  'Necklace',
  'Haram',
  'Bangles',
  'Earrings',
  'Chains',
  'Bridal Set',
  'Anklets',
  'Rings',
];

const DEFAULT_COVERINGS = [
  '1 Gram Gold Covering',
  'Micro Gold Plated',
  'Antique Matte Finish',
  'Temple Gold Finish',
  'AD Stone Gold Covering',
  'Panchaloha Covering',
];

export function ProductFormModal({
  mode,
  initialProduct,
  existingProducts,
  isAdmin,
  onClose,
  onUploadPhoto,
  onSubmit,
}: ProductFormModalProps) {
  const [productId, setProductId] = useState(
    initialProduct?.productId ?? suggestNextProductId(existingProducts)
  );
  const [productName, setProductName] = useState(
    initialProduct?.productName ?? ''
  );
  const [category, setCategory] = useState(
    initialProduct?.category ?? 'Necklace'
  );
  const [coveringType, setCoveringType] = useState(
    initialProduct?.coveringType ?? '1 Gram Gold Covering'
  );
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : ''
  );
  const [stockQuantity, setStockQuantity] = useState(
    initialProduct ? String(initialProduct.stockQuantity) : '1'
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? ''
  );
  const [imageUrl, setImageUrl] = useState(initialProduct?.imageUrl ?? '');
  const [isUploading, setIsUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    if (!isAdmin) {
      setFormError('Only admins can upload product photos.');
      return;
    }
    setFormError(null);
    setUploadNotice(null);
    setIsUploading(true);
    try {
      const uploadedUrl = await onUploadPhoto(
        file,
        productName.trim() || productId.trim() || 'product'
      );
      setImageUrl(uploadedUrl);
      setUploadNotice('Photo uploaded to Google Drive. Save to store the URL in Google Sheets.');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Failed to upload photo to Google Drive.'
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!productId.trim() || !productName.trim()) {
      setFormError('Product ID and Product Name are required.');
      return;
    }
    const parsedPrice = Number.parseFloat(price);
    const parsedStock = Number.parseInt(stockQuantity, 10);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Enter a valid non-negative price.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setFormError('Enter a valid non-negative stock quantity.');
      return;
    }

    onSubmit(
      {
        productId: productId.trim(),
        productName: productName.trim(),
        category: category.trim() || 'General',
        coveringType: coveringType.trim() || category.trim() || 'Gold Covering',
        price: parsedPrice,
        stockQuantity: parsedStock,
        description: description.trim(),
        imageUrl: normalizeDisplayImageUrl(imageUrl),
      },
      initialProduct?.rowNumber
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div className="w-full sm:max-w-xl max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/30 bg-[#12100D] animate-sheet-up overflow-hidden">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#D4AF37]/15 shrink-0">
          <h2
            id="product-form-title"
            className="font-display text-2xl font-semibold text-[#F7F3EA]"
          >
            {mode === 'create' ? 'Add Jewelry Piece' : 'Edit Jewelry Piece'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product form"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center text-[#8E826E] hover:text-[#F7F3EA] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-[#E38C8C]/35 bg-[#E38C8C]/10 px-3.5 py-2.5 text-xs text-[#F2BDBD]"
            >
              {formError}
            </div>
          )}

          {/* Admin-only Direct Photo Upload Section */}
          <div className="rounded-xl border border-[#D4AF37]/20 bg-[#0D0B09] p-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="h-24 w-28 rounded-lg overflow-hidden border border-[#D4AF37]/20 shrink-0">
                <ProductImage
                  src={normalizeDisplayImageUrl(imageUrl)}
                  alt={productName || 'Product preview'}
                  className="h-full w-full"
                />
              </div>

              <div className="flex-1 min-w-0 w-full space-y-2.5">
                <div className="text-xs font-medium text-[#E0BF67]">
                  Product Photo (Admin Only)
                </div>

                {isAdmin && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileSelected(e.target.files?.[0])}
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => handleFileSelected(e.target.files?.[0])}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploading}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-xs font-medium text-[#F7F3EA] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isUploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Upload className="h-3.5 w-3.5 text-[#E0BF67]" aria-hidden="true" />
                      )}
                      {isUploading ? 'Uploading…' : 'Upload Photo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      disabled={isUploading}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#1A1713] hover:bg-[#231F19] border border-[#D4AF37]/20 text-xs font-medium text-[#D6CBB8] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                      Take Photo
                    </button>
                  </div>
                )}

                <div className="relative">
                  <LinkIcon className="h-3.5 w-3.5 text-[#847A68] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Or paste ImageURL"
                    className="w-full min-h-[40px] pl-8 pr-3 rounded-lg border border-[#D4AF37]/20 bg-[#14120F] text-xs text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                {uploadNotice && (
                  <p className="text-[11px] text-[#9CC9A7]">{uploadNotice}</p>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Product ID</span>
              <input
                type="text"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 font-mono text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Product Name</span>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Lakshmi Temple Haram"
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 text-sm text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Category</span>
              <input
                list="scj-categories"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
              />
              <datalist id="scj-categories">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Covering Type</span>
              <input
                list="scj-coverings"
                type="text"
                value={coveringType}
                onChange={(e) => setCoveringType(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
              />
              <datalist id="scj-coverings">
                {DEFAULT_COVERINGS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Price (₹)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="1850"
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 font-mono text-sm text-[#F7F3EA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#D6CBB8]">Stock Quantity</span>
              <input
                type="number"
                step="1"
                min="0"
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 font-mono text-sm text-[#F7F3EA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#D6CBB8]">Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Finish details, length, stones, care notes…"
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
              disabled={isUploading}
              className="min-h-[44px] px-6 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908] font-semibold text-sm cursor-pointer disabled:opacity-50"
            >
              {mode === 'create' ? 'Review & Add to Sheet' : 'Review & Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
