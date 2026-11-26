import { Globe, Lock, PhoneCall, ShieldCheck, CalendarCheck } from 'lucide-react';
import type { PublicShowroomConfig } from '../types/showroom';
import type { Lang } from '../lib/i18n';

interface NavbarProps {
  config: PublicShowroomConfig;
  lang: Lang;
  onToggleLang: () => void;
  onOpenBooking: () => void;
  onOpenAdmin: () => void;
  isAdminOpen: boolean;
}

export function Navbar({
  config,
  lang,
  onToggleLang,
  onOpenBooking,
  onOpenAdmin,
  isAdminOpen,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md no-print">
      <div className="bg-slate-900 text-slate-100 text-xs py-1.5 px-3">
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <a
          href="#top"
          onClick={(e) => {
            if (isAdminOpen) {
              e.preventDefault();
              onOpenAdmin();
            }
          }}
          className="flex items-center gap-3 min-w-0"
        >
          <img
            src="/images/an-logo.png"
            alt={config.showroomName}
            className="w-10 h-10 rounded-xl bg-white p-1.5 object-contain shadow-xs ring-1 ring-slate-200/90 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-base sm:text-xl tracking-tight text-slate-900 whitespace-nowrap">
                {config.showroomName}
              </span>
              <span className="hidden sm:inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                Showcase Only
              </span>
            </div>
            <p className="hidden sm:block text-[11px] text-slate-500 truncate">{config.tagline}</p>
            <p className="sm:hidden text-[10px] font-medium text-emerald-700 truncate">
              TV & Home Appliances Showcase
            </p>
          </div>
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#catalog" className="hover:text-slate-900 transition-colors">
            Catalog
          </a>
          <a href="#booking-form" className="hover:text-slate-900 transition-colors">
            Book Form
          </a>
          <a href="#showroom-info" className="hover:text-slate-900 transition-colors">
            Visit Showroom
          </a>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            title="Switch Language (English / Hindi)"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 sm:px-2.5 py-1.5 sm:py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>{lang === 'en' ? 'हिंदी' : 'EN'}</span>
          </button>

          <a
            href={`tel:${config.phone.replace(/\s+/g, '')}`}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
            <span>Call Showroom</span>
          </a>

          <button
            type="button"
            onClick={onOpenBooking}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span className="hidden sm:inline">{lang === 'en' ? 'Book Visit' : 'बुक फॉर्म'}</span>
            <span className="sm:hidden">{lang === 'en' ? 'Book' : 'बुक'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            title="Showroom Staff / Admin Portal"
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              isAdminOpen
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isAdminOpen ? 'Exit Staff' : 'Staff'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
