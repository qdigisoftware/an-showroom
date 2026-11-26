import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Download,
  Edit3,
  ImagePlus,
  KeyRound,
  LogOut,
  Package,
  Plus,
  Save,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AdminDashboardResponse,
  Booking,
  BookingStatus,
  CategoryId,
  Product,
} from '../types/showroom';
import {
  createAdminProduct,
  deleteAdminBooking,
  deleteAdminProduct,
  fetchAdminDashboard,
  hasActiveAdminSession,
  restoreSampleCatalog,
  signInSupabaseAdmin,
  signOutAdmin,
  updateAdminBookingStatus,
  updateAdminConfig,
  updateAdminProduct,
  updateSupabasePassword,
  uploadProductImage,
  verifyAdmin,
} from '../lib/api';
import { getBackendMode } from '../lib/supabase';
import { formatDateTime, formatINR } from '../lib/format';

interface AdminPortalProps {
  onExit: () => void;
  onCatalogUpdated: () => void;
}

type AdminTab = 'bookings' | 'products' | 'settings';

const STATUS_BADGES: Record<BookingStatus, string> = {
  new: 'bg-blue-100 text-blue-800 border-blue-200',
  contacted: 'bg-amber-100 text-amber-800 border-amber-200',
  visited: 'bg-purple-100 text-purple-800 border-purple-200',
  completed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelled: 'bg-slate-200 text-slate-600 border-slate-300',
};

const CATEGORIES: Array<{ id: Exclude<CategoryId, 'all'>; label: string }> = [
  { id: 'tv', label: 'Smart TVs' },
  { id: 'refrigerator', label: 'Refrigerators' },
  { id: 'washing-machine', label: 'Washing Machines' },
  { id: 'ac', label: 'Air Conditioners' },
  { id: 'kitchen', label: 'Kitchen & Purifiers' },
];

interface ProductDraft {
  id?: string;
  name: string;
  brand: string;
  modelCode: string;
  category: Exclude<CategoryId, 'all'>;
  imageUrl: string;
  mrp: string;
  showroomPrice: string;
  shortDescription: string;
  highlightsText: string;
  specsText: string;
  warranty: string;
  badge: string;
  emiStartsAt: string;
  exchangeBonus: string;
  inShowroomDisplay: boolean;
  featured: boolean;
}

function emptyDraft(): ProductDraft {
  return {
    name: '',
    brand: '',
    modelCode: '',
    category: 'tv',
    imageUrl: '/images/products/tv-qled-55.jpg',
    mrp: '',
    showroomPrice: '',
    shortDescription: '',
    highlightsText: '',
    specsText: '',
    warranty: '2 Years Brand Warranty',
    badge: '',
    emiStartsAt: '',
    exchangeBonus: '',
    inShowroomDisplay: true,
    featured: false,
  };
}

function productToDraft(p: Product): ProductDraft {
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    modelCode: p.modelCode,
    category: p.category,
    imageUrl: p.imageUrl,
    mrp: String(p.mrp),
    showroomPrice: String(p.showroomPrice),
    shortDescription: p.shortDescription,
    highlightsText: p.highlights.join(', '),
    specsText: Object.entries(p.fullSpecs)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n'),
    warranty: p.warranty,
    badge: p.badge || '',
    emiStartsAt: p.emiStartsAt ? String(p.emiStartsAt) : '',
    exchangeBonus: p.exchangeBonus ? String(p.exchangeBonus) : '',
    inShowroomDisplay: p.inShowroomDisplay,
    featured: p.featured,
  };
}

function csvSafeCell(value: unknown): string {
  const str = String(value ?? '');
  const guarded = /^[-+=@\t\r]/.test(str) ? `'${str}` : str;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function AdminPortal({ onExit, onCatalogUpdated }: AdminPortalProps) {
  const backendMode = getBackendMode();
  const isSupabase = backendMode === 'supabase';

  const [pin, setPin] = useState(() =>
    isSupabase ? '' : sessionStorage.getItem('an_admin_pin') || ''
  );
  const [supabaseAuthed, setSupabaseAuthed] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<AdminTab>('bookings');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const isAuthenticated = isSupabase ? supabaseAuthed : Boolean(pin);

  // Product editor state
  const [editingDraft, setEditingDraft] = useState<ProductDraft | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Settings state
  const [settingsForm, setSettingsForm] = useState({
    showroomName: '',
    tagline: '',
    phone: '',
    whatsappNumber: '',
    email: '',
    address: '',
    city: '',
    mapLink: '',
    openingHours: '',
    announcementBanner: '',
    newPin: '',
  });

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function loadDashboard(activePin: string) {
    setLoading(true);
    try {
      const dash = await fetchAdminDashboard(activePin);
      setData(dash);
      setSettingsForm({
        showroomName: dash.config.showroomName,
        tagline: dash.config.tagline,
        phone: dash.config.phone,
        whatsappNumber: dash.config.whatsappNumber,
        email: dash.config.email,
        address: dash.config.address,
        city: dash.config.city,
        mapLink: dash.config.mapLink,
        openingHours: dash.config.openingHours,
        announcementBanner: dash.config.announcementBanner,
        newPin: '',
      });
    } catch (err) {
      if (isSupabase) {
        setSupabaseAuthed(false);
      } else {
        setPin('');
        sessionStorage.removeItem('an_admin_pin');
      }
      setAuthError(err instanceof Error ? err.message : 'Session expired.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isSupabase) {
      void hasActiveAdminSession().then((active) => {
        if (active) setSupabaseAuthed(true);
      });
    }
  }, [isSupabase]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadDashboard(pin);
    }
  }, [isAuthenticated, pin]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      if (isSupabase) {
        await signInSupabaseAdmin(emailInput, passwordInput);
        setSupabaseAuthed(true);
        setPasswordInput('');
      } else {
        const ok = await verifyAdmin(pinInput);
        if (!ok) {
          setAuthError('Invalid staff PIN. Please verify and try again.');
          return;
        }
        sessionStorage.setItem('an_admin_pin', pinInput);
        setPin(pinInput);
        setPinInput('');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    await signOutAdmin();
    setSupabaseAuthed(false);
    setPin('');
    setData(null);
  }

  async function handleBookingStatus(id: string, status: BookingStatus) {
    try {
      await updateAdminBookingStatus(pin, id, status);
      await loadDashboard(pin);
      showToast('Booking status updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.');
    }
  }

  async function handleDeleteBooking(id: string) {
    try {
      await deleteAdminBooking(pin, id);
      await loadDashboard(pin);
      showToast('Booking deleted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete booking.');
    }
  }

  function handleExportCsv(bookings: Booking[]) {
    const headers = [
      'Booking Ref',
      'Date Created',
      'Customer Name',
      'Phone',
      'Mode',
      'Product',
      'Model Code',
      'Showroom Price',
      'Preferred Date',
      'Preferred Slot',
      'Locality',
      'EMI Interest',
      'Exchange Interest',
      'Status',
      'Notes',
    ];
    const rows = bookings.map((b) =>
      [
        b.bookingRef,
        b.createdAt,
        b.customerName,
        b.phone,
        b.bookingType,
        b.productName,
        b.productModel,
        b.productPrice ?? '',
        b.preferredDate,
        b.preferredSlot,
        b.locality,
        b.emiInterest ? 'Yes' : 'No',
        b.exchangeInterest ? 'Yes' : 'No',
        b.status,
        b.notes,
      ]
        .map(csvSafeCell)
        .join(',')
    );
    const csv = [headers.map(csvSafeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `an-showroom-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingDraft) return;
    setUploadingImage(true);
    try {
      const imageUrl = await uploadProductImage(pin, file);
      setEditingDraft({ ...editingDraft, imageUrl });
      showToast('Product photo uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    if (!editingDraft) return;
    const showroomPrice = Number(editingDraft.showroomPrice);
    const mrp = Number(editingDraft.mrp || showroomPrice);
    if (!Number.isFinite(showroomPrice) || showroomPrice <= 0) {
      showToast('Enter a valid Showroom Price.');
      return;
    }

    const fullSpecs: Record<string, string> = {};
    for (const line of editingDraft.specsText.split('\n')) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const k = line.slice(0, idx).trim();
        const v = line.slice(idx + 1).trim();
        if (k && v) fullSpecs[k] = v;
      }
    }

    const payload = {
      name: editingDraft.name.trim(),
      brand: editingDraft.brand.trim(),
      modelCode: editingDraft.modelCode.trim() || 'SHOWROOM',
      category: editingDraft.category,
      imageUrl: editingDraft.imageUrl.trim(),
      mrp: mrp >= showroomPrice ? mrp : showroomPrice,
      showroomPrice,
      shortDescription: editingDraft.shortDescription.trim(),
      highlights: editingDraft.highlightsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      fullSpecs,
      warranty: editingDraft.warranty.trim() || '1 Year Brand Warranty',
      badge: editingDraft.badge.trim() || undefined,
      emiStartsAt: editingDraft.emiStartsAt
        ? Number(editingDraft.emiStartsAt)
        : Math.round(showroomPrice / 24),
      exchangeBonus: editingDraft.exchangeBonus
        ? Number(editingDraft.exchangeBonus)
        : undefined,
      inShowroomDisplay: editingDraft.inShowroomDisplay,
      featured: editingDraft.featured,
    };

    try {
      if (editingDraft.id) {
        await updateAdminProduct(pin, editingDraft.id, payload);
        showToast('Product updated on live storefront.');
      } else {
        await createAdminProduct(pin, payload);
        showToast('New product added to storefront.');
      }
      setEditingDraft(null);
      await loadDashboard(pin);
      onCatalogUpdated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save product.');
    }
  }

  async function handleDeleteProduct(id: string) {
    try {
      await deleteAdminProduct(pin, id);
      await loadDashboard(pin);
      onCatalogUpdated();
      showToast('Product removed.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  }

  async function handleRestoreSamples() {
    try {
      await restoreSampleCatalog(pin);
      await loadDashboard(pin);
      onCatalogUpdated();
      showToast('Sample TV & Home Appliances catalog restored.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not restore sample catalog.');
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    try {
      const { newPin, ...rest } = settingsForm;
      await updateAdminConfig(pin, {
        ...rest,
        ...(!isSupabase && newPin.trim().length >= 4 ? { adminPin: newPin.trim() } : {}),
      });
      if (isSupabase && newPin.trim().length >= 6) {
        await updateSupabasePassword(newPin.trim());
      } else if (!isSupabase && newPin.trim().length >= 4) {
        sessionStorage.setItem('an_admin_pin', newPin.trim());
        setPin(newPin.trim());
      }
      await loadDashboard(!isSupabase && newPin.trim().length >= 4 ? newPin.trim() : pin);
      onCatalogUpdated();
      showToast('Showroom details saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.');
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-slate-100">
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white pl-1.5 pr-3 py-1.5 text-xs font-bold">
              <img
                src="/images/an-logo.png"
                alt="AN Showroom"
                className="w-6 h-6 rounded-lg bg-white p-0.5 object-contain"
              />
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              <span>AN Showroom Staff Portal</span>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Store</span>
            </button>
          </div>

          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 mb-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  isSupabase ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>{isSupabase ? 'Supabase Cloud Auth' : 'Local Express Server Mode'}</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              Owner & Staff Sign In
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Manage customer booking leads, update TV & appliance prices, upload real showroom photos,
              and configure shop contact info.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {isSupabase ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Staff Email
                  </label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="owner@anshowroom.in"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter staff password"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Staff Access PIN
                </label>
                <input
                  type="password"
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Enter PIN"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {authError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full rounded-xl bg-slate-900 hover:bg-blue-600 disabled:bg-slate-400 text-white py-3 text-sm font-bold transition-colors cursor-pointer"
            >
              {authSubmitting ? 'Signing In...' : 'Unlock Showroom Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredBookings = (data?.bookings || []).filter((b) => {
    const matchStatus = statusFilter === 'all' || b.status === statusFilter;
    const q = bookingSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      b.customerName.toLowerCase().includes(q) ||
      b.phone.includes(q) ||
      b.bookingRef.toLowerCase().includes(q) ||
      b.productName.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      {toast && (
        <div className="fixed top-20 right-4 z-50 rounded-xl bg-slate-900 text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-xl border border-slate-700">
          {toast}
        </div>
      )}

      <div className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>
            <div>
              <h1 className="font-display text-lg font-extrabold">
                {data?.config.showroomName || 'AN Showroom'} — Management Portal
              </h1>
              <p className="text-xs text-slate-400">
                Live Bookings, Catalog Pricing & Shop Settings •{' '}
                <span className={isSupabase ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                  {isSupabase ? 'Supabase Cloud' : 'Local Server Mode'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Portal</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: 'Total Bookings', value: data?.stats.totalBookings ?? 0, tone: 'text-slate-900' },
            { label: 'New / Pending Calls', value: data?.stats.newBookings ?? 0, tone: 'text-blue-600' },
            { label: 'Visited / Closed', value: data?.stats.visitedBookings ?? 0, tone: 'text-emerald-600' },
            {
              label: 'Display Products',
              value: `${data?.stats.displayProducts ?? 0} / ${data?.stats.totalProducts ?? 0}`,
              tone: 'text-slate-900',
            },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
              <div className="text-xs font-semibold text-slate-500">{stat.label}</div>
              <div className={`font-display text-2xl font-extrabold mt-1 tabular-nums ${stat.tone}`}>
                {loading && !data ? '—' : stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'bookings' as const, label: 'Customer Bookings', icon: Users },
            { id: 'products' as const, label: 'TV & Appliances Catalog', icon: Package },
            { id: 'settings' as const, label: 'Showroom Settings', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: BOOKINGS */}
        {tab === 'bookings' && (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search name, phone, booking ref..."
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
                >
                  <option value="all">All Status</option>
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="visited">Visited Showroom</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => handleExportCsv(filteredBookings)}
                disabled={filteredBookings.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV ({filteredBookings.length})</span>
              </button>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No booking inquiries match your filter yet. When customers submit the Book Form,
                their details appear here instantly.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {filteredBookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                          {b.bookingRef}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${STATUS_BADGES[b.status]}`}
                        >
                          {b.status}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5" />
                          {formatDateTime(b.createdAt)}
                        </span>
                      </div>

                      <div className="text-sm sm:text-base font-bold text-slate-900">
                        {b.customerName} —{' '}
                        <a href={`tel:+91${b.phone}`} className="text-blue-600 hover:underline">
                          +91 {b.phone}
                        </a>
                        {b.locality && (
                          <span className="text-xs font-normal text-slate-500 ml-2">
                            ({b.locality})
                          </span>
                        )}
                      </div>

                      <div className="text-xs sm:text-sm text-slate-700">
                        <span className="font-semibold">{b.productName}</span>
                        {b.productPrice !== null && (
                          <span className="ml-2 font-bold text-slate-900 tabular-nums">
                            ({formatINR(b.productPrice)})
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                        <span>Visit: {b.preferredDate} • {b.preferredSlot}</span>
                        {b.emiInterest && <span className="text-blue-700 font-medium">• Wants EMI</span>}
                        {b.exchangeInterest && (
                          <span className="text-amber-700 font-medium">• Has Old Exchange</span>
                        )}
                      </div>
                      {b.notes && (
                        <p className="text-xs text-slate-600 italic bg-slate-100 rounded-lg px-2.5 py-1.5 inline-block">
                          "{b.notes}"
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={b.status}
                        onChange={(e) =>
                          void handleBookingStatus(b.id, e.target.value as BookingStatus)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="visited">Visited</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>

                      <a
                        href={`https://wa.me/91${b.phone}?text=${encodeURIComponent(
                          `Hello ${b.customerName}, thank you for booking ${b.productName} (${b.bookingRef}) at AN Showroom. How may we help you today?`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-bold"
                      >
                        WhatsApp
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleDeleteBooking(b.id)}
                        aria-label="Delete booking"
                        className="rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CATALOG */}
        {tab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                Catalog Items ({data?.products.length ?? 0})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {(data?.products.length ?? 0) === 0 && (
                  <button
                    type="button"
                    onClick={() => void handleRestoreSamples()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-3.5 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    <span>Load 10 Sample Items</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingDraft(emptyDraft())}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add TV / Appliance</span>
                </button>
              </div>
            </div>

            {editingDraft && (
              <form
                onSubmit={handleSaveProduct}
                className="rounded-2xl bg-white border border-blue-200 shadow-md p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-display font-bold text-slate-900">
                    {editingDraft.id ? 'Edit Product' : 'Add New Showroom Product'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingDraft(null)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Name *
                    </label>
                    <input
                      required
                      value={editingDraft.name}
                      onChange={(e) => setEditingDraft({ ...editingDraft, name: e.target.value })}
                      placeholder='e.g. LG 55" 4K QNED TV'
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Brand *
                    </label>
                    <input
                      required
                      value={editingDraft.brand}
                      onChange={(e) => setEditingDraft({ ...editingDraft, brand: e.target.value })}
                      placeholder="e.g. Samsung, LG, Sony"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={editingDraft.category}
                      onChange={(e) =>
                        setEditingDraft({
                          ...editingDraft,
                          category: e.target.value as Exclude<CategoryId, 'all'>,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Model Code
                    </label>
                    <input
                      value={editingDraft.modelCode}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, modelCode: e.target.value })
                      }
                      placeholder="e.g. QA55Q60D"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Showroom Price (₹) *
                    </label>
                    <input
                      required
                      type="number"
                      min={100}
                      value={editingDraft.showroomPrice}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, showroomPrice: e.target.value })
                      }
                      placeholder="54990"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      MRP (₹)
                    </label>
                    <input
                      type="number"
                      min={100}
                      value={editingDraft.mrp}
                      onChange={(e) => setEditingDraft({ ...editingDraft, mrp: e.target.value })}
                      placeholder="74990"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                {/* Image Upload or URL */}
                <div className="grid sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Image URL or Uploaded Path *
                    </label>
                    <input
                      required
                      value={editingDraft.imageUrl}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, imageUrl: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-blue-400 bg-blue-50 hover:bg-blue-100 text-blue-800 px-3 py-2 text-xs font-bold cursor-pointer">
                      <ImagePlus className="w-4 h-4" />
                      <span>{uploadingImage ? 'Uploading...' : 'Upload Photo from Device'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Card Box Description (Shown directly on Product Card) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={editingDraft.shortDescription}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, shortDescription: e.target.value })
                    }
                    placeholder="Crisp summary shown to customer inside the card box..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Highlights (comma separated, up to 4 chips)
                    </label>
                    <input
                      value={editingDraft.highlightsText}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, highlightsText: e.target.value })
                      }
                      placeholder='e.g. 55" 4K QLED, 120Hz, Dolby Atmos, Google TV'
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Warranty & Badge (Optional)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={editingDraft.warranty}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, warranty: e.target.value })
                        }
                        placeholder="2 Years Warranty"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                      />
                      <input
                        value={editingDraft.badge}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, badge: e.target.value })
                        }
                        placeholder="Badge e.g. Hot Deal"
                        className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Technical Specs (One per line as "Key: Value")
                  </label>
                  <textarea
                    rows={3}
                    value={editingDraft.specsText}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, specsText: e.target.value })
                    }
                    placeholder={'Screen Size: 55 inches\nResolution: 4K Ultra HD'}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex flex-wrap gap-4 text-xs sm:text-sm">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingDraft.inShowroomDisplay}
                        onChange={(e) =>
                          setEditingDraft({
                            ...editingDraft,
                            inShowroomDisplay: e.target.checked,
                          })
                        }
                      />
                      <span>Live on Showroom Floor</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingDraft.featured}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, featured: e.target.checked })
                        }
                      />
                      <span>Feature in Top Hero Spotlight</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-bold cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Product</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid md:grid-cols-2 gap-3.5">
              {(data?.products || []).map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center gap-4 shadow-xs"
                >
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="w-20 h-16 rounded-xl bg-slate-100 object-contain p-1.5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-blue-700">
                      {p.brand} • {p.modelCode}
                    </div>
                    <div className="font-bold text-sm text-slate-900 truncate">{p.name}</div>
                    <div className="text-xs font-extrabold text-slate-900 tabular-nums mt-0.5">
                      {formatINR(p.showroomPrice)}{' '}
                      <span className="font-normal text-slate-400 line-through">
                        {formatINR(p.mrp)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingDraft(productToDraft(p))}
                      className="rounded-lg border border-slate-200 hover:bg-slate-50 p-2 text-slate-700 cursor-pointer"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(p.id)}
                      className="rounded-lg border border-rose-200 hover:bg-rose-50 p-2 text-rose-600 cursor-pointer"
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: SETTINGS */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-4 shadow-xs max-w-3xl"
          >
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Showroom Identity & WhatsApp Configuration
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Showroom Name
                </label>
                <input
                  value={settingsForm.showroomName}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, showroomName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Display Phone
                </label>
                <input
                  value={settingsForm.phone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp Number (with 91 country code, digits only)
                </label>
                <input
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Opening Hours
                </label>
                <input
                  value={settingsForm.openingHours}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, openingHours: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
              <input
                value={settingsForm.tagline}
                onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
                <input
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City & PIN</label>
                <input
                  value={settingsForm.city}
                  onChange={(e) => setSettingsForm({ ...settingsForm, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Maps Link
              </label>
              <input
                value={settingsForm.mapLink}
                onChange={(e) => setSettingsForm({ ...settingsForm, mapLink: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Top Offer Announcement Ribbon
              </label>
              <input
                value={settingsForm.announcementBanner}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, announcementBanner: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {isSupabase
                  ? 'Change Staff Password (min 6 chars; leave blank to keep current)'
                  : 'Change Staff PIN (leave blank to keep current PIN)'}
              </label>
              <input
                type="password"
                minLength={isSupabase ? 6 : 4}
                value={settingsForm.newPin}
                onChange={(e) => setSettingsForm({ ...settingsForm, newPin: e.target.value })}
                placeholder={isSupabase ? 'New password (6+ chars)' : 'New 4+ digit PIN'}
                className="w-full max-w-xs rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Showroom Settings</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
