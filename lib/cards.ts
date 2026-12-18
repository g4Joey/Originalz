import { artKind, swatch, type ArtKind } from "./catalog";
import { onSale, percentOff, type Product, type Tenant } from "./db";
import { productAvailable, sized, variantAvailable, variantImages, variantsOf } from "./variants";

/** What a product card needs, small enough to send to client components. */
export type CardData = {
  id: string;
  href: string;
  name: string;
  brand: string;
  category: string;
  audience: string;
  color: string;
  price: number;
  wasPrice: number | null;
  percentOff: number;
  inStock: boolean;
  isOriginal: boolean;
  featured: boolean;
  sizes: string[];
  image: { url: string; label: string } | null;
  hoverImage: string | null; // second photo, shown on hover
  colors: { id: string; color: string; thumb: string | null }[];
  art: ArtKind;
  tint: string;
  createdAt: string;
};

export function toCard(t: Tenant, p: Product): CardData {
  const variants = variantsOf(p);
  const lead = variants.find((v) => variantAvailable(p, v)) ?? variants[0];
  const imgs = variantImages(t, p, lead);
  return {
    id: p.id,
    href: `/${t.slug}/p/${p.id}${p.variants?.length ? `?c=${encodeURIComponent(lead.id)}` : ""}`,
    name: p.name,
    brand: p.brand,
    category: p.category || "New in",
    audience: p.audience || "unisex",
    color: lead.color || p.color,
    price: Number(p.price),
    wasPrice: onSale(p) ? Number(p.compare_at_price) : null,
    percentOff: percentOff(p),
    inStock: productAvailable(p),
    isOriginal: p.is_original,
    featured: p.featured,
    sizes: p.sizes,
    image: imgs[0] ? { url: sized(imgs[0].url, 600), label: imgs[0].label } : null,
    hoverImage: imgs[1] ? sized(imgs[1].url, 600) : null,
    colors: variants.map((v) => ({ id: v.id, color: v.color, thumb: variantImages(t, p, v)[0] ? sized(variantImages(t, p, v)[0].url, 120) : null })),
    art: artKind(p.category, p.name),
    tint: swatch(p.color),
    createdAt: p.created_at,
  };
}

/** In stock first, then newest. */
export const byStockThenNew = (a: CardData, b: CardData) =>
  Number(b.inStock) - Number(a.inStock) || b.createdAt.localeCompare(a.createdAt);
