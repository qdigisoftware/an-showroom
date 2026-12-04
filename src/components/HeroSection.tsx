import {
  ArrowDown,
  BadgeIndianRupee,
  CalendarCheck,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import type { Product, PublicShowroomConfig } from '../types/showroom';
import { formatINR, calcDiscountPercent } from '../lib/format';
import { UI_COPY, type Lang } from '../lib/i18n';
import {
  ChristmasBellSvg,
  ChristmasTreeSvg,
  HeroChristmasBackdrop,
} from './ChristmasDecor';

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
      className="relative overflow-hidden bg-gradient-to-br from-[#06231B] via-[#0B3B2E] to-[#4C0D16] text-white border-b-2 border-amber-400/25"
    >
      <HeroChristmasBackdrop />

      <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 py-5 sm:py-12 lg:py-16">
        <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-3 sm:space-y-5">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-amber-400/15 border border-amber-300/40 px-3 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-sm font-semibold text-amber-200">
              <ChristmasBellSvg className="w-4 h-4 shrink-0" />
              <span>{copy.showcaseBadge}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] text-white">
              {copy.heroTitle}
            </h1>

            <p className="text-emerald-50/90 text-xs sm:text-base lg:text-lg leading-relaxed max-w-2xl line-clamp-2 sm:line-clamp-none">
              {copy.heroSubtitle}
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 pt-0.5 sm:pt-1">
              <a
                href="#catalog"
                className="inline-flex items-center justify-center gap-1 sm:gap-2 rounded-xl bg-[#FFFDF9] text-[#0B2B22] hover:bg-amber-50 min-h-[44px] px-2.5 sm:px-5 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold shadow-lg transition-all whitespace-nowrap"
              >
                <span className="sm:hidden">{lang === 'en' ? 'TV & Coolers' : 'TV व कूलर'}</span>
                <span className="hidden sm:inline">{copy.exploreCatalog}</span>
                <ArrowDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#B91C1C]" />
              </a>

              <button
                type="button"
                onClick={onOpenGeneralBooking}
                className="inline-flex items-center justify-center gap-1 sm:gap-2 rounded-xl bg-gradient-to-r from-[#DC2626] to-[#B91C1C] hover:from-[#B91C1C] hover:to-[#991B1B] text-white min-h-[44px] px-2.5 sm:px-5 py-2.5 sm:py-3 text-[11px] sm:text-sm font-bold shadow-lg shadow-red-950/50 transition-all cursor-pointer whitespace-nowrap"
              >
                <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="sm:hidden">{lang === 'en' ? 'Book Visit Free' : 'बुक विज़िट'}</span>
                <span className="hidden sm:inline">{copy.generalBookBtn}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:grid sm:grid-cols-3 sm:gap-3 pt-3 sm:pt-4 border-t border-amber-200/15 text-[11px] sm:text-sm">
              <div className="flex items-center gap-1.5 text-emerald-50">
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0" />
                <span>{totalProducts}+ Models with Prices</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-50">
                <BadgeIndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
                <span>Cash Only (No EMI)</span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-emerald-50">
                <MapPin className="w-4 h-4 text-rose-300 shrink-0" />
                <span className="truncate">{config.city}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {spotlight.length > 0 ? (
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-amber-300/30 p-3.5 sm:p-5 shadow-2xl">
                <div className="flex items-center justify-between mb-2.5 sm:mb-3.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-300">
                    <ChristmasTreeSvg className="w-4 h-4 shrink-0" />
                    Christmas Floor Highlights
                  </span>
                  <span className="text-[11px] text-amber-100/80">Tap to Book Free</span>
                </div>

                <div className="flex lg:flex-col gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-0.5 lg:pb-0">
                  {spotlight.map((item) => {
                    const off = calcDiscountPercent(item.mrp, item.showroomPrice);
                    return (
                      <div
                        key={item.id}
                        className="group min-w-[272px] sm:min-w-[300px] lg:min-w-0 snap-center flex-1 rounded-xl bg-[#FFFDF9] text-slate-900 p-2.5 sm:p-3 flex items-center gap-3 sm:gap-3.5 shadow-sm hover:shadow-md border border-amber-200/60 transition-all"
                      >
                        <div className="w-20 h-16 sm:w-24 sm:h-20 rounded-lg overflow-hidden bg-[#EEF3F0] p-1.5 shrink-0 flex items-center justify-center">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#065F46]">
                            <span>{item.brand}</span>
                            {off > 0 && (
                              <span className="rounded bg-[#B91C1C] text-white px-1.5 py-0.5 text-[10px]">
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
                              className="rounded-lg bg-[#B91C1C] hover:bg-[#991B1B] text-white px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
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
              <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-amber-300/30 p-5 sm:p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <ChristmasTreeSvg className="w-4 h-4" />
                    How Showroom Booking Works
                  </span>
                  <span className="text-[11px] text-emerald-300 font-semibold">100% Free</span>
                </div>
                <div className="space-y-3 text-xs sm:text-sm text-emerald-50">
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
                      className="flex items-start gap-3 rounded-xl bg-white/10 border border-amber-200/15 p-3"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#B91C1C] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                        {row.step}
                      </span>
                      <div>
                        <div className="font-bold text-white">{row.title}</div>
                        <div className="text-xs text-emerald-100/85 mt-0.5">{row.desc}</div>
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
