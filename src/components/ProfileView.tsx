import { useState } from 'react';
import {
  LogOut,
  FileSpreadsheet,
  RefreshCw,
  ShieldCheck,
  Eye,
  UserPlus,
  X,
  Unlink,
  ExternalLink,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { SpreadsheetConfig } from '../types';

interface ProfileViewProps {
  user: User;
  spreadsheet: SpreadsheetConfig;
  isActualAdmin: boolean;
  isAdmin: boolean;
  previewViewerMode: boolean;
  onTogglePreviewViewer: () => void;
  adminEmails: string[];
  onAddAdminEmail: (email: string) => void;
  onRemoveAdminEmail: (email: string) => void;
  onSyncNow: () => void;
  isSyncing: boolean;
  onSwitchSheet: () => void;
  onSignOut: () => void;
  lastSyncedLabel: string | null;
}

export function ProfileView({
  user,
  spreadsheet,
  isActualAdmin,
  isAdmin,
  previewViewerMode,
  onTogglePreviewViewer,
  adminEmails,
  onAddAdminEmail,
  onRemoveAdminEmail,
  onSyncNow,
  isSyncing,
  onSwitchSheet,
  onSignOut,
  lastSyncedLabel,
}: ProfileViewProps) {
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const initials = (user.displayName || user.email || 'S')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleAddEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newAdminEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) return;
    onAddAdminEmail(cleaned);
    setNewAdminEmail('');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F7F3EA]">
          Profile
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#B5AB99]">
          Account details, connected spreadsheet, and role settings
        </p>
      </div>

      {/* Account Card */}
      <section className="rounded-2xl border border-[#D4AF37]/25 bg-[#12100D] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            {user.photoURL && !avatarFailed ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account avatar'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-16 w-16 rounded-full object-cover border border-[#D4AF37]/40 shrink-0"
              />
            ) : (
              <div className="h-16 w-16 rounded-full bg-[#1F1B15] border border-[#D4AF37]/40 flex items-center justify-center font-display text-2xl font-semibold text-[#E0BF67] shrink-0">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-[#F7F3EA] truncate">
                {user.displayName || 'Google Account'}
              </h2>
              <p className="text-sm text-[#B5AB99] truncate">{user.email}</p>
              <p className="mt-1 text-xs text-[#E0BF67]">
                {isAdmin ? 'Admin access · Photo uploads enabled' : 'Viewer mode · Read-only catalog'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] px-5 rounded-lg border border-[#E38C8C]/35 bg-[#E38C8C]/10 hover:bg-[#E38C8C]/20 text-sm font-medium text-[#F2BDBD] inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </section>

      {/* Connected Google Sheet */}
      <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <FileSpreadsheet className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#F7F3EA] truncate">
                {spreadsheet.title}
              </h2>
              <p className="mt-0.5 text-xs text-[#B5AB99]">
                Products tab: <span className="text-[#F7F3EA]">{spreadsheet.productsSheetTitle}</span>
                {' · '}
                Orders tab: <span className="text-[#F7F3EA]">{spreadsheet.ordersSheetTitle}</span>
              </p>
              {lastSyncedLabel && (
                <p className="mt-1 text-[11px] text-[#8E826E]">
                  Last synced {lastSyncedLabel}
                </p>
              )}
            </div>
          </div>

          <a
            href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(
              spreadsheet.spreadsheetId
            )}/edit`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3 rounded-lg border border-[#D4AF37]/25 bg-[#1A1713] hover:bg-[#231F19] text-xs font-medium text-[#E0BF67] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            Open Sheet
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={onSyncNow}
            disabled={isSyncing}
            className="min-h-[42px] px-4 rounded-lg border border-[#D4AF37]/30 bg-[#1A1713] hover:bg-[#24201A] text-sm font-medium text-[#F7F3EA] inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#E0BF67] ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isSyncing ? 'Syncing…' : 'Sync Data'}
          </button>

          <button
            type="button"
            onClick={onSwitchSheet}
            className="min-h-[42px] px-4 rounded-lg border border-[#D4AF37]/15 bg-transparent hover:bg-[#1A1713] text-sm font-medium text-[#C8BFA9] inline-flex items-center gap-2 cursor-pointer"
          >
            <Unlink className="h-4 w-4" aria-hidden="true" />
            Switch Spreadsheet
          </button>
        </div>
      </section>

      {/* Admin Access Control */}
      {isActualAdmin && (
        <section className="rounded-2xl border border-[#D4AF37]/15 bg-[#12100D] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-base font-semibold text-[#F7F3EA]">
                  Admin Photo Upload Controls
                </h2>
                <p className="text-xs text-[#B5AB99] mt-0.5">
                  Only listed admin accounts can upload product photos or edit catalog rows.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onTogglePreviewViewer}
              className={`min-h-[40px] px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                previewViewerMode
                  ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#F7F3EA]'
                  : 'border-[#D4AF37]/25 bg-[#1A1713] text-[#C8BFA9] hover:text-[#F7F3EA]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {previewViewerMode ? 'Exit Viewer Preview' : 'Preview Staff View'}
            </button>
          </div>

          <form onSubmit={handleAddEmail} className="flex gap-2">
            <label htmlFor="admin-email-input" className="sr-only">
              Add admin email address
            </label>
            <input
              id="admin-email-input"
              type="email"
              value={newAdminEmail}
              onChange={(e) => setNewAdminEmail(e.target.value)}
              placeholder="Add another admin Google email…"
              className="flex-1 min-h-[44px] rounded-lg border border-[#D4AF37]/20 bg-[#0A0908] px-3.5 text-sm text-[#F7F3EA] placeholder:text-[#6E6556] focus:border-[#D4AF37] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Add
            </button>
          </form>

          <ul className="divide-y divide-[#D4AF37]/10 border-t border-[#D4AF37]/10">
            {adminEmails.map((email) => {
              const isSelf = email.toLowerCase() === (user.email || '').toLowerCase();
              return (
                <li
                  key={email}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-[#E9E2D4] truncate">
                    {email}
                    {isSelf && (
                      <span className="ml-2 text-xs text-[#E0BF67]">You</span>
                    )}
                  </span>
                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => onRemoveAdminEmail(email)}
                      aria-label={`Remove ${email}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#8E826E] hover:text-[#E38C8C] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
