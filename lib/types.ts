export type Spec = { label: string; value: string };

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  /** Set when this is a subcategory (e.g. Graphics Cards under Computer Parts). */
  parent_id?: string | null;
  /** Photo uploaded in Admin. Needs supabase/003-category-images.sql. */
  image_url?: string | null;
  /** Subcategories are brands (Laptops -> HP). Needs supabase/004-brand-subcategories.sql. */
  children_are_brands?: boolean;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string | null;
  category_id: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  /** false = stock isn't counted for this product; it's always available. Missing before migration 005. */
  track_stock?: boolean;
  /** Part of the price paid before delivery; null = no deposit. Needs supabase/007-deposits.sql. */
  deposit_percent?: number | null;
  /** "new", "used", "refurbished" or a custom name such as "Open box"; show it with conditionLabel(). */
  condition: string;
  specs: Spec[];
  images: string[];
  featured: boolean;
  active: boolean;
  created_at: string;
  updated_at?: string;
  category?: Pick<Category, "name" | "slug"> | null;
};

export const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
};

export type Order = {
  id: string;
  number: number;
  customer_name: string;
  phone: string;
  city: string | null;
  address: string;
  notes: string | null;
  status: OrderStatus;
  subtotal: number;
  total: number;
  /** Due before delivery; 0 when nothing in the order needs one. */
  deposit: number;
  created_at: string;
  order_items?: OrderItem[];
};
