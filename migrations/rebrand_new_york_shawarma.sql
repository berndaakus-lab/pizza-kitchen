-- ============================================================
-- Rebrand: CapitalView Pizza -> New York Shawarma
-- Run once in the Supabase SQL Editor. Safe to re-run BEFORE you start
-- editing the menu in the admin panel (re-running resets the menu).
--
-- WARNING: run this only on the NEW client's database. If CapitalView is
-- still trading on this Supabase project, this removes their live menu.
--
-- Replaces: branches, categories, menu items, promos.
-- Keeps:    orders, reviews, customers, staff. To remove those too, run
--           wipe_previous_client_data.sql afterwards.
-- ============================================================

begin;

alter table branches add column if not exists business_hours jsonb;
alter table branches add column if not exists sms_recipients jsonb default '[]';

-- ─── Old catalogue ───────────────────────────────────────────
delete from menu_items;
delete from categories;

do $$ begin
  if to_regclass('public.promos') is not null then
    delete from promos;
  end if;
end $$;

-- ─── Branch ──────────────────────────────────────────────────
delete from branches where id <> 'b1000000-0000-0000-0000-000000000001';

insert into branches (id, name, slug, delivery_locations, sort_order)
values ('b1000000-0000-0000-0000-000000000001', 'New York Shawarma', 'main', '["Pick-Up (No Delivery)"]', 1)
on conflict (id) do nothing;

-- Address, phone, WhatsApp and opening hours: fill in from the admin panel.
update branches set
  name               = 'New York Shawarma',
  slug               = 'main',
  address            = null,
  phone              = null,
  whatsapp           = null,
  business_hours     = null,
  sms_recipients     = '[]',
  delivery_locations = '["Pick-Up (No Delivery)"]',
  is_active          = true,
  sort_order         = 1
where id = 'b1000000-0000-0000-0000-000000000001';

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

commit;

-- Check the result
select c.name as category, m.name as item, m.price
from menu_items m join categories c on c.id = m.category_id
order by c.sort_order, m.sort_order;
