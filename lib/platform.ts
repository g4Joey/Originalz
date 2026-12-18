/**
 * The /platform console: superadmins only. Create stores, change plan / status / official-photo mode,
 * and pick which store /admin works on. Changes are recorded in the store's Activity (not undoable).
 */
import { db, safeColor, type Tenant } from "./db";
import type { Admin } from "./auth";
import { logChange, refreshSite } from "./changes";
import { text } from "./validate";
import { normalizePhone } from "./phone";

/** Paths a store slug must never take (they're real pages). */
const RESERVED = new Set(["admin", "platform", "api", "_next", "p", "bag", "login", "static", "public", "robots.txt", "sitemap.xml", "icon.svg"]);

export const cleanSlug = (v: unknown): string => {
  const s = String(v ?? "").trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(s)) throw new Error("Web address: 2–40 lowercase letters, numbers and dashes, e.g. osu-threads.");
  if (s.length < 2 || RESERVED.has(s)) throw new Error(`"${s}" can't be used as a web address.`);
  return s;
};

const DEFAULT_HOURS = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday, open_time: weekday === 0 ? "12:00" : "09:00", close_time: weekday === 0 ? "17:00" : "19:00", closed: false,
}));

type A = Record<string, unknown> & { type?: string };
const actor = (a: Admin) => `admin:${a.id}`;

async function tenantById(id: unknown): Promise<Tenant> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Unknown store");
  const { data } = await db().from("tenants").select("*").eq("id", id).maybeSingle();
  if (!data) throw new Error("Unknown store");
  return data as Tenant;
}

export async function runPlatformAction(me: Admin, a: A): Promise<{ message: string; data?: unknown }> {
  if (me.role !== "superadmin") throw new Error("Platform admins only.");
  switch (a?.type) {
    case "store_create": {
      const name = text(a.name, "Store name", 60);
      const slug = cleanSlug(a.slug);
      const plan = a.plan === "pro" ? "pro" : "basic";
      const wa = a.whatsapp ? normalizePhone(String(a.whatsapp)) : "";
      if (a.whatsapp && !wa) throw new Error("That WhatsApp number doesn't look right.");
      const { data: taken } = await db().from("tenants").select("id").eq("slug", slug).maybeSingle();
      if (taken) throw new Error(`/${slug} is already taken.`);
      const row = {
        slug, name, plan,
        tagline: text(a.tagline, "Tagline", 120, false),
        whatsapp_display: wa,
        phone: wa ? `+${wa}` : "",
        theme_color: safeColor(String(a.theme_color ?? ""), "#111111"),
      };
      const { data: t, error } = await db().from("tenants").insert(row).select("*").single();
      if (error || !t) throw new Error("Couldn't create the store.");
      await db().from("hours").insert(DEFAULT_HOURS.map((h) => ({ ...h, tenant_id: t.id })));
      if (wa) await db().from("owner_numbers").upsert({ tenant_id: t.id, phone: wa, name: "Owner" });
      await logChange(t as Tenant, actor(me), `Store created by ${me.name} (${plan})`, "platform", t.id, null, row);
      return { message: `Created /${slug}. Open it with Manage to add products and an owner login.`, data: { id: t.id, slug } };
    }
    case "store_update": {
      const t = await tenantById(a.tenantId);
      const patch: Partial<Tenant> = {};
      if (a.plan !== undefined) {
        if (a.plan !== "basic" && a.plan !== "pro") throw new Error("Plan must be basic or pro.");
        patch.plan = a.plan;
      }
      if (a.status !== undefined) {
        if (a.status !== "active" && a.status !== "suspended") throw new Error("Unknown status.");
        patch.status = a.status;
      }
      if (a.official_media_mode !== undefined) {
        if (!["off", "link_only", "image_and_link"].includes(String(a.official_media_mode))) throw new Error("Unknown photo mode.");
        patch.official_media_mode = a.official_media_mode as Tenant["official_media_mode"];
      }
      const keys = (Object.keys(patch) as (keyof Tenant)[]).filter((k) => patch[k] !== t[k]);
      if (!keys.length) return { message: "Nothing changed." };
      const before = Object.fromEntries(keys.map((k) => [k, t[k]]));
      const after = Object.fromEntries(keys.map((k) => [k, patch[k]]));
      const { error } = await db().from("tenants").update(after).eq("id", t.id);
      if (error) throw new Error("Couldn't save that.");
      const what = keys.map((k) => `${k.replace(/_/g, " ")} → ${String(patch[k]).replace(/_/g, " ")}`).join(", ");
      await logChange(t, actor(me), `Platform: ${what}`, "platform", t.id, before, after);
      refreshSite(t);
      return { message: `${t.name}: ${what}.` };
    }
    default:
      throw new Error("Unknown action");
  }
}

export type StoreRow = {
  id: string; slug: string; name: string; plan: string; status: string; official_media_mode: string;
  products: number; pendingOrders: number; orders30: number; admins: number; created_at: string;
};

export async function listStores(): Promise<StoreRow[]> {
  const { data: tenants } = await db().from("tenants").select("id, slug, name, plan, status, official_media_mode, created_at").order("created_at");
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  return Promise.all(
    (tenants ?? []).map(async (t) => {
      const [p, po, o30, ad] = await Promise.all([
        db().from("products").select("id", { count: "exact", head: true }).eq("tenant_id", t.id).eq("visible", true),
        db().from("orders").select("id", { count: "exact", head: true }).eq("tenant_id", t.id).eq("status", "pending"),
        db().from("orders").select("id", { count: "exact", head: true }).eq("tenant_id", t.id).gte("created_at", since),
        db().from("admins").select("id", { count: "exact", head: true }).eq("tenant_id", t.id),
      ]);
      return { ...t, products: p.count ?? 0, pendingOrders: po.count ?? 0, orders30: o30.count ?? 0, admins: ad.count ?? 0 } as StoreRow;
    }),
  );
}
