-- ============================================================
-- PERMANENTLY deletes all orders, reviews, customer accounts, staff
-- logins and push subscriptions. THIS CANNOT BE UNDONE.
--
-- Use only on the New York Shawarma database, to clear out data that
-- belongs to the previous client. Export or back up first if anyone
-- might need it. Run after rebrand_new_york_shawarma.sql.
--
-- Uploaded photos are not touched: empty the menu-images and
-- customer-avatars buckets under Storage in the Supabase dashboard.
-- ============================================================

begin;

do $$ begin
  if to_regclass('public.push_subscriptions') is not null then
    delete from push_subscriptions;
  end if;
end $$;

delete from reviews;
delete from orders;
delete from customers;
delete from staff;

-- Start order numbers from 1 again
alter sequence orders_id_seq  restart with 1;
alter sequence reviews_id_seq restart with 1;

commit;
