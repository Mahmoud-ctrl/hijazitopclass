-- Lets products have conditions other than new, used and refurbished (e.g. "Open box").
-- They are typed in Admin, in the product form.
-- Run once in Supabase -> SQL Editor (safe to re-run).

alter table public.products drop constraint if exists products_condition_check;
alter table public.products drop constraint if exists products_condition_format;
alter table public.products add constraint products_condition_format
  check (condition = btrim(condition) and char_length(condition) between 1 and 30 and position(',' in condition) = 0);
