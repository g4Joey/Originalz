import { randomInt } from "node:crypto";
import { db, money, type Product, type Tenant } from "./db";
import { findVariant, sized, variantImages, variantsOf } from "./variants";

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

// ---------------------------------------------------------------- order pages, previews and messages

export type OrderLine = OrderItem & { image: string | null };

/** Order items from a row (falls back to the old single-item columns). */
export function orderItems(o: { items?: unknown; product_id?: string | null; size?: string; color?: string; qty?: number; products?: { name?: string; price?: number } | null }): OrderItem[] {
  const items = Array.isArray(o.items) ? (o.items as OrderItem[]) : [];
  if (items.length) return items;
  return [{ product_id: o.product_id ?? "", variant_id: "", name: o.products?.name ?? "Item", color: o.color ?? "", size: o.size ?? "", qty: o.qty ?? 1, price: Number(o.products?.price ?? 0) }];
}

/** Adds a small photo of the ordered colour to each line, using products already loaded. */
export function withImages(t: Tenant, items: OrderItem[], byId: Map<string, Product>, width = 240): OrderLine[] {
  return items.map((l) => {
    const p = byId.get(l.product_id);
    if (!p) return { ...l, image: null };
    const v = findVariant(p, l.variant_id) ?? variantsOf(p)[0];
    const url = v ? variantImages(t, p, v)[0]?.url : undefined;
    return { ...l, image: url ? sized(url, width) : null };
  });
}

/** Loads the products an order refers to (hidden ones too, so old orders keep their photos). */
export async function loadOrderLines(t: Tenant, items: OrderItem[], width = 240): Promise<OrderLine[]> {
  const ids = [...new Set(items.map((l) => l.product_id).filter((id) => /^[0-9a-f-]{36}$/i.test(id)))];
  const { data } = ids.length ? await db().from("products").select("*").eq("tenant_id", t.id).in("id", ids) : { data: [] };
  return withImages(t, items, new Map(((data ?? []) as Product[]).map((p) => [p.id, p])), width);
}

export type PublicOrder = { ref: string; status: "pending" | "confirmed" | "cancelled"; created_at: string; fulfilment: string; total: number; lines: OrderLine[] };

/** An order as the public order page shows it: items and status only, never the customer's details. */
export async function getPublicOrder(t: Tenant, ref: string, width = 240): Promise<PublicOrder | null> {
  const r = ref.toUpperCase();
  if (!/^[A-Z2-9]{6}$/.test(r)) return null;
  const { data: o } = await db().from("orders")
    .select("ref, status, created_at, fulfilment, total, items, product_id, size, color, qty, products(name, price)")
    .eq("tenant_id", t.id).eq("ref", r).maybeSingle();
  if (!o) return null;
  const items = orderItems(o as never);
  const lines = await loadOrderLines(t, items, width);
  const total = o.total != null ? Number(o.total) : items.reduce((n, l) => n + l.price * l.qty, 0);
  return { ref: r, status: o.status, created_at: o.created_at, fulfilment: o.fulfilment === "delivery" ? "Delivery" : "Pickup", total, lines };
}

/** Public link to an order. The first link in a WhatsApp message becomes its preview card. */
export const orderLink = (origin: string, t: Pick<Tenant, "slug">, ref: string) => `${origin.replace(/\/$/, "")}/${t.slug}/order/${ref}`;

/**
 * The order as a WhatsApp message (*bold* is WhatsApp formatting). The link goes first so
 * WhatsApp shows the branded order card above the text.
 */
export function orderMessage(opts: {
  store: string; ref: string; link: string; lines: OrderItem[]; total: number;
  name: string; phone?: string; fulfilment: "delivery" | "pickup"; area?: string; address?: string; note?: string; forOwner?: boolean;
}): string {
  const items = opts.lines.map((l) => `▪️ ${l.qty}× *${l.name}*\n     ${[l.color, l.size && `size ${l.size}`].filter(Boolean).join(" · ")} — ${money(l.price * l.qty)}`).join("\n");
  const where = opts.fulfilment === "delivery" ? `🚚 Delivery · ${[opts.area, opts.address].filter(Boolean).join(", ")}` : "🏬 Pickup";
  return [
    `🛍️ *${opts.store.toUpperCase()} · ORDER ${opts.ref}*`,
    opts.link,
    "",
    items,
    "",
    `*Total: ${money(opts.total)}*`,
    `👤 ${opts.name}${opts.phone ? ` · +${opts.phone}` : ""}`,
    where,
    opts.note ? `📝 ${opts.note}` : "",
    "",
    opts.forOwner ? `Reply "confirm ${opts.ref}" or "cancel ${opts.ref}".` : "Please confirm my order. Thank you!",
  ].filter((x, i, a) => x !== "" || (a[i - 1] !== "" && i > 0)).join("\n").trim();
}

/** The message that tells a customer their order was confirmed or cancelled. */
export function customerUpdateMessage(opts: {
  store: string; ref: string; status: "confirmed" | "cancelled"; name: string; lines: OrderItem[]; total: number;
  fulfilment: string; link?: string;
}): string {
  const first = (opts.name || "").trim().split(/\s+/)[0];
  const hi = first && !/customer$/i.test(opts.name) ? `Hi ${first}! ` : "Hi! ";
  if (opts.status === "cancelled") {
    return [
      `${hi}Sorry, *${opts.store}* can't fulfil your order *${opts.ref}* this time.`,
      "Reply here and we'll help you find something similar. 🙏",
    ].join("\n");
  }
  const items = opts.lines.map((l) => `▪️ ${l.qty}× ${l.name}${l.size ? ` (size ${l.size})` : ""}`).join("\n");
  return [
    `✅ *${opts.store.toUpperCase()} · ORDER ${opts.ref} CONFIRMED*`,
    opts.link ?? "",
    "",
    `${hi}Your order is confirmed:`,
    items,
    `*Total: ${money(opts.total)}*`,
    "",
    opts.fulfilment === "delivery"
      ? "We'll message you shortly about the delivery time and payment (Mobile Money or cash)."
      : "We'll message you shortly about pickup and payment (Mobile Money or cash).",
    "Thank you for shopping with us! 🙌",
  ].filter((x, i, a) => x !== "" || (a[i - 1] !== "" && i > 0)).join("\n").trim();
}

/** Absolute order link when the site's address is known (PUBLIC_SITE_URL). */
export const siteOrderLink = (t: Tenant, ref: string) =>
  process.env.PUBLIC_SITE_URL ? orderLink(process.env.PUBLIC_SITE_URL, t, ref) : undefined;

// ---------------------------------------------------------------- sales totals

export type SalesSummary = { monthTotal: number; monthCount: number; allTotal: number; allCount: number; waitingTotal: number; waitingCount: number };

/** Confirmed sales this month and overall, plus what's still waiting. Cancelled orders don't count. */
export function salesSummary(
  rows: { status: string; total: number | string | null; created_at: string; items?: unknown; product_id?: string | null; qty?: number; products?: { price?: number } | null }[],
  monthStart: number,
): SalesSummary {
  const s: SalesSummary = { monthTotal: 0, monthCount: 0, allTotal: 0, allCount: 0, waitingTotal: 0, waitingCount: 0 };
  for (const o of rows) {
    const total = o.total != null ? Number(o.total) : orderItems(o).reduce((n, l) => n + l.price * l.qty, 0);
    if (o.status === "confirmed") {
      s.allTotal += total; s.allCount++;
      if (new Date(o.created_at).getTime() >= monthStart) { s.monthTotal += total; s.monthCount++; }
    } else if (o.status === "pending") {
      s.waitingTotal += total; s.waitingCount++;
    }
  }
  return s;
}
