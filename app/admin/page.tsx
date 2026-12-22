import { redirect } from "next/navigation";
import Link from "next/link";
import { db, money, type Hours, type Product } from "@/lib/db";
import { customerUpdateMessage, orderItems, orderLink, orderRef, salesSummary, withImages } from "@/lib/orders";
import { headers } from "next/headers";
import { businessMonthStart } from "@/lib/validate";
import { can, getAdmin, getSession, permissionsFor } from "@/lib/auth";
import { listChanges } from "@/lib/changes";
import { toCard } from "@/lib/cards";
import { normalizeSections, SECTION_DEFS } from "@/lib/sections";
import { normalizeCategories } from "@/lib/categories";
import { toEditor } from "@/lib/productEditor";
import { aiReady, recentChat } from "@/lib/ai";
import AdminApp from "@/components/admin/AdminApp";
import { LogoMark } from "@/components/Logo";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ order?: string; tab?: string }> }) {
  const startTab = String((await searchParams).tab ?? "");
  const focusOrder = String((await searchParams).order ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  if (!process.env.SUPABASE_URL || !process.env.SESSION_SECRET) {
    return (
      <main className="admin-login">
        <div className="login-card">
          <LogoMark size={64} />
          <h1>Admin isn&apos;t connected yet</h1>
          <p className="muted">
            Add <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code> and <code>SESSION_SECRET</code> to <code>.env.local</code>,
            run the database setup, then create a login with <code>npm run create-admin</code>.
          </p>
          <Link className="btn btn-accent" href="/">View the demo store</Link>
        </div>
      </main>
    );
  }
  const s = await getSession();
  if (!s) {
    // A platform admin with no stores yet goes to the console to create one.
    const me = await getAdmin();
    redirect(me?.role === "superadmin" ? "/platform" : focusOrder ? `/admin/login?order=${focusOrder}` : "/admin/login");
  }
  const t = s.tenant;
  const isSuper = s.admin.role === "superadmin";

  const [{ data: rows }, changes, { data: admins }, { data: orderRows }, { data: hourRows }, { data: numbers }, { data: stores }, { data: saleRows }, chat] = await Promise.all([
    db().from("products").select("*").eq("tenant_id", t.id).order("created_at", { ascending: false }).limit(500),
    listChanges(t, 60),
    db().from("admins").select("id, name, email, phone, role, created_at").eq("tenant_id", t.id).order("created_at"),
    db().from("orders").select("*, products(name, price)").eq("tenant_id", t.id).order("created_at", { ascending: false }).limit(80),
    db().from("hours").select("*").eq("tenant_id", t.id),
    db().from("owner_numbers").select("phone, name").eq("tenant_id", t.id),
    isSuper ? db().from("tenants").select("id, name, slug, status").order("name") : Promise.resolve({ data: [] }),
    // Light rows for the sales totals (all orders, not just the 80 shown).
    can(s.admin, "orders")
      ? db().from("orders").select("status, total, created_at, items, product_id, qty, products(price)").eq("tenant_id", t.id).neq("status", "cancelled").limit(10000)
      : Promise.resolve({ data: [] }),
    can(s.admin, "assistant") ? recentChat(t.id, s.actor) : Promise.resolve([]),
  ]);


  const list = (rows ?? []) as Product[];
  const byId = new Map(list.map((p) => [p.id, p]));
  // Site address for order links in "Tell customer" messages.
  const h = await headers();
  const origin = process.env.PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "localhost:3000"}`;
  const orders = (orderRows ?? []).map((o) => ({
    id: o.id as string,
    ref: orderRef(o),
    lines: withImages(t, orderItems(o), byId, 160),
    total: money(o.total != null ? Number(o.total) : orderItems(o).reduce((n, l) => n + l.price * l.qty, 0)),
    customer: o.customer_name as string,
    phone: o.customer_phone as string,
    channel: o.channel as string,
    fulfilment: o.fulfilment === "delivery" ? `Delivery · ${[o.delivery_area, o.address].filter(Boolean).join(", ")}` : "Pickup",
    notes: (o.notes as string) || "",
    status: o.status as "pending" | "confirmed" | "cancelled",
    created_at: o.created_at as string,
    // Ready-made WhatsApp message for the owner to send from their own phone.
    notify: o.customer_phone && (o.status === "confirmed" || o.status === "cancelled")
      ? customerUpdateMessage({
          store: t.name, ref: orderRef(o), status: o.status, name: o.customer_name ?? "", lines: orderItems(o),
          total: o.total != null ? Number(o.total) : orderItems(o).reduce((n, l) => n + l.price * l.qty, 0),
          fulfilment: o.fulfilment, link: orderLink(origin, t, orderRef(o)),
        })
      : "",
  }));
  const products = list.map((p) => ({ ...toCard(t, p), visible: p.visible, edit: toEditor(p) }));
  const counts = new Map<string, number>();
  for (const p of list) counts.set(p.category.toLowerCase(), (counts.get(p.category.toLowerCase()) ?? 0) + 1);
  const types = normalizeCategories(t.categories, list.map((p) => p.category)).map((c) => ({ ...c, count: counts.get(c.name.toLowerCase()) ?? 0 }));

  const hours = [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    const h = ((hourRows ?? []) as Hours[]).find((x) => x.weekday === weekday);
    return { weekday, open_time: h?.open_time ?? "09:00", close_time: h?.close_time ?? "18:00", closed: h ? h.closed : true };
  });

  const names: Record<string, string> = {};
  for (const a of admins ?? []) {
    names[`admin:${a.id}`] = a.name;
    if (a.phone) names[a.phone] = a.name;
  }
  for (const n of numbers ?? []) if (n.name && !names[n.phone]) names[n.phone] = n.name;
  if (isSuper) names[`admin:${s.admin.id}`] = s.admin.name;
  if (s.admin.phone) names[s.admin.phone] = s.admin.name;

  return (
    <AdminApp
      store={{ id: t.id, name: t.name, slug: t.slug, status: t.status, currency: process.env.CURRENCY_SYMBOL || "GH₵" }}
      me={{ id: s.admin.id, name: s.admin.name, role: s.admin.role, perms: permissionsFor(s.admin) }}
      products={products}
      orders={orders}
      sales={salesSummary((saleRows ?? []) as unknown as Parameters<typeof salesSummary>[0], businessMonthStart())}
      focusOrder={focusOrder}
      startTab={startTab}
      chat={chat}
      aiReady={aiReady()}
      sections={normalizeSections(t.sections).map((x) => ({ ...x, ...SECTION_DEFS.find((d) => d.id === x.id)! }))}
      types={types}
      brands={[...new Set(list.map((p) => p.brand).filter(Boolean))]}
      settings={can(s.admin, "settings") ? {
        name: t.name, tagline: t.tagline, about: t.about, address: t.address, phone: t.phone,
        whatsapp_display: t.whatsapp_display, delivery_info: t.delivery_info,
        banner_text: t.banner_text, banner_active: t.banner_active, theme_color: t.theme_color,
      } : null}
      hours={hours}
      team={can(s.admin, "team") ? {
        admins: (admins ?? []).map((a) => ({ id: a.id as string, name: a.name as string, email: a.email as string, phone: (a.phone as string) || "", role: a.role as string })),
        numbers: (numbers ?? []).map((n) => ({ phone: n.phone as string, name: (n.name as string) || "" })),
      } : null}
      stores={(stores ?? []) as { id: string; name: string; slug: string; status: string }[]}
      changes={changes.map((c) => ({ ...c, who: names[c.actor_phone] ?? (c.actor_phone.startsWith("admin:") ? "Admin" : /^\d+$/.test(c.actor_phone) ? `+${c.actor_phone}` : c.actor_phone) }))}
    />
  );
}
