-- ============================================================
-- New York Shawarma — Supabase Schema & Seed Data
-- Run this in the Supabase SQL Editor, then the files in migrations/,
-- finishing with migrations/secure_row_level_security.sql (required).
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

-- ─── STAFF ───────────────────────────────────────────────────
-- Kitchen staff who can log into the admin dashboard.
-- Role 'staff'  → Orders tab only
-- Role 'admin'  → All tabs (Orders, Reviews, Menu, Staff)
-- The master admin account is stored in env vars (ADMIN_USERNAME / ADMIN_PIN)
-- and does NOT need a row here.

create table if not exists staff (
  id         uuid primary key default uuid_generate_v4(),
  name       text    not null,
  username   text    not null unique,
  pin        text    not null,               -- bcrypt hash
  role       text    not null default 'staff' check (role in ('admin','staff')),
  is_active  boolean not null default true,
  branch_id  uuid references branches(id) on delete set null,
  created_at timestamptz default now()
);

alter table staff enable row level security;

-- ─── CUSTOMERS ───────────────────────────────────────────────
-- Auto-created silently when a customer places their first order
create table if not exists customers (
  id         uuid primary key default uuid_generate_v4(),
  name       text not null,
  phone      text not null unique,  -- Ghana format: 0244XXXXXX
  username   text unique,           -- auto-generated on first order (e.g. kwame456)
  password   text,                  -- bcrypt hash; the temp password is shown once
  avatar_url text,                  -- public URL from customer-avatars storage bucket
  created_at timestamptz default now()
);

-- If running against an existing DB, add columns safely:
alter table customers add column if not exists avatar_url     text;
alter table customers add column if not exists username       text unique;
alter table customers add column if not exists password       text;
alter table customers add column if not exists contact_phone  text;

alter table customers enable row level security;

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

-- Every table has RLS on. The policies that let the public key read the menu,
-- and nothing sensitive, are in migrations/secure_row_level_security.sql.
-- Until you run it the public site cannot read anything.
alter table categories enable row level security;
alter table menu_items enable row level security;
alter table orders     enable row level security;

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

alter table push_subscriptions enable row level security;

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

