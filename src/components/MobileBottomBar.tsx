import { CalendarCheck, LayoutGrid, PhoneCall, Refrigerator, Tv } from 'lucide-react';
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
      aria-label="Mobile quick actions"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 grid grid-cols-5 gap-1 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] no-print"
    >
      <button
        type="button"
        onClick={() => jumpToCatalog('all')}
        className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
          activeCategory === 'all' ? 'text-blue-600' : 'text-slate-600'
        }`}
      >
        <LayoutGrid className="w-4 h-4 mb-0.5" />
        <span>All</span>
      </button>

      <button
        type="button"
        onClick={() => jumpToCatalog('tv')}
        className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
          activeCategory === 'tv' ? 'text-blue-600' : 'text-slate-600'
        }`}
      >
        <Tv className="w-4 h-4 mb-0.5" />
        <span>TVs</span>
      </button>

      <button
        type="button"
        onClick={() => jumpToCatalog('refrigerator')}
        className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
          activeCategory === 'refrigerator' ||
          activeCategory === 'washing-machine' ||
          activeCategory === 'ac' ||
          activeCategory === 'kitchen'
            ? 'text-blue-600'
            : 'text-slate-600'
        }`}
      >
        <Refrigerator className="w-4 h-4 mb-0.5" />
        <span>Appliances</span>
      </button>

      <button
        type="button"
        onClick={onOpenBooking}
        className="flex flex-col items-center justify-center py-1 rounded-xl bg-blue-600 text-white text-[10px] font-bold shadow-xs cursor-pointer"
      >
        <CalendarCheck className="w-4 h-4 mb-0.5" />
        <span>Book Form</span>
      </button>

      <a
        href={`tel:${config.phone.replace(/\s+/g, '')}`}
        className="flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold text-emerald-700"
      >
        <PhoneCall className="w-4 h-4 mb-0.5" />
        <span>Call</span>
      </a>
    </nav>
  );
}
