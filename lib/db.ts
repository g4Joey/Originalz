import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEMO_HOURS, DEMO_PRODUCTS, DEMO_TENANT, demoEnabled } from "./demo";
import { variantImages, variantsOf, type Variant } from "./variants";
import type { Audience } from "./audience";
import { hiddenCategories } from "./categories";

let client: SupabaseClient | null = null;

/** Server-only Supabase client (service role). Never import this into a client component. */
export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

export type OfficialMode = "off" | "link_only" | "image_and_link";

export type Tenant = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  about: string;
  address: string;
  phone: string;
  whatsapp_display: string;
  wa_phone_number_id: string | null;
  theme_color: string;
  banner_text: string;
  banner_active: boolean;
  delivery_info: string;
  official_media_mode: OfficialMode;
  plan: "basic" | "pro";
  sections: unknown; // see lib/sections.ts
  categories: unknown; // product types: see lib/categories.ts
  status: "active" | "suspended";
};

export type Product = {
  id: string;
  tenant_id: string;
  name: string;
  brand: string;
  category: string;
  audience: Audience; // men | women | kids | unisex
  price: number;
  compare_at_price: number | null; // "was" price when on sale
  featured: boolean;
  sizes: string[]; // full size range; each variant lists the sizes in stock
  color: string; // main colour (first variant)
  variants: Variant[]; // colourways, [] = single colour
  description: string;
  photos: string[];
  is_original: boolean;
  official_status: "none" | "pending" | "approved" | "rejected";
  official_image_url: string | null;
  official_product_url: string | null;
  official_source: string | null;
  in_stock: boolean;
  visible: boolean;
  sort: number;
  created_at: string;
};

export type Hours = {
  tenant_id: string;
  weekday: number;
  open_time: string;
  close_time: string;
  closed: boolean;
};

export const digits = (p: string) => (p || "").replace(/\D/g, "");

export async function getTenantBySlug(slug: string): Promise<Tenant | null> {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  if (demoEnabled()) return slug === DEMO_TENANT.slug ? { ...DEMO_TENANT } : null;
  const { data } = await db().from("tenants").select("*").eq("slug", slug).maybeSingle();
  // A suspended store is offline for customers.
  return data && (data as Tenant).status !== "suspended" ? (data as Tenant) : null;
}

// ---------- storefront reads (public data only) ----------

/** Visible products, sale and in-stock items first within the stored sort order. */
export async function listVisibleProducts(t: Tenant): Promise<Product[]> {
  const hidden = hiddenCategories(t.categories);
  const shown = (p: Product) => !hidden.has((p.category || "").toLowerCase());
  if (demoEnabled()) return DEMO_PRODUCTS.filter((p) => p.tenant_id === t.id && p.visible && shown(p));
  const { data } = await db()
    .from("products")
    .select("*")
    .eq("tenant_id", t.id)
    .eq("visible", true)
    .order("sort")
    .order("created_at", { ascending: false })
    .limit(500);
  return ((data ?? []) as Product[]).filter(shown);
}

export async function getVisibleProduct(t: Tenant, id: string): Promise<Product | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const hidden = hiddenCategories(t.categories);
  const p = demoEnabled()
    ? DEMO_PRODUCTS.find((x) => x.id === id && x.tenant_id === t.id && x.visible) ?? null
    : (((await db().from("products").select("*").eq("tenant_id", t.id).eq("id", id).eq("visible", true).maybeSingle()).data as Product) ?? null);
  return p && !hidden.has((p.category || "").toLowerCase()) ? p : null;
}

export async function getHours(t: Tenant): Promise<Hours[]> {
  if (demoEnabled()) return DEMO_HOURS.filter((h) => h.tenant_id === t.id);
  const { data } = await db().from("hours").select("*").eq("tenant_id", t.id);
  return (data ?? []) as Hours[];
}

export async function listTenantSlugs(): Promise<string[]> {
  if (demoEnabled()) return [DEMO_TENANT.slug];
  const { data } = await db().from("tenants").select("slug");
  return (data ?? []).map((r: { slug: string }) => r.slug);
}

export const onSale = (p: Pick<Product, "price" | "compare_at_price">) =>
  p.compare_at_price != null && Number(p.compare_at_price) > Number(p.price);

export const percentOff = (p: Pick<Product, "price" | "compare_at_price">) =>
  onSale(p) ? Math.round((1 - Number(p.price) / Number(p.compare_at_price)) * 100) : 0;

/** Black or white text, whichever reads better on the given hex colour. */
export function textOn(hex: string): "#000000" | "#ffffff" {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const lin = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return (L + 0.05) / 0.05 > 1.05 / (L + 0.05) ? "#000000" : "#ffffff";
}

/** Only allow a plain #rrggbb accent into CSS. */
export const safeColor = (hex: string, fallback = "#ff5a1f") => (/^#[0-9a-f]{6}$/i.test(hex) ? hex : fallback);

export async function getTenantByPhoneNumberId(id: string): Promise<Tenant | null> {
  const { data } = await db().from("tenants").select("*").eq("wa_phone_number_id", id).maybeSingle();
  return (data as Tenant) ?? null;
}

/** Whitelist check: is this WhatsApp number allowed to edit this store? */
export async function isOwner(tenantId: string, phone: string): Promise<boolean> {
  const { data } = await db()
    .from("owner_numbers")
    .select("phone")
    .eq("tenant_id", tenantId)
    .eq("phone", digits(phone))
    .maybeSingle();
  return !!data;
}

export async function ownerPhones(tenantId: string): Promise<string[]> {
  const { data } = await db().from("owner_numbers").select("phone").eq("tenant_id", tenantId);
  return (data ?? []).map((r: { phone: string }) => r.phone);
}

export const money = (n: number) =>
  `${process.env.CURRENCY_SYMBOL || "GH₵"}${Number(n).toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;

export const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export const siteUrl = (t: Tenant) => `${process.env.PUBLIC_SITE_URL || ""}/${t.slug}`;
export const productUrl = (t: Tenant, p: Pick<Product, "id">) => `${siteUrl(t)}/p/${p.id}`;

/** Is the official brand link allowed to show for this product? */
export const showOfficialLink = (t: Tenant, p: Product) =>
  t.official_media_mode !== "off" && p.is_original && p.official_status === "approved" && !!p.official_product_url;

/** Is the official brand image allowed to show for this product? */
export const showOfficialImage = (t: Tenant, p: Product) =>
  t.official_media_mode === "image_and_link" && p.is_original && p.official_status === "approved" && !!p.official_image_url;

/** Images for a product's first colour, in display order, each with an honest label. */
export function productImages(t: Tenant, p: Product): { url: string; label: string }[] {
  return variantImages(t, p, variantsOf(p)[0]);
}
