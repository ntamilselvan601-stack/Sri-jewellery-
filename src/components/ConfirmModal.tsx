import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import { ConfirmState } from '../types';

interface ConfirmModalProps {
  state: ConfirmState | null;
  onClose: () => void;
}

export function ConfirmModal({ state, onClose }: ConfirmModalProps) {
  const [isWorking, setIsWorking] = useState(false);

  if (!state) return null;

  const isDanger = state.tone === 'danger';

  const handleConfirm = async () => {
    setIsWorking(true);
    try {
      await state.onConfirm();
      onClose();
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[#D4AF37]/30 bg-[#14120F] p-6 animate-sheet-up">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {isDanger ? (
              <AlertTriangle className="h-5 w-5 text-[#E38C8C] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-[#E0BF67] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div>
              <h3
                id="confirm-modal-title"
                className="font-display text-2xl font-semibold text-[#F7F3EA] leading-tight"
              >
                {state.title}
              </h3>
              <p className="mt-2 text-sm text-[#B5AB99] leading-relaxed">
                {state.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isWorking}
            aria-label="Close confirmation dialog"
            className="min-h-[40px] min-w-[40px] -mt-1 -mr-1 rounded-full flex items-center justify-center text-[#847A68] hover:text-[#F7F3EA] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pb-safe">
          <button
            type="button"
            onClick={onClose}
            disabled={isWorking}
            className="min-h-[44px] px-5 rounded-lg border border-[#D4AF37]/20 bg-transparent hover:bg-[#1F1B15] text-sm font-medium text-[#D6CBB8] cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isWorking}
            className={`min-h-[44px] px-5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors ${
              isDanger
                ? 'bg-[#C45C5C] hover:bg-[#D16B6B] text-[#FFF7F7]'
                : 'bg-[#D4AF37] hover:bg-[#E0BF67] text-[#0A0908]'
            }`}
          >
            {isWorking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {state.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
