import { CalendarCheck, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import type { Product } from '../types/showroom';
import { calcDiscountPercent, formatINR } from '../lib/format';
import { UI_COPY, type Lang } from '../lib/i18n';

interface ProductDetailModalProps {
  product: Product | null;
  lang: Lang;
  onClose: () => void;
  onBookProduct: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  lang,
  onClose,
  onBookProduct,
}: ProductDetailModalProps) {
  if (!product) return null;
  const copy = UI_COPY[lang];
  const discountPct = calcDiscountPercent(product.mrp, product.showroomPrice);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close specifications"
          className="sticky top-3 float-right mr-3 mt-3 z-10 rounded-full bg-slate-100 hover:bg-slate-200 p-2 text-slate-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid md:grid-cols-12 gap-6 p-5 sm:p-7">
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="aspect-square rounded-2xl overflow-hidden bg-[#EAECEF] border border-slate-200 p-5 flex items-center justify-center">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{product.warranty}</span>
              </div>
              <p className="text-emerald-800">
                100% Genuine Sealed Unit • Live Showroom Demo Available • Zero Online Payment
              </p>
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="text-blue-700 uppercase tracking-wider">{product.brand}</span>
                <span className="text-slate-300">•</span>
                <span className="font-mono text-slate-500">Model: {product.modelCode}</span>
                {discountPct > 0 && (
                  <span className="rounded-md bg-emerald-600 text-white px-2 py-0.5 text-[11px]">
                    {discountPct}% OFF MRP
                  </span>
                )}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                {product.name}
              </h2>

              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {product.shortDescription}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500">{copy.showroomPrice}</div>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <span className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
                    {formatINR(product.showroomPrice)}
                  </span>
                  {product.mrp > product.showroomPrice && (
                    <span className="text-sm text-slate-400 line-through tabular-nums">
                      MRP {formatINR(product.mrp)}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-600 mt-1 flex flex-wrap gap-3">
                  {product.emiStartsAt && (
                    <span>EMI starts {formatINR(product.emiStartsAt)}/month</span>
                  )}
                  {product.exchangeBonus && (
                    <span className="text-amber-700 font-semibold">
                      Exchange Bonus up to {formatINR(product.exchangeBonus)}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookProduct(product);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Book This Model (Free)</span>
              </button>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Key Highlights
              </h3>
              <div className="grid sm:grid-cols-2 gap-1.5">
                {product.highlights.map((h) => (
                  <div key={h} className="flex items-center gap-2 text-xs sm:text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>

            {Object.keys(product.fullSpecs).length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Technical Specifications
                </h3>
                <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-200">
                  {Object.entries(product.fullSpecs).map(([key, val]) => (
                    <div
                      key={key}
                      className="grid grid-cols-12 text-xs sm:text-sm bg-white even:bg-slate-50/70"
                    >
                      <div className="col-span-5 px-3.5 py-2.5 font-semibold text-slate-600">
                        {key}
                      </div>
                      <div className="col-span-7 px-3.5 py-2.5 text-slate-900">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
