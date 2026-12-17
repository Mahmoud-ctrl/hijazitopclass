-- Lets a product ask for a deposit before delivery ("Requires a deposit" in Admin).
-- deposit_percent is the part of the price paid first; empty means no deposit.
-- Each order keeps the deposit it was placed with.
--
-- Run in Supabase -> SQL Editor BEFORE deploying the version that uses it: the
-- store reads the new column. The version already online keeps working meanwhile.
-- Safe to re-run: the 20% starting value below is only set the first time.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'deposit_percent'
  ) then
    alter table public.products add column deposit_percent smallint;
    -- Starting point: 20% on everything from $600. Change or turn it off per product in Admin.
    update public.products set deposit_percent = 20 where price >= 600;
  end if;
end;
$$;

alter table public.products drop constraint if exists products_deposit_percent_range;
alter table public.products add constraint products_deposit_percent_range check (deposit_percent between 1 and 100);

alter table public.orders add column if not exists deposit numeric(12, 2) not null default 0;

-- Dropped first: a function can't be given another result column in place.
drop function if exists public.place_order(text, text, text, text, text, jsonb);
create function public.place_order(
  p_customer_name text,
  p_phone text,
  p_city text,
  p_address text,
  p_notes text,
  p_items jsonb
)
returns table (new_order_id uuid, new_order_number bigint, new_order_total numeric, new_order_deposit numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_number bigint;
  v_subtotal numeric(12, 2) := 0;
  v_deposit numeric(12, 2) := 0;
  v_item jsonb;
  v_qty int;
  v_product public.products%rowtype;
begin
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_phone), '') = ''
     or coalesce(trim(p_address), '') = '' then
    raise exception 'Name, phone and address are required';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many items in one order';
  end if;

  insert into public.orders (customer_name, phone, city, address, notes)
  values (left(trim(p_customer_name), 120), left(trim(p_phone), 40), left(trim(p_city), 80),
          left(trim(p_address), 500), left(trim(p_notes), 1000))
  returning id, number into v_order_id, v_number;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then
      raise exception 'Invalid quantity';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid and active
    for update;

    if not found then
      raise exception 'A product in your cart is no longer available';
    end if;

    if v_product.track_stock then
      if v_product.stock < v_qty then
        raise exception 'Only % left in stock for "%"', v_product.stock, v_product.name;
      end if;
      update public.products set stock = stock - v_qty where id = v_product.id;
    end if;

    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price, v_qty);

    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_deposit := v_deposit + round(v_product.price * v_qty * coalesce(v_product.deposit_percent, 0) / 100, 2);
  end loop;

  update public.orders set subtotal = v_subtotal, total = v_subtotal, deposit = v_deposit where id = v_order_id;

  return query select v_order_id, v_number, v_subtotal, v_deposit;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, jsonb) from public;
grant execute on function public.place_order(text, text, text, text, text, jsonb) to anon, authenticated;

-- Tell the API about the new columns right away.
notify pgrst, 'reload schema';

-- Shows what now needs a deposit.
select coalesce(parent.name, c.name, 'No category') as category, count(*) as products, min(p.price) as cheapest
from public.products p
left join public.categories c on c.id = p.category_id
left join public.categories parent on parent.id = c.parent_id
where p.deposit_percent is not null
group by 1 order by 2 desc;
