import {
  ArrowDown,
  BadgeIndianRupee,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Product, PublicShowroomConfig } from '../types/showroom';
import { formatINR, calcDiscountPercent } from '../lib/format';
import { UI_COPY, type Lang } from '../lib/i18n';

interface HeroSectionProps {
  config: PublicShowroomConfig;
  featuredProducts: Product[];
  totalProducts: number;
  lang: Lang;
  onBookProduct: (product: Product) => void;
  onOpenGeneralBooking: () => void;
}

export function HeroSection({
  config,
  featuredProducts,
  totalProducts,
  lang,
  onBookProduct,
  onOpenGeneralBooking,
}: HeroSectionProps) {
  const copy = UI_COPY[lang];
  const spotlight = featuredProducts.slice(0, 2);

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:24px_24px]"
      />

      <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 py-5 sm:py-12 lg:py-16">
        <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-3 sm:space-y-5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-sm font-semibold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
              <span>{copy.showcaseBadge}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] text-white">
              {copy.heroTitle}
            </h1>

            <p className="text-slate-300 text-xs sm:text-base lg:text-lg leading-relaxed max-w-2xl line-clamp-2 sm:line-clamp-none">
              {copy.heroSubtitle}
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1">
              <a
                href="#catalog"
                className="inline-flex items-center justify-center gap-1 sm:gap-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 min-h-[44px] px-2.5 sm:px-5 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold shadow-lg transition-all whitespace-nowrap"
              >
                <span className="sm:hidden">{lang === 'en' ? 'TV & Coolers' : 'TV व कूलर'}</span>
                <span className="hidden sm:inline">{copy.exploreCatalog}</span>
                <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              </a>

              <button
                type="button"
                onClick={onOpenGeneralBooking}
                className="inline-flex items-center justify-center gap-1 sm:gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white min-h-[44px] px-2.5 sm:px-5 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold shadow-lg shadow-blue-900/40 transition-all cursor-pointer whitespace-nowrap"
              >
                <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="sm:hidden">{lang === 'en' ? 'Book Visit Free' : 'बुक विज़िट'}</span>
                <span className="hidden sm:inline">{copy.generalBookBtn}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:grid sm:grid-cols-3 sm:gap-3 pt-3 sm:pt-4 border-t border-white/10 text-[11px] sm:text-sm">
              <div className="flex items-center gap-1.5 text-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                <span>{totalProducts}+ Models with Prices</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-200">
                <BadgeIndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                <span>Cash Only (No EMI)</span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-slate-200">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
                <span className="truncate">{config.city}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {spotlight.length > 0 ? (
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-3.5 sm:p-5 shadow-2xl">
                <div className="flex items-center justify-between mb-2.5 sm:mb-3.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    Live Floor Highlights
                  </span>
                  <span className="text-[11px] text-slate-300">Tap to Book Free</span>
                </div>

                <div className="flex lg:flex-col gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-0.5 lg:pb-0">
                  {spotlight.map((item) => {
                    const off = calcDiscountPercent(item.mrp, item.showroomPrice);
                    return (
                      <div
                        key={item.id}
                        className="group min-w-[272px] sm:min-w-[300px] lg:min-w-0 snap-center flex-1 rounded-xl bg-white text-slate-900 p-2.5 sm:p-3 flex items-center gap-3 sm:gap-3.5 shadow-sm hover:shadow-md transition-all"
                      >
                        <div className="w-20 h-16 sm:w-24 sm:h-20 rounded-lg overflow-hidden bg-[#EAECEF] p-1.5 shrink-0 flex items-center justify-center">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-700">
                            <span>{item.brand}</span>
                            {off > 0 && (
                              <span className="rounded bg-emerald-100 text-emerald-800 px-1.5 py-0.5 text-[10px]">
                                {off}% OFF
                              </span>
                            )}
                          </div>
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1 mt-0.5">
                            {item.name}
                          </h3>
                          <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                            {item.highlights.slice(0, 3).join(' • ')}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-1.5 sm:mt-2">
                            <div className="flex items-baseline gap-1.5">
                              <span className="font-display font-extrabold text-sm sm:text-base text-slate-900 tabular-nums">
                                {formatINR(item.showroomPrice)}
                              </span>
                              {item.mrp > item.showroomPrice && (
                                <span className="text-[11px] text-slate-400 line-through tabular-nums">
                                  {formatINR(item.mrp)}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onBookProduct(item)}
                              className="rounded-lg bg-slate-900 hover:bg-blue-600 text-white px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                            >
                              Book Model
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 sm:p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    How Showroom Booking Works
                  </span>
                  <span className="text-[11px] text-emerald-300 font-semibold">100% Free</span>
                </div>
                <div className="space-y-3 text-xs sm:text-sm text-slate-200">
                  {[
                    {
                      step: '1',
                      title: 'Inspect Photos, Specs & Live Prices',
                      desc: 'Check genuine TVs and Air Coolers on display before visiting.',
                    },
                    {
                      step: '2',
                      title: 'Submit the Free Book Form',
                      desc: 'Reserve a showroom demo, home visit, or request a callback with zero payment.',
                    },
                    {
                      step: '3',
                      title: 'See Live Demo & Pay Cash Only',
                      desc: 'Enjoy authorized warranty, exchange offers, and pay in Cash Only at our counter (No EMI).',
                    },
                  ].map((row) => (
                    <div
                      key={row.step}
                      className="flex items-start gap-3 rounded-xl bg-white/10 border border-white/10 p-3"
                    >
                      <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                        {row.step}
                      </span>
                      <div>
                        <div className="font-bold text-white">{row.title}</div>
                        <div className="text-xs text-slate-300 mt-0.5">{row.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
