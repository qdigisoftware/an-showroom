import { CalendarCheck, X } from 'lucide-react';
import type { Product } from '../types/showroom';
import { formatINR } from '../lib/format';

interface CompareModalProps {
  isOpen: boolean;
  items: Product[];
  onClose: () => void;
  onBookProduct: (product: Product) => void;
}

export function CompareModal({ isOpen, items, onClose, onBookProduct }: CompareModalProps) {
  if (!isOpen || items.length < 2) return null;

  const allSpecKeys = Array.from(
    new Set(items.flatMap((item) => Object.keys(item.fullSpecs)))
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92dvh] sm:max-h-[90vh] overflow-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 px-4 sm:px-5 pt-2.5 pb-3.5 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto mb-2 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base sm:text-xl font-extrabold text-slate-900">
              Side-by-Side Model Comparison
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3.5 sm:p-5 overflow-x-auto">
          <table className="w-full min-w-[480px] sm:min-w-[600px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="w-24 sm:w-40 py-2.5 pr-3 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                  Feature
                </th>
                {items.map((item) => (
                  <th key={item.id} className="p-3 align-top">
                    <div className="h-28 rounded-xl overflow-hidden bg-[#EAECEF] p-2 flex items-center justify-center mb-2">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="text-[11px] font-bold text-blue-700">{item.brand}</div>
                    <div className="text-sm font-bold text-slate-900 leading-snug">
                      {item.name}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              <tr className="bg-blue-50/40">
                <td className="py-3 pr-4 font-semibold text-slate-700">Showroom Price</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3">
                    <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums">
                      {formatINR(item.showroomPrice)}
                    </div>
                    <div className="text-xs text-slate-400 line-through tabular-nums">
                      MRP {formatINR(item.mrp)}
                    </div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-700">Summary</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3 text-slate-600 align-top">
                    {item.shortDescription}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-700">Warranty</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3 text-slate-800">
                    {item.warranty}
                  </td>
                ))}
              </tr>
              {allSpecKeys.map((key) => (
                <tr key={key}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-600">{key}</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2.5 text-slate-800">
                      {item.fullSpecs[key] || '—'}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="py-4 pr-4 font-semibold text-slate-700">Action</td>
                {items.map((item) => (
                  <td key={item.id} className="p-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onBookProduct(item);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] text-white px-3 py-2.5 text-xs font-bold cursor-pointer"
                    >
                      <CalendarCheck className="w-4 h-4" />
                      <span>Book This Model</span>
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
