import { GitCompareArrows, X } from 'lucide-react';
import type { Product } from '../types/showroom';

interface CompareBarProps {
  items: Product[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CompareBar({ items, onRemove, onClear, onOpenCompare }: CompareBarProps) {
  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-3xl rounded-2xl bg-[#0B2B22] text-white shadow-2xl border border-amber-400/40 p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 no-print">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-xs font-bold text-amber-300 uppercase tracking-wider shrink-0 mr-1">
          Compare ({items.length}/3):
        </span>
        {items.map((item) => (
          <div
            key={item.id}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#07221A] border border-emerald-700/60 px-2.5 py-1 text-xs shrink-0"
          >
            <span className="max-w-[130px] truncate font-medium">{item.name}</span>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.name}`}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onClear}
          className="text-xs text-slate-300 hover:text-white px-2 py-1.5 cursor-pointer"
        >
          Clear
        </button>
        <button
          type="button"
          disabled={items.length < 2}
          onClick={onOpenCompare}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] disabled:bg-slate-700 disabled:text-slate-400 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
        >
          <GitCompareArrows className="w-4 h-4" />
          <span>{items.length < 2 ? 'Add 1 more' : 'Compare Now'}</span>
        </button>
      </div>
    </div>
  );
}
