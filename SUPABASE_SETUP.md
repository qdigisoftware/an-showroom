# AN Showroom — Step-by-Step Supabase Backend Connection Guide

Your website supports **Supabase Cloud Backend** (PostgreSQL + Row Level Security + Auth + Storage) out of the box, with automatic local Express fallback when `.env` is not yet configured.

---

## Step 1: Create a Free Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and sign in.
2. Click **New Project**, name it `an-showroom`, choose **Mumbai (`ap-south-1`)** region for fastest Indian latency, and set a strong database password.

## Step 2: Run the Database, RLS Security & Storage SQL
1. In the left sidebar, open **SQL Editor → New Query**.
2. Copy the entire contents of `supabase/schema.sql` from this repository and paste it into the editor.
3. Click **Run**. This creates:
   - `showroom_config`, `products`, and `bookings` tables
   - Strict Row-Level Security (customers can browse products & submit bookings via `create_showroom_booking` RPC, **cannot** read other customers' phone numbers)
   - `product-images` public storage bucket for uploading showroom photos
   - Initial `AN Showroom` config + 10 sample TV & Home Appliance records

## Step 3: Create Your Showroom Staff Login & Lock Public Signups
1. Go to **Authentication → Users → Add user → Create new user**.
2. Enter your showroom owner/staff email and strong password (e.g. `owner@anshowroom.in`), and tick **Auto Confirm User**.
3. Go to **Authentication → Sign In / Providers → Email** (or **User Signups**) and **disable "Allow new users to sign up"** so strangers cannot create staff accounts.

## Step 4: Connect `.env` to Your Website
1. Go to **Project Settings → API** in Supabase.
2. Copy **Project URL** and **anon / public key** (never put `service_role` in frontend `.env`!).
3. Copy `.env.example` to `.env` in this project root:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
4. Rebuild and run:
   ```powershell
   npm run build
   npm run dev
   ```
   (Or deploy the `dist/` folder directly to **Vercel**, **Netlify**, or **Cloudflare Pages** with those two `VITE_SUPABASE_*` environment variables — no Node server required in production!)
