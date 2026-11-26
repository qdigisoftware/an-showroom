-- ============================================================================
-- AN SHOWROOM — SUPABASE POSTGRESQL + RLS + RPC + STORAGE SCHEMA
-- Run this entire script once inside Supabase Dashboard -> SQL Editor -> New Query
-- Safe to re-run (idempotent).
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. SHOWROOM CONFIG (Single row id = 1)
-- ----------------------------------------------------------------------------
create table if not exists public.showroom_config (
  id integer primary key default 1 check (id = 1),
  showroom_name text not null default 'AN Showroom',
  tagline text not null default 'Authorized Multi-Brand TV & Home Appliances Experience Center',
  phone text not null default '+91 98765 43210',
  whatsapp_number text not null default '919876543210',
  email text not null default 'bookings@anshowroom.in',
  address text not null default 'Shop No. 14–16, Ground Floor, City Center Plaza, Main Station Road',
  city text not null default 'Pune, Maharashtra 411001',
  map_link text not null default 'https://maps.google.com/?q=City+Center+Plaza+Pune',
  opening_hours text not null default 'Open All Days • 10:00 AM – 9:30 PM',
  announcement_banner text not null default 'Showroom Exclusive: Zero Online Payment • Book Free & Pay Only After Live In-Store Demo • Easy 0% Down Payment EMI',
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
  category text not null check (category in ('tv', 'refrigerator', 'washing-machine', 'ac', 'kitchen')),
  image_url text not null,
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
  product_brand text not null default 'Multi-Brand',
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
    case when v_has_product then v_product.brand else 'Multi-Brand' end,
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
  'fridge-lg-double-343',
  'lg-343l-smart-inverter-double-door-fridge',
  'LG 343L 3-Star Smart Inverter Double Door Fridge',
  'LG',
  'GL-S382SDSX',
  'refrigerator',
  '/images/products/fridge-double-door.jpg',
  50999,
  36990,
  'Convertible frost-free refrigerator with Door Cooling+ airflow, toughened glass shelves, and whisper-quiet Smart Inverter.',
  array['343 Litres', 'Convertible Freezer', 'Door Cooling+', '3-Star Inverter'],
  '{"Capacity":"343 Litres (Ideal for 3–5 members)","Energy Rating":"3 Star BEE 2026","Compressor":"Smart Inverter Compressor","Cooling Tech":"Multi Air Flow + Door Cooling+","Special Feature":"Freezer-to-Fridge Convertible Mode","Finish":"Dazzle Steel / Brushed Inox"}'::jsonb,
  '1 Year Comprehensive + 10 Years Compressor',
  'Showroom Offer',
  1541,
  3500,
  true,
  true
),
(
  'fridge-samsung-sbs-653',
  'samsung-653l-ai-side-by-side-refrigerator',
  'Samsung 653L Convertible 5-in-1 Side-by-Side Fridge',
  'Samsung',
  'RS76CG8113B1',
  'refrigerator',
  '/images/products/fridge-side-by-side.jpg',
  118990,
  83990,
  'Matte black steel Side-by-Side showcase fridge with Twin Cooling Plus, Wi-Fi AI Energy Mode, and spacious twin storage.',
  array['653 Litres', '5-in-1 Convertible', 'Twin Cooling Plus', 'Wi-Fi AI Mode'],
  '{"Capacity":"653 Litres (Large Family)","Configuration":"Side-by-Side Frost Free","Compressor":"Digital Inverter (20-Year Warranty)","Cooling Tech":"Twin Cooling Plus Independent Zones","Smart Control":"SmartThings Wi-Fi AI Energy Saving","Finish":"Matte Black Doi Steel"}'::jsonb,
  '1 Year Unit + 20 Years Digital Inverter Compressor',
  'Luxury Series',
  3499,
  8000,
  true,
  true
),
(
  'washer-bosch-front-8kg',
  'bosch-8kg-front-load-inverter-washer',
  'Bosch 8 Kg 5-Star AI ActiveWater Front Load Washer',
  'Bosch',
  'WAJ2846WIN',
  'washing-machine',
  '/images/products/washer-front-load.jpg',
  54990,
  37490,
  'German-engineered EcoSilence Drive washer with Anti-Tangle hygiene steam cycle, in-built heater, and low vibration design.',
  array['8 Kg Front Load', '1400 RPM Spin', 'In-Built Heater', '5-Star Inverter'],
  '{"Capacity":"8.0 Kg (4–6 Members)","Spin Speed":"1400 RPM Max","Motor Type":"EcoSilence Drive Brushless Inverter","Energy Rating":"5 Star","Programs":"15 Wash Programs + Anti-Bacteria Steam","Heater":"Built-in Water Heater up to 90°C"}'::jsonb,
  '2 Years Comprehensive + 12 Years Motor Warranty',
  'Best Seller',
  1562,
  3000,
  true,
  true
),
(
  'washer-whirlpool-top-8kg',
  'whirlpool-8kg-top-load-hard-water-wash',
  'Whirlpool 8 Kg 5-Star StainWash Top Load Washer',
  'Whirlpool',
  'SWPRO80H',
  'washing-machine',
  '/images/products/washer-top-load.jpg',
  29450,
  20490,
  'Built for Indian water conditions with Hard Water Wash mode, soft-close glass lid, ZPF fast tub fill, and 6th Sense tech.',
  array['8 Kg Top Load', 'Hard Water Wash', 'In-Built Heater', 'Soft-Close Lid'],
  '{"Capacity":"8.0 Kg Fully Automatic Top Load","Energy Rating":"5 Star","Water Tech":"Zero Pressure Fill + Hard Water Adaptive","Wash Programs":"12 Programs incl. StainWash & Express","Lid":"Hydraulic Soft-Close Toughened Glass"}'::jsonb,
  '2 Years Product + 10 Years Motor Warranty',
  'Value King',
  854,
  2000,
  true,
  false
),
(
  'ac-daikin-split-15t',
  'daikin-1-5-ton-5-star-inverter-split-ac',
  'Daikin 1.5 Ton 5-Star Inverter Split AC (Copper)',
  'Daikin',
  'MTKM50U',
  'ac',
  '/images/products/ac-split-inverter.jpg',
  67200,
  44990,
  '100% Copper condenser with Dew Clean self-cleaning, PM 2.5 air filter, and heavy-duty cooling even at 54°C ambient heat.',
  array['1.5 Ton • 5 Star', '100% Copper Coil', '54°C Cooling', 'PM 2.5 Filter'],
  '{"Capacity":"1.5 Ton (Rooms up to 170 sq. ft.)","Energy Rating":"5 Star (ISEER 5.2)","Condenser":"100% Grooved Copper Coil","Compressor":"Patented Swing Inverter Compressor","Air Purification":"PM 2.5 + Dew Clean Indoor Auto-Wash","Refrigerant":"Eco-Friendly R32"}'::jsonb,
  '1 Year Unit + 5 Years PCB + 10 Years Compressor',
  'Summer Ready',
  1875,
  4000,
  true,
  true
),
(
  'kitchen-lg-microwave-32l',
  'lg-32l-charcoal-convection-microwave',
  'LG 32L Charcoal All-in-One Convection Microwave',
  'LG',
  'MJEN326UH',
  'kitchen',
  '/images/products/microwave-convection.jpg',
  29999,
  21490,
  'Charcoal lighting heater for authentic tandoor & rotisserie cooking, Diet Fry low-oil mode, and 301 Indian auto-cook menus.',
  array['32L Convection', 'Charcoal Heater', '301 Auto Menus', 'Stainless Cavity'],
  '{"Capacity":"32 Litres (Family Size)","Type":"Charcoal Convection + Grill + Solo","Cavity Material":"Hygienic Stainless Steel","Special Modes":"Diet Fry, Pasteurize Milk, Ghee & Paneer","Control":"Glass Touch + Tactile Dial"}'::jsonb,
  '1 Year Comprehensive + 10 Years Charcoal Heater',
  'Chef Choice',
  895,
  1500,
  true,
  false
),
(
  'kitchen-aquaguard-ro-uv',
  'eureka-forbes-aquaguard-blaze-ro-uv-purifier',
  'Aquaguard Aura 7L RO+UV+MTDS Copper Purifier',
  'Aquaguard',
  'GWPDAAUR00000',
  'kitchen',
  '/images/products/purifier-ro.jpg',
  24500,
  15990,
  'Active Copper + Zinc booster purification safe for borewell, tanker, and municipal water with instant LED tank purity alerts.',
  array['7L Tank', 'RO + UV + UF', 'Active Copper', 'Up to 2000 TDS'],
  '{"Storage Capacity":"7 Litres Food-Grade Tank","Purification":"8-Stage RO + UV e-Boiling + Ultra Filtration","Mineral Tech":"Active Copper & Zinc Infusion","Input TDS Support":"Up to 2000 ppm (Borewell / Tanker)","Mounting":"Wall-Mounted or Countertop"}'::jsonb,
  '1 Year On-Site Service Warranty',
  'Home Essential',
  666,
  1000,
  true,
  false
)
on conflict (id) do nothing;
