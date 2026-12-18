/**
 * PRODUCT EDITOR (the /admin form). The same rules as the AI tools: fixed fields only,
 * every value validated here on the server, every save logged with before/after (undo works).
 * "Remove" = hide (visible=false). Permanent delete is superadmin-only and can't be undone.
 */
import { db, type Product } from "./db";
import { logChange, refreshSite } from "./changes";
import { updateProduct, type OwnerCtx } from "./ownerTools";
import { list, price, text } from "./validate";
import { isAudience } from "./audience";
import { cleanCategoryName } from "./categories";
import { brandDomains, isOfficialHost } from "./brands";
import { cleanVariants, variantsOf, type Variant } from "./variants";

export type EditorVariant = { id?: string; color: string; code: string; sizes: string[]; inStock: boolean; images: { url: string; official: boolean }[] };
export type EditorInput = {
  id?: string;
  name: string; brand: string; category: string; audience: string;
  price: number; wasPrice: number | null; description: string;
  isOriginal: boolean; featured: boolean; visible: boolean; inStock: boolean;
  sizes: string[]; variants: EditorVariant[];
};

/** The form's view of a product (items added by chat without colours become one colour). */
export function toEditor(p: Product): EditorInput & { id: string } {
  const vs: Variant[] = p.variants?.length
    ? p.variants
    : [{
        id: "v1", color: p.color || "", code: "", sizes: p.sizes ?? [], in_stock: true,
        images: [
          ...(p.official_status === "approved" && p.official_image_url ? [{ url: p.official_image_url, official: true }] : []),
          ...(p.photos ?? []).map((url) => ({ url, official: false })),
        ],
      }];
  return {
    id: p.id, name: p.name, brand: p.brand, category: p.category, audience: p.audience || "unisex",
    price: Number(p.price), wasPrice: p.compare_at_price != null ? Number(p.compare_at_price) : null,
    description: p.description, isOriginal: p.is_original, featured: p.featured, visible: p.visible, inStock: p.in_stock,
    sizes: p.sizes ?? [],
    variants: vs.map((v) => ({ id: v.id, color: v.color, code: v.code, sizes: v.sizes ?? [], inStock: v.in_stock !== false, images: v.images ?? [] })),
  };
}

/** Our own storage folder for this store's photos. */
const ownPhotoPrefix = (tenantId: string) =>
  `${(process.env.SUPABASE_URL || "").replace(/\/$/, "")}/storage/v1/object/public/products/${tenantId}/`;

function checkImage(ctx: OwnerCtx, raw: unknown, brand: string, isOriginal: boolean): { url: string; official: boolean } {
  const r = (raw ?? {}) as { url?: unknown; official?: unknown };
  const url = typeof r.url === "string" ? r.url.trim() : "";
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new Error("One of the photos has a broken link.");
  }
  if (u.protocol !== "https:") throw new Error("Photo links must start with https://");
  if (url.startsWith(ownPhotoPrefix(ctx.tenant.id))) return { url, official: false };
  // Anything else must be an official brand image, and only for items the owner says are original.
  const domains = brandDomains(brand);
  if (!domains || !isOfficialHost(u, domains)) {
    throw new Error(`Photos must be uploaded here, or come from ${brand || "the brand"}'s official website.`);
  }
  if (!isOriginal) throw new Error("Official brand images can only be used on items marked as original.");
  return { url, official: true };
}

export async function saveProduct(ctx: OwnerCtx, raw: unknown): Promise<{ message: string; id: string }> {
  const i = (raw ?? {}) as Partial<EditorInput>;
  const t = ctx.tenant;
  const name = text(i.name, "Name", 120);
  const brand = text(i.brand, "Brand", 60, false);
  const category = cleanCategoryName(i.category);
  if (!isAudience(i.audience)) throw new Error("Choose who it's for: men, women, kids or everyone.");
  const p = price(i.price);
  const was = i.wasPrice == null || (i.wasPrice as unknown) === "" ? null : price(i.wasPrice);
  if (was != null && was <= p) throw new Error(`The "was" price must be higher than the price (${p}). Leave it empty if it isn't on sale.`);
  const description = text(i.description, "Description", 800, false);
  const isOriginal = i.isOriginal === true;
  const sizes = list(i.sizes ?? [], "sizes", 40, 16);

  const rawVariants = Array.isArray(i.variants) ? i.variants : [];
  if (!rawVariants.length) throw new Error("Add at least one colour.");
  if (rawVariants.length > 20) throw new Error("At most 20 colours per item.");
  const used = new Set<string>();
  const variants: Variant[] = rawVariants.map((v, k) => {
    const color = text(v?.color, `Colour ${k + 1} name`, 60);
    const code = typeof v?.code === "string" ? v.code.trim().toUpperCase() : "";
    if (code && !/^[A-Z0-9-]{2,16}$/.test(code)) throw new Error(`${color}: the article code can only have letters and numbers.`);
    let id = typeof v?.id === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(v.id) ? v.id : code || `v${k + 1}`;
    while (used.has(id)) id = `${id}x`;
    used.add(id);
    const images = (Array.isArray(v?.images) ? v.images : []).slice(0, 10).map((im) => checkImage(ctx, im, brand, isOriginal));
    const vSizes = list(v?.sizes ?? [], `${color} sizes`, 40, 16).filter((s) => !sizes.length || sizes.includes(s));
    return { id, color, code, images, sizes: sizes.length ? vSizes : [], in_stock: v?.inStock !== false };
  });

  const row: Partial<Product> = {
    name, brand, category, audience: i.audience, price: p, compare_at_price: was, description,
    is_original: isOriginal, featured: i.featured === true, visible: i.visible !== false, in_stock: i.inStock !== false,
    sizes, variants: cleanVariants(variants), color: variants[0].color,
  };
  if (!isOriginal) row.official_status = "none"; // never show brand media on non-originals

  if (i.id) {
    if (!/^[0-9a-f-]{36}$/i.test(i.id)) throw new Error("Unknown item");
    const { data: before } = await db().from("products").select("*").eq("tenant_id", t.id).eq("id", i.id).maybeSingle();
    if (!before) throw new Error("That item no longer exists.");
    // Photos now live on the colours; clear the old list so they don't show twice.
    row.photos = [];
    if ((before as Product).official_status === "approved" && variants.some((v) => v.images.some((im) => im.url === (before as Product).official_image_url))) {
      row.official_image_url = null;
    }
    await updateProduct(ctx, before as Product, row, `Edited ${name}`);
    return { message: `Saved ${name}.`, id: i.id };
  }

  const { data, error } = await db().from("products").insert({ ...row, tenant_id: t.id, photos: [] }).select().single();
  if (error) throw new Error("Couldn't save the item. Please try again.");
  await logChange(t, ctx.actor, `Added ${name}`, "products", data.id, null, data);
  refreshSite(t);
  return { message: `Added ${name}. It's live in the shop.`, id: data.id };
}

/** Superadmin only (checked by the caller). Can't be undone; orders keep their own copy of the item. */
export async function deleteProductForever(ctx: OwnerCtx, id: unknown): Promise<string> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Unknown item");
  const { data: p } = await db().from("products").select("*").eq("tenant_id", ctx.tenant.id).eq("id", id).maybeSingle();
  if (!p) throw new Error("Unknown item");
  await db().from("orders").update({ product_id: null }).eq("tenant_id", ctx.tenant.id).eq("product_id", id);
  const { error } = await db().from("products").delete().eq("tenant_id", ctx.tenant.id).eq("id", id);
  if (error) throw new Error("Couldn't delete the item.");
  await logChange(ctx.tenant, ctx.actor, `Permanently deleted ${p.name}`, "products_deleted", id, p, null);
  refreshSite(ctx.tenant);
  return `${p.name} was deleted permanently.`;
}

export const variantSummary = (p: Product) => variantsOf(p).map((v) => v.color).join(", ");
