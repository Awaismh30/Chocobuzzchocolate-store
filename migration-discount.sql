-- Records the delivery charge and discount on each new order, so they can be shown separately.
-- Run once in the Supabase SQL Editor. Safe to run again.
alter table orders add column if not exists delivery_fee int;
alter table orders add column if not exists discount_percent int;
