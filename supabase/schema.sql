-- =====================================================================
-- Top Class Computer & Electronics — Supabase schema
-- Run this whole file once in Supabase Dashboard -> SQL Editor.
-- It is safe to re-run: every statement is idempotent.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Admins: users listed here can manage the store.
-- After you sign up your admin user (Authentication -> Users -> Add user),
-- run:  insert into public.admins (user_id)
--       select id from auth.users where email = 'you@example.com';
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Catalog
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- Optional parent, e.g. "Graphics Cards" sits under "Computer Parts"
alter table public.categories
  add column if not exists parent_id uuid references public.categories (id) on delete set null;
create index if not exists categories_parent_idx on public.categories (parent_id);
alter table public.categories drop constraint if exists categories_not_own_parent;
alter table public.categories add constraint categories_not_own_parent check (parent_id is null or parent_id <> id);

-- Optional photo uploaded from the admin (public Storage URL). Without one, the
-- store uses /public/images/cat-<slug>.webp.
alter table public.categories
  add column if not exists image_url text;

-- When true, this category's subcategories are brands (Laptops -> HP, Asus...)
-- and a product filed under one gets that brand.
alter table public.categories
  add column if not exists children_are_brands boolean not null default false;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  brand text,
  description text,
  category_id uuid references public.categories (id) on delete set null,
  price numeric(12, 2) not null check (price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  stock int not null default 0 check (stock >= 0),
  track_stock boolean not null default true,  -- false: stock isn't counted, always available
  deposit_percent smallint,                    -- part of the price paid before delivery; null: no deposit
  condition text not null default 'new',       -- new, used, refurbished, or a name typed in Admin
  specs jsonb not null default '[]'::jsonb,   -- [{ "label": "CPU", "value": "Intel i7-13700H" }, ...]
  images text[] not null default '{}',         -- public Storage URLs
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Databases made before custom conditions only allowed the three built-in ones.
alter table public.products drop constraint if exists products_condition_check;
alter table public.products drop constraint if exists products_condition_format;
alter table public.products add constraint products_condition_format
  check (condition = btrim(condition) and char_length(condition) between 1 and 30 and position(',' in condition) = 0);

alter table public.products add column if not exists deposit_percent smallint;
alter table public.products drop constraint if exists products_deposit_percent_range;
alter table public.products add constraint products_deposit_percent_range check (deposit_percent between 1 and 100);

create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_active_idx on public.products (active);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Orders (guest checkout, cash on delivery)
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  customer_name text not null,
  phone text not null,
  city text,
  address text not null,
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  subtotal numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  deposit numeric(12, 2) not null default 0,   -- due before delivery, as it was at time of order
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders add column if not exists deposit numeric(12, 2) not null default 0;

create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_idx on public.orders (created_at desc);

drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,           -- snapshot at time of order
  unit_price numeric(12, 2) not null,   -- snapshot at time of order
  quantity int not null check (quantity > 0)
);

create index if not exists order_items_order_idx on public.order_items (order_id);

-- ---------------------------------------------------------------------
-- place_order: the ONLY way the public can create an order.
-- Prices come from the products table (never from the browser) and stock
-- is checked and decremented in the same transaction.
-- items: [{ "product_id": "<uuid>", "quantity": 2 }, ...]
-- ---------------------------------------------------------------------
-- Dropped first: a function can't be given another result column in place.
drop function if exists public.place_order(text, text, text, text, text, jsonb);
create function public.place_order(
  p_customer_name text,
  p_phone text,
  p_city text,
  p_address text,
  p_notes text,
  p_items jsonb
)
returns table (new_order_id uuid, new_order_number bigint, new_order_total numeric, new_order_deposit numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_number bigint;
  v_subtotal numeric(12, 2) := 0;
  v_deposit numeric(12, 2) := 0;
  v_item jsonb;
  v_qty int;
  v_product public.products%rowtype;
begin
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_phone), '') = ''
     or coalesce(trim(p_address), '') = '' then
    raise exception 'Name, phone and address are required';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many items in one order';
  end if;

  insert into public.orders (customer_name, phone, city, address, notes)
  values (left(trim(p_customer_name), 120), left(trim(p_phone), 40), left(trim(p_city), 80),
          left(trim(p_address), 500), left(trim(p_notes), 1000))
  returning id, number into v_order_id, v_number;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then
      raise exception 'Invalid quantity';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid and active
    for update;

    if not found then
      raise exception 'A product in your cart is no longer available';
    end if;

    if v_product.track_stock then
      if v_product.stock < v_qty then
        raise exception 'Only % left in stock for "%"', v_product.stock, v_product.name;
      end if;
      update public.products set stock = stock - v_qty where id = v_product.id;
    end if;

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_qty);

    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_deposit := v_deposit + round(v_product.price * v_qty * coalesce(v_product.deposit_percent, 0) / 100, 2);
  end loop;

  update public.orders set subtotal = v_subtotal, total = v_subtotal, deposit = v_deposit where id = v_order_id;

  return query select v_order_id, v_number, v_subtotal, v_deposit;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, jsonb) from public;
grant execute on function public.place_order(text, text, text, text, text, jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------
-- set_order_status: admin-only. Puts stock back when an order is
-- cancelled, and takes it out again if a cancelled order is reopened.
-- ---------------------------------------------------------------------
create or replace function public.set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old text;
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  if p_status not in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Invalid status';
  end if;

  select status into v_old from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if v_old = p_status then
    return;
  end if;

  if p_status = 'cancelled' then
    update public.products p set stock = p.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id and oi.product_id = p.id and p.track_stock;
  elsif v_old = 'cancelled' then
    update public.products p set stock = greatest(0, p.stock - oi.quantity)
    from public.order_items oi
    where oi.order_id = p_order_id and oi.product_id = p.id and p.track_stock;
  end if;

  update public.orders set status = p_status where id = p_order_id;
end;
$$;

revoke all on function public.set_order_status(uuid, text) from public;
grant execute on function public.set_order_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.admins enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- admins: a user may see whether they are an admin
drop policy if exists "admins: read own" on public.admins;
create policy "admins: read own" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- categories: everyone reads, admins write
drop policy if exists "categories: public read" on public.categories;
create policy "categories: public read" on public.categories
  for select using (true);
drop policy if exists "categories: admin write" on public.categories;
create policy "categories: admin write" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- products: everyone reads active ones, admins read and write all
drop policy if exists "products: public read active" on public.products;
create policy "products: public read active" on public.products
  for select using (active or public.is_admin());
drop policy if exists "products: admin write" on public.products;
create policy "products: admin write" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- orders: only admins can read/update; the public creates them via place_order()
drop policy if exists "orders: admin all" on public.orders;
create policy "orders: admin all" on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "order_items: admin all" on public.order_items;
create policy "order_items: admin all" on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Storage bucket for product photos (public read, admin write)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product-images: admin insert" on storage.objects;
create policy "product-images: admin insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product-images: admin update" on storage.objects;
create policy "product-images: admin update" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "product-images: admin delete" on storage.objects;
create policy "product-images: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- ---------------------------------------------------------------------
-- Starter categories (edit or delete them from the admin dashboard)
-- ---------------------------------------------------------------------
insert into public.categories (name, slug, description, sort_order) values
  ('Laptops', 'laptops', 'Work, study and gaming laptops', 1),
  ('Desktop PCs', 'desktop-pcs', 'Ready-to-go and custom-built desktops', 2),
  ('Processors', 'processors', 'Intel and AMD CPUs', 3),
  ('Graphics Cards', 'graphics-cards', 'NVIDIA and AMD GPUs', 4),
  ('Memory & Storage', 'memory-storage', 'RAM, SSDs and hard drives', 5),
  ('Motherboards', 'motherboards', 'Boards for every socket', 6),
  ('Monitors', 'monitors', 'Office, gaming and creator displays', 7),
  ('Keyboards & Mice', 'keyboards-mice', 'Peripherals for work and play', 8),
  ('Networking', 'networking', 'Routers, switches and Wi-Fi', 9),
  ('Accessories', 'accessories', 'Cables, bags, chargers and more', 10),
  ('Computer Parts', 'computer-parts', 'CPUs, graphics cards, RAM, storage and motherboards', 3)
on conflict (slug) do nothing;

update public.categories
set parent_id = (select id from public.categories where slug = 'computer-parts')
where slug in ('processors', 'graphics-cards', 'memory-storage', 'motherboards') and parent_id is null;
