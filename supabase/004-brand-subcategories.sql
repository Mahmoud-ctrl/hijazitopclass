-- Lets a main category treat its subcategories as brands (e.g. Laptops -> HP, Asus, Lenovo).
-- When a product is put in one of those subcategories, its brand is set from it.
-- Run once in Supabase -> SQL Editor (safe to re-run).

alter table public.categories
  add column if not exists children_are_brands boolean not null default false;
