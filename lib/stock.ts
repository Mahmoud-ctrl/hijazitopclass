import type { Product } from "./types";

/** Most of one product a customer can put in one order (place_order allows up to 99). */
export const MAX_PER_ORDER = 99;

type Stocked = Pick<Product, "stock" | "track_stock">;

/** False when the owner chose not to count this product's stock: it's always available. */
export const tracksStock = (p: Stocked) => p.track_stock !== false;

export const isInStock = (p: Stocked) => !tracksStock(p) || p.stock > 0;

/** How many a customer may add to the cart. */
export const maxQuantity = (p: Stocked) => (tracksStock(p) ? Math.min(MAX_PER_ORDER, p.stock) : MAX_PER_ORDER);
