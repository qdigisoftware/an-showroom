import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  Booking,
  BookingStatus,
  CreateBookingPayload,
  Product,
  PublicShowroomConfig,
  ShowroomConfig,
} from '../src/types/showroom.js';
import { DEFAULT_CONFIG, SEED_PRODUCTS } from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.join(__dirname, 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export interface DatabaseSchema {
  config: ShowroomConfig;
  products: Product[];
  bookings: Booking[];
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDirs(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function readDbFile(): Promise<DatabaseSchema> {
  await ensureDirs();
  try {
    const raw = await fs.readFile(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      config: { ...DEFAULT_CONFIG, ...(parsed.config ?? {}) },
      products: Array.isArray(parsed.products) ? parsed.products : SEED_PRODUCTS,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };
  } catch {
    const initial: DatabaseSchema = {
      config: DEFAULT_CONFIG,
      products: SEED_PRODUCTS,
      bookings: [],
    };
    await writeDbAtomic(initial);
    return initial;
  }
}

async function writeDbAtomic(data: DatabaseSchema): Promise<void> {
  await ensureDirs();
  const tempFile = `${DB_FILE}.${Date.now()}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tempFile, DB_FILE);
}

function enqueueMutation<T>(mutator: (db: DatabaseSchema) => Promise<T> | T): Promise<T> {
  const resultPromise = writeQueue.then(async () => {
    const db = await readDbFile();
    const result = await mutator(db);
    await writeDbAtomic(db);
    return result;
  });
  writeQueue = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

export function sanitizePublicConfig(config: ShowroomConfig): PublicShowroomConfig {
  const { adminPin: _pin, ...publicConfig } = config;
  return publicConfig;
}

export async function getStorefrontData() {
  const db = await readDbFile();
  return {
    config: sanitizePublicConfig(db.config),
    products: db.products,
  };
}

export async function verifyAdminPin(pin: string): Promise<boolean> {
  const db = await readDbFile();
  return Boolean(pin) && pin.trim() === db.config.adminPin;
}

export async function getAdminDashboardData() {
  const db = await readDbFile();
  const bookings = [...db.bookings].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return {
    config: sanitizePublicConfig(db.config),
    products: db.products,
    bookings,
    stats: {
      totalBookings: bookings.length,
      newBookings: bookings.filter((b) => b.status === 'new').length,
      visitedBookings: bookings.filter(
        (b) => b.status === 'visited' || b.status === 'completed'
      ).length,
      totalProducts: db.products.length,
      displayProducts: db.products.filter((p) => p.inShowroomDisplay).length,
    },
  };
}

function generateBookingRef(): string {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `AN-${mm}${dd}-${rand}`;
}

export async function createBooking(payload: CreateBookingPayload): Promise<Booking> {
  return enqueueMutation((db) => {
    const matchedProduct = payload.productId
      ? db.products.find((p) => p.id === payload.productId)
      : undefined;

    const booking: Booking = {
      id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      bookingRef: generateBookingRef(),
      customerName: payload.customerName.trim(),
      phone: payload.phone.replace(/\D/g, '').slice(-10),
      whatsappSame: Boolean(payload.whatsappSame),
      locality: payload.locality.trim(),
      bookingType: payload.bookingType,
      preferredDate: payload.preferredDate,
      preferredSlot: payload.preferredSlot,
      productId: matchedProduct ? matchedProduct.id : null,
      productName: matchedProduct
        ? matchedProduct.name
        : payload.customInterestLabel?.trim() || 'General Showroom Visit / Package Inquiry',
      productBrand: matchedProduct ? matchedProduct.brand : 'AN Electronic',
      productModel: matchedProduct ? matchedProduct.modelCode : 'IN-STORE',
      productCategory: matchedProduct ? matchedProduct.category : 'general',
      productPrice: matchedProduct ? matchedProduct.showroomPrice : null,
      productImageUrl: matchedProduct ? matchedProduct.imageUrl : null,
      exchangeInterest: Boolean(payload.exchangeInterest),
      emiInterest: Boolean(payload.emiInterest),
      notes: payload.notes.trim(),
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    db.bookings.unshift(booking);
    return booking;
  });
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus
): Promise<Booking | null> {
  return enqueueMutation((db) => {
    const idx = db.bookings.findIndex((b) => b.id === id);
    if (idx === -1) return null;
    db.bookings[idx] = { ...db.bookings[idx], status };
    return db.bookings[idx];
  });
}

export async function deleteBooking(id: string): Promise<boolean> {
  return enqueueMutation((db) => {
    const before = db.bookings.length;
    db.bookings = db.bookings.filter((b) => b.id !== id);
    return db.bookings.length < before;
  });
}

export async function createProduct(
  input: Omit<Product, 'id' | 'slug' | 'updatedAt'>
): Promise<Product> {
  return enqueueMutation((db) => {
    const baseSlug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);
    const id = `${input.category}-${Date.now().toString(36)}`;
    const product: Product = {
      ...input,
      id,
      slug: `${baseSlug}-${id}`,
      updatedAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    return product;
  });
}

export async function updateProduct(
  id: string,
  updates: Partial<Omit<Product, 'id' | 'slug'>>
): Promise<Product | null> {
  return enqueueMutation((db) => {
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    db.products[idx] = {
      ...db.products[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return db.products[idx];
  });
}

export async function deleteProduct(id: string): Promise<boolean> {
  return enqueueMutation((db) => {
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    return db.products.length < before;
  });
}

export async function restoreSeedProducts(): Promise<Product[]> {
  return enqueueMutation((db) => {
    const existingIds = new Set(db.products.map((p) => p.id));
    for (const sample of SEED_PRODUCTS) {
      if (!existingIds.has(sample.id)) {
        db.products.push({ ...sample, updatedAt: new Date().toISOString() });
      }
    }
    return db.products;
  });
}

export async function updateShowroomConfig(
  updates: Partial<ShowroomConfig>
): Promise<PublicShowroomConfig> {
  return enqueueMutation((db) => {
    const nextPin =
      typeof updates.adminPin === 'string' && updates.adminPin.trim().length >= 4
        ? updates.adminPin.trim()
        : db.config.adminPin;

    db.config = {
      ...db.config,
      ...updates,
      adminPin: nextPin,
    };
    return sanitizePublicConfig(db.config);
  });
}
