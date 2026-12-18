"use client";
/**
 * Shopping bag kept in the browser (localStorage, per store). Prices here are for
 * display only: the server re-prices every line from the database when an order is placed.
 */
import { useSyncExternalStore } from "react";

export type CartLine = {
  productId: string;
  variantId: string;
  size: string;
  qty: number;
  name: string;
  color: string;
  image: string | null;
  price: number;
  href: string;
};

export const MAX_QTY = 5;
export const MAX_LINES = 20;
const EVENT = "oz-cart";
const key = (slug: string) => `oz_cart_${slug}`;
export const lineKey = (l: Pick<CartLine, "productId" | "variantId" | "size">) => `${l.productId}|${l.variantId}|${l.size}`;

const cache = new Map<string, { raw: string | null; lines: CartLine[] }>();
const EMPTY: CartLine[] = [];

function read(slug: string): CartLine[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key(slug));
  } catch {
    /* storage blocked: the bag just starts empty */
  }
  const hit = cache.get(slug);
  if (hit && hit.raw === raw) return hit.lines;
  let lines: CartLine[] = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      lines = parsed
        .filter((l) => l && typeof l.productId === "string" && typeof l.variantId === "string" && typeof l.size === "string")
        .map((l) => ({ ...l, qty: Math.min(MAX_QTY, Math.max(1, Math.floor(Number(l.qty) || 1))), price: Number(l.price) || 0 }))
        .slice(0, MAX_LINES);
    }
  } catch {
    lines = EMPTY;
  }
  cache.set(slug, { raw, lines });
  return lines;
}

function write(slug: string, lines: CartLine[]) {
  try {
    window.localStorage.setItem(key(slug), JSON.stringify(lines));
  } catch {
    /* ignore: private mode etc. */
  }
  cache.delete(slug);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useCart(slug: string): CartLine[] {
  return useSyncExternalStore(subscribe, () => read(slug), () => EMPTY);
}

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty, 0);
export const cartTotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.qty * l.price, 0);

export function addToCart(slug: string, line: CartLine) {
  const lines = [...read(slug)];
  const k = lineKey(line);
  const i = lines.findIndex((l) => lineKey(l) === k);
  if (i >= 0) lines[i] = { ...lines[i], ...line, qty: Math.min(MAX_QTY, lines[i].qty + line.qty) };
  else lines.unshift({ ...line, qty: Math.min(MAX_QTY, line.qty) });
  write(slug, lines.slice(0, MAX_LINES));
}

export function setQty(slug: string, k: string, qty: number) {
  const lines = read(slug)
    .map((l) => (lineKey(l) === k ? { ...l, qty: Math.min(MAX_QTY, Math.max(0, qty)) } : l))
    .filter((l) => l.qty > 0);
  write(slug, lines);
}

export const removeLine = (slug: string, k: string) => setQty(slug, k, 0);
export const clearCart = (slug: string) => write(slug, []);
