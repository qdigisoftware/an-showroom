import type {
  AdminDashboardResponse,
  Booking,
  BookingStatus,
  CreateBookingPayload,
  Product,
  PublicShowroomConfig,
  ShowroomConfig,
  StorefrontResponse,
} from '../types/showroom';
import { DEFAULT_CONFIG, SEED_PRODUCTS } from '../data/sampleCatalog';
import { isSupabaseEnabled, supabase } from './supabase';

// ---------------------------------------------------------------------------
// Postgres Row Mappers (Supabase mode)
// ---------------------------------------------------------------------------
interface DbConfigRow {
  id: number;
  showroom_name: string;
  tagline: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  city: string;
  map_link: string;
  opening_hours: string;
  announcement_banner: string;
}

interface DbProductRow {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model_code: string;
  category: Product['category'];
  image_url: string;
  mrp: number;
  showroom_price: number;
  short_description: string;
  highlights: string[] | null;
  full_specs: Record<string, string> | null;
  warranty: string;
  badge: string | null;
  emi_starts_at: number | null;
  exchange_bonus: number | null;
  in_showroom_display: boolean;
  featured: boolean;
  updated_at: string;
}

interface DbBookingRow {
  id: string;
  booking_ref: string;
  customer_name: string;
  phone: string;
  whatsapp_same: boolean;
  locality: string;
  booking_type: Booking['bookingType'];
  preferred_date: string;
  preferred_slot: string;
  product_id: string | null;
  product_name: string;
  product_brand: string;
  product_model: string;
  product_category: string;
  product_price: number | null;
  product_image_url: string | null;
  exchange_interest: boolean;
  emi_interest: boolean;
  notes: string;
  status: BookingStatus;
  created_at: string;
}

const DEFAULT_PUBLIC_CONFIG: PublicShowroomConfig = {
  showroomName: DEFAULT_CONFIG.showroomName,
  tagline: DEFAULT_CONFIG.tagline,
  phone: DEFAULT_CONFIG.phone,
  whatsappNumber: DEFAULT_CONFIG.whatsappNumber,
  email: DEFAULT_CONFIG.email,
  address: DEFAULT_CONFIG.address,
  city: DEFAULT_CONFIG.city,
  mapLink: DEFAULT_CONFIG.mapLink,
  openingHours: DEFAULT_CONFIG.openingHours,
  announcementBanner: DEFAULT_CONFIG.announcementBanner,
};

function mapConfigFromRow(row: DbConfigRow | null): PublicShowroomConfig {
  if (!row) return DEFAULT_PUBLIC_CONFIG;
  return {
    showroomName: row.showroom_name,
    tagline: row.tagline,
    phone: row.phone,
    whatsappNumber: row.whatsapp_number,
    email: row.email,
    address: row.address,
    city: row.city,
    mapLink: row.map_link,
    openingHours: row.opening_hours,
    announcementBanner: row.announcement_banner,
  };
}

function mapProductFromRow(row: DbProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    modelCode: row.model_code,
    category: row.category,
    imageUrl: row.image_url,
    mrp: row.mrp,
    showroomPrice: row.showroom_price,
    shortDescription: row.short_description,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    fullSpecs: row.full_specs ?? {},
    warranty: row.warranty,
    badge: row.badge ?? undefined,
    emiStartsAt: row.emi_starts_at ?? undefined,
    exchangeBonus: row.exchange_bonus ?? undefined,
    inShowroomDisplay: row.in_showroom_display,
    featured: row.featured,
    updatedAt: row.updated_at,
  };
}

function mapBookingFromRow(row: DbBookingRow): Booking {
  return {
    id: row.id,
    bookingRef: row.booking_ref,
    customerName: row.customer_name,
    phone: row.phone,
    whatsappSame: row.whatsapp_same,
    locality: row.locality,
    bookingType: row.booking_type,
    preferredDate: row.preferred_date,
    preferredSlot: row.preferred_slot,
    productId: row.product_id,
    productName: row.product_name,
    productBrand: row.product_brand,
    productModel: row.product_model,
    productCategory: row.product_category,
    productPrice: row.product_price,
    productImageUrl: row.product_image_url,
    exchangeInterest: row.exchange_interest,
    emiInterest: row.emi_interest,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
  };
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string };
    return body.error || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

// ---------------------------------------------------------------------------
// Public Storefront & Booking APIs
// ---------------------------------------------------------------------------
export async function fetchStorefront(): Promise<StorefrontResponse> {
  if (isSupabaseEnabled && supabase) {
    const [cfgRes, prodRes] = await Promise.all([
      supabase.from('showroom_config').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('products')
        .select('*')
        .order('featured', { ascending: false })
        .order('updated_at', { ascending: false }),
    ]);

    if (cfgRes.error) throw new Error(cfgRes.error.message);
    if (prodRes.error) throw new Error(prodRes.error.message);

    return {
      config: mapConfigFromRow(cfgRes.data as DbConfigRow | null),
      products: ((prodRes.data || []) as DbProductRow[]).map(mapProductFromRow),
    };
  }

  const res = await fetch('/api/storefront');
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as StorefrontResponse;
}

export async function submitBooking(payload: CreateBookingPayload): Promise<Booking> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase.rpc('create_showroom_booking', {
      p_customer_name: payload.customerName,
      p_phone: payload.phone,
      p_whatsapp_same: payload.whatsappSame,
      p_locality: payload.locality,
      p_booking_type: payload.bookingType,
      p_preferred_date: payload.preferredDate,
      p_preferred_slot: payload.preferredSlot,
      p_product_id: payload.productId,
      p_custom_interest_label: payload.customInterestLabel ?? null,
      p_exchange_interest: payload.exchangeInterest,
      p_emi_interest: payload.emiInterest,
      p_notes: payload.notes,
    });
    if (error) throw new Error(error.message);
    return mapBookingFromRow(data as DbBookingRow);
  }

  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { booking: Booking };
  return data.booking;
}

// ---------------------------------------------------------------------------
// Staff / Admin Authentication
// ---------------------------------------------------------------------------
export async function hasActiveAdminSession(): Promise<boolean> {
  if (isSupabaseEnabled && supabase) {
    const { data } = await supabase.auth.getSession();
    return Boolean(data.session);
  }
  return Boolean(sessionStorage.getItem('an_admin_pin'));
}

export async function signInSupabaseAdmin(email: string, password: string): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw new Error(error.message);
}

export async function signOutAdmin(clearLocalPin = true): Promise<void> {
  if (isSupabaseEnabled && supabase) {
    await supabase.auth.signOut();
  }
  if (clearLocalPin) {
    sessionStorage.removeItem('an_admin_pin');
  }
}

export async function updateSupabasePassword(newPassword: string): Promise<void> {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

export async function verifyAdmin(pin: string): Promise<boolean> {
  const res = await fetch('/api/admin/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  return res.ok;
}

// ---------------------------------------------------------------------------
// Staff / Admin Dashboard, Bookings, Catalog & Settings
// ---------------------------------------------------------------------------
export async function fetchAdminDashboard(pin: string): Promise<AdminDashboardResponse> {
  if (isSupabaseEnabled && supabase) {
    const [cfgRes, prodRes, bookRes] = await Promise.all([
      supabase.from('showroom_config').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('products')
        .select('*')
        .order('featured', { ascending: false })
        .order('updated_at', { ascending: false }),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
    ]);

    if (cfgRes.error) throw new Error(cfgRes.error.message);
    if (prodRes.error) throw new Error(prodRes.error.message);
    if (bookRes.error) throw new Error(bookRes.error.message);

    const products = ((prodRes.data || []) as DbProductRow[]).map(mapProductFromRow);
    const bookings = ((bookRes.data || []) as DbBookingRow[]).map(mapBookingFromRow);

    return {
      config: mapConfigFromRow(cfgRes.data as DbConfigRow | null),
      products,
      bookings,
      stats: {
        totalBookings: bookings.length,
        newBookings: bookings.filter((b) => b.status === 'new').length,
        visitedBookings: bookings.filter(
          (b) => b.status === 'visited' || b.status === 'completed'
        ).length,
        totalProducts: products.length,
        displayProducts: products.filter((p) => p.inShowroomDisplay).length,
      },
    };
  }

  const res = await fetch('/api/admin/dashboard', {
    headers: { 'x-admin-pin': pin },
  });
  if (!res.ok) throw new Error(await parseError(res));
  return (await res.json()) as AdminDashboardResponse;
}

export async function updateAdminBookingStatus(
  pin: string,
  id: string,
  status: BookingStatus
): Promise<Booking> {
  if (isSupabaseEnabled && supabase) {
    const { data, error } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapBookingFromRow(data as DbBookingRow);
  }

  const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { booking: Booking };
  return data.booking;
}

export async function deleteAdminBooking(pin: string, id: string): Promise<void> {
  if (isSupabaseEnabled && supabase) {
    const { error } = await supabase.from('bookings').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const res = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  if (!res.ok) throw new Error(await parseError(res));
}

export async function uploadProductImage(pin: string, file: File): Promise<string> {
  if (isSupabaseEnabled && supabase) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const base = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9_-]/gi, '-')
      .slice(0, 32);
    const objectPath = `${base || 'product'}-${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from('product-images')
      .upload(objectPath, file, { cacheControl: '3600', upsert: false });
    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from('product-images').getPublicUrl(objectPath);
    return data.publicUrl;
  }

  const form = new FormData();
  form.append('image', file);
  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
    body: form,
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { imageUrl: string };
  return data.imageUrl;
}

function productToInsertRow(
  id: string,
  slug: string,
  product: Omit<Product, 'id' | 'slug' | 'updatedAt'>
) {
  return {
    id,
    slug,
    name: product.name,
    brand: product.brand,
    model_code: product.modelCode,
    category: product.category,
    image_url: product.imageUrl,
    mrp: product.mrp,
    showroom_price: product.showroomPrice,
    short_description: product.shortDescription,
    highlights: product.highlights,
    full_specs: product.fullSpecs,
    warranty: product.warranty,
    badge: product.badge ?? null,
    emi_starts_at: product.emiStartsAt ?? null,
    exchange_bonus: product.exchangeBonus ?? null,
    in_showroom_display: product.inShowroomDisplay,
    featured: product.featured,
    updated_at: new Date().toISOString(),
  };
}

export async function createAdminProduct(
  pin: string,
  product: Omit<Product, 'id' | 'slug' | 'updatedAt'>
): Promise<Product> {
  if (isSupabaseEnabled && supabase) {
    const baseSlug = product.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const id = `${product.category}-${Date.now().toString(36)}`;
    const row = productToInsertRow(id, `${baseSlug}-${id}`, product);
    const { data, error } = await supabase.from('products').insert(row).select('*').single();
    if (error) throw new Error(error.message);
    return mapProductFromRow(data as DbProductRow);
  }

  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(product),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { product: Product };
  return data.product;
}

export async function updateAdminProduct(
  pin: string,
  id: string,
  updates: Partial<Product>
): Promise<Product> {
  if (isSupabaseEnabled && supabase) {
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) row.name = updates.name;
    if (updates.brand !== undefined) row.brand = updates.brand;
    if (updates.modelCode !== undefined) row.model_code = updates.modelCode;
    if (updates.category !== undefined) row.category = updates.category;
    if (updates.imageUrl !== undefined) row.image_url = updates.imageUrl;
    if (updates.mrp !== undefined) row.mrp = updates.mrp;
    if (updates.showroomPrice !== undefined) row.showroom_price = updates.showroomPrice;
    if (updates.shortDescription !== undefined) row.short_description = updates.shortDescription;
    if (updates.highlights !== undefined) row.highlights = updates.highlights;
    if (updates.fullSpecs !== undefined) row.full_specs = updates.fullSpecs;
    if (updates.warranty !== undefined) row.warranty = updates.warranty;
    if (updates.badge !== undefined) row.badge = updates.badge || null;
    if (updates.emiStartsAt !== undefined) row.emi_starts_at = updates.emiStartsAt ?? null;
    if (updates.exchangeBonus !== undefined) row.exchange_bonus = updates.exchangeBonus ?? null;
    if (updates.inShowroomDisplay !== undefined)
      row.in_showroom_display = updates.inShowroomDisplay;
    if (updates.featured !== undefined) row.featured = updates.featured;

    const { data, error } = await supabase
      .from('products')
      .update(row)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapProductFromRow(data as DbProductRow);
  }

  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { product: Product };
  return data.product;
}

export async function deleteAdminProduct(pin: string, id: string): Promise<void> {
  if (isSupabaseEnabled && supabase) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': pin },
  });
  if (!res.ok) throw new Error(await parseError(res));
}

export async function restoreSampleCatalog(pin: string): Promise<Product[]> {
  if (isSupabaseEnabled && supabase) {
    const rows = SEED_PRODUCTS.map((p) => productToInsertRow(p.id, p.slug, p));
    const { data, error } = await supabase
      .from('products')
      .upsert(rows, { onConflict: 'id' })
      .select('*');
    if (error) throw new Error(error.message);
    return ((data || []) as DbProductRow[]).map(mapProductFromRow);
  }

  const res = await fetch('/api/admin/products/seed', {
    method: 'POST',
    headers: { 'x-admin-pin': pin },
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { products: Product[] };
  return data.products;
}

export async function updateAdminConfig(
  pin: string,
  updates: Partial<ShowroomConfig>
): Promise<PublicShowroomConfig> {
  if (isSupabaseEnabled && supabase) {
    const row: Record<string, unknown> = {
      id: 1,
      updated_at: new Date().toISOString(),
    };
    if (updates.showroomName !== undefined) row.showroom_name = updates.showroomName;
    if (updates.tagline !== undefined) row.tagline = updates.tagline;
    if (updates.phone !== undefined) row.phone = updates.phone;
    if (updates.whatsappNumber !== undefined) row.whatsapp_number = updates.whatsappNumber;
    if (updates.email !== undefined) row.email = updates.email;
    if (updates.address !== undefined) row.address = updates.address;
    if (updates.city !== undefined) row.city = updates.city;
    if (updates.mapLink !== undefined) row.map_link = updates.mapLink;
    if (updates.openingHours !== undefined) row.opening_hours = updates.openingHours;
    if (updates.announcementBanner !== undefined)
      row.announcement_banner = updates.announcementBanner;

    const { data, error } = await supabase
      .from('showroom_config')
      .upsert(row, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapConfigFromRow(data as DbConfigRow);
  }

  const res = await fetch('/api/admin/config', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(updates),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = (await res.json()) as { config: PublicShowroomConfig };
  return data.config;
}
