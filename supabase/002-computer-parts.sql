-- Groups the parts categories under one "Computer Parts" parent.
-- Run once in Supabase -> SQL Editor (safe to re-run).

alter table public.categories
  add column if not exists parent_id uuid references public.categories (id) on delete set null;

create index if not exists categories_parent_idx on public.categories (parent_id);

alter table public.categories drop constraint if exists categories_not_own_parent;
alter table public.categories add constraint categories_not_own_parent check (parent_id is null or parent_id <> id);

insert into public.categories (name, slug, description, sort_order)
values ('Computer Parts', 'computer-parts', 'CPUs, graphics cards, RAM, storage and motherboards', 3)
on conflict (slug) do nothing;

update public.categories
set parent_id = (select id from public.categories where slug = 'computer-parts')
where slug in ('processors', 'graphics-cards', 'memory-storage', 'motherboards');
