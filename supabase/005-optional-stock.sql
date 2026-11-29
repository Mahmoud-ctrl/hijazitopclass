-- Lets a product skip stock counting ("Track quantity in stock" off in Admin).
-- Such a product is always available, and orders don't take from or give back its stock.
-- Run once in Supabase -> SQL Editor (safe to re-run).

alter table public.products
  add column if not exists track_stock boolean not null default true;

create or replace function public.place_order(
  p_customer_name text,
  p_phone text,
  p_city text,
  p_address text,
  p_notes text,
  p_items jsonb
)
returns table (new_order_id uuid, new_order_number bigint, new_order_total numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_number bigint;
  v_subtotal numeric(12, 2) := 0;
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
  end loop;

  update public.orders set subtotal = v_subtotal, total = v_subtotal where id = v_order_id;

  return query select v_order_id, v_number, v_subtotal;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, jsonb) from public;
grant execute on function public.place_order(text, text, text, text, text, jsonb) to anon, authenticated;

create or replace function public.set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old text;
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  if p_status not in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Invalid status';
  end if;

  select status into v_old from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if v_old = p_status then
    return;
  end if;

  if p_status = 'cancelled' then
    update public.products p set stock = p.stock + oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id and oi.product_id = p.id and p.track_stock;
  elsif v_old = 'cancelled' then
    update public.products p set stock = greatest(0, p.stock - oi.quantity)
    from public.order_items oi
    where oi.order_id = p_order_id and oi.product_id = p.id and p.track_stock;
  end if;

  update public.orders set status = p_status where id = p_order_id;
end;
$$;

revoke all on function public.set_order_status(uuid, text) from public;
grant execute on function public.set_order_status(uuid, text) to authenticated;
