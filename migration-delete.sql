-- Lets the admin delete a customer account. Their past orders are kept for your records, without the account.
-- Run once in the Supabase SQL Editor. Safe to run again.
alter table orders alter column user_id drop not null;
alter table orders drop constraint if exists orders_user_id_fkey;
alter table orders add constraint orders_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null;
