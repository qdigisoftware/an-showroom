# AN Showroom — TV & Home Appliances Digital Showcase & Booking App

A mobile-first, PWA-ready **Customer Showcase & Booking Application** built for an electronics & home appliances showroom (`AN Showroom`).

- **Zero Online Purchase / No Checkout:** Customers browse photos, descriptions, specs, and live showroom prices, then submit a free booking form (Showroom Demo Visit, Callback, or Home Measurement).
- **Card Box Spec Clarity:** Every product card displays the uncropped studio photo, brand & model code, description, key spec chips, MRP vs. Showroom Price, EMI estimate, and a direct **Book Now (Free)** trigger pre-linked to that model.
- **Instant Booking Confirmation & WhatsApp Handoff:** Each submission persists to the backend JSON database with a Booking Ref (`AN-MMDD-XXXX`), generates a printable slip, and provides a one-tap WhatsApp message to the showroom.
- **Staff / Owner Portal:** PIN-protected management console (`Staff` button in header / footer) to track booking leads, export CSV, add/edit products, upload real showroom photos, and update shop contact/WhatsApp info.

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
