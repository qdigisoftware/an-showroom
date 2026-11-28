import { ShieldCheck, X } from 'lucide-react';
import type { Product, PublicShowroomConfig } from '../types/showroom';
import type { Lang } from '../lib/i18n';
import { BookingForm } from './BookingForm';

interface BookingModalProps {
  isOpen: boolean;
  config: PublicShowroomConfig;
  products: Product[];
  selectedProduct: Product | null;
  onSelectProduct: (product: Product | null) => void;
  lang: Lang;
  onClose: () => void;
}

export function BookingModal({
  isOpen,
  config,
  products,
  selectedProduct,
  onSelectProduct,
  lang,
  onClose,
}: BookingModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92dvh] sm:max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-5 pt-2.5 pb-3.5 no-print">
          <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Showcase Booking • Cash Only (No EMI)</span>
              </span>
              <h2 className="font-display text-base sm:text-xl font-extrabold text-slate-900 truncate">
                {selectedProduct ? 'Book Product Demo / Visit' : 'Book Showroom Visit'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking form"
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <BookingForm
            config={config}
            products={products}
            selectedProduct={selectedProduct}
            onSelectProduct={onSelectProduct}
            lang={lang}
            compact
            onSuccessDone={onClose}
          />
        </div>
      </div>
    </div>
  );
}
