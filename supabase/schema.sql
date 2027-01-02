-- Run this SQL in your Supabase project: SQL Editor -> New Query

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  order_type text not null check (order_type in ('standard', 'custom')),
  customer_name text not null,
  phone text not null,
  email text not null,
  address text not null,
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null default 0,
  discount integer not null default 0,
  shipping integer not null default 0,
  total integer not null default 0,
  status text not null default 'new' check (
    status in ('new', 'confirmed', 'making', 'shipped', 'delivered', 'cancelled')
  ),
  cancel_reason text,
  custom_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

alter table public.orders enable row level security;

-- Customers (unauthenticated visitors) can place new orders
drop policy if exists "Anyone can place a new order" on public.orders;
create policy "Anyone can place a new order"
  on public.orders
  for insert
  to anon, authenticated
  with check (status = 'new');

-- Only logged-in Admin users can view orders
drop policy if exists "Authenticated admin can view orders" on public.orders;
create policy "Authenticated admin can view orders"
  on public.orders
  for select
  to authenticated
  using (true);

-- Only logged-in Admin users can update order status / cancel reason
drop policy if exists "Authenticated admin can update orders" on public.orders;
create policy "Authenticated admin can update orders"
  on public.orders
  for update
  to authenticated
  using (true)
  with check (true);

drop function if exists public.track_customer_order(text, text);
drop function if exists public.cancel_customer_order(text, text, text);

-- ============================================================
-- Categories & Products (Admin-managed live catalog)
-- ============================================================

create table if not exists public.categories (
  id text primary key,
  title text not null unique,
  subtitle text not null default '',
  image text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Anyone can view categories" on public.categories;
create policy "Anyone can view categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated admin can insert categories" on public.categories;
create policy "Authenticated admin can insert categories"
  on public.categories
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update categories" on public.categories;
create policy "Authenticated admin can update categories"
  on public.categories
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete categories" on public.categories;
create policy "Authenticated admin can delete categories"
  on public.categories
  for delete
  to authenticated
  using (true);

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  price integer not null,
  original_price integer,
  rating numeric(2,1) not null default 5.0,
  reviews integer not null default 0,
  badge text check (badge is null or badge in ('Best Seller', 'Handmade', 'New', 'Custom')),
  description text not null,
  yarn_details text not null default '100% Soft Combed Cotton Yarn',
  dimensions text not null default 'Standard Handmade Size',
  colors jsonb not null default '["Classic"]'::jsonb,
  image text not null,
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists products_created_at_idx on public.products (created_at desc);

alter table public.products enable row level security;

drop policy if exists "Anyone can view products" on public.products;
create policy "Anyone can view products"
  on public.products
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated admin can insert products" on public.products;
create policy "Authenticated admin can insert products"
  on public.products
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update products" on public.products;
create policy "Authenticated admin can update products"
  on public.products
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete products" on public.products;
create policy "Authenticated admin can delete products"
  on public.products
  for delete
  to authenticated
  using (true);

-- Storage bucket for product & category images uploaded from device
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects
  for select
  to public
  using (bucket_id = 'product-images');

drop policy if exists "Authenticated admin upload product images" on storage.objects;
create policy "Authenticated admin upload product images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "Authenticated admin update product images" on storage.objects;
create policy "Authenticated admin update product images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'product-images');

drop policy if exists "Authenticated admin delete product images" on storage.objects;
create policy "Authenticated admin delete product images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'product-images');

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
