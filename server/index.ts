import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import {
  UPLOADS_DIR,
  createBooking,
  createProduct,
  deleteBooking,
  deleteProduct,
  getAdminDashboardData,
  getStorefrontData,
  restoreSeedProducts,
  updateBookingStatus,
  updateProduct,
  updateShowroomConfig,
  verifyAdminPin,
} from './store.js';
import type { BookingStatus, CreateBookingPayload, Product } from '../src/types/showroom.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-z0-9_-]/gi, '-')
      .slice(0, 32);
    const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    cb(null, `${safeBase || 'product'}-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (
      /^image\/(png|jpe?g|webp|gif)$/i.test(file.mimetype) ||
      /^video\/(mp4|webm|quicktime|x-m4v)$/i.test(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, WEBP, GIF images or MP4, WEBM, MOV videos are allowed.'));
    }
  },
});

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const pin = String(req.header('x-admin-pin') || '');
  const valid = await verifyAdminPin(pin);
  if (!valid) {
    res.status(401).json({ error: 'Invalid Showroom Staff PIN.' });
    return;
  }
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'an-showroom-api', timestamp: new Date().toISOString() });
});

app.get('/api/storefront', async (_req, res) => {
  try {
    const data = await getStorefrontData();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load showroom catalog.' });
  }
});

app.post('/api/bookings', async (req, res) => {
  try {
    const body = req.body as Partial<CreateBookingPayload>;
    const customerName = String(body.customerName || '').trim();
    const cleanedPhone = String(body.phone || '').replace(/\D/g, '').slice(-10);

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Please enter customer full name (at least 2 characters).' });
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      res.status(400).json({
        error: 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      });
      return;
    }

    const validTypes = new Set(['showroom-visit', 'callback', 'home-demo']);
    const bookingType = validTypes.has(String(body.bookingType))
      ? (body.bookingType as CreateBookingPayload['bookingType'])
      : 'showroom-visit';

    const booking = await createBooking({
      customerName,
      phone: cleanedPhone,
      whatsappSame: body.whatsappSame !== false,
      locality: String(body.locality || ''),
      bookingType,
      preferredDate: String(body.preferredDate || new Date().toISOString().slice(0, 10)),
      preferredSlot: String(body.preferredSlot || 'Evening (4 PM – 8 PM)'),
      productId: body.productId ? String(body.productId) : null,
      customInterestLabel: body.customInterestLabel ? String(body.customInterestLabel) : undefined,
      exchangeInterest: Boolean(body.exchangeInterest),
      emiInterest: Boolean(body.emiInterest),
      notes: String(body.notes || ''),
    });

    res.status(201).json({ booking });
  } catch {
    res.status(500).json({ error: 'Could not save booking. Please try again.' });
  }
});

app.post('/api/admin/verify', async (req, res) => {
  const pin = String((req.body as { pin?: string })?.pin || '');
  const valid = await verifyAdminPin(pin);
  if (!valid) {
    res.status(401).json({ ok: false, error: 'Incorrect PIN.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/admin/dashboard', requireAdmin, async (_req, res) => {
  try {
    const dashboard = await getAdminDashboardData();
    res.json(dashboard);
  } catch {
    res.status(500).json({ error: 'Failed to load dashboard data.' });
  }
});

app.patch('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
  const status = String((req.body as { status?: string })?.status || '') as BookingStatus;
  const allowed: BookingStatus[] = ['new', 'contacted', 'visited', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Invalid booking status.' });
    return;
  }
  const updated = await updateBookingStatus(req.params.id, status);
  if (!updated) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  res.json({ booking: updated });
});

app.delete('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
  const removed = await deleteBooking(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file uploaded.' });
    return;
  }
  res.status(201).json({ imageUrl: `/uploads/${req.file.filename}` });
});

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const body = req.body as Partial<Product>;
  if (!body.name || !body.brand || !body.category || !body.shortDescription) {
    res.status(400).json({ error: 'Product name, brand, category, and description are required.' });
    return;
  }
  const showroomPrice = Number(body.showroomPrice);
  const mrp = Number(body.mrp || showroomPrice);
  if (!Number.isFinite(showroomPrice) || showroomPrice <= 0) {
    res.status(400).json({ error: 'Valid showroom price is required.' });
    return;
  }

  const gallery = Array.isArray(body.galleryImages)
    ? body.galleryImages.map((u) => String(u).trim()).filter(Boolean)
    : [];
  const primaryImage =
    String(body.imageUrl || '').trim() || gallery[0] || '/images/products/tv-qled-55.jpg';
  const normalizedGallery = Array.from(new Set([primaryImage, ...gallery]));

  const product = await createProduct({
    name: body.name.trim(),
    brand: body.brand.trim(),
    modelCode: String(body.modelCode || 'SHOWROOM-SPEC').trim(),
    category: body.category,
    imageUrl: primaryImage,
    galleryImages: normalizedGallery,
    videoUrl: body.videoUrl ? String(body.videoUrl).trim() : undefined,
    mrp: mrp >= showroomPrice ? mrp : showroomPrice,
    showroomPrice,
    shortDescription: body.shortDescription.trim(),
    highlights: Array.isArray(body.highlights)
      ? body.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 6)
      : [],
    fullSpecs:
      body.fullSpecs && typeof body.fullSpecs === 'object' ? body.fullSpecs : {},
    warranty: String(body.warranty || '1 Year Brand Warranty').trim(),
    badge: body.badge ? String(body.badge).trim() : undefined,
    emiStartsAt: body.emiStartsAt ? Number(body.emiStartsAt) : Math.round(showroomPrice / 24),
    exchangeBonus: body.exchangeBonus ? Number(body.exchangeBonus) : undefined,
    inShowroomDisplay: body.inShowroomDisplay !== false,
    featured: Boolean(body.featured),
  });

  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const updated = await updateProduct(req.params.id, req.body as Partial<Product>);
  if (!updated) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const removed = await deleteProduct(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ ok: true });
});

app.post('/api/admin/products/seed', requireAdmin, async (_req, res) => {
  const products = await restoreSeedProducts();
  res.json({ products });
});

app.put('/api/admin/config', requireAdmin, async (req, res) => {
  const config = await updateShowroomConfig(req.body);
  res.json({ config });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      next();
      return;
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(400).json({ error: err.message || 'Request failed.' });
});

app.listen(PORT, () => {
  console.log(`AN Electronic API running on http://localhost:${PORT}`);
});
