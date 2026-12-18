import type { MetadataRoute } from "next";
import { getTenantBySlug, listTenantSlugs, listVisibleProducts } from "@/lib/db";

export const revalidate = 3600;

/** Every store and its visible products (hidden items are left out). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.PUBLIC_SITE_URL || "http://localhost:3000";
  const out: MetadataRoute.Sitemap = [];
  for (const slug of await listTenantSlugs()) {
    const t = await getTenantBySlug(slug);
    if (!t) continue;
    out.push({ url: `${base}/${slug}`, changeFrequency: "daily", priority: 1 });
    for (const p of await listVisibleProducts(t)) {
      out.push({ url: `${base}/${slug}/p/${p.id}`, lastModified: p.created_at, changeFrequency: "weekly", priority: 0.7 });
    }
  }
  return out;
}
