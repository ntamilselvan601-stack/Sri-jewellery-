import { useState } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Link2,
  Loader2,
  LogOut,
  Check,
  AlertCircle,
} from 'lucide-react';
import { SheetTabMeta, SpreadsheetConfig } from '../types';
import {
  createStoreSpreadsheet,
  DEFAULT_ORDER_HEADERS,
  DEFAULT_PRODUCT_HEADERS,
  detectStoreTabs,
  ensureTabExists,
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  WorkspaceApiError,
} from '../services/googleWorkspace';

interface SheetSetupViewProps {
  token: string;
  userEmail: string;
  onConnected: (config: SpreadsheetConfig) => void;
  onSignOut: () => void;
  onUnauthorized: () => void;
}

export function SheetSetupView({
  token,
  userEmail,
  onConnected,
  onSignOut,
  onUnauthorized,
}: SheetSetupViewProps) {
  const [sheetInput, setSheetInput] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pendingMeta, setPendingMeta] = useState<{
    spreadsheetId: string;
    title: string;
    tabs: SheetTabMeta[];
    productsSheetTitle: string;
    ordersSheetTitle: string;
  } | null>(null);

  const handleApiError = (err: unknown, fallback: string) => {
    if (err instanceof WorkspaceApiError && err.status === 401) {
      onUnauthorized();
      return;
    }
    setError(err instanceof Error ? err.message : fallback);
  };

  const handleCreateNew = async () => {
    setError(null);
    setIsCreating(true);
    try {
      const config = await createStoreSpreadsheet(token);
      onConnected(config);
    } catch (err) {
      handleApiError(err, 'Could not create spreadsheet. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleInspectExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setError('Paste a valid Google Sheets URL or Spreadsheet ID.');
      return;
    }
    setIsChecking(true);
    try {
      const meta = await fetchSpreadsheetMetadata(id, token);
      const detected = detectStoreTabs(meta.tabs);
      if (detected.productsSheetTitle && detected.ordersSheetTitle) {
        onConnected({
          spreadsheetId: id,
          title: meta.title,
          productsSheetTitle: detected.productsSheetTitle,
          ordersSheetTitle: detected.ordersSheetTitle,
          tabs: meta.tabs,
        });
      } else {
        setPendingMeta({
          spreadsheetId: id,
          title: meta.title,
          tabs: meta.tabs,
          productsSheetTitle: detected.productsSheetTitle || '__create__',
          ordersSheetTitle: detected.ordersSheetTitle || '__create__',
        });
      }
    } catch (err) {
      handleApiError(
        err,
        'Unable to access that spreadsheet. Verify the ID and your account access.'
      );
    } finally {
      setIsChecking(false);
    }
  };

  const handleFinalizeTabs = async () => {
    if (!pendingMeta) return;
    setError(null);
    setIsFinalizing(true);
    try {
      let productsTitle = pendingMeta.productsSheetTitle;
      let ordersTitle = pendingMeta.ordersSheetTitle;

      if (productsTitle === '__create__') {
        const added = await ensureTabExists(
          pendingMeta.spreadsheetId,
          'Products',
          DEFAULT_PRODUCT_HEADERS,
          token
        );
        productsTitle = added.title;
      }
      if (ordersTitle === '__create__') {
        const added = await ensureTabExists(
          pendingMeta.spreadsheetId,
          'Orders',
          DEFAULT_ORDER_HEADERS,
          token
        );
        ordersTitle = added.title;
      }

      const refreshed = await fetchSpreadsheetMetadata(
        pendingMeta.spreadsheetId,
        token
      );
      onConnected({
        spreadsheetId: pendingMeta.spreadsheetId,
        title: refreshed.title,
        productsSheetTitle: productsTitle,
        ordersSheetTitle: ordersTitle,
        tabs: refreshed.tabs,
      });
    } catch (err) {
      handleApiError(err, 'Could not prepare spreadsheet tabs.');
    } finally {
      setIsFinalizing(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#0A0908] text-[#F7F3EA] flex flex-col">
      <header className="border-b border-[#D4AF37]/15 px-5 sm:px-8 h-16 flex items-center justify-between">
        <span className="font-display text-xl tracking-wide text-[#F7F3EA] whitespace-nowrap">
          Sri Covering Jewelry
        </span>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[40px] px-3 text-xs font-medium text-[#B5AB99] hover:text-[#F7F3EA] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign out
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-xl">
          <div className="text-xs text-[#D4AF37] tracking-wide mb-2">
            Signed in as {userEmail}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F7F3EA] text-balance">
            Connect Your Google Sheet
          </h1>
          <p className="mt-2 text-sm text-[#B5AB99] leading-relaxed">
            Link an existing spreadsheet containing <span className="text-[#F7F3EA]">Products</span> and <span className="text-[#F7F3EA]">Orders</span> tabs, or create a brand-new database formatted for Sri Covering Jewelry.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#E38C8C]/35 bg-[#E38C8C]/10 px-4 py-3 text-xs text-[#F2BDBD] flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {!pendingMeta ? (
            <div className="mt-7 space-y-5">
              {/* Option 1: Create New Sheet */}
              <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#14120F] p-5 sm:p-6">
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-[#D4AF37]/12 border border-[#D4AF37]/25 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="h-5 w-5 text-[#E0BF67]" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-semibold text-[#F7F3EA]">
                      Create a new store spreadsheet
                    </h2>
                    <p className="mt-1 text-xs text-[#B5AB99] leading-relaxed">
                      Creates <span className="text-[#F7F3EA]">Sri Covering Jewelry — Store Database</span> with ready-to-use <span className="font-mono text-[#E0BF67]">Products</span> (ProductID, ProductName, Category, Price, StockQuantity, Description, ImageURL, CoveringType) and <span className="font-mono text-[#E0BF67]">Orders</span> tabs.
                    </p>
                    <button
                      type="button"
                      onClick={handleCreateNew}
                      disabled={isCreating}
                      className="mt-4 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] active:scale-[0.99] text-[#0A0908] font-semibold text-sm inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                    >
                      {isCreating ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      )}
                      {isCreating ? 'Creating sheet…' : 'Create Google Sheet'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Option 2: Connect Existing Sheet */}
              <form
                onSubmit={handleInspectExisting}
                className="rounded-2xl border border-[#D4AF37]/15 bg-[#110F0D] p-5 sm:p-6"
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-[#1F1B15] border border-[#D4AF37]/15 flex items-center justify-center shrink-0">
                    <Link2 className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-semibold text-[#F7F3EA]">
                      Connect an existing spreadsheet
                    </h2>
                    <p className="mt-1 text-xs text-[#B5AB99]">
                      Paste your Google Sheets URL or Spreadsheet ID.
                    </p>
                    <label htmlFor="sheet-url-input" className="sr-only">
                      Google Sheets URL or ID
                    </label>
                    <input
                      id="sheet-url-input"
                      type="text"
                      value={sheetInput}
                      onChange={(e) => setSheetInput(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="mt-3 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 text-sm text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isChecking || !sheetInput.trim()}
                      className="mt-3 min-h-[44px] px-5 py-2.5 rounded-lg border border-[#D4AF37]/40 bg-[#1B1814] hover:bg-[#24201A] text-[#F7F3EA] font-medium text-sm inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isChecking && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      {isChecking ? 'Checking tabs…' : 'Connect Sheet'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          ) : (
            <div className="mt-7 rounded-2xl border border-[#D4AF37]/30 bg-[#14120F] p-5 sm:p-6 space-y-5">
              <div>
                <div className="text-xs text-[#D4AF37]">Spreadsheet Found</div>
                <h2 className="text-lg font-semibold text-[#F7F3EA] mt-0.5">
                  {pendingMeta.title}
                </h2>
                <p className="text-xs text-[#B5AB99] mt-1">
                  Map existing tabs or let the app add missing <span className="text-[#F7F3EA]">Products</span> / <span className="text-[#F7F3EA]">Orders</span> tabs with headers.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#D6CBB8]">
                    Products Tab
                  </span>
                  <select
                    value={pendingMeta.productsSheetTitle}
                    onChange={(e) =>
                      setPendingMeta({
                        ...pendingMeta,
                        productsSheetTitle: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/25 bg-[#0A0908] px-3 text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="__create__">+ Create new &quot;Products&quot; tab</option>
                    {pendingMeta.tabs.map((tab) => (
                      <option key={tab.sheetId} value={tab.title}>
                        {tab.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#D6CBB8]">
                    Orders Tab
                  </span>
                  <select
                    value={pendingMeta.ordersSheetTitle}
                    onChange={(e) =>
                      setPendingMeta({
                        ...pendingMeta,
                        ordersSheetTitle: e.target.value,
                      })
                    }
                    className="mt-1.5 w-full min-h-[44px] rounded-lg border border-[#D4AF37]/25 bg-[#0A0908] px-3 text-sm text-[#F7F3EA] focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="__create__">+ Create new &quot;Orders&quot; tab</option>
                    {pendingMeta.tabs.map((tab) => (
                      <option key={tab.sheetId} value={tab.title}>
                        {tab.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleFinalizeTabs}
                  disabled={isFinalizing}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908] font-semibold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isFinalizing ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  )}
                  {isFinalizing ? 'Preparing tabs…' : 'Confirm & Open Store'}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingMeta(null)}
                  className="min-h-[44px] px-4 py-2.5 rounded-lg text-sm text-[#B5AB99] hover:text-[#F7F3EA] cursor-pointer"
                >
                  Choose different sheet
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
