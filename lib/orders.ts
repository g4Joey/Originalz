import { randomInt } from "node:crypto";

const REF_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L

/** 6-character order reference customers can read out or type. */
export const newRef = () => Array.from({ length: 6 }, () => REF_CHARS[randomInt(REF_CHARS.length)]).join("");

/** Reference to show for an order (older rows without one use the id prefix). */
export const orderRef = (o: { ref?: string | null; id: string }) => o.ref || o.id.slice(0, 6).toUpperCase();

export type OrderItem = { product_id: string; variant_id: string; name: string; color: string; size: string; qty: number; price: number };

/** One line per item, for WhatsApp messages and the admin. */
export function orderItemsText(o: { items?: unknown; size?: string; color?: string; qty?: number; products?: { name?: string } | null }): string {
  const items = Array.isArray(o.items) ? (o.items as OrderItem[]) : [];
  if (items.length) return items.map((l) => `${l.qty}× ${l.name} (${l.color}${l.size ? `, ${l.size}` : ""})`).join("; ");
  return `${o.qty ?? 1}× ${o.products?.name ?? "item"}${o.color ? ` (${o.color}${o.size ? `, ${o.size}` : ""})` : o.size ? ` (${o.size})` : ""}`;
}
