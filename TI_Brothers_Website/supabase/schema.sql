create table if not exists public.delivery_rates (
  id bigint generated always as identity primary key,
  city_name text not null,
  city_key text not null unique,
  fee_dh integer not null check (fee_dh >= 0 and fee_dh <= 5000),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  client_request_id text not null unique,
  customer_name text not null,
  customer_phone text not null,
  customer_city text not null,
  customer_address text not null,
  items jsonb not null,
  product_total integer not null check (product_total >= 0),
  delivery_fee integer not null check (delivery_fee >= 0),
  total integer not null check (total = product_total + delivery_fee),
  status text not null default 'new' check (status in ('new', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_customer_phone_idx on public.orders (customer_phone);

alter table public.delivery_rates enable row level security;
alter table public.orders enable row level security;