/**
 * OWNER TOOLS — the ONLY ways the AI can change a store.
 * Each tool validates input, records a before/after snapshot (for "undo"),
 * and refreshes the live site. No tool writes HTML, code or raw SQL.
 */
import {
  db, money, productUrl, WEEKDAYS,
  type Hours, type OfficialMode, type Product, type Tenant,
} from "./db";
import { logChange, refreshSite } from "./changes";
import type { Tool } from "./ai";
import { sendImage, sendTemplate, sendText } from "./whatsapp";
import { findOfficialMatch, matchFromLink, type OfficialMatch } from "./officialMedia";
import { fmtTime, hhmm, list, price, text } from "./validate";
import { CATEGORY_ORDER } from "./catalog";
import { availableSizes, cleanVariants, variantAvailable, variantsOf, type Variant } from "./variants";
import { customerUpdateMessage, orderItems, orderItemsText, orderRef, siteOrderLink } from "./orders";
import { isAudience } from "./audience";
import { isSectionId, moveSection, normalizeSections, sectionLabel, SECTION_DEFS, SECTION_IDS } from "./sections";

export type OwnerCtx = { tenant: Tenant; actor: string };

const UPLOAD_WINDOW_MIN = 30;
const list_ = (v: unknown) => list(v, "sizes");

// ---------- helpers ----------
async function findProduct(t: Tenant, name: string, includeHidden = true): Promise<Product> {
  const { data } = await db().from("products").select("*").eq("tenant_id", t.id).order("created_at", { ascending: false });
  const all = ((data ?? []) as Product[]).filter((p) => includeHidden || p.visible);
  const n = name.trim().toLowerCase();
  if (["last", "latest", "last item", "the last one"].includes(n) && all[0]) return all[0];
  const exact = all.filter((p) => p.name.toLowerCase() === n);
  if (exact.length === 1) return exact[0];
  const partial = all.filter((p) => p.name.toLowerCase().includes(n) || n.includes(p.name.toLowerCase()));
  if (partial.length === 1) return partial[0];
  if (partial.length > 1)
    throw new Error(`Several items match "${name}": ${partial.slice(0, 8).map((p) => `${p.name} (${p.color || "no colour"})`).join(", ")}. Ask which one.`);
  throw new Error(`No item called "${name}".`);
}

/** URLs of photos the owner sent recently that aren't on a product yet (does NOT mark them used). For the AI to look at. */
export async function recentUploadUrls(tenantId: string, actor: string): Promise<string[]> {
  const since = new Date(Date.now() - UPLOAD_WINDOW_MIN * 60000).toISOString();
  const { data } = await db()
    .from("owner_uploads")
    .select("url")
    .eq("tenant_id", tenantId)
    .eq("phone", actor)
    .eq("used", false)
    .gte("created_at", since)
    .order("id")
    .limit(6);
  return (data ?? []).map((r: { url: string }) => r.url);
}

/** Photos the owner sent in the last 30 minutes that aren't on a product yet. Marks them used. */
async function takeRecentUploads(ctx: OwnerCtx): Promise<string[]> {
  const since = new Date(Date.now() - UPLOAD_WINDOW_MIN * 60000).toISOString();
  const { data } = await db()
    .from("owner_uploads")
    .select("id, url")
    .eq("tenant_id", ctx.tenant.id)
    .eq("phone", ctx.actor)
    .eq("used", false)
    .gte("created_at", since)
    .order("id");
  const rows = (data ?? []) as { id: number; url: string }[];
  if (rows.length) await db().from("owner_uploads").update({ used: true }).in("id", rows.map((r) => r.id));
  return rows.map((r) => r.url).slice(0, 8);
}

export async function updateProduct(ctx: OwnerCtx, p: Product, patch: Partial<Product>, action: string): Promise<Product> {
  const { data, error } = await db().from("products").update(patch).eq("id", p.id).select().single();
  if (error) throw new Error(error.message);
  await logChange(ctx.tenant, ctx.actor, action, "products", p.id, p, data);
  refreshSite(ctx.tenant);
  return data as Product;
}

export async function updateTenant(ctx: OwnerCtx, patch: Partial<Tenant>, action: string) {
  const before: Record<string, unknown> = {};
  for (const k of Object.keys(patch)) before[k] = (ctx.tenant as Record<string, unknown>)[k];
  const { error } = await db().from("tenants").update(patch).eq("id", ctx.tenant.id);
  if (error) throw new Error(error.message);
  Object.assign(ctx.tenant, patch);
  await logChange(ctx.tenant, ctx.actor, action, "tenants", ctx.tenant.id, before, patch);
  refreshSite(ctx.tenant);
}

/** Save a candidate match as PENDING and show it to the owner for a yes/no. Nothing goes live. */
async function proposeMatch(ctx: OwnerCtx, p: Product, m: OfficialMatch): Promise<string> {
  await updateProduct(ctx, p, {
    official_status: "pending",
    official_image_url: m.imageUrl,
    official_product_url: m.productUrl,
    official_source: m.source,
  }, `Found official match for ${p.name} (awaiting approval)`);
  const t = ctx.tenant;
  if (t.wa_phone_number_id) {
    await sendImage(t.wa_phone_number_id, ctx.actor, m.imageUrl,
      `Official match for "${p.name}"${p.color ? ` (${p.color})` : ""}\n${m.productUrl}\n\nIs this the SAME item and colour? Reply "yes" or "no".`).catch(() => {});
  }
  return `Sent the owner the official image from ${m.source} for "${p.name}". Wait for them to say yes or no, then call approve_official_match.`;
}

/** Confirm or cancel an order: logged (undo works) and the customer is told on WhatsApp when possible. */
export async function setOrderStatus(ctx: OwnerCtx, o: Record<string, any>, status: "confirmed" | "cancelled"): Promise<string> {
  const t = ctx.tenant;
  const ref = orderRef(o as { id: string; ref: string | null });
  if (o.status === status) return `Order ${ref} is already ${status}.`;
  const { products: _p, ...before } = o;
  const { error } = await db().from("orders").update({ status }).eq("id", o.id).eq("tenant_id", t.id);
  if (error) throw new Error("Couldn't update the order.");
  await logChange(t, ctx.actor, `Order ${ref} ${status}`, "orders", o.id, before, { ...before, status });
  const told = await notifyCustomer(t, o, ref, status);
  if (!o.customer_phone) return `Order ${ref} ${status}.`;
  return told
    ? `Order ${ref} ${status}. The customer was told on WhatsApp.`
    : `Order ${ref} ${status}. Tap "Tell customer" on the order to send them the message.`;
}

/**
 * Tells the customer on WhatsApp, if the store's WhatsApp is connected. Plain text only reaches
 * customers who messaged the shop in the last 24 hours; otherwise the approved template in
 * WA_ORDER_TEMPLATE is used (body: {{1}} name, {{2}} store, {{3}} ref, {{4}} status, {{5}} link).
 */
async function notifyCustomer(t: Tenant, o: Record<string, any>, ref: string, status: "confirmed" | "cancelled"): Promise<boolean> {
  if (!t.wa_phone_number_id || !o.customer_phone) return false;
  const items = orderItems(o);
  const total = o.total != null ? Number(o.total) : items.reduce((n, l) => n + l.price * l.qty, 0);
  const link = siteOrderLink(t, ref);
  const msg = customerUpdateMessage({ store: t.name, ref, status, name: o.customer_name ?? "", lines: items, total, fulfilment: o.fulfilment, link });
  if (await sendText(t.wa_phone_number_id, o.customer_phone, msg).catch(() => false)) return true;
  const tpl = process.env.WA_ORDER_TEMPLATE;
  if (!tpl) return false;
  const first = String(o.customer_name ?? "").trim().split(/\s+/)[0] || "there";
  return sendTemplate(t.wa_phone_number_id, o.customer_phone, tpl, process.env.WA_TEMPLATE_LANG || "en",
    [first, t.name, ref, status, link ?? ""]).catch(() => false);
}

/** The product's colours as a real list (an item without colours becomes one colour first). */
function explicitVariants(p: Product): Variant[] {
  if (p.variants?.length) return p.variants.map((v) => ({ ...v }));
  return [{ id: "v1", color: p.color || "Original", code: "", images: (p.photos ?? []).map((url) => ({ url, official: false })), sizes: [...(p.sizes ?? [])], in_stock: true }];
}

function pickColour(p: Product, list: Variant[], color: string): Variant {
  const c = color.trim().toLowerCase();
  const exact = list.filter((v) => v.color.toLowerCase() === c);
  const hits = exact.length ? exact : list.filter((v) => v.color.toLowerCase().includes(c) || v.code.toLowerCase() === c);
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) throw new Error(`Several colours match "${color}": ${hits.map((v) => v.color).join(", ")}. Ask which one.`);
  throw new Error(`${p.name} has no colour "${color}". Colours: ${list.map((v) => v.color).join(", ")}.`);
}

const colourSummary = (p: Product) =>
  variantsOf(p).map((v) => `${v.color}: ${variantAvailable(p, v) ? (p.sizes.length ? availableSizes(p, v).join("/") : "in stock") : "sold out"}`).join(" | ");

const tool = (name: string, description: string, properties: Record<string, unknown>, required: string[], run: Tool["run"]): Tool => ({
  def: { name, description, input_schema: { type: "object", properties, required } },
  run,
});

const productFields = {
  brand: { type: "string", description: "e.g. Adidas. Empty for unbranded/thrift." },
  category: { type: "string", description: `Use one of: ${CATEGORY_ORDER.join(", ")}. Only invent a new one if none fits.` },
  sizes: { type: "array", items: { type: "string" }, description: 'e.g. ["40","41","42"] or ["S","M","L"]' },
  color: { type: "string" },
  description: { type: "string" },
  is_original: { type: "boolean", description: "Only true if the OWNER says it is a genuine/original branded item." },
  audience: { type: "string", enum: ["men", "women", "kids", "unisex"], description: "Who it's for. Default unisex; kids for children's sizes." },
};

// ---------- the fixed toolset ----------
export function ownerTools(ctx: OwnerCtx): Tool[] {
  const t = ctx.tenant;
  return [
    tool("list_products", "List items in the store (newest first), including hidden or sold-out ones.",
      { search: { type: "string" } }, [],
      async (i) => {
        const { data } = await db().from("products").select("*").eq("tenant_id", t.id).order("created_at", { ascending: false }).limit(60);
        const q = String(i.search ?? "").toLowerCase();
        const rows = ((data ?? []) as Product[]).filter((p) => !q || `${p.name} ${p.brand} ${p.category} ${variantsOf(p).map((v) => v.color).join(" ")}`.toLowerCase().includes(q));
        return rows.map((p) =>
          `${p.name} — ${money(p.price)}${p.compare_at_price ? ` (was ${money(p.compare_at_price)})` : ""}${p.featured ? " · featured" : ""} · colours [${colourSummary(p)}] · ${p.photos.length} photo(s)` +
          `${p.is_original ? " · original" : ""}${p.official_status !== "none" ? ` · official ${p.official_status}` : ""}` +
          `${p.in_stock ? "" : " · SOLD OUT"}${p.visible ? "" : " · HIDDEN"}`,
        ).join("\n") || "No items yet.";
      }),

    tool("add_product",
      "Add a new item. Automatically attaches the photos the owner sent in the last 30 minutes that aren't on another item yet.",
      { name: { type: "string" }, price: { type: "number" }, ...productFields },
      ["name", "price"],
      async (i) => {
        const photos = await takeRecentUploads(ctx);
        const row = {
          tenant_id: t.id,
          name: text(i.name, "name", 120),
          price: price(i.price),
          brand: text(i.brand, "brand", 60, false),
          category: text(i.category, "category", 40, false),
          sizes: list(i.sizes, "sizes"),
          color: text(i.color, "color", 60, false),
          description: text(i.description, "description", 500, false),
          is_original: Boolean(i.is_original),
          audience: isAudience(i.audience) ? i.audience : "unisex",
          photos,
        };
        const { data, error } = await db().from("products").insert(row).select().single();
        if (error) throw new Error(error.message);
        await logChange(t, ctx.actor, `Added ${row.name} (${money(row.price)})`, "products", data.id, null, data);
        refreshSite(t);
        let out = `Added "${row.name}" at ${money(row.price)} with ${photos.length} photo(s). Link: ${productUrl(t, data)}`;
        if (!photos.length) out += "\nNo recent photos were found — the owner can send photos and say 'add these to <item>'.";
        if (row.is_original && row.brand && t.official_media_mode !== "off") {
          out += "\nThis is an original branded item and official media is ON: call find_official_match for it now.";
        }
        return out;
      }),

    tool("add_photos_to_product", "Attach the photos the owner just sent (last 30 minutes, not yet used) to an existing item.",
      { product_name: { type: "string" } }, ["product_name"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const photos = await takeRecentUploads(ctx);
        if (!photos.length) throw new Error("No new photos found. Ask the owner to send the photos first.");
        // Items with colours keep their photos on the colours; add to the main (first) colour.
        if (p.variants?.length) {
          const [first, ...rest] = p.variants;
          const images = [...(first.images ?? []), ...photos.map((url) => ({ url, official: false }))].slice(0, 12);
          await updateProduct(ctx, p, { variants: [{ ...first, images }, ...rest] }, `Added ${photos.length} photo(s) to ${p.name} (${first.color})`);
          return `Added ${photos.length} photo(s) to ${p.name} (${first.color}).`;
        }
        await updateProduct(ctx, p, { photos: [...p.photos, ...photos].slice(0, 12) }, `Added ${photos.length} photo(s) to ${p.name}`);
        return `Added ${photos.length} photo(s) to ${p.name}.`;
      }),

    tool("remove_product_photo", "Remove one of the owner's photos from an item (1 = first photo).",
      { product_name: { type: "string" }, photo_number: { type: "number" } }, ["product_name", "photo_number"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const n = Number(i.photo_number) - 1;
        if (p.variants?.length && !p.photos.length) {
          const [first, ...rest] = p.variants;
          const own = (first.images ?? []).filter((im) => !im.official);
          if (!own[n]) throw new Error(`${p.name} (${first.color}) has ${own.length} photo(s) of its own.`);
          const images = (first.images ?? []).filter((im) => im !== own[n]);
          await updateProduct(ctx, p, { variants: [{ ...first, images }, ...rest] }, `Removed photo ${n + 1} from ${p.name}`);
          return `Removed photo ${n + 1} from ${p.name} (${first.color}).`;
        }
        if (!p.photos[n]) throw new Error(`${p.name} has ${p.photos.length} photo(s).`);
        await updateProduct(ctx, p, { photos: p.photos.filter((_, k) => k !== n) }, `Removed photo ${n + 1} from ${p.name}`);
        return `Removed photo ${n + 1} from ${p.name}.`;
      }),

    tool("update_price", "Change the price of one item.",
      { product_name: { type: "string" }, new_price: { type: "number" } }, ["product_name", "new_price"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const np = price(i.new_price);
        const patch: Partial<Product> = { price: np };
        // A new price at or above the "was" price ends the sale.
        if (p.compare_at_price != null && np >= Number(p.compare_at_price)) patch.compare_at_price = null;
        await updateProduct(ctx, p, patch, `Price of ${p.name}: ${money(p.price)} → ${money(np)}`);
        return `${p.name} is now ${money(np)}.${patch.compare_at_price === null ? " (Sale ended.)" : ""}`;
      }),

    tool("edit_product", "Change an item's name, brand, category, audience (men/women/kids/unisex), sizes, colour, description or 'original' flag. Not for price or photos.",
      { product_name: { type: "string" }, new_name: { type: "string" }, ...productFields }, ["product_name"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const patch: Partial<Product> = {};
        if (i.new_name) patch.name = text(i.new_name, "new_name", 120);
        if (i.brand !== undefined) patch.brand = text(i.brand, "brand", 60, false);
        if (i.category !== undefined) patch.category = text(i.category, "category", 40, false);
        if (i.sizes !== undefined) patch.sizes = list(i.sizes, "sizes");
        if (i.audience !== undefined) {
          if (!isAudience(i.audience)) throw new Error("audience must be men, women, kids or unisex");
          patch.audience = i.audience;
        }
        if (i.color !== undefined) patch.color = text(i.color, "color", 60, false);
        if (i.description !== undefined) patch.description = text(i.description, "description", 500, false);
        if (i.is_original !== undefined) {
          patch.is_original = Boolean(i.is_original);
          if (!patch.is_original) patch.official_status = "none"; // never show brand media on non-originals
        }
        if (!Object.keys(patch).length) throw new Error("Nothing to change");
        await updateProduct(ctx, p, patch, `Edited ${p.name} (${Object.keys(patch).join(", ")})`);
        return `Updated ${patch.name ?? p.name}.`;
      }),

    // ----- colours (variants) -----
    tool("add_color",
      "Add another colour of an existing item (same price). Attaches the photos the owner sent in the last 30 minutes to that colour. sizes = sizes in stock in this colour (default: all the item's sizes).",
      { product_name: { type: "string" }, color: { type: "string" }, sizes: productFields.sizes, code: { type: "string", description: "Brand article code if the owner gives it, e.g. JR1319" } },
      ["product_name", "color"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const color = text(i.color, "color", 60);
        const list = explicitVariants(p);
        if (list.length >= 20) throw new Error("An item can have at most 20 colours.");
        if (list.some((v) => v.color.toLowerCase() === color.toLowerCase())) throw new Error(`${p.name} already has ${color}.`);
        const code = typeof i.code === "string" && /^[A-Za-z0-9]{3,12}$/.test(i.code.trim()) ? i.code.trim().toUpperCase() : "";
        const sizes = i.sizes !== undefined ? list_(i.sizes) : [...p.sizes];
        const allSizes = [...p.sizes, ...sizes.filter((s) => !p.sizes.includes(s))];
        const photos = await takeRecentUploads(ctx);
        let id = code && !list.some((v) => v.id === code) ? code : `v${list.length + 1}`;
        while (list.some((v) => v.id === id)) id = `${id}x`;
        list.push({ id, color, code, images: photos.map((url) => ({ url, official: false })), sizes, in_stock: true });
        await updateProduct(ctx, p, { variants: cleanVariants(list), sizes: allSizes, color: list[0].color }, `Added colour ${color} to ${p.name}`);
        return `Added ${color} to ${p.name} with ${photos.length} photo(s)${sizes.length ? `, sizes ${sizes.join(", ")}` : ""}.`;
      }),

    tool("set_color_stock",
      "Set which sizes are in stock for one colour of an item, or mark that colour sold out / back in stock. Use set_stock for the whole item.",
      { product_name: { type: "string" }, color: { type: "string" }, sizes: productFields.sizes, in_stock: { type: "boolean" } },
      ["product_name", "color"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const list = explicitVariants(p);
        const v = pickColour(p, list, text(i.color, "color", 60));
        let allSizes = p.sizes;
        if (i.sizes !== undefined) {
          v.sizes = list_(i.sizes);
          allSizes = [...p.sizes, ...v.sizes.filter((s) => !p.sizes.includes(s))];
        }
        if (i.in_stock !== undefined) v.in_stock = Boolean(i.in_stock);
        if (i.sizes === undefined && i.in_stock === undefined) throw new Error("Give the sizes in stock or in_stock true/false.");
        await updateProduct(ctx, p, { variants: cleanVariants(list), sizes: allSizes }, `${p.name} ${v.color}: ${v.in_stock ? `sizes ${v.sizes.join("/") || "none"}` : "sold out"}`);
        return `${p.name} in ${v.color}: ${v.in_stock && v.sizes.length ? `sizes ${v.sizes.join(", ")} in stock` : "sold out"}.`;
      }),

    tool("remove_color", "Remove one colour from an item (it can be undone).",
      { product_name: { type: "string" }, color: { type: "string" } }, ["product_name", "color"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const list = explicitVariants(p);
        const v = pickColour(p, list, text(i.color, "color", 60));
        if (list.length === 1) throw new Error(`${v.color} is the only colour. Hide the item instead.`);
        const rest = list.filter((x) => x.id !== v.id);
        await updateProduct(ctx, p, { variants: cleanVariants(rest), color: rest[0].color }, `Removed colour ${v.color} from ${p.name}`);
        return `Removed ${v.color} from ${p.name}.`;
      }),

    tool("set_stock", "Mark an item as sold out or back in stock.",
      { product_name: { type: "string" }, in_stock: { type: "boolean" } }, ["product_name", "in_stock"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const in_stock = Boolean(i.in_stock);
        await updateProduct(ctx, p, { in_stock }, `${p.name} ${in_stock ? "back in stock" : "sold out"}`);
        return `${p.name} is now ${in_stock ? "in stock" : "sold out"}.`;
      }),

    tool("set_product_visibility", "Hide an item from the website (instead of deleting) or show it again.",
      { product_name: { type: "string" }, visible: { type: "boolean" } }, ["product_name", "visible"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const visible = Boolean(i.visible);
        await updateProduct(ctx, p, { visible }, `${visible ? "Showed" : "Hid"} ${p.name}`);
        return `${p.name} is now ${visible ? "visible" : "hidden"}.`;
      }),


    // ----- sales & featuring -----
    tool("set_sale",
      "Put an item on sale: the current price becomes the crossed-out 'was' price and sale_price becomes the new price. If the owner gives the old price, pass it as was_price.",
      { product_name: { type: "string" }, sale_price: { type: "number" }, was_price: { type: "number" } }, ["product_name", "sale_price"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const sale = price(i.sale_price);
        const was = i.was_price !== undefined ? price(i.was_price) : Number(p.compare_at_price ?? p.price);
        if (sale >= was) throw new Error(`The sale price must be lower than the original price (${money(was)}).`);
        await updateProduct(ctx, p, { price: sale, compare_at_price: was }, `${p.name} on sale: ${money(was)} → ${money(sale)}`);
        return `${p.name} is on sale: ${money(sale)} (was ${money(was)}).`;
      }),

    tool("end_sale", "Take an item off sale and restore its original price.",
      { product_name: { type: "string" } }, ["product_name"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        if (p.compare_at_price == null) throw new Error(`${p.name} isn't on sale.`);
        const back = Number(p.compare_at_price);
        await updateProduct(ctx, p, { price: back, compare_at_price: null }, `${p.name} off sale, back to ${money(back)}`);
        return `${p.name} is back to ${money(back)}.`;
      }),

    tool("feature_product", "Show an item (or stop showing it) in the big hero banner at the top of the homepage.",
      { product_name: { type: "string" }, featured: { type: "boolean" } }, ["product_name", "featured"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        const featured = Boolean(i.featured);
        await updateProduct(ctx, p, { featured }, `${featured ? "Featured" : "Unfeatured"} ${p.name}`);
        return `${p.name} is ${featured ? "now" : "no longer"} featured on the homepage.`;
      }),

    // ----- homepage sections -----
    tool("set_section",
      `Show, hide or move a homepage section. Sections: ${SECTION_DEFS.map((s) => `${s.id} (${s.label})`).join(", ")}.`,
      {
        section: { type: "string", enum: SECTION_IDS },
        visible: { type: "boolean" },
        move: { type: "string", enum: ["up", "down", "top", "bottom"] },
      }, ["section"],
      async (i) => {
        if (!isSectionId(i.section)) throw new Error("Unknown section");
        let list = normalizeSections(t.sections);
        const parts: string[] = [];
        if (i.visible !== undefined) {
          list = list.map((s) => (s.id === i.section ? { ...s, visible: Boolean(i.visible) } : s));
          parts.push(i.visible ? "shown" : "hidden");
        }
        if (i.move !== undefined) {
          if (!["up", "down", "top", "bottom"].includes(String(i.move))) throw new Error("Unknown move");
          list = moveSection(list, i.section, i.move);
          parts.push(`moved ${i.move}`);
        }
        if (!parts.length) throw new Error("Say whether to show, hide or move the section.");
        const label = sectionLabel(i.section);
        await updateTenant(ctx, { sections: list }, `Section "${label}" ${parts.join(", ")}`);
        return `"${label}" ${parts.join(", ")}. Order now: ${list.filter((s) => s.visible).map((s) => sectionLabel(s.id)).join(" → ")}`;
      }),

    // ----- official brand media (opt-in, owner approves every match) -----
    tool("set_official_media_mode",
      "Turn official brand media on/off for ORIGINAL items. off = only owner photos; link_only = add a 'View on brand site' link; image_and_link = also show the brand's official product image.",
      { mode: { type: "string", enum: ["off", "link_only", "image_and_link"] } }, ["mode"],
      async (i) => {
        const mode = String(i.mode) as OfficialMode;
        if (!["off", "link_only", "image_and_link"].includes(mode)) throw new Error("Unknown mode");
        await updateTenant(ctx, { official_media_mode: mode }, `Official brand media: ${mode}`);
        return `Official brand media set to "${mode}". Only items marked original AND approved by the owner will use it.`;
      }),

    tool("find_official_match",
      "Search the brand's OFFICIAL website for this original item's product page and image, then send it to the owner to approve. Nothing is published until approved.",
      { product_name: { type: "string" } }, ["product_name"],
      async (i) => {
        if (t.official_media_mode === "off") throw new Error("Official brand media is OFF for this store. The owner can turn it on first.");
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        if (!p.is_original) throw new Error(`${p.name} isn't marked as original. Only genuine items can use official brand media.`);
        if (!p.brand) throw new Error(`${p.name} has no brand set.`);
        return proposeMatch(ctx, p, await findOfficialMatch({ brand: p.brand, name: p.name, color: p.color }));
      }),

    tool("set_official_link", "Use an official product link the owner pasted (e.g. from adidas.com). Reads the image from that page and asks the owner to approve.",
      { product_name: { type: "string" }, url: { type: "string" } }, ["product_name", "url"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        if (!p.is_original) throw new Error(`${p.name} isn't marked as original.`);
        try {
          return await proposeMatch(ctx, p, await matchFromLink(String(i.url), p.brand));
        } catch (e) {
          // Page blocks bots: we can still use the link without an image.
          const msg = e instanceof Error ? e.message : String(e);
          if (!msg.startsWith("Found the product page")) throw e;
          await updateProduct(ctx, p, { official_status: "approved", official_product_url: String(i.url), official_image_url: null, official_source: new URL(String(i.url)).hostname.replace(/^www\./, "") }, `Official link added to ${p.name}`);
          return `Couldn't read the image from that page, but the official link is now on ${p.name}.`;
        }
      }),

    tool("approve_official_match", "Owner's answer to a pending official match: approve=true publishes it, false rejects it.",
      { product_name: { type: "string" }, approve: { type: "boolean" } }, ["product_name", "approve"],
      async (i) => {
        const p = await findProduct(t, text(i.product_name, "product_name", 120));
        if (p.official_status !== "pending") throw new Error(`${p.name} has no official match waiting for approval.`);
        if (i.approve) {
          await updateProduct(ctx, p, { official_status: "approved" }, `Approved official media for ${p.name}`);
          return `Published. ${p.name} now shows the official ${t.official_media_mode === "image_and_link" ? "image and " : ""}link from ${p.official_source}. ${productUrl(t, p)}`;
        }
        await updateProduct(ctx, p, { official_status: "rejected", official_image_url: null, official_product_url: null }, `Rejected official match for ${p.name}`);
        return `Rejected. ${p.name} keeps only your photos. The owner can paste the correct official link if they have it.`;
      }),

    // ----- store info -----
    tool("set_hours", "Set opening hours for one day, or mark it closed.",
      {
        weekday: { type: "string", enum: WEEKDAYS },
        open_time: { type: "string", description: "HH:MM 24-hour" },
        close_time: { type: "string", description: "HH:MM 24-hour" },
        closed: { type: "boolean" },
      }, ["weekday"],
      async (i) => {
        const wd = WEEKDAYS.indexOf(String(i.weekday).toLowerCase());
        if (wd < 0) throw new Error("Unknown weekday");
        const { data: before } = await db().from("hours").select("*").eq("tenant_id", t.id).eq("weekday", wd).maybeSingle();
        const row: Hours = {
          tenant_id: t.id, weekday: wd, closed: Boolean(i.closed),
          open_time: i.closed ? (before?.open_time ?? "09:00") : hhmm(i.open_time, "open_time"),
          close_time: i.closed ? (before?.close_time ?? "18:00") : hhmm(i.close_time, "close_time"),
        };
        if (!row.closed && row.open_time >= row.close_time) throw new Error("Closing time must be after opening time");
        const { error } = await db().from("hours").upsert(row);
        if (error) throw new Error(error.message);
        const label = WEEKDAYS[wd][0].toUpperCase() + WEEKDAYS[wd].slice(1);
        const summary = row.closed ? `${label}: closed` : `${label}: ${row.open_time}–${row.close_time}`;
        await logChange(t, ctx.actor, `Hours ${summary}`, "hours", String(wd), before, row);
        refreshSite(t);
        return `Hours set — ${summary}.`;
      }),

    tool("set_banner", "Show an announcement/offer banner at the top of the site.",
      { text: { type: "string", description: "Max 140 characters" } }, ["text"],
      async (i) => {
        const b = text(i.text, "text", 140);
        await updateTenant(ctx, { banner_text: b, banner_active: true }, `Banner: "${b}"`);
        return `Banner is live: "${b}"`;
      }),

    tool("remove_banner", "Remove the announcement banner.", {}, [], async () => {
      await updateTenant(ctx, { banner_active: false }, "Removed banner");
      return "Banner removed.";
    }),

    tool("update_business_info", "Update one piece of store info.",
      { field: { type: "string", enum: ["name", "tagline", "about", "address", "phone", "delivery_info"] }, value: { type: "string" } },
      ["field", "value"],
      async (i) => {
        const limits: Record<string, number> = { name: 80, tagline: 120, about: 800, address: 200, phone: 30, delivery_info: 200 };
        const field = String(i.field);
        if (!(field in limits)) throw new Error("That field can't be edited");
        const v = text(i.value, field, limits[field]);
        await updateTenant(ctx, { [field]: v } as Partial<Tenant>, `Updated ${field}`);
        return `Updated ${field}.`;
      }),

    // ----- orders -----
    tool("list_orders", "List recent order requests (last 14 days).", {}, [], async () => {
      const { data } = await db()
        .from("orders")
        .select("id, ref, items, total, size, color, qty, customer_name, customer_phone, channel, fulfilment, delivery_area, address, status, created_at, products(name, price)")
        .eq("tenant_id", t.id)
        .gte("created_at", new Date(Date.now() - 14 * 864e5).toISOString())
        .order("created_at", { ascending: false });
      if (!data?.length) return "No recent orders.";
      return data.map((o: any) =>
        `${orderRef(o)} · ${orderItemsText(o)}${o.total != null ? ` · ${money(o.total)}` : ""} · ${o.customer_name} (${o.customer_phone}) · ${o.channel} · ${o.fulfilment}${o.delivery_area ? ` to ${o.delivery_area}` : ""} · ${o.status} · ${fmtTime(o.created_at)}`,
      ).join("\n");
    }),

    tool("set_order_status", "Confirm or cancel an order by its 6-character reference. Confirming does NOT change stock; use set_color_stock or set_stock for that.",
      { reference: { type: "string" }, status: { type: "string", enum: ["confirmed", "cancelled"] } }, ["reference", "status"],
      async (i) => {
        const ref = String(i.reference).trim().replace(/[^a-z0-9]/gi, "").toUpperCase();
        if (ref.length < 4) throw new Error("Give the 6-character order reference.");
        const { data } = await db().from("orders").select("*, products(name)").eq("tenant_id", t.id).gte("created_at", new Date(Date.now() - 30 * 864e5).toISOString());
        const o = (data ?? []).find((x: { id: string; ref: string | null }) => orderRef(x) === ref);
        if (!o) throw new Error(`No order with reference ${ref}`);
        return setOrderStatus(ctx, o, i.status === "confirmed" ? "confirmed" : "cancelled");
      }),
  ];
}

export function ownerSystemPrompt(t: Tenant) {
  return `You are the store assistant for "${t.name}", a clothing store. The owner messages you (on WhatsApp or in the website's admin chat) to update their website.

How the owner adds items:
- They send photo(s) with a caption like "Adidas Samba, white/black, sizes 40-45, 950, original". When photos are attached you can SEE them: use them to identify the model, colour and category, but the owner's words win if they disagree. Then call add_product.
- Write names the way the brand does (e.g. "Samba OG", "Ultraboost Light") and colours like "Cloud White / Core Black". Brand in lower case for adidas ("adidas").
- If you identified something from the photo that the owner didn't say (model name or colour), mention it in your reply so they can correct you.
- If price or name is missing, ask for it in one short question. Photos stay saved for 30 minutes.
- "Original"/"genuine"/"authentic" → is_original=true. Never set is_original unless the owner says so. Thrift or unbranded → false.

Official brand media (current setting: ${t.official_media_mode}):
- If an item is original and the setting isn't "off", call find_official_match after adding it. The owner receives the official image and must answer yes/no; then call approve_official_match. Never approve without the owner's clear yes.
- If no match is found, tell the owner they can paste the official link (set_official_link).

Colours: one item can come in several colours (same price). "Samba also in black, sizes 41-44" + photos → add_color. "Samba black 42 sold out" / "only 41 and 43 left in black" → set_color_stock. list_products shows each colour's sizes.
Orders: customers order on the website or by chat. Each order has a 6-character reference; "confirm ABC123" / "cancel ABC123" → set_order_status.
Sales: "Samba now 1200, was 1500" or "put Samba on sale for 1200" → set_sale. "End the Samba sale" → end_sale.
Homepage: feature_product puts an item in the hero banner; set_section shows, hides or moves homepage sections.

Rules:
- You can ONLY change the website by calling the tools. Never claim a change you did not make.
- If a request is unclear (which item, what price), ask one short question first.
- For redesigns, new pages, colours or code, say they should contact their web developer. Never claim you can change design or code.
- Prices are in ${process.env.CURRENCY_SYMBOL || "GH₵"}. Today is ${new Date().toDateString()}.
- Reply in 1–3 short lines, WhatsApp style. After a change, remind them they can reply "undo".`;
}
