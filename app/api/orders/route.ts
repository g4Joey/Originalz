import { NextResponse, type NextRequest } from "next/server";
import { db, getTenantBySlug, getVisibleProduct, money, ownerPhones, type Product } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { clientIp, overLimit, recordEvent, sameOrigin } from "@/lib/auth";
import { availableSizes, findVariant, variantAvailable } from "@/lib/variants";
import { normalizePhone } from "@/lib/phone";
import { sendText } from "@/lib/whatsapp";
import { newRef, orderLink, orderMessage } from "@/lib/orders";

export const runtime = "nodejs";

const MAX_ITEMS = 20;
const MAX_QTY = 5;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * Website order (on-site checkout). The browser only says WHAT was picked;
 * every price, colour and size is re-checked against the database here.
 */
export async function POST(req: NextRequest) {
  if (!(await sameOrigin())) return bad("Bad origin", 403);
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return bad("Too large", 413);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("Bad request");
  }

  const tenant = await getTenantBySlug(str(body.slug, 60));
  if (!tenant) return bad("Store not found", 404);

  // Honeypot filled in → pretend it worked, store nothing.
  if (str(body.website, 200)) return NextResponse.json({ ref: newRef(), total: 0, lines: [], demo: true });

  const name = str(body.name, 60);
  const phone = normalizePhone(str(body.phone, 30));
  const fulfilment = body.fulfilment === "pickup" ? "pickup" : "delivery";
  const area = str(body.area, 80);
  const address = str(body.address, 200);
  const note = str(body.note, 300);
  if (name.length < 2) return bad("Please enter your name.");
  if (!phone) return bad("Please enter a valid phone number.");
  if (fulfilment === "delivery" && area.length < 2) return bad("Please tell us which area to deliver to.");

  const raw = Array.isArray(body.items) ? body.items.slice(0, MAX_ITEMS + 1) : [];
  if (!raw.length) return bad("Your bag is empty.");
  if (raw.length > MAX_ITEMS) return bad(`At most ${MAX_ITEMS} different items per order.`);

  // Rate limit per IP (live mode only; demo has no database).
  const ipKey = `order:ip:${await clientIp()}`;
  if (!demoEnabled()) {
    if (await overLimit([ipKey], 6, 30)) return bad("Too many orders from your network. Please wait a bit or order on WhatsApp.", 429);
  }

  // Re-price every line from the database.
  const cache = new Map<string, Product | null>();
  const lines: { product_id: string; variant_id: string; name: string; color: string; size: string; qty: number; price: number }[] = [];
  for (const it of raw as Record<string, unknown>[]) {
    const productId = str(it?.productId, 40);
    const variantId = str(it?.variantId, 24);
    const size = str(it?.size, 12);
    const qty = Math.floor(Number(it?.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QTY) return bad(`Quantity must be between 1 and ${MAX_QTY}.`);
    if (!cache.has(productId)) cache.set(productId, await getVisibleProduct(tenant, productId));
    const p = cache.get(productId);
    if (!p) return bad("An item in your bag is no longer available. Please remove it and try again.", 409);
    const v = findVariant(p, variantId);
    if (!v) return bad(`${p.name}: that colour is no longer available.`, 409);
    if (!variantAvailable(p, v)) return bad(`Sorry, ${p.name} (${v.color}) just sold out. Please remove it from your bag.`, 409);
    if ((p.sizes ?? []).length) {
      if (!availableSizes(p, v).includes(size)) return bad(`Sorry, ${p.name} (${v.color}) is no longer in stock in size ${size || "?"}.`, 409);
    }
    const existing = lines.find((l) => l.product_id === p.id && l.variant_id === v.id && l.size === size);
    if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + qty);
    else lines.push({ product_id: p.id, variant_id: v.id, name: p.name, color: v.color, size, qty, price: Number(p.price) });
  }
  const total = Math.round(lines.reduce((n, l) => n + l.price * l.qty, 0) * 100) / 100;

  if (demoEnabled()) {
    return NextResponse.json({ ref: newRef(), total, lines, demo: true });
  }

  // Insert with a fresh reference (retry on the rare collision).
  let ref = "";
  for (let attempt = 0; attempt < 4 && !ref; attempt++) {
    const candidate = newRef();
    const first = lines[0];
    const { error } = await db().from("orders").insert({
      tenant_id: tenant.id,
      ref: candidate,
      items: lines,
      total,
      product_id: first.product_id,
      size: first.size,
      color: first.color,
      qty: first.qty,
      customer_name: name,
      customer_phone: phone,
      channel: "web",
      fulfilment,
      delivery_area: fulfilment === "delivery" ? area : "",
      address: fulfilment === "delivery" ? address : "",
      notes: note,
    });
    if (!error) ref = candidate;
    else if (!/duplicate|unique/i.test(error.message)) {
      console.error("order insert failed", error.message);
      return bad("We couldn't save your order. Please try again or order on WhatsApp.", 500);
    }
  }
  if (!ref) return bad("We couldn't save your order. Please try again.", 500);
  await recordEvent([ipKey]);

  // The order's own page; as the first link in a WhatsApp message it shows as a branded order card.
  const link = orderLink(process.env.PUBLIC_SITE_URL || req.nextUrl.origin, tenant, ref);
  const details = { store: tenant.name, ref, link, lines, total, name, fulfilment, area, address, note } as const;

  // Tell the shop (best effort; the customer can also send it on WhatsApp from the success screen).
  if (tenant.wa_phone_number_id) {
    const msg = orderMessage({ ...details, phone, forOwner: true });
    const owners = await ownerPhones(tenant.id);
    await Promise.all(owners.map((o) => sendText(tenant.wa_phone_number_id!, o, msg).catch(() => {})));
  }

  return NextResponse.json({ ref, total, lines, link, waText: orderMessage(details), demo: false });
}
