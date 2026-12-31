-- Keep Paystack's reason when a MoMo payment fails (e.g. "Insufficient
-- balance"), so the admin can see why. Adds two columns; safe to re-run.

alter table orders
  add column if not exists payment_failure_reason text,
  add column if not exists payment_failed_at      timestamptz;

notify pgrst, 'reload schema';
