import { useEffect, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ImagePlus,
  Images,
  KeyRound,
  Link2,
  LogOut,
  Package,
  Plus,
  Save,
  Settings,
  Star,
  Trash2,
  Tv,
  UploadCloud,
  Users,
  Video,
  Wind,
  X,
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
  uploadProductMedia,
  verifyAdmin,
} from '../lib/api';
import { getBackendMode } from '../lib/supabase';
import {
  formatDateTime,
  formatINR,
  getProductImages,
  parseProductVideo,
} from '../lib/format';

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
  { id: 'tv', label: 'TV' },
  { id: 'cooler', label: 'Cooler' },
];

const COOLER_SPEC_FIELDS: Array<{
  key: string;
  number: number;
  label: string;
  placeholder: string;
  suggestions?: string[];
}> = [
  { key: 'Tank Capacity', number: 1, label: 'Tank Capacity', placeholder: 'e.g. 75 Litres' },
  { key: 'Blade Size', number: 2, label: 'Blade Size', placeholder: 'e.g. 18 Inch Fan Blade' },
  {
    key: 'Fan Motor',
    number: 3,
    label: 'Fan Motor',
    placeholder: 'e.g. Heavy Duty Copper Motor',
  },
  {
    key: 'Water Pump',
    number: 4,
    label: 'Water Pump',
    placeholder: 'e.g. Submersible Pump',
  },
  {
    key: 'Noise',
    number: 5,
    label: 'Noise',
    placeholder: 'e.g. Low Noise',
    suggestions: ['Low Noise', 'Ultra Quiet', 'Standard'],
  },
  {
    key: 'Auto Swing',
    number: 6,
    label: 'Auto Swing',
    placeholder: 'e.g. Yes (4-Way Swing)',
    suggestions: ['Yes (4-Way Auto Swing)', 'Yes', 'No'],
  },
  {
    key: 'Ice Chamber',
    number: 7,
    label: 'Ice Chamber',
    placeholder: 'e.g. Yes (Top Ice Chamber)',
    suggestions: ['Yes', 'Yes (Top Ice Chamber)', 'No'],
  },
  {
    key: 'Honeycomb',
    number: 8,
    label: 'Honeycomb',
    placeholder: 'e.g. 3-Side Honeycomb Pads',
    suggestions: ['3-Side Honeycomb Pads', 'Yes (Honeycomb Pads)', 'Wood Wool'],
  },
  {
    key: 'Speed',
    number: 9,
    label: 'Speed',
    placeholder: 'e.g. 3-Speed Control',
    suggestions: ['3-Speed Control', 'Variable Speed'],
  },
  {
    key: 'Inverter Compatible',
    number: 10,
    label: 'Inverter Compatible',
    placeholder: 'e.g. Yes',
    suggestions: ['Yes', 'No'],
  },
  {
    key: 'Water Level Indicator',
    number: 11,
    label: 'Water Level Indicator',
    placeholder: 'e.g. Yes',
    suggestions: ['Yes', 'No'],
  },
  {
    key: 'Glass Top',
    number: 12,
    label: 'Glass Top',
    placeholder: 'e.g. Yes (Toughened Glass Top)',
    suggestions: ['Yes', 'Yes (Toughened Glass Top)', 'No'],
  },
  {
    key: 'Power & Weight',
    number: 13,
    label: 'Power & Weight',
    placeholder: 'e.g. 190W • 16 kg',
  },
  {
    key: 'Wheels',
    number: 14,
    label: 'Wheels',
    placeholder: 'e.g. Heavy-Duty Castor Wheels',
    suggestions: ['Yes (4 Castor Wheels)', 'Lockable Castor Wheels', 'No'],
  },
];

const COOLER_KEY_ALIASES: Record<string, string> = {
  'tank capcity': 'Tank Capacity',
  'tank capacity': 'Tank Capacity',
  'blade size': 'Blade Size',
  'fan motor': 'Fan Motor',
  'water pump': 'Water Pump',
  noise: 'Noise',
  'noise level': 'Noise',
  'auto swing': 'Auto Swing',
  'ice chamber': 'Ice Chamber',
  'ice compartment': 'Ice Chamber',
  honeycom: 'Honeycomb',
  honeycomb: 'Honeycomb',
  'cooling media': 'Honeycomb',
  speed: 'Speed',
  'inverter compitible': 'Inverter Compatible',
  'inverter compatible': 'Inverter Compatible',
  'water level indidicator': 'Water Level Indicator',
  'water level indicator': 'Water Level Indicator',
  'glass top': 'Glass Top',
  'power weight': 'Power & Weight',
  'power & weight': 'Power & Weight',
  'power consumption': 'Power & Weight',
  wheels: 'Wheels',
  mobility: 'Wheels',
};

function emptyCoolerSpecs(): Record<string, string> {
  return Object.fromEntries(COOLER_SPEC_FIELDS.map((field) => [field.key, '']));
}

function extractCoolerSpecsFromRecord(fullSpecs: Record<string, string>): {
  coolerSpecs: Record<string, string>;
  extraSpecsText: string;
} {
  const coolerSpecs = emptyCoolerSpecs();
  const extraLines: string[] = [];

  for (const [rawKey, rawVal] of Object.entries(fullSpecs)) {
    const val = String(rawVal ?? '').trim();
    if (!val) continue;
    const mappedKey = COOLER_KEY_ALIASES[rawKey.trim().toLowerCase()];
    if (mappedKey && !coolerSpecs[mappedKey]) {
      coolerSpecs[mappedKey] = val;
    } else {
      extraLines.push(`${rawKey}: ${val}`);
    }
  }

  return {
    coolerSpecs,
    extraSpecsText: extraLines.join('\n'),
  };
}

interface ProductDraft {
  id?: string;
  name: string;
  brand: string;
  modelCode: string;
  category: Exclude<CategoryId, 'all'>;
  galleryImages: string[];
  videoUrl: string;
  mrp: string;
  showroomPrice: string;
  shortDescription: string;
  highlightsText: string;
  specsText: string;
  coolerSpecs: Record<string, string>;
  warranty: string;
  badge: string;
  emiStartsAt: string;
  exchangeBonus: string;
  inShowroomDisplay: boolean;
  featured: boolean;
}

const CATEGORY_PRESETS: Record<
  Exclude<CategoryId, 'all'>,
  {
    label: string;
    nameLabel: string;
    formTitle: string;
    submitLabel: string;
    namePlaceholder: string;
    brandPlaceholder: string;
    modelPlaceholder: string;
    pricePlaceholder: string;
    mrpPlaceholder: string;
    highlightsPlaceholder: string;
    specsTemplate: string;
    warrantyDefault: string;
    defaultImage: string;
    imagePresets: Array<{ label: string; url: string }>;
  }
> = {
  tv: {
    label: 'TV',
    nameLabel: 'TV Name *',
    formTitle: 'Add New TV',
    submitLabel: 'Save TV',
    namePlaceholder: 'e.g. 55" WEBOS 4K Smart TV',
    brandPlaceholder: 'e.g. AN, WEBOS',
    modelPlaceholder: 'e.g. AN001',
    pricePlaceholder: '61990',
    mrpPlaceholder: '89900',
    highlightsPlaceholder: 'e.g. 55" 4K Display, Voice Remote, Dolby Audio',
    specsTemplate:
      'Screen Size: 55 inches\nResolution: 4K Ultra HD (3840 × 2160)\nPanel Type: LED / Unbreakable Glass\nAudio Output: 20W Dolby Audio',
    warrantyDefault: '2 Years Official Warranty',
    defaultImage: '/images/products/tv-qled-55.jpg',
    imagePresets: [
      { label: '55" QLED TV', url: '/images/products/tv-qled-55.jpg' },
      { label: '65" OLED TV', url: '/images/products/tv-oled-65.jpg' },
      { label: '43" Smart LED', url: '/images/products/tv-led-43.jpg' },
    ],
  },
  cooler: {
    label: 'Cooler',
    nameLabel: 'Model Name *',
    formTitle: 'Add New Air Cooler',
    submitLabel: 'Save Cooler',
    namePlaceholder: 'e.g. AN-75L Heavy Duty Air Cooler',
    brandPlaceholder: 'e.g. AN',
    modelPlaceholder: 'e.g. ANC-75',
    pricePlaceholder: '14990',
    mrpPlaceholder: '19990',
    highlightsPlaceholder: 'e.g. 75L Tank, Honeycomb Pads, Inverter Compatible, Auto Swing',
    specsTemplate: '',
    warrantyDefault: '1 Year Official Warranty',
    defaultImage: '/images/products/cooler-desert-75l.jpg',
    imagePresets: [
      { label: '75L Desert Cooler', url: '/images/products/cooler-desert-75l.jpg' },
      { label: '45L Tower Cooler', url: '/images/products/cooler-tower-45l.jpg' },
      { label: '35L Personal Cooler', url: '/images/products/cooler-personal-35l.jpg' },
    ],
  },
};

function emptyDraft(category: Exclude<CategoryId, 'all'> = 'tv'): ProductDraft {
  const preset = CATEGORY_PRESETS[category];
  return {
    name: '',
    brand: category === 'cooler' ? 'AN' : '',
    modelCode: '',
    category,
    galleryImages: [preset.defaultImage],
    videoUrl: '',
    mrp: '',
    showroomPrice: '',
    shortDescription: '',
    highlightsText: '',
    specsText: preset.specsTemplate,
    coolerSpecs: emptyCoolerSpecs(),
    warranty: preset.warrantyDefault,
    badge: '',
    emiStartsAt: '',
    exchangeBonus: '',
    inShowroomDisplay: true,
    featured: false,
  };
}

function productToDraft(p: Product): ProductDraft {
  const { coolerSpecs, extraSpecsText } = extractCoolerSpecsFromRecord(p.fullSpecs);
  return {
    id: p.id,
    name: p.name,
    brand: p.brand,
    modelCode: p.modelCode,
    category: p.category,
    galleryImages: getProductImages(p),
    videoUrl: p.videoUrl || '',
    mrp: String(p.mrp),
    showroomPrice: String(p.showroomPrice),
    shortDescription: p.shortDescription,
    highlightsText: p.highlights.join(', '),
    specsText:
      p.category === 'cooler'
        ? extraSpecsText
        : Object.entries(p.fullSpecs)
            .map(([k, v]) => `${k}: ${v}`)
            .join('\n'),
    coolerSpecs,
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

function parseBulkImageUrls(raw: string): string[] {
  const tokens = raw
    .split(/[\r\n\s;]+/)
    .map((part) => part.trim())
    .filter((part) => /^(https?:\/\/|\/)/i.test(part) && part.length > 5);
  return Array.from(new Set(tokens));
}

function mergeGalleryImages(
  current: string[],
  incoming: string[],
  isNewProduct: boolean
): string[] {
  if (incoming.length === 0) return current;
  const isOnlyUntouchedDefault =
    isNewProduct &&
    current.length === 1 &&
    Object.values(CATEGORY_PRESETS).some((preset) => preset.defaultImage === current[0]);
  const base = isOnlyUntouchedDefault ? [] : current;
  return Array.from(new Set([...base, ...incoming]));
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
  const [extraImageInput, setExtraImageInput] = useState('');
  const [showBulkUrlBox, setShowBulkUrlBox] = useState(false);
  const [bulkUrlsInput, setBulkUrlsInput] = useState('');
  const [isDraggingImages, setIsDraggingImages] = useState(false);
  const [bulkUploadProgress, setBulkUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const uploadingImage = bulkUploadProgress !== null;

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

  function resetBulkMediaUi() {
    setExtraImageInput('');
    setBulkUrlsInput('');
    setShowBulkUrlBox(false);
    setIsDraggingImages(false);
  }

  function openAddProductForm(category: Exclude<CategoryId, 'all'>) {
    setTab('products');
    resetBulkMediaUi();
    setEditingDraft(emptyDraft(category));
    requestAnimationFrame(() => {
      document.getElementById('staff-product-form')?.scrollIntoView({ behavior: 'smooth' });
    });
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
    a.download = `an-electronic-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function uploadImageFilesInBulk(rawFiles: File[]) {
    if (!editingDraft || rawFiles.length === 0) return;

    const maxImageBytes = 20 * 1024 * 1024;
    const validFiles = rawFiles.filter(
      (f) =>
        (/^image\//i.test(f.type) || /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(f.name)) &&
        f.size <= maxImageBytes
    );
    const skippedCount = rawFiles.length - validFiles.length;

    if (validFiles.length === 0) {
      showToast('Select valid image files (PNG, JPG, WEBP, GIF up to 20 MB each).');
      return;
    }

    setBulkUploadProgress({ done: 0, total: validFiles.length });
    const uploadedUrls: Array<string | null> = new Array(validFiles.length).fill(null);
    let nextIndex = 0;
    let completed = 0;
    let failedCount = 0;
    const workerCount = Math.min(3, validFiles.length);

    async function worker() {
      while (nextIndex < validFiles.length) {
        const current = nextIndex++;
        try {
          uploadedUrls[current] = await uploadProductMedia(pin, validFiles[current]);
        } catch {
          failedCount += 1;
        } finally {
          completed += 1;
          setBulkUploadProgress({ done: completed, total: validFiles.length });
        }
      }
    }

    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    const successfulUrls = uploadedUrls.filter((u): u is string => Boolean(u));
    if (successfulUrls.length > 0) {
      setEditingDraft((prev) =>
        prev
          ? {
              ...prev,
              galleryImages: mergeGalleryImages(prev.galleryImages, successfulUrls, !prev.id),
            }
          : prev
      );
    }

    setBulkUploadProgress(null);

    if (successfulUrls.length === 0) {
      showToast('Bulk image upload failed. Please check file permissions or try again.');
      return;
    }

    const notes: string[] = [];
    if (failedCount > 0) notes.push(`${failedCount} failed`);
    if (skippedCount > 0) notes.push(`${skippedCount} skipped`);
    const suffix = notes.length > 0 ? ` (${notes.join(', ')})` : '';
    showToast(
      `${successfulUrls.length} bulk photo${successfulUrls.length > 1 ? 's' : ''} added${suffix}.`
    );
  }

  async function handleMultiImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    await uploadImageFilesInBulk(files);
  }

  async function handleImageDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingImages(false);
    const files = Array.from(e.dataTransfer.files || []);
    await uploadImageFilesInBulk(files);
  }

  async function handleVideoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingDraft) return;
    if (file.size > 50 * 1024 * 1024) {
      showToast('Video file is over 50 MB. Please upload a shorter clip or paste a YouTube link.');
      e.target.value = '';
      return;
    }
    setUploadingVideo(true);
    try {
      const videoUrl = await uploadProductMedia(pin, file);
      setEditingDraft((prev) => (prev ? { ...prev, videoUrl } : prev));
      showToast('Demo video uploaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  }

  function handleAddImageUrl() {
    if (!editingDraft) return;
    const url = extraImageInput.trim();
    if (!url) return;
    setEditingDraft({
      ...editingDraft,
      galleryImages: mergeGalleryImages(editingDraft.galleryImages, [url], !editingDraft.id),
    });
    setExtraImageInput('');
  }

  function handleBulkAddUrls() {
    if (!editingDraft) return;
    const urls = parseBulkImageUrls(bulkUrlsInput);
    if (urls.length === 0) {
      showToast('Paste valid image URLs starting with https:// or / (one per line).');
      return;
    }
    setEditingDraft({
      ...editingDraft,
      galleryImages: mergeGalleryImages(editingDraft.galleryImages, urls, !editingDraft.id),
    });
    setBulkUrlsInput('');
    setShowBulkUrlBox(false);
    showToast(`${urls.length} bulk image URL${urls.length > 1 ? 's' : ''} added.`);
  }

  function handleMoveImage(index: number, delta: -1 | 1) {
    if (!editingDraft) return;
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= editingDraft.galleryImages.length) return;
    const next = [...editingDraft.galleryImages];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    setEditingDraft({ ...editingDraft, galleryImages: next });
  }

  function handleSetMainImage(targetUrl: string) {
    if (!editingDraft) return;
    setEditingDraft({
      ...editingDraft,
      galleryImages: [targetUrl, ...editingDraft.galleryImages.filter((u) => u !== targetUrl)],
    });
  }

  function handleRemoveImage(targetUrl: string) {
    if (!editingDraft) return;
    setEditingDraft({
      ...editingDraft,
      galleryImages: editingDraft.galleryImages.filter((u) => u !== targetUrl),
    });
  }

  function handleKeepOnlyMainImage() {
    if (!editingDraft || editingDraft.galleryImages.length <= 1) return;
    setEditingDraft({
      ...editingDraft,
      galleryImages: [editingDraft.galleryImages[0]],
    });
  }

  function handleClearAllImages() {
    if (!editingDraft) return;
    setEditingDraft({
      ...editingDraft,
      galleryImages: [],
    });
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
    const cleanImages = editingDraft.galleryImages.map((u) => u.trim()).filter(Boolean);
    if (cleanImages.length === 0) {
      showToast('Please add at least 1 product image.');
      return;
    }

    const fullSpecs: Record<string, string> = {};
    if (editingDraft.category === 'cooler') {
      for (const field of COOLER_SPEC_FIELDS) {
        const val = (editingDraft.coolerSpecs[field.key] || '').trim();
        if (val) fullSpecs[field.key] = val;
      }
    }
    for (const line of editingDraft.specsText.split('\n')) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const k = line.slice(0, idx).trim();
        const v = line.slice(idx + 1).trim();
        if (k && v && !fullSpecs[k]) fullSpecs[k] = v;
      }
    }

    const specSummaryValues =
      editingDraft.category === 'cooler'
        ? COOLER_SPEC_FIELDS.map((field) => {
            const val = (editingDraft.coolerSpecs[field.key] || '').trim();
            if (!val) return '';
            if (/^yes\b/i.test(val)) return field.label;
            if (/^no\b/i.test(val)) return '';
            return `${field.label}: ${val}`;
          }).filter(Boolean)
        : [];

    const parsedHighlights = editingDraft.highlightsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const highlights =
      parsedHighlights.length > 0 ? parsedHighlights : specSummaryValues.slice(0, 4);

    const trimmedDesc = editingDraft.shortDescription.trim();
    const shortDescription =
      trimmedDesc ||
      (specSummaryValues.length > 0
        ? specSummaryValues.slice(0, 6).join(' • ')
        : `${editingDraft.name.trim()} Air Cooler — Cash Only at AN Electronic`);

    const payload = {
      name: editingDraft.name.trim(),
      brand: editingDraft.brand.trim() || 'AN',
      modelCode: editingDraft.modelCode.trim() || 'SHOWROOM',
      category: editingDraft.category,
      imageUrl: cleanImages[0],
      galleryImages: cleanImages,
      videoUrl: editingDraft.videoUrl.trim() || undefined,
      mrp: mrp >= showroomPrice ? mrp : showroomPrice,
      showroomPrice,
      shortDescription,
      highlights,
      fullSpecs,
      warranty: editingDraft.warranty.trim() || '1 Year Official Warranty',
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
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-slate-900 text-white pl-1.5 pr-2.5 sm:pr-3 py-1.5 text-[11px] sm:text-xs font-bold min-w-0">
              <img
                src="/images/an-logo.png"
                alt="AN Electronic"
                className="w-6 h-6 rounded-lg bg-white p-0.5 object-contain shrink-0"
              />
              <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">AN Electronic Portal</span>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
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
              className="w-full rounded-xl bg-gradient-to-r from-[#0B3B2E] to-[#B91C1C] hover:opacity-95 disabled:bg-slate-400 text-white py-3 text-sm font-bold transition-opacity cursor-pointer"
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
    <div className="min-h-screen bg-[#FFFDF9] pb-20">
      {toast && (
        <div className="fixed top-20 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-xl bg-[#0B2B22] text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-xl border border-amber-400/50 text-center sm:text-left">
          {toast}
        </div>
      )}

      <div className="bg-gradient-to-r from-[#06231B] via-[#0B3B2E] to-[#4C0D16] text-white border-b-2 border-[#B91C1C]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Storefront</span>
              <span className="sm:hidden">Store</span>
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-lg font-extrabold truncate">
                {data?.config.showroomName || 'AN Electronic'} — Portal
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Bookings, Catalog &amp; Settings •{' '}
                <span className={isSupabase ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'}>
                  {isSupabase ? 'Supabase Cloud' : 'Local Server Mode'}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 min-h-[38px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-300 cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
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
            <div key={stat.label} className="rounded-2xl bg-white border border-slate-200 p-3.5 sm:p-4 shadow-xs">
              <div className="text-[11px] sm:text-xs font-semibold text-slate-500">{stat.label}</div>
              <div className={`font-display text-xl sm:text-2xl font-extrabold mt-0.5 sm:mt-1 tabular-nums ${stat.tone}`}>
                {loading && !data ? '—' : stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Tabs + Quick Add TV / Add Cooler Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0">
            {[
              { id: 'bookings' as const, label: 'Bookings', fullLabel: 'Customer Bookings', icon: Users },
              { id: 'products' as const, label: 'TV & Coolers', fullLabel: 'TV & Cooler Catalog', icon: Package },
              { id: 'settings' as const, label: 'Settings', fullLabel: 'Showroom Settings', icon: Settings },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-xl min-h-[42px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="sm:hidden">{t.label}</span>
                  <span className="hidden sm:inline">{t.fullLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAddProductForm('tv')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <Tv className="w-4 h-4" />
              <span>Add TV</span>
            </button>
            <button
              type="button"
              onClick={() => openAddProductForm('cooler')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <Wind className="w-4 h-4" />
              <span>Add Cooler</span>
            </button>
          </div>
        </div>

        {/* TAB 1: BOOKINGS */}
        {tab === 'bookings' && (
          <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-3.5 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                <input
                  type="search"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search name, phone, booking ref..."
                  className="w-full sm:w-64 rounded-xl border border-slate-300 px-3 py-2 text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full sm:w-auto rounded-xl border border-slate-300 px-3 py-2 text-[15px] sm:text-sm bg-white"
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
                          `Hello ${b.customerName}, thank you for booking ${b.productName} (${b.bookingRef}) at AN Electronic. How may we help you today?`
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
                    <span>Load Sample TV & Coolers</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openAddProductForm('tv')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <Tv className="w-4 h-4" />
                  <span>Add TV</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAddProductForm('cooler')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <Wind className="w-4 h-4" />
                  <span>Add Cooler</span>
                </button>
              </div>
            </div>

            {editingDraft && (() => {
              const preset = CATEGORY_PRESETS[editingDraft.category];
              return (
              <form
                id="staff-product-form"
                onSubmit={handleSaveProduct}
                className="rounded-2xl bg-white border border-blue-200 shadow-md p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold text-white ${
                        editingDraft.category === 'tv' ? 'bg-blue-600' : 'bg-teal-600'
                      }`}
                    >
                      {editingDraft.category === 'tv' ? (
                        <Tv className="w-3.5 h-3.5" />
                      ) : (
                        <Wind className="w-3.5 h-3.5" />
                      )}
                      <span>{preset.label}</span>
                    </span>
                    <h3 className="font-display font-bold text-slate-900">
                      {editingDraft.id ? `Edit ${preset.label}` : preset.formTitle}
                    </h3>
                  </div>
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
                      {preset.nameLabel}
                    </label>
                    <input
                      required
                      value={editingDraft.name}
                      onChange={(e) => setEditingDraft({ ...editingDraft, name: e.target.value })}
                      placeholder={preset.namePlaceholder}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {editingDraft.category === 'cooler' ? 'Series / Brand' : 'Brand *'}
                    </label>
                    <input
                      required={editingDraft.category !== 'cooler'}
                      value={editingDraft.brand}
                      onChange={(e) => setEditingDraft({ ...editingDraft, brand: e.target.value })}
                      placeholder={preset.brandPlaceholder}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={editingDraft.category}
                      onChange={(e) => {
                        const nextCat = e.target.value as Exclude<CategoryId, 'all'>;
                        const nextPreset = CATEGORY_PRESETS[nextCat];
                        const isUsingOldDefaultImage =
                          !editingDraft.id &&
                          editingDraft.galleryImages.length === 1 &&
                          Object.values(CATEGORY_PRESETS).some(
                            (p) => p.defaultImage === editingDraft.galleryImages[0]
                          );
                        const isUsingOldDefaultSpecs =
                          !editingDraft.id &&
                          Object.values(CATEGORY_PRESETS).some(
                            (p) => p.specsTemplate === editingDraft.specsText
                          );
                        setEditingDraft({
                          ...editingDraft,
                          category: nextCat,
                          brand:
                            nextCat === 'cooler' && !editingDraft.brand
                              ? 'AN'
                              : editingDraft.brand,
                          galleryImages: isUsingOldDefaultImage
                            ? [nextPreset.defaultImage]
                            : editingDraft.galleryImages,
                          specsText: isUsingOldDefaultSpecs
                            ? nextPreset.specsTemplate
                            : editingDraft.specsText,
                          warranty: !editingDraft.id
                            ? nextPreset.warrantyDefault
                            : editingDraft.warranty,
                        });
                      }}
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
                      placeholder={preset.modelPlaceholder}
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
                      placeholder={preset.pricePlaceholder}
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
                      placeholder={preset.mrpPlaceholder}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                </div>

                {/* Bulk Product Images & Studio Presets */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                        <Images className="w-4 h-4 text-blue-600" />
                        <span>
                          Product Photos — Add Bulk Images ({editingDraft.galleryImages.length} added) *
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Drop or select multiple photos in one batch, or paste bulk image links. Photo #1 is the Main Card Box cover.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition-colors ${
                          uploadingImage
                            ? 'bg-blue-400 text-white cursor-wait'
                            : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                        }`}
                      >
                        <UploadCloud className="w-4 h-4" />
                        <span>
                          {bulkUploadProgress
                            ? `Uploading ${bulkUploadProgress.done}/${bulkUploadProgress.total}...`
                            : 'Add Bulk Images'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={uploadingImage}
                          onChange={handleMultiImageUpload}
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setShowBulkUrlBox((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer transition-colors ${
                          showBulkUrlBox
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Bulk Image URLs</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Bulk Drag & Drop Zone */}
                  <div
                    onDragEnter={(e) => {
                      e.preventDefault();
                      setIsDraggingImages(true);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!isDraggingImages) setIsDraggingImages(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDraggingImages(false);
                    }}
                    onDrop={(e) => void handleImageDrop(e)}
                    className={`rounded-xl border-2 border-dashed p-3.5 text-center transition-colors ${
                      isDraggingImages
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-slate-300 bg-white/80 hover:border-blue-400'
                    }`}
                  >
                    {bulkUploadProgress ? (
                      <div className="space-y-2 max-w-md mx-auto py-1">
                        <div className="flex items-center justify-between text-xs font-bold text-blue-800">
                          <span>Uploading Bulk Images...</span>
                          <span className="tabular-nums">
                            {bulkUploadProgress.done} / {bulkUploadProgress.total}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-blue-100 overflow-hidden">
                          <div
                            className="h-full bg-blue-600 transition-all duration-200"
                            style={{
                              width: `${Math.round(
                                (bulkUploadProgress.done / Math.max(1, bulkUploadProgress.total)) * 100
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col sm:flex-row items-center justify-center gap-2 text-xs text-slate-600 cursor-pointer py-1">
                        <ImagePlus className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>
                          <span className="font-bold text-blue-700">Click to select multiple files</span>{' '}
                          or drag &amp; drop bulk product images here (PNG, JPG, WEBP)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleMultiImageUpload}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* Collapsible Bulk URL Paster */}
                  {showBulkUrlBox && (() => {
                    const detectedBulkUrls = parseBulkImageUrls(bulkUrlsInput);
                    return (
                      <div className="rounded-xl bg-white border border-blue-200 p-3 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">
                            Paste Multiple Image URLs (one per line)
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowBulkUrlBox(false)}
                            className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                        <textarea
                          rows={3}
                          value={bulkUrlsInput}
                          onChange={(e) => setBulkUrlsInput(e.target.value)}
                          placeholder={'https://example.com/photo-1.jpg\nhttps://example.com/photo-2.jpg\nhttps://example.com/photo-3.jpg'}
                          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-500">
                            {detectedBulkUrls.length} valid image link{detectedBulkUrls.length === 1 ? '' : 's'} detected
                          </span>
                          <button
                            type="button"
                            onClick={handleBulkAddUrls}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>
                              Add All {detectedBulkUrls.length > 0 ? detectedBulkUrls.length : ''} Images
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Gallery Thumbnail Grid + Bulk Actions */}
                  {editingDraft.galleryImages.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-slate-600">
                          {editingDraft.galleryImages.length} photo
                          {editingDraft.galleryImages.length > 1 ? 's' : ''} ready • #1 shows as Card Cover
                        </span>
                        <div className="flex items-center gap-2">
                          {editingDraft.galleryImages.length > 1 && (
                            <button
                              type="button"
                              onClick={handleKeepOnlyMainImage}
                              className="rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 px-2 py-1 font-semibold cursor-pointer"
                            >
                              Keep Only #1
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleClearAllImages}
                            className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 px-2 py-1 font-semibold cursor-pointer"
                          >
                            Clear All
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                        {editingDraft.galleryImages.map((imgUrl, idx) => (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className={`relative rounded-xl bg-white border p-2 flex flex-col gap-1.5 ${
                              idx === 0
                                ? 'border-blue-500 ring-2 ring-blue-500/20'
                                : 'border-slate-200'
                            }`}
                          >
                            <div className="relative h-20 rounded-lg bg-slate-100 flex items-center justify-center p-1 overflow-hidden">
                              <span className="absolute top-1 left-1 rounded bg-slate-900/75 text-white px-1.5 py-0.5 text-[9px] font-bold">
                                #{idx + 1}
                              </span>
                              <img
                                src={imgUrl}
                                alt={`Product ${idx + 1}`}
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                            <div className="flex items-center justify-between gap-1 text-[10px]">
                              {idx === 0 ? (
                                <span className="inline-flex items-center gap-0.5 rounded bg-blue-600 text-white px-1.5 py-0.5 font-bold">
                                  <Star className="w-2.5 h-2.5 fill-current" />
                                  Main
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSetMainImage(imgUrl)}
                                  className="rounded bg-slate-100 hover:bg-slate-200 text-slate-700 px-1.5 py-0.5 font-semibold cursor-pointer"
                                >
                                  Set Main
                                </button>
                              )}
                              <div className="flex items-center gap-0.5">
                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleMoveImage(idx, -1)}
                                    aria-label={`Move photo ${idx + 1} left`}
                                    className="rounded text-slate-600 hover:bg-slate-100 p-0.5 cursor-pointer"
                                  >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {idx < editingDraft.galleryImages.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleMoveImage(idx, 1)}
                                    aria-label={`Move photo ${idx + 1} right`}
                                    className="rounded text-slate-600 hover:bg-slate-100 p-0.5 cursor-pointer"
                                  >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(imgUrl)}
                                  aria-label="Remove photo"
                                  className="rounded text-rose-600 hover:bg-rose-50 p-0.5 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Add Single Image by URL */}
                  <div className="flex flex-wrap sm:flex-nowrap gap-2">
                    <input
                      type="text"
                      value={extraImageInput}
                      onChange={(e) => setExtraImageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                      placeholder="Paste single image URL (https://...) and click Add"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Photo URL</span>
                    </button>
                  </div>

                  {/* Studio Image Quick Presets */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-slate-500 mr-1">
                      Add Studio {preset.label} Photo:
                    </span>
                    {preset.imagePresets.map((imgOpt) => {
                      const alreadyAdded = editingDraft.galleryImages.includes(imgOpt.url);
                      return (
                        <button
                          key={imgOpt.url}
                          type="button"
                          onClick={() => {
                            setEditingDraft({
                              ...editingDraft,
                              galleryImages: Array.from(
                                new Set([...editingDraft.galleryImages, imgOpt.url])
                              ),
                            });
                          }}
                          className={`rounded-lg px-2.5 py-1 font-semibold border cursor-pointer transition-colors ${
                            alreadyAdded
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {alreadyAdded ? `✓ ${imgOpt.label}` : `+ ${imgOpt.label}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Product Demo Video Section */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <Video className="w-4 h-4 text-blue-600" />
                        <span>Product Demo Video (Optional)</span>
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Upload a short MP4/WebM clip (up to 50 MB) or paste a YouTube / MP4 link.
                      </p>
                    </div>

                    <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-teal-500 bg-teal-50 hover:bg-teal-100 text-teal-900 px-3.5 py-2 text-xs font-bold cursor-pointer">
                      <Video className="w-4 h-4" />
                      <span>{uploadingVideo ? 'Uploading Video...' : 'Upload Video (MP4 / WebM)'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        onChange={handleVideoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                    <input
                      type="text"
                      value={editingDraft.videoUrl}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, videoUrl: e.target.value })
                      }
                      placeholder="Paste YouTube / Shorts link or MP4 video URL (optional)"
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm"
                    />
                    {editingDraft.videoUrl && (
                      <button
                        type="button"
                        onClick={() => setEditingDraft({ ...editingDraft, videoUrl: '' })}
                        className="rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 px-3 py-2 text-xs font-bold cursor-pointer shrink-0"
                      >
                        Remove Video
                      </button>
                    )}
                  </div>

                  {(() => {
                    const previewVideo = parseProductVideo(editingDraft.videoUrl);
                    if (!previewVideo) return null;
                    return (
                      <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-300 max-w-md aspect-video">
                        {previewVideo.kind === 'youtube' ? (
                          <iframe
                            src={previewVideo.embedUrl}
                            title="Video preview"
                            className="w-full h-full"
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={previewVideo.src}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-contain"
                          />
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Dedicated 14-Point Cooler Details Form */}
                {editingDraft.category === 'cooler' ? (
                  <div className="rounded-2xl bg-teal-50/70 border border-teal-200 p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-teal-900 flex items-center gap-1.5">
                          <Wind className="w-4 h-4 text-teal-700" />
                          <span>Cooler Specifications (14 Details)</span>
                        </h4>
                        <p className="text-[11px] text-teal-800/80">
                          Fill model specs below — saved automatically to product Full Specs &amp; Comparison.
                        </p>
                      </div>
                      <span className="rounded-full bg-white border border-teal-200 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                        {
                          COOLER_SPEC_FIELDS.filter((f) =>
                            Boolean((editingDraft.coolerSpecs[f.key] || '').trim())
                          ).length
                        }
                        /14 filled
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {COOLER_SPEC_FIELDS.map((field) => {
                        const listId = field.suggestions
                          ? `cooler-spec-${field.number}`
                          : undefined;
                        return (
                          <div key={field.key}>
                            <label className="block text-xs font-semibold text-slate-800 mb-1">
                              {field.number}. {field.label}
                            </label>
                            <input
                              type="text"
                              list={listId}
                              value={editingDraft.coolerSpecs[field.key] || ''}
                              onChange={(e) =>
                                setEditingDraft({
                                  ...editingDraft,
                                  coolerSpecs: {
                                    ...editingDraft.coolerSpecs,
                                    [field.key]: e.target.value,
                                  },
                                })
                              }
                              placeholder={field.placeholder}
                              className="w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-[15px] sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                            />
                            {field.suggestions && listId && (
                              <datalist id={listId}>
                                {field.suggestions.map((opt) => (
                                  <option key={opt} value={opt} />
                                ))}
                              </datalist>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Extra Cooler Specs (Optional — "Key: Value" per line)
                      </label>
                      <textarea
                        rows={2}
                        value={editingDraft.specsText}
                        onChange={(e) =>
                          setEditingDraft({ ...editingDraft, specsText: e.target.value })
                        }
                        placeholder="Optional: e.g. Air Throw: 45 ft"
                        className="w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                ) : null}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {editingDraft.category === 'cooler'
                      ? 'Card Box Description (Optional — auto-built from specs if empty)'
                      : 'Card Box Description (Shown directly on Product Card) *'}
                  </label>
                  <textarea
                    required={editingDraft.category !== 'cooler'}
                    rows={2}
                    value={editingDraft.shortDescription}
                    onChange={(e) =>
                      setEditingDraft({ ...editingDraft, shortDescription: e.target.value })
                    }
                    placeholder={
                      editingDraft.category === 'cooler'
                        ? 'Optional: crisp summary (auto-generated from the 14 Cooler Specs if left empty)'
                        : 'Crisp summary shown to customer inside the card box...'
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Highlights (comma separated, up to 4 chips{editingDraft.category === 'cooler' ? ' — optional' : ''})
                    </label>
                    <input
                      value={editingDraft.highlightsText}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, highlightsText: e.target.value })
                      }
                      placeholder={preset.highlightsPlaceholder}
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
                        placeholder={preset.warrantyDefault}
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

                {editingDraft.category !== 'cooler' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Technical Specs (One per line as "Key: Value")
                    </label>
                    <textarea
                      rows={4}
                      value={editingDraft.specsText}
                      onChange={(e) =>
                        setEditingDraft({ ...editingDraft, specsText: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                )}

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
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl text-white min-h-[44px] px-5 py-2.5 text-sm font-bold cursor-pointer ${
                      editingDraft.category === 'tv'
                        ? 'bg-blue-600 hover:bg-blue-700'
                        : 'bg-teal-600 hover:bg-teal-700'
                    }`}
                  >
                    <Save className="w-4 h-4" />
                    <span>{editingDraft.id ? 'Update Product' : preset.submitLabel}</span>
                  </button>
                </div>
              </form>
              );
            })()}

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
                    <div className="text-[11px] font-bold text-blue-700 flex flex-wrap items-center gap-1.5">
                      <span>{p.brand} • {p.modelCode}</span>
                      {getProductImages(p).length > 1 && (
                        <span className="rounded bg-slate-100 text-slate-700 px-1.5 py-0.5 text-[10px]">
                          {getProductImages(p).length} photos
                        </span>
                      )}
                      {p.videoUrl && (
                        <span className="rounded bg-blue-50 text-blue-700 px-1.5 py-0.5 text-[10px]">
                          Video
                        </span>
                      )}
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
                      onClick={() => {
                        resetBulkMediaUi();
                        setEditingDraft(productToDraft(p));
                      }}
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
