-- ============================================================
-- Security: lock down what the public (anon) key can do.
--
-- DEPLOY THE APP CODE FIRST, then run this in the Supabase SQL Editor.
-- The old app reads and writes these tables with the public key, so running
-- this against it breaks staff login, ordering and the admin panel.
--
-- Run it after every other migration. Safe to re-run.
--
-- Afterwards, the public key can only READ: categories, menu items, active
-- branches (without sms_recipients), active promos and approved reviews
-- (without phone numbers). Everything else goes through the server API,
-- which uses the service role key and bypasses these rules.
-- ============================================================

begin;

create extension if not exists pgcrypto;

-- Columns the grants below name (also added by older migrations)
alter table branches add column if not exists business_hours jsonb;
alter table branches add column if not exists sms_recipients jsonb default '[]';

-- ─── Hash any PINs and passwords still stored as plain text ──
update staff set pin = crypt(pin, gen_salt('bf', 10))
 where pin !~ '^\$2[aby]\$';

update customers set password = crypt(password, gen_salt('bf', 10))
 where password is not null and password !~ '^\$2[aby]\$';

-- ─── Drop every existing policy, enable RLS, revoke access ───
do $$
declare
  t text;
  p record;
begin
  foreach t in array array[
    'branches', 'staff', 'customers', 'categories', 'menu_items',
    'orders', 'reviews', 'promos', 'push_subscriptions'
  ] loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    -- Newer Supabase projects do not grant this automatically
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

grant usage on schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to service_role;

-- ─── What the public key may still read ──────────────────────
grant select on categories, menu_items to anon, authenticated;
create policy "Public read categories" on categories for select using (true);
create policy "Public read menu_items" on menu_items for select using (true);

grant select (id, name, slug, address, phone, whatsapp, delivery_locations,
              business_hours, is_active, sort_order, created_at)
  on branches to anon, authenticated;
create policy "Public read active branches" on branches
  for select using (is_active = true);

grant select (id, customer_name, rating, comment, is_approved, created_at)
  on reviews to anon, authenticated;
create policy "Public read approved reviews" on reviews
  for select using (is_approved = true);

do $$ begin
  if to_regclass('public.promos') is not null then
    grant select on promos to anon, authenticated;
    create policy "Public read active promos" on promos for select using (active = true);
  end if;
end $$;

-- staff, customers, orders, push_subscriptions: no grants and no policies.

-- ─── Menu photos: uploads go through the server only ─────────
drop policy if exists "Owner can upload menu images" on storage.objects;
drop policy if exists "Owner can update menu images" on storage.objects;
drop policy if exists "Owner can delete menu images" on storage.objects;

commit;

-- Check the result: only the five "Public read ..." policies should be listed
select tablename, policyname, cmd from pg_policies
where schemaname = 'public' order by tablename;
