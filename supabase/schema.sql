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
