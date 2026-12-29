import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Home,
  Gem,
  ClipboardList,
  UserRound,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  AppTab,
  ConfirmState,
  Order,
  OrderInput,
  Product,
  ProductInput,
  SheetSchema,
  SpreadsheetConfig,
} from './types';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/auth';
import {
  addOrderRow,
  addProductRow,
  deleteSheetRow,
  loadStoreData,
  updateOrderRow,
  updateProductRow,
  uploadProductPhotoToDrive,
  WorkspaceApiError,
} from './services/googleWorkspace';
import { SignedOutLanding } from './components/SignedOutLanding';
import { SheetSetupView } from './components/SheetSetupView';
import { HomeDashboard } from './components/HomeDashboard';
import { ProductsView } from './components/ProductsView';
import { OrdersView } from './components/OrdersView';
import { ProfileView } from './components/ProfileView';
import { ProductFormModal } from './components/ProductFormModal';
import { OrderFormModal } from './components/OrderFormModal';
import { ConfirmModal } from './components/ConfirmModal';

const SHEET_CONFIG_KEY = 'scj_spreadsheet_config_v1';
const ADMIN_EMAILS_KEY = 'scj_admin_emails_v1';

function readStoredSheetConfig(): SpreadsheetConfig | null {
  try {
    const raw = localStorage.getItem(SHEET_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SpreadsheetConfig;
    if (
      parsed?.spreadsheetId &&
      parsed?.productsSheetTitle &&
      parsed?.ordersSheetTitle
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function readStoredAdminEmails(): string[] {
  try {
    const raw = localStorage.getItem(ADMIN_EMAILS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((e): e is string => typeof e === 'string')
      : [];
  } catch {
    return [];
  }
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [spreadsheet, setSpreadsheet] = useState<SpreadsheetConfig | null>(() =>
    readStoredSheetConfig()
  );
  const [adminEmails, setAdminEmails] = useState<string[]>(() =>
    readStoredAdminEmails()
  );
  const [previewViewerMode, setPreviewViewerMode] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [schema, setSchema] = useState<SheetSchema | null>(null);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [productFormState, setProductFormState] = useState<{
    mode: 'create' | 'edit';
    product?: Product | null;
  } | null>(null);
  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleUnauthorized = useCallback(() => {
    clearAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice('Your Google session expired. Sign in again to continue syncing.');
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  // Ensure the signed-in owner is initialized as admin when list is empty
  useEffect(() => {
    const email = user?.email?.toLowerCase();
    if (!email) return;
    setAdminEmails((prev) => {
      if (prev.length > 0) return prev;
      const next = [email];
      try {
        localStorage.setItem(ADMIN_EMAILS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, [user?.email]);

  const isActualAdmin = Boolean(
    user?.email &&
      (adminEmails.length === 0 ||
        adminEmails.some((e) => e.toLowerCase() === user.email!.toLowerCase()))
  );
  const isAdmin = isActualAdmin && !previewViewerMode;

  const fetchAllData = useCallback(
    async (
      config: SpreadsheetConfig,
      accessToken: string,
      options?: { silent?: boolean }
    ) => {
      if (options?.silent) {
        setIsSyncing(true);
      } else {
        setIsLoadingData(true);
      }
      setDataError(null);
      try {
        const result = await loadStoreData(config, accessToken);
        setProducts(result.products);
        setOrders(result.orders);
        setSchema(result.schema);
        setLastSyncedAt(new Date());

        if (result.title !== config.title) {
          const updatedConfig = { ...config, title: result.title, tabs: result.tabs };
          setSpreadsheet(updatedConfig);
          try {
            localStorage.setItem(SHEET_CONFIG_KEY, JSON.stringify(updatedConfig));
          } catch {
            // Ignore storage errors
          }
        }
      } catch (err) {
        if (err instanceof WorkspaceApiError && err.status === 401) {
          handleUnauthorized();
          return;
        }
        setDataError(
          err instanceof Error
            ? err.message
            : 'Unable to load spreadsheet data. Check your connection and retry.'
        );
      } finally {
        setIsLoadingData(false);
        setIsSyncing(false);
      }
    },
    [handleUnauthorized]
  );

  useEffect(() => {
    if (!needsAuth && token && spreadsheet) {
      fetchAllData(spreadsheet, token);
    }
  }, [needsAuth, token, spreadsheet?.spreadsheetId, spreadsheet?.productsSheetTitle, spreadsheet?.ordersSheetTitle]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
    } catch (err) {
      console.error('Login failed:', err);
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setToken(null);
      setUser(null);
      setNeedsAuth(true);
      setProducts([]);
      setOrders([]);
      setSchema(null);
      setSelectedProduct(null);
      setSelectedOrder(null);
      setAuthNotice(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-out failed.', 'error');
    }
  };

  const handleSpreadsheetConnected = (config: SpreadsheetConfig) => {
    setSpreadsheet(config);
    setActiveTab('home');
    try {
      localStorage.setItem(SHEET_CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
    showToast(`Connected "${config.title}".`);
  };

  const handleSwitchSheet = () => {
    setSpreadsheet(null);
    setProducts([]);
    setOrders([]);
    setSchema(null);
    try {
      localStorage.removeItem(SHEET_CONFIG_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddAdminEmail = (email: string) => {
    setAdminEmails((prev) => {
      if (prev.some((e) => e.toLowerCase() === email.toLowerCase())) return prev;
      const next = [...prev, email.toLowerCase()];
      try {
        localStorage.setItem(ADMIN_EMAILS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    showToast(`Added ${email} as admin.`);
  };

  const handleRemoveAdminEmail = (email: string) => {
    setAdminEmails((prev) => {
      const next = prev.filter((e) => e.toLowerCase() !== email.toLowerCase());
      try {
        localStorage.setItem(ADMIN_EMAILS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    showToast(`Removed ${email} from admins.`);
  };

  // --- Google Drive Photo Upload (Admin Only) ---
  const handleUploadPhoto = async (file: File, label: string): Promise<string> => {
    if (!token) {
      handleUnauthorized();
      throw new Error('Please sign in again to upload photos.');
    }
    if (!isAdmin) {
      throw new Error('Only admins can upload product photos.');
    }
    try {
      return await uploadProductPhotoToDrive(file, label, token);
    } catch (err) {
      if (err instanceof WorkspaceApiError && err.status === 401) {
        handleUnauthorized();
      }
      throw err;
    }
  };

  const handleQuickPhotoUpload = async (product: Product, file: File) => {
    try {
      const uploadedUrl = await handleUploadPhoto(file, product.productName || product.productId);
      setConfirmState({
        title: 'Save new photo URL?',
        description: `Update the ImageURL for "${product.productName}" (${product.productId}) in the "${spreadsheet?.productsSheetTitle}" sheet tab with the newly uploaded Google Drive photo?`,
        confirmLabel: 'Save Photo URL',
        tone: 'gold',
        onConfirm: async () => {
          if (!token || !spreadsheet || !schema) return;
          try {
            await updateProductRow(
              spreadsheet.spreadsheetId,
              spreadsheet.productsSheetTitle,
              schema.productsHeaders,
              product.rowNumber,
              { ...product, imageUrl: uploadedUrl },
              token
            );
            await fetchAllData(spreadsheet, token, { silent: true });
            setSelectedProduct({ ...product, imageUrl: uploadedUrl });
            showToast(`Updated photo for ${product.productName}.`);
          } catch (err) {
            if (err instanceof WorkspaceApiError && err.status === 401) {
              handleUnauthorized();
              return;
            }
            showToast(err instanceof Error ? err.message : 'Failed to save photo URL.', 'error');
          }
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    }
  };

  // --- Product Mutations (All require explicit Confirmation Modal) ---
  const handleProductFormSubmit = (input: ProductInput, existingRowNumber?: number) => {
    if (!spreadsheet || !schema || !token) return;
    const isEdit = typeof existingRowNumber === 'number';
    setConfirmState({
      title: isEdit ? 'Save product changes?' : 'Add product to sheet?',
      description: isEdit
        ? `Update row ${existingRowNumber} for "${input.productName}" (${input.productId}) in the "${spreadsheet.productsSheetTitle}" tab.`
        : `Append "${input.productName}" (${input.productId}) with ${input.stockQuantity} in stock to the "${spreadsheet.productsSheetTitle}" tab.`,
      confirmLabel: isEdit ? 'Save Changes' : 'Add Product',
      tone: 'gold',
      onConfirm: async () => {
        try {
          if (isEdit) {
            await updateProductRow(
              spreadsheet.spreadsheetId,
              spreadsheet.productsSheetTitle,
              schema.productsHeaders,
              existingRowNumber,
              input,
              token
            );
            showToast(`Updated ${input.productName}.`);
          } else {
            await addProductRow(
              spreadsheet.spreadsheetId,
              spreadsheet.productsSheetTitle,
              schema.productsHeaders,
              input,
              token
            );
            showToast(`Added ${input.productName} to catalog.`);
          }
          setProductFormState(null);
          await fetchAllData(spreadsheet, token, { silent: true });
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.status === 401) {
            handleUnauthorized();
            return;
          }
          showToast(err instanceof Error ? err.message : 'Failed to update Products sheet.', 'error');
        }
      },
    });
  };

  const handleUpdateStock = (product: Product, nextStock: number) => {
    if (!spreadsheet || !schema || !token) return;
    setConfirmState({
      title: 'Update stock quantity?',
      description: `Change stock for "${product.productName}" from ${product.stockQuantity} to ${nextStock} in the "${spreadsheet.productsSheetTitle}" sheet tab.`,
      confirmLabel: 'Update Stock',
      tone: 'gold',
      onConfirm: async () => {
        try {
          await updateProductRow(
            spreadsheet.spreadsheetId,
            spreadsheet.productsSheetTitle,
            schema.productsHeaders,
            product.rowNumber,
            { ...product, stockQuantity: nextStock },
            token
          );
          setSelectedProduct({ ...product, stockQuantity: nextStock });
          await fetchAllData(spreadsheet, token, { silent: true });
          showToast(`Stock set to ${nextStock} for ${product.productName}.`);
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.status === 401) {
            handleUnauthorized();
            return;
          }
          showToast(err instanceof Error ? err.message : 'Failed to update stock.', 'error');
        }
      },
    });
  };

  const handleDeleteProduct = (product: Product) => {
    if (!spreadsheet || !schema || !token) return;
    setConfirmState({
      title: 'Delete product row?',
      description: `Permanently delete "${product.productName}" (${product.productId}) from row ${product.rowNumber} of the "${spreadsheet.productsSheetTitle}" tab. This cannot be undone.`,
      confirmLabel: 'Delete Product',
      tone: 'danger',
      onConfirm: async () => {
        try {
          await deleteSheetRow(
            spreadsheet.spreadsheetId,
            schema.productsSheetId,
            product.rowNumber,
            token
          );
          setSelectedProduct(null);
          await fetchAllData(spreadsheet, token, { silent: true });
          showToast(`Deleted ${product.productName}.`);
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.status === 401) {
            handleUnauthorized();
            return;
          }
          showToast(err instanceof Error ? err.message : 'Failed to delete product.', 'error');
        }
      },
    });
  };

  // --- Order Mutations (All require explicit Confirmation Modal) ---
  const handleOrderFormSubmit = (input: OrderInput) => {
    if (!spreadsheet || !schema || !token) return;
    setConfirmState({
      title: 'Add order to sheet?',
      description: `Append order ${input.orderId} for "${input.customerName}" with status "${input.orderStatus}" to the "${spreadsheet.ordersSheetTitle}" tab.`,
      confirmLabel: 'Add Order',
      tone: 'gold',
      onConfirm: async () => {
        try {
          await addOrderRow(
            spreadsheet.spreadsheetId,
            spreadsheet.ordersSheetTitle,
            schema.ordersHeaders,
            input,
            token
          );
          setIsOrderFormOpen(false);
          await fetchAllData(spreadsheet, token, { silent: true });
          showToast(`Recorded order ${input.orderId}.`);
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.status === 401) {
            handleUnauthorized();
            return;
          }
          showToast(err instanceof Error ? err.message : 'Failed to add order.', 'error');
        }
      },
    });
  };

  const handleUpdateOrderStatus = (order: Order, nextStatus: string) => {
    if (!spreadsheet || !schema || !token) return;
    setConfirmState({
      title: 'Update order status?',
      description: `Change order ${order.orderId} (${order.customerName}) from "${order.orderStatus}" to "${nextStatus}" in the "${spreadsheet.ordersSheetTitle}" tab.`,
      confirmLabel: 'Update Status',
      tone: 'gold',
      onConfirm: async () => {
        try {
          await updateOrderRow(
            spreadsheet.spreadsheetId,
            spreadsheet.ordersSheetTitle,
            schema.ordersHeaders,
            order.rowNumber,
            { ...order, orderStatus: nextStatus },
            token
          );
          setSelectedOrder({ ...order, orderStatus: nextStatus });
          await fetchAllData(spreadsheet, token, { silent: true });
          showToast(`Order ${order.orderId} marked ${nextStatus}.`);
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.status === 401) {
            handleUnauthorized();
            return;
          }
          showToast(err instanceof Error ? err.message : 'Failed to update order status.', 'error');
        }
      },
    });
  };

  const handleDeleteOrder = (order: Order) => {
    if (!spreadsheet || !schema || !token) return;
    setConfirmState({
      title: 'Delete order row?',
      description: `Permanently delete order ${order.orderId} (${order.customerName}) from row ${order.rowNumber} of the "${spreadsheet.ordersSheetTitle}" tab. This cannot be undone.`,
      confirmLabel: 'Delete Order',
      tone: 'danger',
      onConfirm: async () => {
        try {
          await deleteSheetRow(
            spreadsheet.spreadsheetId,
            schema.ordersSheetId,
            order.rowNumber,
            token
          );
          setSelectedOrder(null);
          await fetchAllData(spreadsheet, token, { silent: true });
          showToast(`Deleted order ${order.orderId}.`);
        } catch (err) {
          if (err instanceof WorkspaceApiError && err.status === 401) {
            handleUnauthorized();
            return;
          }
          showToast(err instanceof Error ? err.message : 'Failed to delete order.', 'error');
        }
      },
    });
  };

  // --- Auth & Setup Gates ---
  if (isCheckingAuth) {
    return (
      <div className="min-h-dvh bg-[#0A0908] text-[#F7F3EA] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 text-[#D4AF37] animate-spin" aria-hidden="true" />
        <span className="font-display text-lg tracking-wide text-[#D6CBB8]">
          Sri Covering Jewelry
        </span>
      </div>
    );
  }

  if (needsAuth || !user || !token) {
    return (
      <SignedOutLanding
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  if (!spreadsheet) {
    return (
      <SheetSetupView
        token={token}
        userEmail={user.email || ''}
        onConnected={handleSpreadsheetConnected}
        onSignOut={handleSignOut}
        onUnauthorized={handleUnauthorized}
      />
    );
  }

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: typeof Home;
  }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'products', label: 'Products', icon: Gem },
    { id: 'orders', label: 'Orders', icon: ClipboardList },
    { id: 'profile', label: 'Profile', icon: UserRound },
  ];

  const lastSyncedLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div className="min-h-dvh bg-[#0A0908] text-[#F7F3EA] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-r border-[#D4AF37]/15 bg-[#0E0C0A]">
        <div className="px-6 py-6 border-b border-[#D4AF37]/12">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#171410]"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#E0BF67]" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M12 3l7 7-7 11L5 10l7-7z" />
                <path d="M5 10h14" />
              </svg>
            </span>
            <span className="font-display text-xl font-semibold tracking-wide text-[#F7F3EA] whitespace-nowrap">
              Sri Covering Jewelry
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#D4AF37]/15 text-[#E8C56C] border border-[#D4AF37]/30'
                    : 'text-[#B5AB99] hover:bg-[#171410] hover:text-[#F7F3EA] border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#D4AF37]/12 space-y-3">
          <button
            type="button"
            onClick={() => fetchAllData(spreadsheet, token, { silent: true })}
            disabled={isSyncing}
            className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#D4AF37]/20 bg-[#151310] hover:bg-[#1D1914] text-xs font-medium text-[#D6CBB8] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#E0BF67] ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isSyncing ? 'Syncing Sheet…' : 'Sync Sheet'}
          </button>
          <div className="px-1 text-[11px] text-[#847A68] truncate">
            {user.displayName || user.email}
          </div>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (56px) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 pt-safe px-4 bg-[#0C0B09]/92 backdrop-blur-md border-b border-[#D4AF37]/15 flex items-center justify-between">
        <span className="font-display text-xl font-semibold tracking-wide text-[#F7F3EA] whitespace-nowrap truncate">
          Sri Covering Jewelry
        </span>
        <button
          type="button"
          onClick={() => fetchAllData(spreadsheet, token, { silent: true })}
          disabled={isSyncing}
          aria-label="Sync Google Sheet"
          className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#E0BF67] hover:text-[#ECD28B] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 py-5 pb-24 sm:px-6 sm:py-7 lg:px-10 lg:py-8 lg:pb-10">
        <div className="max-w-6xl mx-auto">
          {previewViewerMode && isActualAdmin && (
            <div className="mb-5 rounded-xl border border-[#D4AF37]/30 bg-[#171410] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E8C56C]">
              <span>Previewing read-only Staff View — photo uploads are hidden.</span>
              <button
                type="button"
                onClick={() => setPreviewViewerMode(false)}
                className="font-semibold underline whitespace-nowrap cursor-pointer"
              >
                Return to Admin
              </button>
            </div>
          )}

          {dataError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-[#E38C8C]/35 bg-[#E38C8C]/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#F2BDBD]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{dataError}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchAllData(spreadsheet, token)}
                className="min-h-[36px] px-3 rounded-lg bg-[#E38C8C]/20 hover:bg-[#E38C8C]/30 font-medium text-[#FFF5F5] cursor-pointer self-start sm:self-auto whitespace-nowrap"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === 'home' && (
            <HomeDashboard
              products={products}
              orders={orders}
              isLoading={isLoadingData}
              isAdmin={isAdmin}
              sheetTitle={spreadsheet.title}
              onNavigateProducts={() => setActiveTab('products')}
              onNavigateOrders={() => setActiveTab('orders')}
              onSelectOrder={(order) => {
                setSelectedOrder(order);
                setActiveTab('orders');
              }}
              onSelectProduct={(product) => {
                setSelectedProduct(product);
                setActiveTab('products');
              }}
              onOpenAddProduct={() => setProductFormState({ mode: 'create' })}
            />
          )}

          {activeTab === 'products' && (
            <ProductsView
              products={products}
              isLoading={isLoadingData}
              isAdmin={isAdmin}
              selectedProduct={selectedProduct}
              onSelectProduct={setSelectedProduct}
              onOpenAdd={() => setProductFormState({ mode: 'create' })}
              onOpenEdit={(product) => setProductFormState({ mode: 'edit', product })}
              onDeleteProduct={handleDeleteProduct}
              onUpdateStock={handleUpdateStock}
              onQuickPhotoUpload={handleQuickPhotoUpload}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersView
              orders={orders}
              isLoading={isLoadingData}
              isAdmin={isAdmin}
              selectedOrder={selectedOrder}
              onSelectOrder={setSelectedOrder}
              onOpenNewOrder={() => setIsOrderFormOpen(true)}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onDeleteOrder={handleDeleteOrder}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              user={user}
              spreadsheet={spreadsheet}
              isActualAdmin={isActualAdmin}
              isAdmin={isAdmin}
              previewViewerMode={previewViewerMode}
              onTogglePreviewViewer={() => setPreviewViewerMode((v) => !v)}
              adminEmails={adminEmails}
              onAddAdminEmail={handleAddAdminEmail}
              onRemoveAdminEmail={handleRemoveAdminEmail}
              onSyncNow={() => fetchAllData(spreadsheet, token, { silent: true })}
              isSyncing={isSyncing}
              onSwitchSheet={handleSwitchSheet}
              onSignOut={handleSignOut}
              lastSyncedLabel={lastSyncedLabel}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (64px) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0C0B09]/95 backdrop-blur-md border-t border-[#D4AF37]/20 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-[#E8C56C]' : 'text-[#8E826E] hover:text-[#D6CBB8]'
                }`}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={active ? 2.2 : 1.75}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Product Add/Edit Modal */}
      {productFormState && (
        <ProductFormModal
          mode={productFormState.mode}
          initialProduct={productFormState.product}
          existingProducts={products}
          isAdmin={isAdmin}
          onClose={() => setProductFormState(null)}
          onUploadPhoto={handleUploadPhoto}
          onSubmit={handleProductFormSubmit}
        />
      )}

      {/* New Order Modal */}
      {isOrderFormOpen && (
        <OrderFormModal
          existingOrderIds={orders.map((o) => o.orderId)}
          products={products}
          onClose={() => setIsOrderFormOpen(false)}
          onSubmit={handleOrderFormSubmit}
        />
      )}

      {/* Explicit Confirmation Modal for all mutating API calls */}
      <ConfirmModal
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed left-4 right-4 sm:left-auto sm:right-6 bottom-20 lg:bottom-6 z-50 sm:max-w-sm rounded-xl border px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-xs font-medium animate-fade-in ${
            toast.tone === 'error'
              ? 'border-[#E38C8C]/40 bg-[#231414] text-[#F4C6C6]'
              : 'border-[#D4AF37]/40 bg-[#181510] text-[#F7F3EA]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 text-[#E38C8C] shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[#E0BF67] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-[#8E826E] hover:text-[#F7F3EA] shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
