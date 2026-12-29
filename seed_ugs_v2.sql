-- ============================================================
-- New York Shawarma — Supabase Schema & Seed Data
-- Run this in the Supabase SQL Editor
-- Safe to run from scratch — drops everything and rebuilds clean
-- ============================================================
--
-- ⚠️  IF YOU WANT TO KEEP EXISTING DATA (orders, branches, etc.)
-- run only these lines instead of the full script:
--
--   alter table orders add column if not exists reminded_at timestamptz;
--   alter table orders add column if not exists contact_phone text;
--   alter table orders add column if not exists customer_id uuid references customers(id) on delete set null;
--   create table if not exists customers (
--     id uuid primary key default uuid_generate_v4(),
--     name text not null,
--     phone text not null unique,
--     created_at timestamptz default now()
--   );
--   alter table customers enable row level security;
--   create policy "Anyone can upsert customers" on customers for insert with check (true);
--   create policy "Anyone can update customers" on customers for update using (true) with check (true);
--   create policy "Anyone can read customers"   on customers for select using (true);
--   alter table customers add column if not exists avatar_url    text;
--   alter table customers add column if not exists username      text unique;
--   alter table customers add column if not exists password      text;
--   alter table customers add column if not exists contact_phone text;
--   alter table orders    add column if not exists contact_phone text;
--
-- ============================================================

-- ─── DROP EXISTING TABLES (order matters due to foreign keys) ─
drop table if exists push_subscriptions cascade;
drop table if exists reviews    cascade;
drop table if exists orders     cascade;
drop table if exists menu_items cascade;
drop table if exists categories cascade;
drop table if exists staff      cascade;
drop table if exists branches   cascade;
drop table if exists customers  cascade;

-- Drop storage policies if bucket already exists
drop policy if exists "Public can view menu images"      on storage.objects;
drop policy if exists "Owner can upload menu images"     on storage.objects;
drop policy if exists "Owner can update menu images"     on storage.objects;
drop policy if exists "Owner can delete menu images"     on storage.objects;
drop policy if exists "Public can view avatars"          on storage.objects;
drop policy if exists "Anyone can upload their avatar"   on storage.objects;
drop policy if exists "Anyone can update their avatar"   on storage.objects;

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── BRANCHES ────────────────────────────────────────────────
create table if not exists branches (
  id                   uuid primary key default uuid_generate_v4(),
  name                 text    not null,
  slug                 text    not null unique,  -- used in ?branch=slug URL param
  address              text,
  phone                text,
  whatsapp             text,                     -- branch-specific owner WhatsApp
  delivery_locations   jsonb   not null default '[]', -- array of location strings
  is_active            boolean not null default true,
  sort_order           int     not null default 0,
  created_at           timestamptz default now()
);

alter table branches enable row level security;
create policy "Public can read active branches"
  on branches for select using (is_active = true);
create policy "Service role can manage branches"
  on branches for all using (auth.role() = 'service_role');

-- ─── STAFF ───────────────────────────────────────────────────
-- Kitchen staff who can log into the admin dashboard.
-- Role 'staff'  → Orders tab only
-- Role 'admin'  → All tabs (Orders, Reviews, Menu, Staff)
-- The master admin account is stored in env vars (NEXT_PUBLIC_ADMIN_USERNAME / NEXT_PUBLIC_ADMIN_PIN)
-- and does NOT need a row here.

create table if not exists staff (
  id         uuid primary key default uuid_generate_v4(),
  name       text    not null,
  username   text    not null unique,
  pin        text    not null,
  role       text    not null default 'staff' check (role in ('admin','staff')),
  is_active  boolean not null default true,
  branch_id  uuid references branches(id) on delete set null,
  created_at timestamptz default now()
);

alter table staff enable row level security;
create policy "Public can read staff for login"
  on staff for select using (true);
create policy "Admin can insert staff"
  on staff for insert with check (true);
create policy "Admin can update staff"
  on staff for update using (true) with check (true);
create policy "Admin can delete staff"
  on staff for delete using (true);

-- ─── CUSTOMERS ───────────────────────────────────────────────
-- Auto-created silently when a customer places their first order
create table if not exists customers (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  phone      text not null unique,  -- Ghana format: 0244XXXXXX
  username   text unique,           -- auto-generated on first order (e.g. kwame456)
  password   text,                  -- plain-text temp password shown once on confirmation
  avatar_url text,                  -- public URL from customer-avatars storage bucket
  created_at timestamptz default now()
);

-- If running against an existing DB, add columns safely:
alter table customers add column if not exists avatar_url     text;
alter table customers add column if not exists username       text unique;
alter table customers add column if not exists password       text;
alter table customers add column if not exists contact_phone  text;

alter table customers enable row level security;
-- Anyone (anon key) can upsert their own record by phone
create policy "Anyone can upsert customers"
  on customers for insert with check (true);
create policy "Anyone can update customers"
  on customers for update using (true) with check (true);
create policy "Anyone can read customers"
  on customers for select using (true);

-- ─── STORAGE BUCKET FOR MENU IMAGES ─────────────────────────
-- Creates a public bucket called "menu-images"
-- After running this, go to: Storage → menu-images → Upload your food photos
-- Then copy the public URL and paste it into the menu_items.image column

insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

-- Allow anyone to read/view images (public bucket)
create policy "Public can view menu images"
  on storage.objects for select
  using ( bucket_id = 'menu-images' );

-- Only authenticated users (you, the owner) can upload/update/delete
create policy "Owner can upload menu images"
  on storage.objects for insert
  with check ( bucket_id = 'menu-images' and auth.role() = 'authenticated' );

create policy "Owner can update menu images"
  on storage.objects for update
  using ( bucket_id = 'menu-images' and auth.role() = 'authenticated' );

create policy "Owner can delete menu images"
  on storage.objects for delete
  using ( bucket_id = 'menu-images' and auth.role() = 'authenticated' );

-- ─── STORAGE BUCKET FOR CUSTOMER AVATARS ────────────────────
insert into storage.buckets (id, name, public)
values ('customer-avatars', 'customer-avatars', true)
on conflict (id) do nothing;

create policy "Public can view avatars"
  on storage.objects for select
  using ( bucket_id = 'customer-avatars' );

create policy "Anyone can upload their avatar"
  on storage.objects for insert
  with check ( bucket_id = 'customer-avatars' );

create policy "Anyone can update their avatar"
  on storage.objects for update
  using ( bucket_id = 'customer-avatars' );

-- ─── CATEGORIES ─────────────────────────────────────────────
create table if not exists categories (
  id          uuid primary key default uuid_generate_v4(),
  branch_id   uuid references branches(id) on delete cascade,
  name        text not null,
  image       text,           -- public URL from menu-images bucket
  sort_order  int  not null default 0,
  created_at  timestamptz default now()
);

alter table categories add column if not exists image       text;
alter table categories add column if not exists description text;

-- ─── MENU ITEMS ─────────────────────────────────────────────
create table if not exists menu_items (
  id                uuid primary key default uuid_generate_v4(),
  branch_id         uuid references branches(id) on delete cascade,
  category_id       uuid references categories(id) on delete set null,
  name              text    not null,
  description       text,
  price             numeric(10, 2) not null,
  image             text,
  is_available      boolean not null default true,
  is_popular        boolean not null default false,
  sort_order        int     not null default 0,
  wait_time_minutes int     not null default 30, -- estimated prep time in minutes
  created_at        timestamptz default now()
);

alter table menu_items add column if not exists wait_time_minutes int not null default 30;

-- ─── ORDERS ─────────────────────────────────────────────────
create table if not exists orders (
  id                   bigserial primary key,
  customer_name        text    not null,
  delivery_location    text    not null,
  momo_number          text    not null,
  items                jsonb   not null default '[]',
  total_amount         numeric(10, 2) not null,
  status               text    not null default 'pending'
                         check (status in ('pending','awaiting_payment','paid','preparing','ready','delivered','failed','cancelled')),
  paystack_reference   text,
  payment_channel      text,
  paid_at              timestamptz,
  branch_id            uuid references branches(id) on delete set null,
  customer_id          uuid references customers(id) on delete set null,
  contact_phone        text,                          -- account phone if logged in, else momo_number
  notes                text,
  reminded_at          timestamptz,   -- set when 30-min reminder SMS is sent (prevents duplicates)
  wait_time_minutes    int,           -- estimated prep time stored at order time
  delivered_by         text,          -- name of the staff/delivery account that marked delivered
  delivered_by_id      uuid references staff(id) on delete set null,
  delivered_at         timestamptz,   -- when it was marked delivered
  review_token         uuid unique,   -- one-time token for the post-delivery review link
  review_token_used_at timestamptz,   -- set when customer submits review (blocks reuse)
  created_at           timestamptz default now()
);

alter table orders add column if not exists wait_time_minutes int;

-- ─── ROW LEVEL SECURITY ─────────────────────────────────────

-- Categories: public read
alter table categories enable row level security;
create policy "Public read categories"
  on categories for select using (true);

-- Menu items: public read; admin can write (PIN-protected at app level)
alter table menu_items enable row level security;
create policy "Public read menu_items"
  on menu_items for select using (true);
create policy "Admin can insert menu_items"
  on menu_items for insert with check (true);
create policy "Admin can update menu_items"
  on menu_items for update using (true) with check (true);
create policy "Admin can delete menu_items"
  on menu_items for delete using (true);

-- Orders: anyone can insert (place order), only service role can update
alter table orders enable row level security;

create policy "Anyone can place an order"
  on orders for insert with check (true);

create policy "Service role can update orders"
  on orders for update using (auth.role() = 'service_role');

create policy "Service role can read all orders"
  on orders for select using (auth.role() = 'service_role');

-- Allow realtime subscription for own order by ID (anon users)
create policy "Customers can read own order"
  on orders for select
  using (true); -- Restrict further if needed: auth.uid()::text = customer_uid

-- ─── REALTIME PUBLICATION ────────────────────────────────────
-- Enable realtime for order status updates
alter publication supabase_realtime add table orders;

-- ─── REVIEWS ─────────────────────────────────────────────────
create table if not exists reviews (
  id            bigserial primary key,
  order_id      bigint references orders(id) on delete set null,
  customer_name text not null,
  momo_number   text not null,
  rating        int  not null check (rating between 1 and 5),
  comment       text,
  is_approved   boolean not null default true,
  created_at    timestamptz default now(),
  unique (order_id)                      -- one review per order (token enforces this)
);

alter table reviews enable row level security;

create policy "Anyone can submit a review"
  on reviews for insert with check (true);

create policy "Anyone can read approved reviews"
  on reviews for select using (is_approved = true);

create policy "Service role can manage reviews"
  on reviews for all using (auth.role() = 'service_role');

alter publication supabase_realtime add table reviews;

-- ─── PUSH SUBSCRIPTIONS ──────────────────────────────────────

create table if not exists push_subscriptions (
  id         uuid        primary key default gen_random_uuid(),
  endpoint   text        unique not null,
  p256dh     text        not null,
  auth       text        not null,
  role       text        not null default 'customer' check (role in ('admin', 'customer')),
  order_id   bigint      references orders(id) on delete cascade,
  created_at timestamptz default now()
);

-- ─── SEED DATA ───────────────────────────────────────────────

-- ── Branch, categories and menu ──────────────────────────────
-- Address, phone and opening hours are set from the admin panel.
insert into branches (id, name, slug, delivery_locations, sort_order)
values ('b1000000-0000-0000-0000-000000000001', 'New York Shawarma', 'main', '["Pick-Up (No Delivery)"]', 1)
on conflict (id) do nothing;

-- ─── New menu (prices in GH₵, from the client's menu flyer) ──
insert into categories (id, branch_id, name, sort_order) values
  ('a2000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'Shawarma',     1),
  ('a2000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000001', 'Loaded Fries', 2);

-- wait_time_minutes values are estimates; adjust in the admin panel.
insert into menu_items (branch_id, category_id, name, price, wait_time_minutes, is_available, is_popular, sort_order) values
  ('b1000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'Original Shawarma',     50.00, 15, true, true,  1),
  ('b1000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'Cheesy Shawarma',       70.00, 15, true, false, 2),
  ('b1000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', 'Beef Shawarma',         50.00, 15, true, false, 3),
  ('b1000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000002', 'Loaded Fries',          80.00, 20, true, true,  1),
  ('b1000000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000002', 'Loaded Fries (Large)', 100.00, 20, true, false, 2);

