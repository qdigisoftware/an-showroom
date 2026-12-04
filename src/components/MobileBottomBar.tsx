import { CalendarCheck, LayoutGrid, PhoneCall, Tv, Wind } from 'lucide-react';
import type { CategoryId, PublicShowroomConfig } from '../types/showroom';

interface MobileBottomBarProps {
  config: PublicShowroomConfig;
  activeCategory: CategoryId;
  onSelectCategory: (category: CategoryId) => void;
  onOpenBooking: () => void;
}

export function MobileBottomBar({
  config,
  activeCategory,
  onSelectCategory,
  onOpenBooking,
}: MobileBottomBarProps) {
  function jumpToCatalog(cat: CategoryId) {
    onSelectCategory(cat);
    const el = document.getElementById('catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <nav
      aria-label="Mobile app navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-lg border-t border-red-200/80 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 shadow-[0_-6px_24px_rgba(127,29,29,0.10)] no-print"
    >
      <button
        type="button"
        onClick={() => jumpToCatalog('all')}
        className={`flex flex-col items-center justify-center min-h-[46px] py-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
          activeCategory === 'all' ? 'bg-emerald-50 text-[#0B3B2E]' : 'text-slate-600'
        }`}
      >
        <LayoutGrid className="w-4 h-4 mb-0.5" />
        <span>All</span>
      </button>

      <button
        type="button"
        onClick={() => jumpToCatalog('tv')}
        className={`flex flex-col items-center justify-center min-h-[46px] py-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
          activeCategory === 'tv' ? 'bg-emerald-50 text-[#0B3B2E]' : 'text-slate-600'
        }`}
      >
        <Tv className="w-4 h-4 mb-0.5" />
        <span>TV</span>
      </button>

      <button
        type="button"
        onClick={() => jumpToCatalog('cooler')}
        className={`flex flex-col items-center justify-center min-h-[46px] py-1 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
          activeCategory === 'cooler' ? 'bg-emerald-50 text-[#0B3B2E]' : 'text-slate-600'
        }`}
      >
        <Wind className="w-4 h-4 mb-0.5" />
        <span>Cooler</span>
      </button>

      <button
        type="button"
        onClick={onOpenBooking}
        className="flex flex-col items-center justify-center min-h-[46px] py-1 rounded-xl bg-gradient-to-r from-[#B91C1C] to-[#991B1B] text-white text-[10px] font-extrabold shadow-xs cursor-pointer"
      >
        <CalendarCheck className="w-4 h-4 mb-0.5" />
        <span>Book</span>
      </button>

      <a
        href={`tel:${config.phone.replace(/\s+/g, '')}`}
        className="flex flex-col items-center justify-center min-h-[46px] py-1 rounded-xl text-[10px] font-bold text-[#065F46]"
      >
        <PhoneCall className="w-4 h-4 mb-0.5" />
        <span>Call</span>
      </a>
    </nav>
  );
}
