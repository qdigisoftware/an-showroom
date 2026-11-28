# AN Showroom — TV & Air Coolers Digital Showcase & Booking App

A mobile-first, PWA-ready **Customer Showcase & Booking Application** built for **AN Showroom** (`https://an-showroom.vercel.app`).

- **Zero Online Purchase & Cash Only (No EMI):** Customers browse photos, demo videos, descriptions, specs, and live Cash Only showroom prices, then submit a free booking form (Showroom Demo Visit, Callback, or Home Measurement).
- **Card Box Spec Clarity:** Every TV and Air Cooler card displays the studio photo gallery (with swipe & carousel strip), optional demo video playback, description, key spec chips, MRP vs. Showroom Price, **Cash Only (No EMI)** badge, and a direct **Book Now (Free)** trigger pre-linked to that model.
- **Instant Booking Confirmation & WhatsApp Handoff:** Each submission persists to Supabase Postgres (or local JSON fallback) with a Booking Ref (`AN-MMDD-XXXX`), generates a printable slip, and provides a one-tap WhatsApp message to the showroom.
- **Staff / Owner Portal (`/staff`):** Direct route (`http://localhost:3001/staff` or `https://an-showroom.vercel.app/staff`, hidden from customer storefront navigation) using Supabase Auth or local PIN to manage TV & Cooler products, upload bulk images and demo videos, track booking leads, export CSV, and update shop contact/WhatsApp info.

## Running Locally

```bash
# Development (runs API on :3001 + Vite frontend on :5173)
npm run dev

# Production Build & Unified Server (serves built app + API on :3001)
npm run build
npm start
```

- **Default Staff Portal PIN (Local Mode):** `1234` (change it inside **Staff → Showroom Settings**).
- **Supabase Cloud Backend:** See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) and [supabase/schema.sql](./supabase/schema.sql) for step-by-step setup (Postgres + RLS + Storage + Auth).
- **Local Database & Uploaded Photos:** Stored in `server/data/db.json` and `server/data/uploads/` when running without `.env` Supabase keys.

## Deploy Public Link (Vercel / Netlify via GitHub)

1. Import `qdigisoftware/an-showroom` in Vercel or Netlify.
2. Build Command: `npm run build` • Output Directory: `dist`
3. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
