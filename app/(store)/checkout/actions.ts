"use server";
import { updateTag } from "next/cache";
import { totalDeposit } from "@/lib/deposit";
import { formatPrice } from "@/lib/format";
import { publicClient } from "@/lib/supabase/public";

export type CheckoutState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      fields?: Record<string, string>;
      /** Today's prices and deposits, when the cart was showing old ones. */
      current?: { id: string; price: number; depositPercent: number | null }[];
    }
  | { status: "success"; orderNumber: number; total: number; deposit: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const name = get("name");
  const phone = get("phone");
  const city = get("city");
  const address = get("address");
  const notes = get("notes");

  const fields: Record<string, string> = {};
  if (name.length < 2) fields.name = "Please enter your name";
  if (!/^[+\d][\d\s-]{6,19}$/.test(phone)) fields.phone = "Please enter a valid phone number";
  if (address.length < 5) fields.address = "Please enter your delivery address";
  if (Object.keys(fields).length) return { status: "error", message: "Please check the highlighted fields.", fields };

  // Only ids and quantities are taken from the browser; prices come from the database.
  let items: { product_id: string; quantity: number }[] = [];
  try {
    const parsed = JSON.parse(get("items"));
    items = (Array.isArray(parsed) ? parsed : [])
      .map((i: { id?: unknown; quantity?: unknown }) => ({ product_id: String(i.id), quantity: Math.floor(Number(i.quantity)) }))
      .filter((i) => UUID.test(i.product_id) && i.quantity > 0 && i.quantity < 100);
  } catch {}
  if (items.length === 0) return { status: "error", message: "Your cart is empty." };

  const supabase = publicClient();
  if (!supabase) return { status: "error", message: "The store isn't connected to its database yet." };

  // Nobody should find out about a deposit after ordering. A cart filled before one was
  // set (or changed) shows the old terms, so update it and let the customer look again.
  const { data: products } = await supabase
    .from("products")
    .select("id, price, deposit_percent, track_stock")
    .in("id", items.map((i) => i.product_id));
  const byId = new Map(products?.map((p) => [p.id as string, p]));
  const deposit = totalDeposit(
    items.map((i) => ({ price: byId.get(i.product_id)?.price ?? 0, percent: byId.get(i.product_id)?.deposit_percent, quantity: i.quantity })),
  );
  // A product hidden since it was added isn't in the list: place_order explains that one.
  const allListed = items.every((i) => byId.has(i.product_id));
  if (products && allListed && deposit !== Number(get("deposit") || 0)) {
    return {
      status: "error",
      message:
        deposit > 0
          ? `This order needs a ${formatPrice(deposit)} deposit before delivery. Please check the updated details, then place it again.`
          : "This order no longer needs a deposit. Please check the updated details, then place it again.",
      current: products.map((p) => ({ id: p.id, price: Number(p.price), depositPercent: p.deposit_percent })),
    };
  }

  const { data, error } = await supabase.rpc("place_order", {
    p_customer_name: name,
    p_phone: phone,
    p_city: city,
    p_address: address,
    p_notes: notes,
    p_items: items,
  });

  if (error) {
    // Messages raised inside place_order are meant for customers; hide anything else.
    // P0001 is a message place_order raises on purpose ("Only 2 left in stock..."); real database errors stay hidden.
    const friendly = error.code === "P0001";
    console.error("placeOrder", error.message);
    return { status: "error", message: friendly ? error.message : "We couldn't place your order. Please try again." };
  }

  const row = Array.isArray(data) ? data[0] : data;
  // Refresh the store only when a counted stock level changed. Clearing the
  // catalog regenerates every page and re-reads Supabase, so untracked items
  // (always available) skip it; place_order checks stock either way.
  if (!products || products.some((p) => p.track_stock)) updateTag("catalog"); // stock changed (or the lookup failed: refresh to be safe)
  return {
    status: "success",
    orderNumber: Number(row.new_order_number),
    total: Number(row.new_order_total),
    deposit: Number(row.new_order_deposit ?? 0),
  };
}
