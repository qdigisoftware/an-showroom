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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              Showcase Booking • No Online Purchase
            </span>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              {selectedProduct ? 'Book Product Demo / Visit' : 'Book Showroom Visit'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking form"
            className="rounded-full bg-slate-100 hover:bg-slate-200 p-2 text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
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
