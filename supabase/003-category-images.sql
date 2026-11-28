-- Lets the admin upload a photo for each category (Laptops, Desktop PCs, ...).
-- Run once in Supabase -> SQL Editor (safe to re-run).
-- Photos are stored in the existing "product-images" bucket under categories/.

alter table public.categories
  add column if not exists image_url text;
