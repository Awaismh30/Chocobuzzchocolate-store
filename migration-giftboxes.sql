-- Adds the two gift boxes so they can be bought online. Safe to run again.
insert into products(name,price) values
  ('Birthday Gift Box', 299),
  ('Anniversary Gift Box', 399)
on conflict (name) do update set price=excluded.price, active=true;
