import type { Product } from "./types";

/**
 * Deposits: the owner can ask for part of a product's price before it's sent
 * out (Admin -> product -> "Requires a deposit"). The rest is paid in cash on
 * delivery. Nothing is paid on the website: the customer arranges it by phone
 * or WhatsApp, and the owner confirms the order once it's in.
 */

/** Percentages offered in the product form. */
export const DEPOSIT_OPTIONS = [10, 20, 30, 50];
export const DEFAULT_DEPOSIT_PERCENT = 20;
/** From this price on, the product form suggests a deposit. */
export const SUGGEST_DEPOSIT_FROM = 600;

type Line = { price: number | string; percent: number | null | undefined; quantity?: number };

/** Deposit for one product line, to the cent. place_order works out the same amount. */
export function lineDeposit({ price, percent, quantity = 1 }: Line) {
  return percent ? Math.round(Number(price) * quantity * percent) / 100 : 0;
}

export const totalDeposit = (lines: Line[]) => Math.round(lines.reduce((sum, l) => sum + lineDeposit(l), 0) * 100) / 100;

export const needsDeposit = (p: Pick<Product, "deposit_percent">) => Boolean(p.deposit_percent);
