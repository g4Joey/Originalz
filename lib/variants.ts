/**
 * Colour variants ("colourways"). A product has one price and a full size range
 * (product.sizes); each variant has its own colour, photos and the sizes in stock.
 * Products without variants behave as a single variant built from the product itself.
 */
import { showOfficialImage, type Product, type Tenant } from "./db";

export type VariantImage = { url: string; official: boolean };
export type Variant = {
  id: string; // short stable id, e.g. the article code "JR1319" or "v2"
  color: string;
  code: string; // brand article code, "" if unknown
  images: VariantImage[];
  sizes: string[]; // sizes in stock for this colour
  in_stock: boolean;
};
export type LabelledImage = { url: string; label: string; official: boolean };

export const DEFAULT_VARIANT = "default";

/** Brand images may only show for items the owner says are original, in a store that allows them. */
const officialAllowed = (t: Tenant, p: Product) => t.official_media_mode === "image_and_link" && p.is_original;

export function variantsOf(p: Product): Variant[] {
  const list = Array.isArray(p.variants) ? p.variants.filter((v) => v && typeof v.id === "string") : [];
  if (list.length) return list;
  return [{ id: DEFAULT_VARIANT, color: p.color, code: "", images: [], sizes: p.sizes ?? [], in_stock: p.in_stock }];
}

export const findVariant = (p: Product, id: string | null | undefined): Variant | null =>
  variantsOf(p).find((v) => v.id === id) ?? null;

/** Sizes a variant can actually be ordered in. */
export function availableSizes(p: Product, v: Variant): string[] {
  if (!p.in_stock || !v.in_stock) return [];
  const all = p.sizes ?? [];
  if (!all.length) return v.sizes ?? [];
  if (p.variants?.length) return all.filter((s) => v.sizes?.includes(s));
  return all;
}

/** Can this variant be bought at all? (Items without sizes count as one-size.) */
export const variantAvailable = (p: Product, v: Variant) =>
  p.in_stock && v.in_stock && ((p.sizes ?? []).length === 0 || availableSizes(p, v).length > 0);

export const productAvailable = (p: Product) => variantsOf(p).some((v) => variantAvailable(p, v));

/** Photos for one colour, each with an honest label. Falls back to the product's own photos. */
export function variantImages(t: Tenant, p: Product, v: Variant): LabelledImage[] {
  const brand = p.brand || "brand";
  const own = (v.images ?? [])
    .filter((im) => !im.official || officialAllowed(t, p))
    .map((im) => ({ url: im.url, official: im.official, label: im.official ? `Official ${brand} image` : "Actual item (our photo)" }));
  if (own.length) return own;
  const imgs: LabelledImage[] = [];
  if (showOfficialImage(t, p)) imgs.push({ url: p.official_image_url!, official: true, label: `Official image · ${p.official_source ?? "brand site"}` });
  for (const url of p.photos ?? []) imgs.push({ url, official: false, label: "Actual item (our photo)" });
  return imgs;
}

/** Resize an adidas CDN image (other hosts are returned unchanged). */
export function sized(url: string, w: number): string {
  if (!url.startsWith("https://assets.adidas.com/images/")) return url;
  return url.replace(/\/images\/w_\d+,/, `/images/w_${w},`);
}

/** Validate variants coming from the database or a tool, dropping anything malformed. */
export function cleanVariants(v: unknown): Variant[] {
  if (!Array.isArray(v)) return [];
  const out: Variant[] = [];
  for (const x of v.slice(0, 20)) {
    if (!x || typeof x !== "object") continue;
    const r = x as Record<string, unknown>;
    const id = typeof r.id === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(r.id) ? r.id : null;
    const color = typeof r.color === "string" ? r.color.slice(0, 60) : "";
    if (!id || !color) continue;
    const images = Array.isArray(r.images)
      ? r.images
          .filter((im): im is { url: string; official?: unknown } => !!im && typeof (im as { url?: unknown }).url === "string" && /^https:\/\//.test((im as { url: string }).url))
          .slice(0, 10)
          .map((im) => ({ url: im.url, official: im.official === true }))
      : [];
    const sizes = Array.isArray(r.sizes) ? r.sizes.filter((s): s is string => typeof s === "string").slice(0, 40) : [];
    out.push({ id, color, code: typeof r.code === "string" ? r.code.slice(0, 24) : "", images, sizes, in_stock: r.in_stock !== false });
  }
  return out;
}
