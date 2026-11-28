import { CalendarCheck, Globe, PhoneCall, ShieldCheck } from 'lucide-react';
import type { PublicShowroomConfig } from '../types/showroom';
import type { Lang } from '../lib/i18n';

interface NavbarProps {
  config: PublicShowroomConfig;
  lang: Lang;
  onToggleLang: () => void;
  onOpenBooking: () => void;
  isStaffView?: boolean;
  onNavigateHome?: () => void;
}

export function Navbar({
  config,
  lang,
  onToggleLang,
  onOpenBooking,
  isStaffView = false,
  onNavigateHome,
}: NavbarProps) {
  function handleNavHome(e: React.MouseEvent<HTMLAnchorElement>, hash?: string) {
    if (!isStaffView || !onNavigateHome) return;
    e.preventDefault();
    onNavigateHome();
    if (hash) {
      requestAnimationFrame(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      });
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-lg pt-[env(safe-area-inset-top)] no-print">
      <div className="bg-slate-900 text-slate-100 text-[11px] sm:text-xs py-1 sm:py-1.5 px-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <p className="truncate font-medium flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{config.announcementBanner}</span>
          </p>
          <span className="hidden md:inline-flex shrink-0 text-slate-300">
            {config.openingHours}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        <a
          href="/"
          onClick={(e) => handleNavHome(e)}
          className="flex items-center gap-2.5 sm:gap-3 min-w-0"
        >
          <img
            src="/images/an-logo.png"
            alt={config.showroomName}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white p-1 sm:p-1.5 object-contain shadow-xs ring-1 ring-slate-200/90 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-display font-extrabold text-[15px] sm:text-xl tracking-tight text-slate-900 truncate">
                {config.showroomName}
              </span>
              <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 shrink-0">
                Showcase Only
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-500 truncate">{config.tagline}</p>
            <p className="sm:hidden text-[10px] font-semibold text-emerald-700 truncate">
              TV & Coolers • Cash Only
            </p>
          </div>
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#catalog"
            onClick={(e) => handleNavHome(e, 'catalog')}
            className="hover:text-slate-900 transition-colors"
          >
            Catalog
          </a>
          <a
            href="#booking-form"
            onClick={(e) => handleNavHome(e, 'booking-form')}
            className="hover:text-slate-900 transition-colors"
          >
            Book Form
          </a>
          <a
            href="#showroom-info"
            onClick={(e) => handleNavHome(e, 'showroom-info')}
            className="hover:text-slate-900 transition-colors"
          >
            Visit Showroom
          </a>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            title="Switch Language (English / Hindi)"
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 min-h-[38px] px-2.5 py-1.5 sm:py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>{lang === 'en' ? 'हिंदी' : 'EN'}</span>
          </button>

          <a
            href={`tel:${config.phone.replace(/\s+/g, '')}`}
            aria-label="Call Showroom"
            className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white min-h-[38px] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
            <span>Call Showroom</span>
          </a>

          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[38px] px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span className="hidden sm:inline">{lang === 'en' ? 'Book Visit' : 'बुक फॉर्म'}</span>
            <span className="sm:hidden">{lang === 'en' ? 'Book' : 'बुक'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
