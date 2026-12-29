-- This migration used to run "alter table branches disable row level security",
-- which let anyone with the public key edit or delete branches. It no longer
-- does anything harmful. The admin panel now reads and writes branches through
-- the server API; see secure_row_level_security.sql.
drop policy if exists "Service role can read all branches" on branches;

alter table branches enable row level security;
