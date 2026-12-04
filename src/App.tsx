import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Tv,
  Wind,
  X,
} from 'lucide-react';
import type { CategoryId, Product, PublicShowroomConfig } from './types/showroom';
import { fetchStorefront } from './lib/api';
import { CATEGORY_LABELS } from './lib/format';
import { UI_COPY, type Lang } from './lib/i18n';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { BookingForm } from './components/BookingForm';
import { BookingModal } from './components/BookingModal';
import { CompareBar } from './components/CompareBar';
import { CompareModal } from './components/CompareModal';
import {
  ChristmasBellSvg,
  ChristmasSnowOverlay,
  ChristmasTreeSvg,
} from './components/ChristmasDecor';
import { MobileAppInstallBanner } from './components/MobileAppInstallBanner';
import { ShowroomInfoFooter } from './components/ShowroomInfoFooter';
import { MobileBottomBar } from './components/MobileBottomBar';
import { AdminPortal } from './components/AdminPortal';

const FALLBACK_CONFIG: PublicShowroomConfig = {
  showroomName: 'AN Electronic',
  tagline: 'Authorized Only AN Own TV & Air Coolers Experience Center',
  phone: '+91 98765 43210',
  whatsappNumber: '919876543210',
  email: 'bookings@anshowroom.in',
  address: 'Shop No. 14–16, Ground Floor, City Center Plaza, Main Station Road',
  city: 'Pune, Maharashtra 411001',
  mapLink: 'https://maps.google.com/?q=City+Center+Plaza+Pune',
  openingHours: 'Open All Days • 10:00 AM – 9:30 PM',
  announcementBanner:
    'Showroom Exclusive: Cash Only (No EMI) • Zero Online Payment • Book Free & Pay After Live Demo',
};

const CATEGORY_TABS: Array<{ id: CategoryId; icon: typeof Tv }> = [
  { id: 'all', icon: LayoutGrid },
  { id: 'tv', icon: Tv },
  { id: 'cooler', icon: Wind },
];

type PriceRangeId = 'all' | 'under-25k' | '25k-50k' | '50k-1l' | 'above-1l';
type SortMode = 'featured' | 'price-asc' | 'price-desc';

const BUDGET_OPTIONS: Array<{ id: PriceRangeId; label: string }> = [
  { id: 'all', label: 'All Budgets' },
  { id: 'under-25k', label: 'Under ₹25,000' },
  { id: '25k-50k', label: '₹25,000 – ₹50,000' },
  { id: '50k-1l', label: '₹50,000 – ₹1,00,000' },
  { id: 'above-1l', label: '₹1,00,000+' },
];

function isStaffPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  return normalized === '/staff';
}

export function App() {
  const [config, setConfig] = useState<PublicShowroomConfig>(FALLBACK_CONFIG);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [lang, setLang] = useState<Lang>('en');
  const [isStaffRoute, setIsStaffRoute] = useState(() =>
    isStaffPath(window.location.pathname)
  );

  useEffect(() => {
    function handlePopState() {
      setIsStaffRoute(isStaffPath(window.location.pathname));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateHome = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setIsStaffRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Filters
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [activeBrand, setActiveBrand] = useState<string>('all');
  const [budget, setBudget] = useState<PriceRangeId>('all');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Interactive State
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [detailStartVideo, setDetailStartVideo] = useState(false);
  const [bookingProduct, setBookingProduct] = useState<Product | null>(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [compareItems, setCompareItems] = useState<Product[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchStorefront();
      setConfig(data.config);
      setProducts(data.products);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Could not load AN Electronic catalog.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const brands = useMemo(() => {
    const relevant =
      activeCategory === 'all'
        ? products
        : products.filter((p) => p.category === activeCategory);
    return Array.from(new Set(relevant.map((p) => p.brand))).sort();
  }, [products, activeCategory]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (activeBrand !== 'all' && p.brand !== activeBrand) return false;

      if (budget === 'under-25k' && p.showroomPrice >= 25000) return false;
      if (
        budget === '25k-50k' &&
        (p.showroomPrice < 25000 || p.showroomPrice > 50000)
      )
        return false;
      if (
        budget === '50k-1l' &&
        (p.showroomPrice <= 50000 || p.showroomPrice > 100000)
      )
        return false;
      if (budget === 'above-1l' && p.showroomPrice <= 100000) return false;

      if (q) {
        const haystack = [
          p.name,
          p.brand,
          p.modelCode,
          p.shortDescription,
          ...p.highlights,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'price-asc') {
      return [...list].sort((a, b) => a.showroomPrice - b.showroomPrice);
    }
    if (sortMode === 'price-desc') {
      return [...list].sort((a, b) => b.showroomPrice - a.showroomPrice);
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, activeCategory, activeBrand, budget, searchQuery, sortMode]);

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured),
    [products]
  );

  function handleBookProduct(product: Product) {
    setBookingProduct(product);
    setBookingModalOpen(true);
  }

  function handleOpenGeneralBooking() {
    setBookingProduct(null);
    setBookingModalOpen(true);
  }

  function handleToggleCompare(product: Product) {
    setCompareItems((prev) => {
      if (prev.some((item) => item.id === product.id)) {
        return prev.filter((item) => item.id !== product.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), product];
      }
      return [...prev, product];
    });
  }

  function resetAllFilters() {
    setActiveCategory('all');
    setActiveBrand('all');
    setBudget('all');
    setSearchQuery('');
    setSortMode('featured');
  }

  const copy = UI_COPY[lang];

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-slate-900 relative">
      {!isStaffRoute && <ChristmasSnowOverlay />}

      <Navbar
        config={config}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
        onOpenBooking={handleOpenGeneralBooking}
        isStaffView={isStaffRoute}
        onNavigateHome={navigateHome}
      />

      {!isStaffRoute && <MobileAppInstallBanner />}

      {isStaffRoute ? (
        <main className="flex-1">
          <AdminPortal
            onExit={navigateHome}
            onCatalogUpdated={() => void loadCatalog()}
          />
        </main>
      ) : (
        <>
          <main className="flex-1">
            <HeroSection
              config={config}
              featuredProducts={featuredProducts.length ? featuredProducts : products}
              totalProducts={products.length}
              lang={lang}
              onBookProduct={handleBookProduct}
              onOpenGeneralBooking={handleOpenGeneralBooking}
            />

            {/* Catalog Section */}
            <section id="catalog" className="max-w-7xl mx-auto px-2.5 sm:px-6 py-6 sm:py-12">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 px-3 py-1 text-[11px] sm:text-xs font-bold text-[#991B1B]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#065F46]" />
                    <span>{copy.noPaymentPill}</span>
                  </span>
                  <h2 className="font-display text-xl sm:text-3xl font-extrabold text-[#0B2B22] mt-1.5 sm:mt-2 flex items-center gap-2">
                    <ChristmasTreeSvg className="w-6 h-6 sm:w-8 sm:h-8 shrink-0" />
                    <span>TV &amp; Cooler Showcase</span>
                    <ChristmasBellSvg className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    Compare clear photos, descriptions &amp; live showroom prices inside each card box, then click{' '}
                    <strong className="text-[#991B1B]">Book Now</strong>.
                  </p>
                </div>

                {/* Search Input */}
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className="w-full rounded-xl border border-red-200/90 bg-white pl-10 pr-8 py-2.5 text-[16px] sm:text-sm text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#B91C1C]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Category Pill Bar */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                {CATEGORY_TABS.map((cat) => {
                  const Icon = cat.icon;
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setActiveBrand('all');
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 min-h-[42px] py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                        active
                          ? 'bg-[#0B3B2E] text-white shadow-sm'
                          : 'bg-white text-slate-700 border border-red-100 hover:bg-red-50/50'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-amber-300' : 'text-[#065F46]'}`} />
                      <span>{CATEGORY_LABELS[cat.id][lang]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Series, Budget & Sort Sub-bar */}
              <div className="mt-2.5 sm:mt-4 rounded-2xl bg-white border border-red-100/90 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3 shadow-xs">
                <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 mr-1 shrink-0">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Series:
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveBrand('all')}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      activeBrand === 'all'
                        ? 'bg-[#B91C1C] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-red-50'
                    }`}
                  >
                    All
                  </button>
                  {brands.map((brand) => (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => setActiveBrand(brand)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        activeBrand === brand
                          ? 'bg-[#B91C1C] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-red-50'
                      }`}
                    >
                      {brand}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter by budget"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value as PriceRangeId)}
                    className="w-full sm:w-auto rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-700"
                  >
                    {BUDGET_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort products"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="w-full sm:w-auto rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <option value="featured">Sort: Showroom Picks</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>

                  <span className="col-span-2 sm:col-span-1 text-[11px] sm:text-xs font-medium text-slate-500 sm:ml-1">
                    {filteredProducts.length} shown
                  </span>
                </div>
              </div>

              {/* Product Card Grid */}
              {loading ? (
                <div className="mt-4 sm:mt-6 grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-[310px] sm:h-[440px] rounded-2xl bg-white border border-slate-200 animate-pulse"
                    />
                  ))}
                </div>
              ) : loadError ? (
                <div className="mt-6 sm:mt-8 rounded-2xl bg-rose-50 border border-rose-200 p-5 sm:p-6 text-center space-y-3">
                  <p className="text-sm font-semibold text-rose-800">{loadError}</p>
                  <button
                    type="button"
                    onClick={() => void loadCatalog()}
                    className="rounded-xl bg-slate-900 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    Retry Loading Catalog
                  </button>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="mt-6 sm:mt-8 rounded-2xl bg-white border border-slate-200 p-8 sm:p-10 text-center space-y-3">
                  <p className="font-display font-bold text-lg text-slate-900">
                    No matching TV or Cooler found
                  </p>
                  <p className="text-sm text-slate-500">
                    Try clearing a filter or submit a custom booking request below — we stock
                    additional models on request!
                  </p>
                  <div className="flex justify-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenGeneralBooking}
                      className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      Ask for Custom Model
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 sm:mt-6 grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      lang={lang}
                      isCompared={compareItems.some((c) => c.id === product.id)}
                      onToggleCompare={handleToggleCompare}
                      onViewDetails={(p, startVideo) => {
                        setDetailStartVideo(Boolean(startVideo));
                        setDetailProduct(p);
                      }}
                      onBookProduct={handleBookProduct}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Dedicated On-Page Book Form Section */}
            <section
              id="booking-form"
              className="bg-gradient-to-b from-[#FEF2F2]/75 via-[#FFFBF5] to-white border-t border-red-100 py-8 sm:py-16"
            >
              <div className="max-w-4xl mx-auto px-3.5 sm:px-6">
                <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 text-[#991B1B] px-3 py-1 text-xs font-bold">
                    <ChristmasBellSvg className="w-4 h-4 shrink-0" />
                    <span>Showroom Book Form • Cash Only (No EMI)</span>
                  </span>
                  <h2 className="font-display text-xl sm:text-3xl font-extrabold text-[#0B2B22] mt-2.5 sm:mt-3 flex items-center justify-center gap-2">
                    <ChristmasTreeSvg className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" />
                    <span>{copy.bookingSectionTitle}</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 sm:mt-2">{copy.bookingSectionDesc}</p>
                </div>

                <div className="rounded-2xl sm:rounded-3xl bg-white border border-red-200/80 shadow-xl p-4 sm:p-8">
                  <BookingForm
                    config={config}
                    products={products}
                    selectedProduct={bookingProduct}
                    onSelectProduct={setBookingProduct}
                    lang={lang}
                  />
                </div>
              </div>
            </section>
          </main>

          <ShowroomInfoFooter config={config} />

          <MobileBottomBar
            config={config}
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            onOpenBooking={handleOpenGeneralBooking}
          />

          <CompareBar
            items={compareItems}
            onRemove={(id) =>
              setCompareItems((prev) => prev.filter((item) => item.id !== id))
            }
            onClear={() => setCompareItems([])}
            onOpenCompare={() => setCompareModalOpen(true)}
          />

          <ProductDetailModal
            product={detailProduct}
            startWithVideo={detailStartVideo}
            lang={lang}
            onClose={() => {
              setDetailProduct(null);
              setDetailStartVideo(false);
            }}
            onBookProduct={handleBookProduct}
          />

          <BookingModal
            isOpen={bookingModalOpen}
            config={config}
            products={products}
            selectedProduct={bookingProduct}
            onSelectProduct={setBookingProduct}
            lang={lang}
            onClose={() => setBookingModalOpen(false)}
          />

          <CompareModal
            isOpen={compareModalOpen}
            items={compareItems}
            onClose={() => setCompareModalOpen(false)}
            onBookProduct={handleBookProduct}
          />
        </>
      )}
    </div>
  );
}

export default App;
