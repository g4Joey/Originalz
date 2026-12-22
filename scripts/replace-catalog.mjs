// Makes the live Originalz store sell exactly what's in lib/officialCatalog.ts: adds missing items, then hides
// every other visible item (nothing is deleted; restore from /admin → Products → Removed). Each change is logged.
// Run: node --env-file=.env.local scripts/replace-catalog.mjs [--dry]
import { createClient } from "@supabase/supabase-js";
import { RAW_PRODUCTS, officialLinkFor, officialVariants, splitSizes } from "../lib/officialCatalog.ts";

const dry = process.argv.includes("--dry");
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = ({ data, error }) => { if (error) throw error; return data; };
const t = must(await db.from("tenants").select("id").eq("slug", "originalz").single());
const have = must(await db.from("products").select("*").eq("tenant_id", t.id));
const key = (s) => s.toLowerCase();
const wanted = new Set(RAW_PRODUCTS.map((r) => key(r.name)));
const names = new Set(have.map((p) => key(p.name)));
const log = async (rows) => rows.length && must(await db.from("change_log").insert(rows.map((r) => ({ tenant_id: t.id, actor_phone: "catalogue script", table_name: "products", ...r }))));

const add = RAW_PRODUCTS.map((r, k) => ({ r, k })).filter(({ r }) => !names.has(key(r.name))).map(({ r, k }) => {
  const variants = officialVariants(r);
  const link = officialLinkFor(variants[0].code, variants[0].images[0].url, r.site);
  return {
    tenant_id: t.id, name: r.name, brand: "adidas", category: r.cat, audience: r.aud, price: r.price, compare_at_price: r.was,
    color: variants[0].color, sizes: splitSizes(r.sizes), description: r.desc, featured: Boolean(r.featured), variants, in_stock: true,
    is_original: true, official_status: "approved", official_product_url: link.url, official_source: link.source, sort: k,
  };
});
const hide = have.filter((p) => p.visible && !wanted.has(key(p.name)));
const hiddenWanted = have.filter((p) => !p.visible && wanted.has(key(p.name)));
console.log(`Add ${add.length}: ${add.map((x) => x.name).join(", ")}\n\nHide ${hide.length}: ${hide.map((x) => x.name).join(", ")}`);
if (hiddenWanted.length) console.log(`\nAlready in the store but hidden (left as is): ${hiddenWanted.map((x) => x.name).join(", ")}`);
if (!dry) {
  if (add.length) {
    const made = must(await db.from("products").insert(add).select("*"));
    await log(made.map((p) => ({ action: `Added ${p.name}`, row_id: p.id, before: null, after: p })));
  }
  if (hide.length) {
    must(await db.from("products").update({ visible: false }).eq("tenant_id", t.id).in("id", hide.map((p) => p.id)));
    await log(hide.map((p) => ({ action: `Removed ${p.name}`, row_id: p.id, before: { visible: true }, after: { visible: false } })));
  }
  console.log("\nDone.");
}
