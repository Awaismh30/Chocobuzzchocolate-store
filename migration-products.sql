-- Adds any missing chocolates and packs. Existing products and prices are not changed. Safe to run again.
insert into products(name,price) values
  ('Mix Dry Fruits Bite (Dark)',15),('Mix Dry Fruits Bite (White)',15),('Nutella Bite',20),('Plain Chocolate',10),
  ('Gift Pack',90),('Jar Pack',100),('Sweet Pack',70)
on conflict (name) do nothing;
