-- Run this once in Supabase Dashboard -> SQL Editor -> New Query
-- Updates live database from 5 categories to ONLY ('tv', 'cooler') and seeds 3 Air Coolers.

delete from public.products where category not in ('tv', 'cooler');

alter table public.products drop constraint if exists products_category_check;
alter table public.products add constraint products_category_check check (category in ('tv', 'cooler'));
alter table public.products add column if not exists gallery_images text[] not null default '{}';
alter table public.products add column if not exists video_url text;

update public.showroom_config
set showroom_name = 'AN Electronic',
    tagline = 'Authorized Only AN Own TV & Air Coolers Experience Center',
    updated_at = now()
where id = 1;

insert into public.products (
  id, slug, name, brand, model_code, category, image_url, mrp, showroom_price,
  short_description, highlights, full_specs, warranty, badge, emi_starts_at, exchange_bonus,
  in_showroom_display, featured
) values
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
