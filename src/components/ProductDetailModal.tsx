import { useEffect, useState } from 'react';
import { Banknote, CalendarCheck, CheckCircle2, Play, ShieldCheck, X } from 'lucide-react';
import type { Product } from '../types/showroom';
import {
  calcDiscountPercent,
  formatINR,
  getProductImages,
  parseProductVideo,
} from '../lib/format';
import { UI_COPY, type Lang } from '../lib/i18n';

interface ProductDetailModalProps {
  product: Product | null;
  startWithVideo?: boolean;
  lang: Lang;
  onClose: () => void;
  onBookProduct: (product: Product) => void;
}

export function ProductDetailModal({
  product,
  startWithVideo = false,
  lang,
  onClose,
  onBookProduct,
}: ProductDetailModalProps) {
  const [selectedSlot, setSelectedSlot] = useState<'video' | number>(0);

  useEffect(() => {
    if (!product) return;
    const video = parseProductVideo(product.videoUrl);
    setSelectedSlot(startWithVideo && video ? 'video' : 0);
  }, [product, startWithVideo]);

  if (!product) return null;
  const copy = UI_COPY[lang];
  const discountPct = calcDiscountPercent(product.mrp, product.showroomPrice);
  const images = getProductImages(product);
  const parsedVideo = parseProductVideo(product.videoUrl);
  const activeImg =
    typeof selectedSlot === 'number' ? images[selectedSlot] || product.imageUrl : product.imageUrl;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky App Top Header */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 pt-2.5 pb-3 flex flex-col gap-2">
          <div className="w-10 h-1 rounded-full bg-slate-300 mx-auto sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 truncate">
                {product.brand} • {product.modelCode}
              </div>
              <div className="text-sm font-bold text-slate-900 truncate sm:hidden">
                {product.name}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close specifications"
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-12 gap-5 sm:gap-6 p-4 sm:p-7">
          <div className="md:col-span-5 flex flex-col gap-3">
            {/* Main Media Stage (Image or Video) */}
            <div className="aspect-square rounded-2xl overflow-hidden bg-[#EAECEF] border border-slate-200 flex items-center justify-center">
              {selectedSlot === 'video' && parsedVideo ? (
                parsedVideo.kind === 'youtube' ? (
                  <iframe
                    src={parsedVideo.embedUrl}
                    title={`${product.name} demo video`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={parsedVideo.src}
                    controls
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-contain bg-slate-950"
                  />
                )
              ) : (
                <div className="w-full h-full p-5 flex items-center justify-center">
                  <img
                    src={activeImg}
                    alt={product.name}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* Thumbnail Strip (Multiple Photos + Optional Video) */}
            {(images.length > 1 || parsedVideo) && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedSlot(idx)}
                    className={`w-16 h-14 rounded-xl overflow-hidden bg-[#EAECEF] p-1 border shrink-0 cursor-pointer transition-all ${
                      selectedSlot === idx
                        ? 'border-blue-600 ring-2 ring-blue-600/30'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}

                {parsedVideo && (
                  <button
                    type="button"
                    onClick={() => setSelectedSlot('video')}
                    className={`w-16 h-14 rounded-xl bg-slate-900 text-white flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold border shrink-0 cursor-pointer transition-all ${
                      selectedSlot === 'video'
                        ? 'border-blue-500 ring-2 ring-blue-500/40'
                        : 'border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current text-blue-400" />
                    <span>Video</span>
                  </button>
                )}
              </div>
            )}

            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{product.warranty}</span>
              </div>
              <p className="text-emerald-800">
                100% Genuine Sealed Unit • Live Showroom Demo Available • Cash Only (No EMI)
              </p>
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="text-blue-700 uppercase tracking-wider">{product.brand}</span>
                <span className="text-slate-300">•</span>
                <span className="font-mono text-slate-500">Model: {product.modelCode}</span>
                {discountPct > 0 && (
                  <span className="rounded-md bg-emerald-600 text-white px-2 py-0.5 text-[11px]">
                    {discountPct}% OFF MRP
                  </span>
                )}
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
                {product.name}
              </h2>

              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {product.shortDescription}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500">{copy.showroomPrice}</div>
                <div className="flex items-baseline gap-2.5 mt-0.5">
                  <span className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
                    {formatINR(product.showroomPrice)}
                  </span>
                  {product.mrp > product.showroomPrice && (
                    <span className="text-sm text-slate-400 line-through tabular-nums">
                      MRP {formatINR(product.mrp)}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-600 mt-1.5 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-semibold text-emerald-700">
                    <Banknote className="w-3.5 h-3.5 shrink-0" />
                    <span>Cash Only at Showroom (No EMI)</span>
                  </span>
                  {product.exchangeBonus && (
                    <span className="text-amber-700 font-semibold">
                      Exchange Bonus up to {formatINR(product.exchangeBonus)}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookProduct(product);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] text-white px-5 py-3 text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Book This Model (Free)</span>
              </button>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Key Highlights
              </h3>
              <div className="grid sm:grid-cols-2 gap-1.5">
                {product.highlights.map((h) => (
                  <div key={h} className="flex items-center gap-2 text-xs sm:text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-[#065F46] shrink-0" />
                    <span>{h}</span>
                  </div>
                ))}
              </div>
            </div>

            {Object.keys(product.fullSpecs).length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Technical Specifications
                </h3>
                <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-200">
                  {Object.entries(product.fullSpecs).map(([key, val]) => (
                    <div
                      key={key}
                      className="grid grid-cols-12 text-xs sm:text-sm bg-white even:bg-slate-50/70"
                    >
                      <div className="col-span-5 px-3 py-2.5 font-semibold text-slate-600 break-words">
                        {key}
                      </div>
                      <div className="col-span-7 px-3 py-2.5 text-slate-900 break-words">{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Mobile App Bottom CTA Bar */}
        <div className="sm:hidden sticky bottom-0 z-20 bg-[#FFFDF9]/95 backdrop-blur-md border-t border-red-100 px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wide">
              Cash Only (No EMI)
            </div>
            <div className="font-display text-lg font-extrabold text-slate-900 tabular-nums leading-tight">
              {formatINR(product.showroomPrice)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onBookProduct(product);
            }}
            className="flex-1 max-w-[200px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#B91C1C] to-[#991B1B] hover:from-[#991B1B] hover:to-[#7F1D1D] text-white min-h-[44px] px-4 py-2.5 text-sm font-bold shadow-sm cursor-pointer"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{copy.bookNow}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
