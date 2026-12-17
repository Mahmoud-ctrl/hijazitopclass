"use client";
import { useSyncExternalStore } from "react";
import { totalDeposit } from "./deposit";

export type CartItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string | null;
  stock: number;
  /** Missing in carts saved before deposits existed; checkout fills it in. */
  depositPercent?: number | null;
  quantity: number;
};

const KEY = "topclass-cart-v1";
const EMPTY: CartItem[] = [];
let items: CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    items = Array.isArray(parsed) ? parsed : [];
  } catch {
    items = [];
  }
}

function commit(next: CartItem[]) {
  items = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  load();
  return items;
}

const getServerSnapshot = () => EMPTY;

export const cart = {
  add(item: Omit<CartItem, "quantity">, quantity = 1) {
    load();
    const existing = items.find((i) => i.id === item.id);
    const max = Math.max(1, item.stock);
    if (existing) {
      commit(items.map((i) => (i.id === item.id ? { ...i, ...item, quantity: Math.min(max, i.quantity + quantity) } : i)));
    } else {
      commit([...items, { ...item, quantity: Math.min(max, quantity) }]);
    }
  },
  setQuantity(id: string, quantity: number) {
    load();
    if (quantity < 1) return cart.remove(id);
    commit(items.map((i) => (i.id === id ? { ...i, quantity: Math.min(Math.max(1, i.stock), quantity) } : i)));
  },
  remove(id: string) {
    load();
    commit(items.filter((i) => i.id !== id));
  },
  /** Current price and deposit from the store, for carts filled before they changed. */
  refresh(current: Pick<CartItem, "id" | "price" | "depositPercent">[]) {
    load();
    const byId = new Map(current.map((c) => [c.id, c]));
    commit(items.map((i) => ({ ...i, ...byId.get(i.id) })));
  },
  clear() {
    commit([]);
  },
};

/** Cart contents; empty on the server and during hydration. */
export function useCart() {
  const list = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const count = list.reduce((n, i) => n + i.quantity, 0);
  const subtotal = list.reduce((n, i) => n + i.price * i.quantity, 0);
  const deposit = totalDeposit(list.map((i) => ({ price: i.price, percent: i.depositPercent, quantity: i.quantity })));
  return { items: list, count, subtotal, deposit };
}
