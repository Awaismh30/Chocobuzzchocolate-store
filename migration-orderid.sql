-- Run once in the Supabase SQL Editor. Safe to run again.
-- Gives every order an ID like CB261225-7K3F9Q
alter table orders add column if not exists order_no text;
create unique index if not exists orders_order_no_key on orders(order_no);

create or replace function new_order_no(d timestamptz) returns text language plpgsql security definer set search_path=public as $$
declare abc constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; v text; begin
  loop
    v := 'CB' || to_char(d at time zone 'Asia/Kolkata','YYMMDD') || '-';
    for i in 1..6 loop v := v || substr(abc, 1+floor(random()*32)::int, 1); end loop;
    exit when not exists(select 1 from orders where order_no=v);
  end loop;
  return v;
end $$;

create or replace function set_order_no() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.order_no is null then new.order_no := new_order_no(coalesce(new.created_at,now())); end if;
  return new;
end $$;
drop trigger if exists on_order_no on orders;
create trigger on_order_no before insert on orders for each row execute function set_order_no();

-- existing orders
do $$ declare r record; begin
  for r in select id, created_at from orders where order_no is null loop
    update orders set order_no = new_order_no(coalesce(r.created_at,now())) where id=r.id;
  end loop;
end $$;
