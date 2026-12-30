-- Saved delivery addresses ("My address"). Run once in the Supabase SQL Editor. Safe to run again.
create table if not exists addresses(
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check(length(trim(name)) between 1 and 80),
  phone text not null check(phone='' or phone ~ '^[6-9][0-9]{9}$'),
  address text not null check(length(address) between 10 and 300),
  pincode text not null default '' check(pincode='' or pincode ~ '^[1-9][0-9]{5}$'),
  created_at timestamptz not null default now());
alter table addresses enable row level security;
drop policy if exists own on addresses;
create policy own on addresses for all using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists admin_read on addresses;
create policy admin_read on addresses for select using(is_admin());
grant select,insert,update,delete on addresses to authenticated;

-- bring over the one address buyers already saved in their profile
insert into addresses(user_id,name,phone,address,pincode)
select p.id, left(coalesce(nullif(trim(p.full_name),''),split_part(p.email,'@',1)),80),
  case when p.phone ~ '^[6-9][0-9]{9}$' then p.phone else '' end,
  left(p.address,300), coalesce(substring(p.address from '[1-9][0-9]{5}'),'')
from profiles p
where length(p.address)>=10 and not exists(select 1 from addresses a where a.user_id=p.id);
