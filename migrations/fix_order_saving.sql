-- Fixes "Could not place order": adds any order columns the app needs and lets
-- the server save orders. Safe to re-run. Gives the public key no new access.

alter table orders
  add column if not exists contact_phone        text,
  add column if not exists customer_id          uuid,
  add column if not exists notes                text,
  add column if not exists items                jsonb not null default '[]',
  add column if not exists branch_id            uuid references branches(id) on delete set null,
  add column if not exists wait_time_minutes    int,
  add column if not exists paystack_reference   text,
  add column if not exists payment_channel      text,
  add column if not exists paid_at              timestamptz,
  add column if not exists reminded_at          timestamptz,
  add column if not exists actioned_by          text,
  add column if not exists actioned_by_id       uuid references staff(id) on delete set null,
  add column if not exists actioned_at          timestamptz,
  add column if not exists delivered_by         text,
  add column if not exists delivered_by_id      uuid references staff(id) on delete set null,
  add column if not exists delivered_at         timestamptz,
  add column if not exists review_token         uuid,
  add column if not exists review_token_used_at timestamptz;

-- Lets a review be linked to its order after delivery
alter table reviews add column if not exists order_id bigint references orders(id) on delete set null;

-- Same gap elsewhere: promo end dates and delivery staff accounts
alter table promos add column if not exists ends_at timestamptz;
alter table staff drop constraint if exists staff_role_check;
alter table staff add constraint staff_role_check check (role in ('admin', 'staff', 'delivery'));

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

notify pgrst, 'reload schema';
