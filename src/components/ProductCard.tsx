import { useState } from 'react';
import {
  Banknote,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  GitCompareArrows,
  Images,
  Play,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { Product } from '../types/showroom';
import {
  calcDiscountPercent,
  formatINR,
  getProductImages,
  parseProductVideo,
} from '../lib/format';
import { UI_COPY, type Lang } from '../lib/i18n';

interface ProductCardProps {
  product: Product;
  lang: Lang;
  isCompared: boolean;
  onToggleCompare: (product: Product) => void;
  onViewDetails: (product: Product, startWithVideo?: boolean) => void;
  onBookProduct: (product: Product) => void;
}

export function ProductCard({
  product,
  lang,
  isCompared,
  onToggleCompare,
  onViewDetails,
  onBookProduct,
}: ProductCardProps) {
  const copy = UI_COPY[lang];
  const discountPct = calcDiscountPercent(product.mrp, product.showroomPrice);
  const savings = Math.max(0, product.mrp - product.showroomPrice);
  const images = getProductImages(product);
  const hasVideo = Boolean(parseProductVideo(product.videoUrl));
  const [activeIdx, setActiveIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const safeIdx = activeIdx < images.length ? activeIdx : 0;
  const activeImage = images[safeIdx] || product.imageUrl;

  return (
    <article className="group flex flex-col rounded-2xl bg-white border border-red-100/90 shadow-sm hover:shadow-xl hover:border-amber-400 transition-all duration-200 overflow-hidden">
      {/* Studio Image Stage — compact 2-col mobile height & desktop 16:9/1:1 alignment */}
      <div
        className="relative h-32 sm:h-60 w-full overflow-hidden bg-gradient-to-b from-[#EEF5F2] to-[#EAECEF] border-b border-emerald-950/10"
        onTouchStart={(e) => {
          if (images.length > 1) {
            setTouchStartX(e.touches[0].clientX);
          }
        }}
        onTouchEnd={(e) => {
          if (touchStartX === null || images.length <= 1) return;
          const deltaX = e.changedTouches[0].clientX - touchStartX;
          setTouchStartX(null);
          if (Math.abs(deltaX) > 36) {
            setActiveIdx((prev) =>
              deltaX < 0
                ? (prev + 1) % images.length
                : (prev - 1 + images.length) % images.length
            );
          }
        }}
      >
        <button
          type="button"
          onClick={() => onViewDetails(product)}
          className="absolute inset-0 px-2 pt-7 pb-2 sm:px-4 sm:pt-10 sm:pb-8 flex items-center justify-center cursor-pointer focus:outline-none"
          aria-label={`View details for ${product.name}`}
        >
          <img
            src={activeImage}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
          />
        </button>

        {/* Multi-image left/right switchers & dots */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx((prev) => (prev - 1 + images.length) % images.length);
              }}
              aria-label="Previous photo"
              className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-sm border border-slate-200 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx((prev) => (prev + 1) % images.length);
              }}
              aria-label="Next photo"
              className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-sm border border-slate-200 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <div className="sr-only">
              {images.length} images
            </div>
          </>
        )}

        {/* Top-left Offer / Status Badges */}
        <div className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 flex flex-wrap items-center gap-1 sm:gap-1.5 max-w-[calc(100%-3rem)] sm:max-w-none">
          {discountPct > 0 && (
            <span className="rounded bg-[#B91C1C] text-white px-1.5 py-0.5 text-[9px] sm:text-[11px] font-bold shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {product.badge && (
            <span
              className={`rounded bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 text-[9px] sm:text-[11px] font-semibold truncate max-w-[68px] sm:max-w-none ${
                discountPct > 0 ? 'hidden sm:inline-block' : ''
              }`}
            >
              {product.badge}
            </span>
          )}
        </div>

        {/* Top-right Compare Toggle */}
        <button
          type="button"
          onClick={() => onToggleCompare(product)}
          title={isCompared ? 'Remove from comparison' : 'Compare side-by-side'}
          aria-label={isCompared ? 'Added to comparison' : 'Compare product'}
          className={`absolute top-1.5 right-1.5 sm:top-3 sm:right-3 inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1 sm:px-2 sm:py-1 text-[10px] sm:text-[11px] font-semibold border transition-colors cursor-pointer ${
            isCompared
              ? 'bg-[#0B3B2E] text-amber-200 border-[#0B3B2E] shadow-sm'
              : 'bg-white/90 text-slate-600 border-slate-200 hover:text-[#B91C1C] hover:bg-white'
          }`}
        >
          <GitCompareArrows className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          <span className="hidden sm:inline">{isCompared ? 'Added' : 'Compare'}</span>
        </button>
      </div>

      {/* Dedicated Stage Status & Media Strip (prevents overlap inside narrow 2-col mobile cards) */}
      <div className="px-2 sm:px-3 py-1 sm:py-1.5 bg-[#F4F8F6] border-b border-emerald-950/10 flex items-center justify-between gap-1 sm:gap-2 min-h-[26px] sm:min-h-[32px]">
        <span
          className={`inline-flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-[10px] font-semibold shrink-0 ${
            product.inShowroomDisplay ? 'text-emerald-950' : 'text-amber-700'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              product.inShowroomDisplay ? 'bg-emerald-600' : 'bg-amber-500'
            }`}
          />
          <span className="sm:hidden">
            {product.inShowroomDisplay ? 'Live' : 'Order'}
          </span>
          <span className="hidden sm:inline">
            {product.inShowroomDisplay ? copy.onDisplay : 'On Order (24h)'}
          </span>
        </span>

        {images.length > 1 && (
          <div className="hidden sm:flex items-center justify-center gap-1">
            {images.slice(0, 6).map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-dot-${idx}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`View photo ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  safeIdx === idx ? 'w-3.5 bg-[#B91C1C]' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {images.length > 1 && (
            <span className="inline-flex items-center gap-0.5 sm:gap-1 rounded-full bg-white border border-slate-200 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold text-slate-700">
              <Images className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#B91C1C]" />
              <span>
                {safeIdx + 1}/{images.length}
              </span>
            </span>
          )}
          {hasVideo && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails(product, true);
              }}
              className="inline-flex items-center gap-0.5 sm:gap-1 rounded-full bg-[#0B3B2E] hover:bg-[#B91C1C] text-white px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[10px] font-bold cursor-pointer transition-colors"
            >
              <Play className="w-2 h-2 sm:w-2.5 sm:h-2.5 fill-current text-amber-300" />
              <span>Video</span>
            </button>
          )}
        </div>
      </div>

      {/* Card Body: Series, Title, Description + Spec Pills, Price & Book CTA */}
      <div className="p-2.5 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-xs text-slate-500 mb-0.5 sm:mb-1">
          <span className="font-bold uppercase tracking-wide text-[#065F46] truncate">
            {product.brand}
          </span>
          <span className="font-mono text-[10px] sm:text-[11px] text-slate-400 truncate">
            {product.modelCode}
          </span>
        </div>

        <h3
          onClick={() => onViewDetails(product)}
          className="font-display font-bold text-[13px] sm:text-[17px] text-slate-900 leading-snug line-clamp-2 cursor-pointer hover:text-[#B91C1C] transition-colors"
        >
          {product.name}
        </h3>

        {/* Explicit Product Description inside the Card Box */}
        <p className="mt-1 sm:mt-2 text-[11px] sm:text-[13px] text-slate-600 leading-snug sm:leading-relaxed line-clamp-2 sm:line-clamp-3">
          {product.shortDescription}
        </p>

        {/* Key Specs Chips */}
        {product.highlights.length > 0 && (
          <div className="mt-2 sm:mt-3 flex flex-wrap gap-1 sm:gap-1.5">
            {product.highlights.slice(0, 4).map((tag, idx) => (
              <span
                key={tag}
                className={`${
                  idx >= 2 ? 'hidden sm:inline-flex' : 'inline-flex'
                } items-center rounded bg-amber-50 border border-amber-200/70 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[11px] font-medium text-amber-950 max-w-full truncate`}
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Pricing + Booking Actions pinned cleanly to card footer */}
        <div className="mt-auto pt-2.5 sm:pt-4 border-t border-red-100/70">
          <div className="flex flex-wrap items-end justify-between gap-1 sm:gap-2">
            <div className="min-w-0">
              <div className="hidden sm:block text-[11px] font-medium text-slate-500">
                {copy.showroomPrice}
              </div>
              <div className="flex items-baseline flex-wrap gap-1 sm:gap-2">
                <span className="font-display text-base sm:text-2xl font-extrabold text-slate-900 tabular-nums leading-tight">
                  {formatINR(product.showroomPrice)}
                </span>
                {product.mrp > product.showroomPrice && (
                  <span className="text-[10px] sm:text-xs text-slate-400 line-through tabular-nums">
                    {formatINR(product.mrp)}
                  </span>
                )}
              </div>
            </div>

            {savings > 0 && (
              <span className="hidden sm:inline-flex rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-bold text-emerald-800 tabular-nums">
                {copy.saveLabel} {formatINR(savings)}
              </span>
            )}
          </div>

          <div className="mt-1 sm:mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] sm:text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-semibold text-emerald-800">
              <Banknote className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
              <span className="truncate">{copy.cashOnlyBadge}</span>
            </span>
            {product.exchangeBonus && (
              <span className="hidden sm:inline text-amber-700 font-medium tabular-nums">
                Exchange up to {formatINR(product.exchangeBonus)}
              </span>
            )}
          </div>

          <div className="mt-2.5 sm:mt-3.5 flex flex-col sm:grid sm:grid-cols-12 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onBookProduct(product)}
              className="w-full sm:col-span-7 inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] text-white min-h-[38px] sm:min-h-[44px] px-2 sm:px-2.5 py-2 sm:py-2.5 text-[11px] sm:text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">{copy.bookNow}</span>
            </button>
            <button
              type="button"
              onClick={() => onViewDetails(product)}
              className="w-full sm:col-span-5 inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-950 min-h-[34px] sm:min-h-[44px] px-2 py-1.5 sm:py-2.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="truncate">{copy.viewSpecs}</span>
            </button>
          </div>

          <p className="hidden sm:flex mt-2 items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>No online purchase • Book free & pay at showroom</span>
            <Store className="w-3 h-3 text-slate-400 shrink-0 hidden sm:inline" />
          </p>
        </div>
      </div>
    </article>
  );
}
