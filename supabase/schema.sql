-- ============================================================================
-- AN ELECTRONIC — SUPABASE POSTGRESQL + RLS + RPC + STORAGE SCHEMA
-- Run this entire script once inside Supabase Dashboard -> SQL Editor -> New Query
-- Safe to re-run (idempotent).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. SHOWROOM CONFIG (Single row id = 1)
-- ----------------------------------------------------------------------------
create table if not exists public.showroom_config (
  id integer primary key default 1 check (id = 1),
  showroom_name text not null default 'AN Electronic',
  tagline text not null default 'Authorized Only AN Own TV & Air Coolers Experience Center',
  phone text not null default '+91 98765 43210',
  whatsapp_number text not null default '919876543210',
  email text not null default 'bookings@anshowroom.in',
  address text not null default 'Shop No. 14–16, Ground Floor, City Center Plaza, Main Station Road',
  city text not null default 'Pune, Maharashtra 411001',
  map_link text not null default 'https://maps.google.com/?q=City+Center+Plaza+Pune',
  opening_hours text not null default 'Open All Days • 10:00 AM – 9:30 PM',
  announcement_banner text not null default 'Showroom Exclusive: Cash Only (No EMI) • Zero Online Payment • Book Free & Pay After Live Demo',
  updated_at timestamptz not null default now()
);

alter table public.showroom_config enable row level security;

drop policy if exists "Public can view showroom config" on public.showroom_config;
create policy "Public can view showroom config"
  on public.showroom_config for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated staff can update showroom config" on public.showroom_config;
create policy "Authenticated staff can update showroom config"
  on public.showroom_config for update
  to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

drop policy if exists "Authenticated staff can insert showroom config" on public.showroom_config;
create policy "Authenticated staff can insert showroom config"
  on public.showroom_config for insert
  to authenticated
  with check (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- ----------------------------------------------------------------------------
-- 2. PRODUCTS CATALOG
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  brand text not null,
  model_code text not null default 'SHOWROOM',
  category text not null check (category in ('tv', 'cooler')),
  image_url text not null,
  gallery_images text[] not null default '{}',
  video_url text,
  mrp integer not null check (mrp > 0),
  showroom_price integer not null check (showroom_price > 0),
  short_description text not null,
  highlights text[] not null default '{}',
  full_specs jsonb not null default '{}'::jsonb,
  warranty text not null default '1 Year Brand Warranty',
  badge text,
  emi_starts_at integer,
  exchange_bonus integer,
  in_showroom_display boolean not null default true,
  featured boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_featured on public.products (featured desc, updated_at desc);

alter table public.products enable row level security;

drop policy if exists "Public can view products" on public.products;
create policy "Public can view products"
  on public.products for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated staff can insert products" on public.products;
create policy "Authenticated staff can insert products"
  on public.products for insert
  to authenticated
  with check (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

drop policy if exists "Authenticated staff can update products" on public.products;
create policy "Authenticated staff can update products"
  on public.products for update
  to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

drop policy if exists "Authenticated staff can delete products" on public.products;
create policy "Authenticated staff can delete products"
  on public.products for delete
  to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- ----------------------------------------------------------------------------
-- 3. CUSTOMER BOOKINGS (Private to Staff; Customers insert only via RPC)
-- ----------------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null unique,
  customer_name text not null,
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  whatsapp_same boolean not null default true,
  locality text not null default '',
  booking_type text not null check (booking_type in ('showroom-visit', 'callback', 'home-demo')),
  preferred_date text not null,
  preferred_slot text not null,
  product_id text references public.products(id) on delete set null,
  product_name text not null,
  product_brand text not null default 'AN Electronic',
  product_model text not null default 'IN-STORE',
  product_category text not null default 'general',
  product_price integer,
  product_image_url text,
  exchange_interest boolean not null default false,
  emi_interest boolean not null default false,
  notes text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'visited', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_bookings_created_at on public.bookings (created_at desc);
create index if not exists idx_bookings_status on public.bookings (status);
create index if not exists idx_bookings_product_id on public.bookings (product_id);

alter table public.bookings enable row level security;

-- IMPORTANT: Zero anon SELECT policy on bookings!
-- Customers cannot read other customers' phone numbers or booking details.
drop policy if exists "Authenticated staff can view bookings" on public.bookings;
create policy "Authenticated staff can view bookings"
  on public.bookings for select
  to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

drop policy if exists "Authenticated staff can update bookings" on public.bookings;
create policy "Authenticated staff can update bookings"
  on public.bookings for update
  to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false)
  with check (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

drop policy if exists "Authenticated staff can delete bookings" on public.bookings;
create policy "Authenticated staff can delete bookings"
  on public.bookings for delete
  to authenticated
  using (coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false);

-- ----------------------------------------------------------------------------
-- 4. SECURE RPC FOR ANONYMOUS BOOKING SUBMISSION
-- Validates Indian mobile number, snapshots real product price server-side,
-- generates AN-MMDD-XXXX booking ref, and returns only the newly created row.
-- ----------------------------------------------------------------------------
create or replace function public.create_showroom_booking(
  p_customer_name text,
  p_phone text,
  p_whatsapp_same boolean default true,
  p_locality text default '',
  p_booking_type text default 'showroom-visit',
  p_preferred_date text default null,
  p_preferred_slot text default 'Evening (4:00 PM – 8:00 PM)',
  p_product_id text default null,
  p_custom_interest_label text default null,
  p_exchange_interest boolean default false,
  p_emi_interest boolean default false,
  p_notes text default ''
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(coalesce(p_customer_name, ''));
  v_phone text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);
  v_type text := case
    when p_booking_type in ('showroom-visit', 'callback', 'home-demo') then p_booking_type
    else 'showroom-visit'
  end;
  v_date text := coalesce(nullif(trim(p_preferred_date), ''), to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD'));
  v_slot text := coalesce(nullif(trim(p_preferred_slot), ''), 'Evening (4:00 PM – 8:00 PM)');
  v_product public.products%rowtype;
  v_has_product boolean := false;
  v_ref text;
  v_created public.bookings%rowtype;
begin
  if char_length(v_name) < 2 then
    raise exception 'Please enter customer full name (at least 2 characters).';
  end if;

  if v_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
  end if;

  if p_product_id is not null and trim(p_product_id) <> '' then
    select * into v_product from public.products where id = trim(p_product_id);
    v_has_product := found;
  end if;

  loop
    v_ref := 'AN-' || to_char(now() at time zone 'Asia/Kolkata', 'MMDD') || '-' ||
      lpad((floor(random() * 9000 + 1000))::int::text, 4, '0');
    exit when not exists (select 1 from public.bookings where booking_ref = v_ref);
  end loop;

  insert into public.bookings (
    booking_ref,
    customer_name,
    phone,
    whatsapp_same,
    locality,
    booking_type,
    preferred_date,
    preferred_slot,
    product_id,
    product_name,
    product_brand,
    product_model,
    product_category,
    product_price,
    product_image_url,
    exchange_interest,
    emi_interest,
    notes,
    status
  ) values (
    v_ref,
    v_name,
    v_phone,
    coalesce(p_whatsapp_same, true),
    trim(coalesce(p_locality, '')),
    v_type,
    v_date,
    v_slot,
    case when v_has_product then v_product.id else null end,
    case when v_has_product then v_product.name else coalesce(nullif(trim(p_custom_interest_label), ''), 'General Showroom Visit / Package Inquiry') end,
    case when v_has_product then v_product.brand else 'AN Electronic' end,
    case when v_has_product then v_product.model_code else 'IN-STORE' end,
    case when v_has_product then v_product.category else 'general' end,
    case when v_has_product then v_product.showroom_price else null end,
    case when v_has_product then v_product.image_url else null end,
    coalesce(p_exchange_interest, false),
    coalesce(p_emi_interest, false),
    trim(coalesce(p_notes, '')),
    'new'
  )
  returning * into v_created;

  return v_created;
end;
$$;

revoke all on function public.create_showroom_booking(
  text, text, boolean, text, text, text, text, text, text, boolean, boolean, text
) from public;

grant execute on function public.create_showroom_booking(
  text, text, boolean, text, text, text, text, text, text, boolean, boolean, text
) to anon, authenticated;

-- Explicit Data API table privileges (in addition to RLS policies)
grant usage on schema public to anon, authenticated;
grant select on public.showroom_config to anon, authenticated;
grant insert, update on public.showroom_config to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, update, delete on public.bookings to authenticated;

-- ----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE BUCKET FOR UPLOADED PRODUCT PHOTOS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Authenticated staff can upload product images" on storage.objects;
create policy "Authenticated staff can upload product images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false
  );

drop policy if exists "Authenticated staff can update product images" on storage.objects;
create policy "Authenticated staff can update product images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false
  );

drop policy if exists "Authenticated staff can delete product images" on storage.objects;
create policy "Authenticated staff can delete product images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false
  );

-- ----------------------------------------------------------------------------
-- 6. SEED DEFAULT SHOWROOM CONFIG + 10 SAMPLE TV & HOME APPLIANCES
-- ----------------------------------------------------------------------------
insert into public.showroom_config (id) values (1)
on conflict (id) do nothing;

insert into public.products (
  id, slug, name, brand, model_code, category, image_url, mrp, showroom_price,
  short_description, highlights, full_specs, warranty, badge, emi_starts_at, exchange_bonus,
  in_showroom_display, featured
) values
(
  'tv-samsung-qled-55',
  'samsung-55-qled-4k-smart-tv',
  'Samsung 55" QLED 4K Ultra HD Smart TV',
  'Samsung',
  'QA55Q60DAKLXL',
  'tv',
  '/images/products/tv-qled-55.jpg',
  89900,
  61990,
  '100% Color Volume Quantum Dot 4K panel with AirSlim frame, crisp Quantum HDR contrast, and built-in Tizen Smart TV apps.',
  array['55" 4K QLED', 'Quantum Processor Lite', 'OTS Lite Sound', 'AirSlim Bezel'],
  '{"Screen Size":"138 cm (55 inches)","Resolution":"4K Ultra HD (3840 × 2160)","Panel Type":"QLED Dual LED Backlight","Refresh Rate":"50Hz / Motion Xcelerator","Audio Output":"20W Object Tracking Sound Lite","Smart Platform":"Tizen OS + Voice Assistants","Connectivity":"3× HDMI, 2× USB, Wi-Fi 5, Bluetooth 5.2"}'::jsonb,
  '2 Years Comprehensive Brand Warranty',
  'Most Booked',
  2583,
  6000,
  true,
  true
),
(
  'tv-lg-oled-65',
  'lg-65-evo-oled-4k-smart-tv',
  'LG 65" OLED evo C4 4K Cinema Smart TV',
  'LG',
  'OLED65C4PSA',
  'tv',
  '/images/products/tv-oled-65.jpg',
  249990,
  174990,
  'Self-lit OLED evo pixels delivering infinite contrast, 120Hz Dolby Vision gaming clarity, and immersive Dolby Atmos sound.',
  array['65" 4K OLED evo', '120Hz Native', 'Dolby Vision & Atmos', 'α9 AI Gen7'],
  '{"Screen Size":"164 cm (65 inches)","Resolution":"4K Ultra HD (3840 × 2160)","Panel Type":"Self-Lit OLED evo","Refresh Rate":"120Hz Native (144Hz VRR)","Audio Output":"40W 2.2 Ch Dolby Atmos","Smart Platform":"webOS 24 with Magic Remote","Connectivity":"4× HDMI 2.1, 3× USB, Wi-Fi 6, eARC"}'::jsonb,
  '3 Years Brand Panel & Comprehensive Warranty',
  'Flagship Demo',
  7291,
  12000,
  true,
  true
),
(
  'tv-sony-bravia-43',
  'sony-bravia-43-4k-google-tv',
  'Sony Bravia 43" 4K Ultra HD Google TV',
  'Sony',
  'K-43S25B',
  'tv',
  '/images/products/tv-led-43.jpg',
  59900,
  41490,
  '4K Processor X1 with Live Color tuning, Clear Phase open-baffle speakers, and effortless Google TV voice search.',
  array['43" 4K UHD', 'X1 4K Processor', '20W Dolby Audio', 'Google TV'],
  '{"Screen Size":"108 cm (43 inches)","Resolution":"4K Ultra HD (3840 × 2160)","Panel Type":"Direct LED with 4K X-Reality PRO","Refresh Rate":"60Hz Motionflow XR 100","Audio Output":"20W Open Baffle Dolby Audio","Smart Platform":"Google TV + Chromecast Built-in","Connectivity":"3× HDMI, 2× USB, Dual-Band Wi-Fi"}'::jsonb,
  '2 Years Sony India Warranty',
  'Family Pick',
  1729,
  4000,
  true,
  false
),
(
  'cooler-symphony-desert-75l',
  'symphony-75l-sumo-xl-desert-air-cooler',
  'Symphony 75L Sumo XL Heavy-Duty Desert Air Cooler',
  'Symphony',
  'SUMO-75XL',
  'cooler',
  '/images/products/cooler-desert-75l.jpg',
  19990,
  14990,
  'High-airflow 75-litre desert cooler with 3-side honeycomb pads, i-Pure multi-stage air filter, and inverter-friendly low wattage.',
  array['75L Tank', 'Honeycomb Pads', 'Inverter Compatible', 'Up to 37 sq.m'],
  '{"Tank Capacity":"75 Litres","Cooling Media":"3-Side High-Density Honeycomb Pads","Room Coverage":"Up to 400 sq. ft. (Living Room / Hall)","Power Consumption":"190W (Works on Home Inverter)","Air Throw":"Powerful Multi-Blade Fan + Auto Swing","Mobility":"Heavy-Duty Lockable Castor Wheels"}'::jsonb,
  '1 Year Symphony India Warranty',
  'Summer Best Seller',
  625,
  1200,
  true,
  true
),
(
  'cooler-bajaj-tower-45l',
  'bajaj-45l-slim-tower-air-cooler',
  'Bajaj 45L TMH45 Slim Tower Air Cooler',
  'Bajaj',
  'TMH45-SLIM',
  'cooler',
  '/images/products/cooler-tower-45l.jpg',
  13990,
  10490,
  'Space-saving vertical tower cooler with DuraMarine pump, dedicated ice chamber, and 35-ft typhoon blower throw for bedrooms.',
  array['45L Tank', 'Tower Design', 'Ice Chamber', '35-ft Air Throw'],
  '{"Tank Capacity":"45 Litres","Cooler Type":"Slim Tower Air Cooler","Pump Protection":"DuraMarine Moisture-Resistant Pump","Air Delivery":"High-Speed Blower • 35 ft Throw","Ice Compartment":"Dedicated Top Ice Chamber"}'::jsonb,
  '1 Year Bajaj On-Site Warranty',
  'Compact Fit',
  437,
  800,
  true,
  false
),
(
  'cooler-crompton-personal-35l',
  'crompton-35l-marvel-neo-personal-cooler',
  'Crompton 35L Marvel Neo Personal Air Cooler',
  'Crompton',
  'ACGC-MARV35',
  'cooler',
  '/images/products/cooler-personal-35l.jpg',
  10200,
  7490,
  'Quiet personal room cooler with 4-way motorized air deflection, Everlast pump, water-level indicator, and mosquito net.',
  array['35L Tank', '4-Way Swing', 'Everlast Pump', 'Low Noise'],
  '{"Tank Capacity":"35 Litres","Cooler Type":"Personal Room Air Cooler","Air Flow":"1300 CMH • 4-Way Air Deflection","Power Consumption":"145W (Inverter Compatible)","Extras":"Auto-Fill Float Valve + Easy Clean Pad"}'::jsonb,
  '1 Year Crompton Warranty',
  'Value Pick',
  312,
  500,
  true,
  false
)
on conflict (id) do nothing;
