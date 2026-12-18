// Adds catalogue items (lib/officialCatalog.ts) that the live Originalz store doesn't have yet, matched by name.
// Run: node --env-file=.env.local scripts/add-catalog-items.mjs [--dry]
import { createClient } from "@supabase/supabase-js";
import { IMG_BASE, RAW_PRODUCTS, officialLinkFor } from "../lib/officialCatalog.ts";

const dry = process.argv.includes("--dry");
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: t, error: te } = await db.from("tenants").select("id").eq("slug", "originalz").single();
if (te) throw te;
const { data: have, error: he } = await db.from("products").select("name").eq("tenant_id", t.id);
if (he) throw he;
const names = new Set(have.map((p) => p.name.toLowerCase()));
const rows = RAW_PRODUCTS.map((r, k) => ({ r, k })).filter(({ r }) => !names.has(r.name.toLowerCase())).map(({ r, k }) => {
  const sizes = r.sizes.split(",");
  const variants = r.v.map((line) => {
    const [code, color, imgs] = line.split("|");
    return { id: code, code, color, images: imgs.split(" ").map((p) => ({ url: IMG_BASE + p, official: true })), sizes, in_stock: true };
  });
  const link = officialLinkFor(variants[0].code, r.v[0].split("|")[2].split(" ")[0], r.uk);
  return {
    tenant_id: t.id, name: r.name, brand: "adidas", category: r.cat, audience: r.aud, price: r.price, compare_at_price: r.was,
    color: variants[0].color, sizes, description: r.desc, featured: Boolean(r.featured), variants, in_stock: true,
    is_original: true, official_status: "approved", official_product_url: link.url, official_source: link.source, sort: k,
  };
});
console.log(`${rows.length} new: ${rows.map((x) => x.name).join(", ")}`);
if (!dry && rows.length) {
  const { error } = await db.from("products").insert(rows);
  if (error) throw error;
  console.log("Inserted.");
}
