-- Run once in the Supabase SQL Editor (after supabase.sql). Safe to run again.
alter table profiles add column if not exists full_name text;
alter table profiles add column if not exists phone text;
alter table profiles add column if not exists address text;
-- No new write policy: customer edits go through /api/admin-customer, which checks for an admin.
