import { ShieldCheck, FileSpreadsheet, ImagePlus, Loader2 } from 'lucide-react';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutLanding({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutLandingProps) {
  return (
    <div className="min-h-dvh bg-[#0A0908] text-[#F7F3EA] flex flex-col lg:grid lg:grid-cols-12">
      {/* Editorial Hero Column */}
      <div className="relative lg:col-span-7 min-h-[38vh] sm:min-h-[44vh] lg:min-h-dvh overflow-hidden bg-[#110F0D]">
        <img
          src="/src/assets/images/sri_jewelry_hero_1798543817665.jpg"
          alt="Traditional South Indian gold covering necklace and jhumka earrings displayed on dark obsidian velvet"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908] via-[#0A0908]/45 to-[#0A0908]/20 lg:bg-gradient-to-r lg:from-transparent lg:via-[#0A0908]/25 lg:to-[#0A0908]" />

        <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-10 lg:p-12">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#0A0908]/70 backdrop-blur-sm"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#E0BF67]" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M12 3l7 7-7 11L5 10l7-7z" />
                <path d="M5 10h14" />
              </svg>
            </span>
            <span className="font-display text-lg tracking-wide text-[#F7F3EA] whitespace-nowrap">
              Sri Covering Jewelry
            </span>
          </div>

          <div className="max-w-xl pt-16 lg:pt-0">
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] leading-[1.06] font-semibold text-[#F7F3EA] text-balance">
              Fine Covering Jewelry, Managed from One Sheet
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#D6CBB8] max-w-md leading-relaxed">
              Monitor live stock levels, upload product photography directly to Drive, and track customer orders right in your mobile browser.
            </p>
          </div>
        </div>
      </div>

      {/* Connect Column */}
      <div className="lg:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14 bg-[#0A0908]">
        <div className="w-full max-w-sm mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F7F3EA]">
            Connect Your Workspace
          </h2>
          <p className="mt-2 text-sm text-[#B5AB99] leading-relaxed">
            Sign in with Google to connect your live Sri Covering Jewelry spreadsheet and store photo folder.
          </p>

          <div className="mt-7 divide-y divide-[#D4AF37]/15 border-y border-[#D4AF37]/15">
            <div className="py-3.5 flex items-start gap-3">
              <FileSpreadsheet className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-sm font-medium text-[#F7F3EA]">Google Sheets Database</div>
                <p className="text-xs text-[#B5AB99] mt-0.5">
                  Reads and updates your Products and Orders tabs in real time.
                </p>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <ImagePlus className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-sm font-medium text-[#F7F3EA]">Admin Photo Uploads</div>
                <p className="text-xs text-[#B5AB99] mt-0.5">
                  Saves uploaded product photos to Google Drive and links the URL in your catalog.
                </p>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#D4AF37] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-sm font-medium text-[#F7F3EA]">Private Session Control</div>
                <p className="text-xs text-[#B5AB99] mt-0.5">
                  Access is held only in memory and every sheet update asks for confirmation.
                </p>
              </div>
            </div>
          </div>

          {notice && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-[#E38C8C]/35 bg-[#E38C8C]/10 px-3.5 py-2.5 text-xs text-[#F2BDBD]"
            >
              {notice}
            </div>
          )}

          {/* Official-style Sign in with Google Button */}
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="mt-7 w-full min-h-[48px] px-5 py-3 rounded-lg bg-[#F7F3EA] hover:bg-white active:scale-[0.99] text-[#141210] border border-[#D4AF37]/40 font-medium text-sm flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSigningIn ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#141210]" aria-hidden="true" />
            ) : (
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="h-5 w-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
            )}
            <span className="whitespace-nowrap">
              {isSigningIn ? 'Connecting account…' : 'Sign in with Google'}
            </span>
          </button>

          <p className="mt-5 text-[11px] text-[#847A68] text-center leading-relaxed">
            No installation required. Works directly in your mobile or desktop browser.
          </p>
        </div>
      </div>
    </div>
  );
}
