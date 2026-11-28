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
    <article className="group flex flex-col rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-200 transition-all duration-200 overflow-hidden">
      {/* Studio Image Stage — fixed height & overflow-hidden so 16:9 TVs and 1:1 Coolers align evenly */}
      <div
        className="relative h-56 sm:h-60 w-full overflow-hidden bg-[#EAECEF] border-b border-slate-200/80"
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
          className="absolute inset-0 px-4 pt-10 pb-8 flex items-center justify-center cursor-pointer focus:outline-none"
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
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-sm border border-slate-200 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx((prev) => (prev + 1) % images.length);
              }}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-white/90 hover:bg-white text-slate-700 shadow-sm border border-slate-200 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="sr-only">
              {images.length} images
            </div>
          </>
        )}

        {/* Top-left Offer / Status Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-md bg-emerald-600 text-white px-2 py-0.5 text-[11px] font-bold shadow-sm">
              {discountPct}% OFF
            </span>
          )}
          {product.badge && (
            <span className="rounded-md bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold">
              {product.badge}
            </span>
          )}
        </div>

        {/* Top-right Compare Toggle */}
        <button
          type="button"
          onClick={() => onToggleCompare(product)}
          title={isCompared ? 'Remove from comparison' : 'Compare side-by-side'}
          className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
            isCompared
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white/90 text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-white'
          }`}
        >
          <GitCompareArrows className="w-3.5 h-3.5" />
          <span>{isCompared ? 'Added' : 'Compare'}</span>
        </button>
      </div>

      {/* Dedicated Stage Status & Media Strip (prevents badge/dot overlap on narrow mobile) */}
      <div className="px-3 py-1.5 bg-slate-100/90 border-b border-slate-200/80 flex items-center justify-between gap-2 min-h-[32px]">
        <span
          className={`inline-flex items-center gap-1.5 text-[10px] font-semibold shrink-0 ${
            product.inShowroomDisplay ? 'text-slate-700' : 'text-amber-700'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              product.inShowroomDisplay ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          <span className="sm:hidden">
            {product.inShowroomDisplay ? 'Live on Floor' : 'On Order (24h)'}
          </span>
          <span className="hidden sm:inline">
            {product.inShowroomDisplay ? copy.onDisplay : 'On Order (24h)'}
          </span>
        </span>

        {images.length > 1 && (
          <div className="flex items-center justify-center gap-1">
            {images.slice(0, 6).map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-dot-${idx}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`View photo ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  safeIdx === idx ? 'w-3.5 bg-blue-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {images.length > 1 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
              <Images className="w-3 h-3 text-blue-600" />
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
              className="inline-flex items-center gap-1 rounded-full bg-slate-900 hover:bg-blue-600 text-white px-2.5 py-0.5 text-[10px] font-bold cursor-pointer transition-colors"
            >
              <Play className="w-2.5 h-2.5 fill-current" />
              <span>Video</span>
            </button>
          )}
        </div>
      </div>

      {/* Card Body: Brand, Title, Clear Description + Spec Pills, Price & Book CTA */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
          <span className="font-bold uppercase tracking-wide text-blue-700">
            {product.brand}
          </span>
          <span className="font-mono text-[11px] text-slate-400 truncate">
            {product.modelCode}
          </span>
        </div>

        <h3
          onClick={() => onViewDetails(product)}
          className="font-display font-bold text-base sm:text-[17px] text-slate-900 leading-snug line-clamp-2 cursor-pointer hover:text-blue-700 transition-colors"
        >
          {product.name}
        </h3>

        {/* Explicit Product Description inside the Card Box */}
        <p className="mt-2 text-xs sm:text-[13px] text-slate-600 leading-relaxed line-clamp-3">
          {product.shortDescription}
        </p>

        {/* Key Specs Chips */}
        {product.highlights.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.highlights.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Pricing + Booking Actions pinned cleanly to card footer */}
        <div className="mt-auto pt-4 border-t border-slate-100">
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-slate-500">
                {copy.showroomPrice}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  {formatINR(product.showroomPrice)}
                </span>
                {product.mrp > product.showroomPrice && (
                  <span className="text-xs text-slate-400 line-through tabular-nums">
                    {formatINR(product.mrp)}
                  </span>
                )}
              </div>
            </div>

            {savings > 0 && (
              <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-1 text-[11px] font-bold text-emerald-700 tabular-nums">
                {copy.saveLabel} {formatINR(savings)}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-semibold text-emerald-700">
              <Banknote className="w-3 h-3 shrink-0" />
              <span>{copy.cashOnlyBadge}</span>
            </span>
            {product.exchangeBonus && (
              <span className="text-amber-700 font-medium tabular-nums">
                Exchange up to {formatINR(product.exchangeBonus)}
              </span>
            )}
          </div>

          <div className="mt-3.5 grid grid-cols-12 gap-2">
            <button
              type="button"
              onClick={() => onBookProduct(product)}
              className="col-span-7 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[44px] px-2.5 py-2.5 text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <CalendarCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">{copy.bookNow}</span>
            </button>
            <button
              type="button"
              onClick={() => onViewDetails(product)}
              className="col-span-5 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 min-h-[44px] px-2 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{copy.viewSpecs}</span>
            </button>
          </div>

          <p className="mt-2 flex items-center justify-center gap-1 text-[11px] font-medium text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>No online purchase • Book free & pay at showroom</span>
            <Store className="w-3 h-3 text-slate-400 shrink-0 hidden sm:inline" />
          </p>
        </div>
      </div>
    </article>
  );
}
