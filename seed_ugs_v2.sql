-- ============================================================
-- CapitalView Pizza — Supabase Schema & Seed Data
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

-- ─── DATA API GRANTS ─────────────────────────────────────────
-- Required for Supabase Data API (PostgREST / supabase-js) to access
-- tables created after October 30 2025. Safe to run on existing tables too.

grant select, insert, update, delete on public.branches          to anon, authenticated, service_role;
grant select, insert, update, delete on public.staff             to anon, authenticated, service_role;
grant select, insert, update, delete on public.customers         to anon, authenticated, service_role;
grant select, insert, update, delete on public.categories        to anon, authenticated, service_role;
grant select, insert, update, delete on public.menu_items        to anon, authenticated, service_role;
grant select, insert, update, delete on public.orders            to anon, authenticated, service_role;
grant select, insert, update, delete on public.reviews           to anon, authenticated, service_role;
grant select, insert, update, delete on public.push_subscriptions to anon, authenticated, service_role;
grant select, insert, update, delete on public.promos            to anon, authenticated, service_role;

-- ─── SEED DATA ───────────────────────────────────────────────

-- ── Branch ───────────────────────────────────────────────────
-- Single branch for launch. Delivery not yet active — pickup only.
-- To add delivery later: add location strings to delivery_locations and update the checkout page.
-- To add a second branch: insert a new row and duplicate the menu items section below.

insert into branches (id, name, slug, address, delivery_locations, sort_order) values
  (
    'b1000000-0000-0000-0000-000000000001',
    'CapitalView Hotel',
    'main',
    'CapitalView Hotel, Koforidua, Eastern Region',
    '["Pick-Up (No Delivery)"]',
    1
  );

-- ── Categories ───────────────────────────────────────────────
-- Image URLs to be set from the admin panel after upload.
insert into categories (id, branch_id, name, sort_order) values
  ('a1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'Pizza',                1),
  ('a1000000-0000-0000-0000-000000000002', 'b1000000-0000-0000-0000-000000000001', 'Fried Rice',           2),
  ('a1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000001', 'Jollof Rice',          3),
  ('a1000000-0000-0000-0000-000000000004', 'b1000000-0000-0000-0000-000000000001', 'Food Baskets & Promos',4);

-- ── Menu Items ────────────────────────────────────────────────
-- Prices exactly from the Capital View Hotel food menu (S / M / L).
-- Each pizza is listed as 3 separate rows (Small, Medium, Large).
-- Extra Cheese and Extra Topping are listed as Add-Ons at the end.

-- PIZZA
insert into menu_items (branch_id, category_id, name, description, price, wait_time_minutes, is_available, is_popular, sort_order) values
  -- Pepperoni Pizza — tomato base topped with pepperoni, sliced green pepper, tomato and cheese
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Pepperoni Pizza (Small)',  'Tomato base topped with pepperoni, sliced green pepper, tomato and cheese', 130.00, 25, true, false,  1),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Pepperoni Pizza (Medium)', 'Tomato base topped with pepperoni, sliced green pepper, tomato and cheese', 140.00, 30, true, false,  2),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Pepperoni Pizza (Large)',  'Tomato base topped with pepperoni, sliced green pepper, tomato and cheese', 150.00, 35, true, true,   3),

  -- Sausage Pizza
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Sausage Pizza (Small)',    'Tomato base topped with dim sausage, green pepper, tomato and cheese',    130.00, 25, true, false,  4),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Sausage Pizza (Medium)',   'Tomato base topped with dim sausage, green pepper, tomato and cheese',    140.00, 30, true, false,  5),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Sausage Pizza (Large)',    'Tomato base topped with dim sausage, green pepper, tomato and cheese',    150.00, 35, true, false,  6),

  -- Dragon Pizza Seasonal — with fish, prawns/shrimps, pepperoni, tomato and cheese
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Dragon Pizza (Small)',     'Seasonal special: tomato base with fish, prawns, shrimps, pepperoni, tomato and cheese', 170.00, 30, true, true,   7),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Dragon Pizza (Medium)',    'Seasonal special: tomato base with fish, prawns, shrimps, pepperoni, tomato and cheese', 180.00, 35, true, false,  8),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Dragon Pizza (Large)',     'Seasonal special: tomato base with fish, prawns, shrimps, pepperoni, tomato and cheese', 200.00, 40, true, false,  9),

  -- Beef Pizza
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Beef Pizza (Small)',       'Tomato base topped with diced beef, green pepper, tomato and cheese',     135.00, 25, true, false, 10),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Beef Pizza (Medium)',      'Tomato base topped with diced beef, green pepper, tomato and cheese',     145.00, 30, true, false, 11),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Beef Pizza (Large)',       'Tomato base topped with diced beef, green pepper, tomato and cheese',     160.00, 35, true, false, 12),

  -- Hawaii Pizza — ham, pineapple, onion, green pepper, tomato and cheese
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Hawaii Pizza (Small)',     'Tomato base topped with ham and pineapple, onion, green pepper, tomato and cheese', 130.00, 25, true, false, 13),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Hawaii Pizza (Medium)',    'Tomato base topped with ham and pineapple, onion, green pepper, tomato and cheese', 140.00, 30, true, false, 14),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Hawaii Pizza (Large)',     'Tomato base topped with ham and pineapple, onion, green pepper, tomato and cheese', 160.00, 35, true, false, 15),

  -- Chicken Pizza
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Chicken Pizza (Small)',    'Tomato base topped with chicken, onion, green pepper, tomato and cheese', 130.00, 25, true, false, 16),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Chicken Pizza (Medium)',   'Tomato base topped with chicken, onion, green pepper, tomato and cheese', 140.00, 30, true, false, 17),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Chicken Pizza (Large)',    'Tomato base topped with chicken, onion, green pepper, tomato and cheese', 160.00, 35, true, false, 18),

  -- Margherita Pizza — tomato base and cheese only
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Margherita Pizza (Small)',  'Classic tomato base and cheese only',                                   120.00, 20, true, false, 19),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Margherita Pizza (Medium)', 'Classic tomato base and cheese only',                                   130.00, 25, true, false, 20),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Margherita Pizza (Large)',  'Classic tomato base and cheese only',                                   140.00, 30, true, false, 21),

  -- Tuna Pizza
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Tuna Pizza (Small)',       'Tomato base with tuna flakes, onion, green pepper, tomato and cheese',  120.00, 25, true, false, 22),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Tuna Pizza (Medium)',      'Tomato base with tuna flakes, onion, green pepper, tomato and cheese',  130.00, 30, true, false, 23),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Tuna Pizza (Large)',       'Tomato base with tuna flakes, onion, green pepper, tomato and cheese',  140.00, 35, true, false, 24),

  -- Vegetable Pizza
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Vegetable Pizza (Small)',  'Tomato base with sliced green pepper, tomato, onion, carrot, mushroom and cheese', 120.00, 20, true, false, 25),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Vegetable Pizza (Medium)', 'Tomato base with sliced green pepper, tomato, onion, carrot, mushroom and cheese', 140.00, 25, true, false, 26),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Vegetable Pizza (Large)',  'Tomato base with sliced green pepper, tomato, onion, carrot, mushroom and cheese', 150.00, 30, true, false, 27),

  -- Capital View Pizza (signature) — chicken, beef, mushrooms, sweet corn and cheese
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Capital View Pizza (Small)',  'Signature pizza: tomato base with flaked chicken, diced beef, mushrooms, sweet corn and cheese', 150.00, 30, true, true,  28),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Capital View Pizza (Medium)', 'Signature pizza: tomato base with flaked chicken, diced beef, mushrooms, sweet corn and cheese', 160.00, 35, true, true,  29),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Capital View Pizza (Large)',  'Signature pizza: tomato base with flaked chicken, diced beef, mushrooms, sweet corn and cheese', 175.00, 40, true, true,  30),

  -- Extra Cheese / Extra Topping
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Extra Cheese',   'Add extra cheese to any pizza', 70.00, 0, true, false, 31),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Extra Topping',  'Add an extra topping of your choice', 70.00, 0, true, false, 32);

-- FRIED RICE
-- Prices to be confirmed and updated from the admin panel.
insert into menu_items (branch_id, category_id, name, price, wait_time_minutes, is_available, sort_order) values
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Fried Chicken (Small)',   40.00, 20, true,  1),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Fried Chicken (Medium)',  50.00, 20, true,  2),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Fried Chicken (Large)',   60.00, 20, true,  3),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Fried Fish (Small)',      40.00, 20, true,  4),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Fried Fish (Medium)',     50.00, 20, true,  5),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Fried Fish (Large)',      60.00, 20, true,  6),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Tilapia (Small)',         69.00, 20, true,  7),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Tilapia (Medium)',        84.00, 20, true,  8),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Fried Rice with Tilapia (Large)',         99.00, 20, true,  9);

-- JOLLOF RICE
insert into menu_items (branch_id, category_id, name, price, wait_time_minutes, is_available, sort_order) values
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Fried Chicken (Small)',   40.00, 20, true,  1),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Fried Chicken (Medium)',  50.00, 20, true,  2),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Fried Chicken (Large)',   60.00, 20, true,  3),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Fried Fish (Small)',      40.00, 20, true,  4),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Fried Fish (Medium)',     50.00, 20, true,  5),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Fried Fish (Large)',      60.00, 20, true,  6),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Tilapia (Small)',         69.00, 20, true,  7),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Tilapia (Medium)',        84.00, 20, true,  8),
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Jollof Rice with Tilapia (Large)',         99.00, 20, true,  9);

-- FOOD BASKETS & PROMOS
-- Each bundle is one menu item; contents listed in the description.
insert into menu_items (branch_id, category_id, name, description, price, wait_time_minutes, is_available, is_popular, sort_order) values

  -- Family Pack
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004',
   'Family Pack',
   'Goat/Beef/Chicken Jollof · CV Fried Rice · Mixed Salad · Samosa & Spring Roll · Chicken Pieces · Medium Pizza · Assorted Fruit · Don Simon · Ceres · 3 Can Minerals · Non-alcoholic Wine · 2 Big Chocolate · 2 Bottle Water · 1 Flower',
   1200.00, 45, true, true, 1),

  -- Medium Pack
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004',
   'Medium Pack',
   'Goat/Beef/Chicken Jollof · CV Fried Rice · Mixed Salad · Samosa & Spring Roll · Chicken Pieces · Small Pizza · Assorted Fruit · Don Simon Fruit Juice · Non-alcoholic Wine · Big Chocolate · 2 Bottle Water · 1 Flower',
   1000.00, 40, true, false, 2),

  -- Small Pack
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004',
   'Small Pack',
   'Goat/Beef/Chicken Jollof · CV Fried Rice · Mixed Salad · Chicken Pieces · Small Pizza · Assorted Fruit · Don Simon Fruit Drink · Non-alcoholic Wine · Big Chocolate · 1 Flower',
   900.00, 35, true, false, 3),

  -- Pizza Promo — Large
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004',
   'Pizza Promo (Large)',
   'CV Large Pizza · 1.5 Liter Coke · 1 Big Chocolate · 1 Flower — FREE DELIVERY',
   280.00, 35, true, true, 4),

  -- Pizza Promo — Medium
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004',
   'Pizza Promo (Medium)',
   'CV Medium Pizza · 1.5 Liter Coke · 1 Big Chocolate · 1 Flower — FREE DELIVERY',
   260.00, 30, true, false, 5),

  -- Couples Retreat
  ('b1000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004',
   'Couples Retreat (Tower)',
   'Room + Decor · Dinner for 2 · Wine · Balloons · Banquet (banquet comes at additional fee). Contact us to book: 0244389984 / 0201006111 / 0559686831',
   2000.00, 0, true, true, 6);

-- ── Menu Items (second branch) ───────────────────────────────
-- When you open a second location, duplicate the section above and replace
-- branch_id with the new branch UUID and category UUIDs with the new ones.
-- For now, only CapitalView Hotel is seeded.

-- (No second branch yet)

