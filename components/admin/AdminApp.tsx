"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ProductArt from "../ProductArt";
import { LogoMark } from "../Logo";
import Assistant from "./Assistant";
import { blankProduct, ProductEditor, SettingsPanel, Switch, TeamPanel, Types } from "./Panels";
import type { Act, ActResult, AdminProduct, EditorData, HourRow, Settings, Team, TypeRow } from "./types";

type Section = { id: string; visible: boolean; label: string; hint: string };
type Change = { id: number; action: string; undone: boolean; created_at: string; who: string };
type Tab = "assistant" | "orders" | "products" | "types" | "homepage" | "settings" | "team" | "activity";
type OrderLine = { product_id: string; name: string; color: string; size: string; qty: number; price: number; image: string | null };
type Order = { id: string; ref: string; lines: OrderLine[]; total: string; customer: string; phone: string; channel: string; fulfilment: string; notes: string; status: "pending" | "confirmed" | "cancelled"; created_at: string; notify: string };
type Sales = { monthTotal: number; monthCount: number; allTotal: number; allCount: number; waitingTotal: number; waitingCount: number };
type Toast = { id: number; text: string; undo?: boolean; error?: boolean };
type ChatRow = { id: number; role: "user" | "assistant"; content: string; created_at: string };

/** Each tab and the permission it needs ("" = everyone). */
const TABS: { id: Tab; label: string; icon: string; need?: string; group: "Sell" | "Store" }[] = [
  { id: "assistant", group: "Sell", need: "assistant", label: "Assistant", icon: "M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" },
  { id: "orders", group: "Sell", need: "orders", label: "Orders", icon: "M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9zM9 8V6.5a3 3 0 0 1 6 0V8" },
  { id: "products", group: "Sell", need: "products", label: "Products", icon: "M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10" },
  { id: "types", group: "Store", need: "types", label: "Types", icon: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z" },
  { id: "homepage", group: "Store", need: "homepage", label: "Homepage", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { id: "settings", group: "Store", label: "Settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" },
  { id: "team", group: "Store", need: "team", label: "Team", icon: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.9M16 3.1a3.5 3.5 0 0 1 0 6.8" },
  { id: "activity", group: "Store", label: "Activity", icon: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" },
];

/** Actions "undo" can reverse (team changes and permanent deletes can't be undone). */
const UNDOABLE = new Set(["order_add", "set_stock", "set_price", "set_visible", "set_featured", "product_save", "order_status", "section_visible", "section_move",
  "type_add", "type_rename", "type_visible", "type_move", "type_delete", "settings_save", "hours_save"]);
const ROLE_NAME: Record<string, string> = { superadmin: "Platform admin", owner: "Owner", staff: "Staff" };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function AdminApp({ store, me, products, orders, sales, focusOrder, startTab, chat, aiReady, sections, types, brands, settings, hours, team, stores, changes }: {
  store: { id: string; name: string; slug: string; status: string; currency: string };
  me: { id: string; name: string; role: string; perms: string[] };
  products: AdminProduct[];
  orders: Order[];
  sales: Sales;
  focusOrder?: string;
  startTab?: string;
  chat: ChatRow[];
  aiReady: boolean;
  sections: Section[];
  types: TypeRow[];
  brands: string[];
  settings: Settings | null;
  hours: HourRow[];
  team: Team | null;
  stores: { id: string; name: string; slug: string; status: string }[];
  changes: Change[];
}) {
  const router = useRouter();
  const tabs = TABS.filter((t) => !t.need || me.perms.includes(t.need));
  const [tab, setTab] = useState<Tab>(focusOrder && tabs.some((t) => t.id === "orders") ? "orders" : tabs.find((t) => t.id === startTab)?.id ?? tabs[0]?.id ?? "activity");
  const [editId, setEditId] = useState("");
  const canUndo = me.perms.includes("settings");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busyAction, setBusyAction] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const newOrders = orders.filter((o) => o.status === "pending").length;
  // Phones: the first 4 tabs sit in the thumb zone; the rest go behind "More" (fewer choices, bigger targets).
  const hasMore = tabs.length > 5;
  const extraIds = new Set(hasMore ? tabs.slice(4).map((t) => t.id) : []);
  // The tab is in the address, so refresh stays put and the phone's Back button goes to the last tab, not out of the admin.
  const go = (t: Tab, edit = "") => {
    setEditId(edit);
    setMoreOpen(false);
    if (t !== tab) window.history.pushState(null, "", `/admin?tab=${t}`);
    setTab(t);
    window.scrollTo({ top: 0 });
  };
  useEffect(() => {
    const onBack = () => {
      const want = new URLSearchParams(window.location.search).get("tab");
      setEditId("");
      setTab(tabs.find((t) => t.id === want)?.id ?? tabs[0]?.id ?? "activity");
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  function toast(text: string, opts: Partial<Toast> = {}) {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, ...opts }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), opts.undo ? 7000 : 4000);
  }

  const act: Act = async (body, key) => {
    setBusyAction(key);
    try {
      const res = await fetch("/api/admin/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { window.location.assign("/admin/login"); return { ok: false }; }
      if (!res.ok) throw new Error(data.error || "That didn't work.");
      const changed = data.message !== "Nothing changed.";
      toast(data.message, { undo: changed && canUndo && UNDOABLE.has(String(body.type)) });
      router.refresh();
      return { ok: true, data: data.data } as ActResult;
    } catch (e) {
      toast(e instanceof Error ? e.message : "That didn't work. Check your connection.", { error: true });
      return { ok: false };
    } finally {
      setBusyAction("");
    }
  };

  async function switchStore(id: string) {
    if (!id || id === store.id) return;
    const res = await fetch("/api/platform/manage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tenantId: id }) });
    if (res.ok) window.location.assign("/admin");
    else toast("Couldn't switch store.", { error: true });
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    window.location.assign("/admin/login");
  }

  return (
    <div className="admin-shell">
      <header className="admin-top">
        <LogoMark size={36} spin={false} />
        <div className="admin-top-text">
          <strong>{store.name}{store.status === "suspended" && <> <span className="badge badge-accent">Paused</span></>}</strong>
          <span>{me.name} · {ROLE_NAME[me.role] ?? me.role}</span>
        </div>
        {me.role === "superadmin" && stores.length > 1 && (
          <label className="store-switch">
            <span className="sr-only">Store</span>
            <select value={store.id} onChange={(e) => void switchStore(e.target.value)}>
              {stores.map((x) => <option key={x.id} value={x.id}>{x.name}{x.status === "suspended" ? " (paused)" : ""}</option>)}
            </select>
          </label>
        )}
        {me.role === "superadmin" && <a className="btn btn-ghost btn-sm" href="/platform">Platform</a>}
        <a className="btn btn-ghost btn-sm" href={`/${store.slug}`} target="_blank" rel="noopener noreferrer">View store ↗</a>
        <button type="button" className="top-icon admin-logout" onClick={logout} aria-label="Log out" title="Log out">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </header>

      <nav className="admin-tabs" aria-label="Admin sections">
        {tabs.map((t, k) => (
          <div key={t.id} className={`admin-tab-wrap${extraIds.has(t.id) ? " is-extra" : ""}`}>
            {(k === 0 || tabs[k - 1].group !== t.group) && <p className="admin-nav-group">{t.group}</p>}
            <button type="button" className="admin-tab" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)}>
              <span className="admin-tab-icon">
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d={t.icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></svg>
                {t.id === "orders" && newOrders > 0 && <span className="tab-count" aria-label={`${newOrders} new`}>{newOrders}</span>}
              </span>
              <span className="admin-tab-label">{t.label}</span>
            </button>
          </div>
        ))}
        {hasMore && (
          <div className="admin-tab-wrap admin-more">
            <button type="button" className="admin-tab" aria-expanded={moreOpen} aria-current={extraIds.has(tab) ? "page" : undefined} onClick={() => setMoreOpen((o) => !o)}>
              <span className="admin-tab-icon"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg></span>
              <span className="admin-tab-label">More</span>
            </button>
          </div>
        )}
      </nav>

      {moreOpen && (
        <div className="sheet-scrim" onClick={() => setMoreOpen(false)}>
          <div className="sheet" role="dialog" aria-label="More sections" onClick={(e) => e.stopPropagation()}>
            <span className="sheet-grip" aria-hidden="true" />
            <div className="sheet-grid">
              {tabs.filter((t) => extraIds.has(t.id)).map((t) => (
                <button key={t.id} type="button" className="sheet-item" aria-current={tab === t.id ? "page" : undefined} onClick={() => go(t.id)}>
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={t.icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></svg>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="sheet-links">
              {me.role === "superadmin" && <a className="btn btn-ghost" href="/platform">Platform</a>}
              <a className="btn btn-ghost" href={`/${store.slug}`} target="_blank" rel="noopener noreferrer">View store ↗</a>
            </div>
          </div>
        </div>
      )}

      <main className={`admin-main${tab === "assistant" ? " is-chat" : ""}`}>
        {/* The assistant stays mounted so the conversation survives switching tabs. */}
        {me.perms.includes("assistant") && (
          <div hidden={tab !== "assistant"}>
            <Assistant store={store} me={me} products={products} orders={orders} changes={changes} sales={sales} history={chat} aiReady={aiReady}
              busyAction={busyAction} act={act} onChanged={() => router.refresh()} onEdit={(id) => go("products", id)} onOpenOrders={() => go("orders")} />
          </div>
        )}
        {tab === "orders" && <Orders orders={orders} sales={sales} products={products} busy={busyAction} act={act} focus={focusOrder} slug={store.slug} currency={store.currency} />}
        {tab === "products" && <Products key={editId} startId={editId} products={products} types={types} brands={brands} currency={store.currency} busy={busyAction} act={act} superadmin={me.role === "superadmin"} />}
        {tab === "types" && <Types types={types} busy={busyAction} act={act} />}
        {tab === "homepage" && <Homepage sections={sections} busy={busyAction} act={act} slug={store.slug} />}
        {tab === "settings" && <SettingsPanel settings={settings} hours={hours} act={act} />}
        {tab === "team" && team && <TeamPanel team={team} meId={me.id} busy={busyAction} act={act} />}
        {tab === "activity" && <Activity changes={changes} busy={busyAction} act={act} canUndo={canUndo} />}
      </main>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast${t.error ? " is-error" : ""}`}>
            {!t.error && <svg className="toast-check" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} /></svg>}
            <span>{t.text}</span>
            {t.undo && <button type="button" onClick={() => { setToasts((x) => x.filter((y) => y.id !== t.id)); void act({ type: "undo" }, "undo"); }}>Undo</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Products
type ProductFilter = "all" | "soldout" | "nosizes" | "sale";
const FILTERS: { id: ProductFilter; label: string; test: (p: AdminProduct) => boolean }[] = [
  { id: "all", label: "All", test: () => true },
  { id: "soldout", label: "Sold out", test: (p) => !p.inStock },
  { id: "nosizes", label: "No sizes set", test: (p) => !p.edit.sizes.length },
  { id: "sale", label: "On sale", test: (p) => p.wasPrice != null },
];

function Products({ startId, products, types, brands, currency, busy, act, superadmin }: {
  startId?: string; products: AdminProduct[]; types: TypeRow[]; brands: string[]; currency: string; busy: string; act: Act; superadmin: boolean;
}) {
  const [q, setQ] = useState("");
  const [view, setView] = useState<"shop" | "removed">("shop");
  const [editing, setEditing] = useState<EditorData | null>(() => products.find((p) => p.id === startId)?.edit ?? null);
  const [filter, setFilter] = useState<ProductFilter>("all");
  const [type, setType] = useState("");
  const [deleting, setDeleting] = useState<{ id: string; name: string; typed: string } | null>(null);
  const removed = products.filter((p) => !p.visible).length;
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return products
      .filter((p) => (view === "shop" ? p.visible : !p.visible))
      .filter((p) => FILTERS.find((f) => f.id === filter)!.test(p) && (!type || p.category === type))
      .filter((p) => !n || `${p.name} ${p.category} ${p.color} ${p.edit.variants.map((v) => `${v.color} ${v.code}`).join(" ")}`.toLowerCase().includes(n));
  }, [products, q, view, filter, type]);
  const inView = products.filter((p) => (view === "shop" ? p.visible : !p.visible) && (!type || p.category === type));

  if (editing) {
    return <ProductEditor key={editing.id ?? "new"} initial={editing} types={types} brands={brands} currency={currency} act={act}
      onClose={() => { setEditing(null); window.scrollTo({ top: 0 }); }} />;
  }

  return (
    <section aria-label="Products">
      <div className="admin-head">
        <h1>Products <span className="muted">({products.length - removed})</span></h1>
        <button type="button" className="btn btn-accent btn-sm add-product" onClick={() => setEditing(blankProduct(types[0]?.name ?? ""))}>＋ Add product</button>
      </div>
      <div className="admin-head">
        <div className="seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={view === "shop"} onClick={() => setView("shop")}>In the shop</button>
          <button type="button" aria-pressed={view === "removed"} onClick={() => setView("removed")}>Removed ({removed})</button>
        </div>
        <label className="field field-search">
          <span className="sr-only">Search products</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, colour, code…" />
        </label>
      </div>

      <div className="admin-filters" role="group" aria-label="Filter products">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label} <span>{inView.filter(f.test).length}</span></button>
        ))}
        <label><span className="sr-only">Product type</span>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All types</option>
            {types.filter((t) => t.count > 0).map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
          </select>
        </label>
      </div>

      {deleting && (
        <div className="danger-zone" role="alertdialog" aria-label="Delete permanently">
          <div>
            <strong>Delete “{deleting.name}” permanently?</strong>
            <p className="muted">This can&apos;t be undone. Past orders keep their own copy. Type DELETE to confirm.</p>
            <input className="confirm-input" aria-label="Type DELETE to confirm" value={deleting.typed} onChange={(e) => setDeleting({ ...deleting, typed: e.target.value })} />
          </div>
          <div className="row-actions-plain">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDeleting(null)}>Keep it</button>
            <button type="button" className="btn btn-ink btn-sm" disabled={deleting.typed !== "DELETE" || !!busy}
              onClick={async () => { const r = await act({ type: "product_delete_forever", productId: deleting.id, confirm: deleting.typed }, `del-${deleting.id}`); if (r.ok) setDeleting(null); }}>Delete forever</button>
          </div>
        </div>
      )}

      {!products.length ? (
        <div className="empty">
          <p className="empty-title">No products yet</p>
          <p>Press “Add product”, or send photos with the name, sizes and price to the Assistant.</p>
        </div>
      ) : (
        <ul className="product-rows">
          {shown.map((p) => (
            <li key={p.id} className={`product-row${p.visible ? "" : " is-hidden"}`}>
              <button type="button" className="row-main" onClick={() => setEditing(p.edit)} aria-label={`Edit ${p.name}`}>
                <span className="row-thumb" style={{ ["--tint" as string]: p.tint }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image ? <img src={p.image.url} alt="" loading="lazy" /> : <ProductArt kind={p.art} color={p.color} title="" />}
                </span>
                <span className="row-info">
                  <strong>{p.name}</strong>
                  <span className="muted">{p.category} · {p.edit.variants.length > 1 ? `${p.edit.variants.length} colours` : p.color || "1 colour"}</span>
                  <span className="row-price">
                    {currency}{p.price.toLocaleString("en-GH")}
                    {p.wasPrice && <s className="muted"> {currency}{p.wasPrice.toLocaleString("en-GH")}</s>}
                    {p.featured && <span className="badge badge-accent">Featured</span>}
                    {!p.inStock && <span className="badge badge-ink">Sold out</span>}
                  </span>
                </span>
                <span className="row-chev" aria-hidden="true">Edit ›</span>
              </button>
              <div className="row-actions">
                {p.visible ? (
                  <>
                    <Switch label="In stock" on={p.edit.inStock} disabled={busy === `stock-${p.id}`} onChange={(v) => act({ type: "set_stock", productId: p.id, inStock: v }, `stock-${p.id}`)} />
                    <button
                      type="button"
                      className={`star${p.featured ? " is-on" : ""}`}
                      aria-pressed={p.featured}
                      aria-label={p.featured ? "Remove from hero" : "Feature in hero"}
                      title={p.featured ? "Featured in the hero" : "Feature in the hero"}
                      disabled={busy === `feat-${p.id}`}
                      onClick={() => act({ type: "set_featured", productId: p.id, featured: !p.featured }, `feat-${p.id}`)}
                    >★</button>
                    <button type="button" className="btn-quiet-danger" disabled={busy === `vis-${p.id}`} onClick={() => act({ type: "set_visible", productId: p.id, visible: false }, `vis-${p.id}`)}>Remove</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-accent btn-sm" disabled={busy === `vis-${p.id}`} onClick={() => act({ type: "set_visible", productId: p.id, visible: true }, `vis-${p.id}`)}>Put back</button>
                    {superadmin && <button type="button" className="btn-quiet-danger" onClick={() => setDeleting({ id: p.id, name: p.name, typed: "" })}>Delete forever</button>}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {products.length > 0 && !shown.length && (
        <p className="muted">{q ? `Nothing matches “${q}”.` : filter !== "all" || type ? "Nothing here with that filter." : view === "removed" ? "Nothing removed. Removed items stay here so you can put them back." : "Everything is removed."}</p>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Homepage
function Homepage({ sections, busy, act, slug }: {
  sections: Section[]; busy: string; act: Act; slug: string;
}) {
  return (
    <section aria-label="Homepage sections">
      <div className="admin-head">
        <h1>Homepage sections</h1>
        <a className="link-arrow" href={`/${slug}`} target="_blank" rel="noopener noreferrer">Preview ↗</a>
      </div>
      <p className="muted">Turn sections on or off and change their order. Changes go live straight away, and you can undo them.</p>
      <ol className="section-rows">
        {sections.map((s, k) => (
          <li key={s.id} className={`section-row${s.visible ? "" : " is-off"}`}>
            <span className="section-n">{k + 1}</span>
            <div className="row-info">
              <strong>{s.label}</strong>
              <span className="muted">{s.hint}</span>
            </div>
            <div className="row-actions">
              <button type="button" className="icon-btn" aria-label={`Move ${s.label} up`} disabled={k === 0 || !!busy} onClick={() => act({ type: "section_move", section: s.id, move: "up" }, `mv-${s.id}`)}>↑</button>
              <button type="button" className="icon-btn" aria-label={`Move ${s.label} down`} disabled={k === sections.length - 1 || !!busy} onClick={() => act({ type: "section_move", section: s.id, move: "down" }, `mv-${s.id}`)}>↓</button>
              <Switch label="Show" on={s.visible} disabled={busy === `sec-${s.id}`} onChange={(v) => act({ type: "section_visible", section: s.id, visible: v }, `sec-${s.id}`)} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ---------------------------------------------------------------- Orders
function Orders({ orders, sales, products, busy, act, focus, slug, currency }: {
  orders: Order[]; sales: Sales; products: AdminProduct[]; busy: string; act: Act; focus?: string; slug: string; currency: string;
}) {
  const focused = focus ? orders.find((o) => o.ref === focus) : undefined;
  const [filter, setFilter] = useState<"pending" | "all">(focused && focused.status !== "pending" ? "all" : "pending");
  const [recording, setRecording] = useState(false);
  const shown = filter === "pending" ? orders.filter((o) => o.status === "pending") : orders;
  const fmt = (n: number) => `${currency}${n.toLocaleString("en-GH")}`;

  // Opened from an order link (/admin?order=REF): bring that order into view.
  useEffect(() => {
    if (focused) document.getElementById(`order-${focused.ref}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focused]);

  return (
    <section aria-label="Orders">
      <div className="admin-head">
        <h1>Orders</h1>
        <div className="seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={filter === "pending"} onClick={() => setFilter("pending")}>New ({orders.filter((o) => o.status === "pending").length})</button>
          <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All</button>
        </div>
      </div>
      <div className="sales-strip" aria-label="Sales">
        <div className="sales-stat is-main">
          <span className="sales-label">Sales this month</span>
          <strong>{fmt(sales.monthTotal)}</strong>
          <span className="muted small">{sales.monthCount} confirmed order{sales.monthCount === 1 ? "" : "s"}</span>
        </div>
        <div className="sales-stat">
          <span className="sales-label">Waiting to confirm</span>
          <strong>{fmt(sales.waitingTotal)}</strong>
          <span className="muted small">{sales.waitingCount} order{sales.waitingCount === 1 ? "" : "s"}</span>
        </div>
        <div className="sales-stat">
          <span className="sales-label">All-time sales</span>
          <strong>{fmt(sales.allTotal)}</strong>
          <span className="muted small">{sales.allCount} order{sales.allCount === 1 ? "" : "s"}</span>
        </div>
      </div>
      {recording ? (
        <RecordSale products={products} currency={currency} busy={busy} act={act} onDone={() => { setRecording(false); setFilter("all"); }} />
      ) : (
        <button type="button" className="btn btn-ink record-open" onClick={() => setRecording(true)}>＋ Record a WhatsApp or shop sale</button>
      )}
      <p className="muted">Website orders arrive here by themselves. Sold something in a WhatsApp chat or at the shop? Record it so it counts in your sales. Only confirmed orders count.</p>
      {focus && !focused && <p className="form-error">Order {focus} wasn&apos;t found in this store.</p>}
      {shown.length ? (
        <ul className="order-list">
          {shown.map((o) => {
            const wa = `https://wa.me/${o.phone}?text=${encodeURIComponent(`Hi ${o.customer}! About your order ${o.ref}: `)}`;
            const count = o.lines.reduce((n, l) => n + l.qty, 0);
            return (
              <li key={o.id} id={`order-${o.ref}`} className={`order-card is-${o.status}${focused?.id === o.id ? " is-focus" : ""}`}>
                <div className="order-top">
                  <strong className="order-ref">{o.ref}</strong>
                  <span className={`status status-${o.status}`}>{o.status === "pending" ? "New" : o.status}</span>
                  <span className="muted small">{o.channel} · {when(o.created_at)} · {count} item{count === 1 ? "" : "s"}</span>
                  <a className="order-link" href={`/${slug}/order/${o.ref}`} target="_blank" rel="noopener noreferrer">Order page ↗</a>
                </div>
                <ul className="order-lines">
                  {o.lines.map((l, k) => (
                    <li key={k} className="order-line">
                      <span className="order-line-thumb">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {l.image ? <img src={l.image} alt="" loading="lazy" /> : <span aria-hidden="true">👟</span>}
                      </span>
                      <span className="order-line-info">
                        <strong>{l.name}</strong>
                        <span className="muted">{[l.color, l.size && `Size ${l.size}`, `Qty ${l.qty}`].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="order-line-price">{fmt(l.price * l.qty)}</span>
                    </li>
                  ))}
                </ul>
                <div className="order-total"><span className="muted">Total</span><strong>{o.total}</strong></div>
                <div className="order-meta">
                  <span>👤 {o.customer}</span>
                  <a href={wa} target="_blank" rel="noopener noreferrer">💬 +{o.phone}</a>
                  <span>{o.fulfilment.startsWith("Delivery") ? "🚚" : "🏬"} {o.fulfilment}</span>
                </div>
                {o.notes && <p className="small">“{o.notes}”</p>}
                {o.notify && (
                  <a className={`btn btn-sm tell-btn${o.status === "confirmed" ? " is-confirmed" : ""}`} href={`https://wa.me/${o.phone}?text=${encodeURIComponent(o.notify)}`} target="_blank" rel="noopener noreferrer">
                    💬 Tell customer it&apos;s {o.status === "confirmed" ? "confirmed" : "cancelled"}
                  </a>
                )}
                {o.status === "pending" && (
                  <div className="row-actions">
                    <button type="button" className="btn btn-accent btn-sm" disabled={!!busy} onClick={() => act({ type: "order_status", orderId: o.id, status: "confirmed" }, `o-${o.id}`)}>Confirm</button>
                    <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => act({ type: "order_status", orderId: o.id, status: "cancelled" }, `o-${o.id}`)}>Cancel</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="empty"><p className="empty-title">{filter === "pending" ? "No new orders" : "No orders yet"}</p><p>New orders from the website show up here and on your WhatsApp.</p></div>
      )}
    </section>
  );
}

type SaleLine = { productId: string; variantId: string; size: string; qty: number; price: string };

/** Records a sale agreed outside the website so it shows in Orders and the totals. */
function RecordSale({ products, currency, busy, act, onDone }: { products: AdminProduct[]; currency: string; busy: string; act: Act; onDone: () => void }) {
  const live = useMemo(() => products.filter((p) => p.visible), [products]);
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<SaleLine[]>([]);
  const [form, setForm] = useState({ name: "", phone: "", source: "whatsapp" as "whatsapp" | "shop", fulfilment: "pickup" as "pickup" | "delivery", area: "", note: "", confirmed: true });
  const [error, setError] = useState("");
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const fmt = (n: number) => `${currency}${n.toLocaleString("en-GH")}`;
  const hits = q.trim().length < 2 ? [] : live.filter((p) => `${p.name} ${p.color} ${p.category}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6);
  const total = lines.reduce((n, l) => n + (Number(l.price) || 0) * l.qty, 0);

  function add(p: AdminProduct) {
    const v = p.edit.variants[0];
    setLines((ls) => [...ls, { productId: p.id, variantId: v?.id ?? "v1", size: p.edit.sizes.length === 1 ? p.edit.sizes[0] : "", qty: 1, price: String(p.price) }]);
    setQ("");
    setError("");
  }
  const patch = (k: number, x: Partial<SaleLine>) => setLines((ls) => ls.map((l, i) => (i === k ? { ...l, ...x } : l)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!lines.length) return setError("Search for the item you sold and tap it to add it.");
    const missing = lines.find((l) => (byId.get(l.productId)?.edit.sizes.length ?? 0) > 0 && !l.size);
    if (missing) return setError(`Pick a size for ${byId.get(missing.productId)?.name}.`);
    if (lines.some((l) => !(Number(l.price) >= 0) || l.price.trim() === "")) return setError("Enter the price you sold each item for.");
    setError("");
    const r = await act({ type: "order_add", lines, ...form }, "record-sale");
    if (r.ok) onDone();
  }

  return (
    <form className="record-sale card" onSubmit={save} aria-label="Record a sale">
      <div className="record-head">
        <h2>Record a sale</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDone}>Cancel</button>
      </div>

      <label className="ed-field">
        <span>Item sold</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search e.g. Samba, hoodie…" autoFocus />
      </label>
      {hits.length > 0 && (
        <ul className="record-hits">
          {hits.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => add(p)}>
                <span className="order-line-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.image ? <img src={p.image.url} alt="" loading="lazy" /> : <span aria-hidden="true">👟</span>}
                </span>
                <span className="order-line-info"><strong>{p.name}</strong><span className="muted">{fmt(p.price)}</span></span>
                <span className="record-add" aria-hidden="true">＋</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && !hits.length && <p className="muted small">No item matches “{q}”.</p>}

      {lines.length > 0 && (
        <ul className="record-lines">
          {lines.map((l, k) => {
            const p = byId.get(l.productId);
            if (!p) return null;
            const v = p.edit.variants.find((x) => x.id === l.variantId) ?? p.edit.variants[0];
            const thumb = p.colors.find((c) => c.id === l.variantId)?.thumb ?? p.image?.url ?? null;
            return (
              <li key={k} className="record-line">
                <div className="record-line-top">
                  <span className="order-line-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {thumb ? <img src={thumb} alt="" /> : <span aria-hidden="true">👟</span>}
                  </span>
                  <strong>{p.name}</strong>
                  <button type="button" className="btn-quiet-danger" onClick={() => setLines((ls) => ls.filter((_, i) => i !== k))} aria-label={`Remove ${p.name}`}>Remove</button>
                </div>
                <div className="record-line-fields">
                  {p.edit.variants.length > 1 && (
                    <label className="ed-field"><span>Colour</span>
                      <select value={l.variantId} onChange={(e) => patch(k, { variantId: e.target.value })}>
                        {p.edit.variants.map((x) => <option key={x.id} value={x.id}>{x.color || "Original"}</option>)}
                      </select>
                    </label>
                  )}
                  {p.edit.sizes.length > 0 && (
                    <label className="ed-field"><span>Size</span>
                      <select value={l.size} onChange={(e) => patch(k, { size: e.target.value })}>
                        <option value="">Pick…</option>
                        {p.edit.sizes.map((z) => <option key={z} value={z}>{z}{v && v.sizes.length && !v.sizes.includes(z) ? " (not in stock)" : ""}</option>)}
                      </select>
                    </label>
                  )}
                  <label className="ed-field record-qty"><span>Qty</span>
                    <input type="number" inputMode="numeric" min={1} max={20} value={l.qty} onChange={(e) => patch(k, { qty: Math.max(1, Math.min(20, Math.floor(Number(e.target.value) || 1))) })} />
                  </label>
                  <label className="ed-field"><span>Price each ({currency})</span>
                    <input type="text" inputMode="decimal" value={l.price} onChange={(e) => patch(k, { price: e.target.value })} />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="record-grid">
        <label className="ed-field"><span>Customer name <em className="muted">(optional)</em></span>
          <input value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="ed-field"><span>WhatsApp number <em className="muted">(optional)</em></span>
          <input type="tel" inputMode="tel" value={form.phone} maxLength={30} placeholder="024 123 4567" onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
      </div>
      <div className="record-grid">
        <div className="ed-field"><span>Sold on</span>
          <div className="seg" role="group" aria-label="Sold on">
            <button type="button" aria-pressed={form.source === "whatsapp"} onClick={() => setForm({ ...form, source: "whatsapp" })}>WhatsApp</button>
            <button type="button" aria-pressed={form.source === "shop"} onClick={() => setForm({ ...form, source: "shop", fulfilment: "pickup" })}>In the shop</button>
          </div>
        </div>
        <div className="ed-field"><span>Handover</span>
          <div className="seg" role="group" aria-label="Handover">
            <button type="button" aria-pressed={form.fulfilment === "pickup"} onClick={() => setForm({ ...form, fulfilment: "pickup" })}>Pickup</button>
            <button type="button" aria-pressed={form.fulfilment === "delivery"} onClick={() => setForm({ ...form, fulfilment: "delivery" })}>Delivery</button>
          </div>
        </div>
      </div>
      {form.fulfilment === "delivery" && (
        <label className="ed-field"><span>Delivery area</span>
          <input value={form.area} maxLength={80} placeholder="e.g. East Legon" onChange={(e) => setForm({ ...form, area: e.target.value })} />
        </label>
      )}
      <label className="ed-field"><span>Note <em className="muted">(optional)</em></span>
        <input value={form.note} maxLength={300} placeholder="e.g. Paid with MoMo" onChange={(e) => setForm({ ...form, note: e.target.value })} />
      </label>
      <label className="record-check">
        <input type="checkbox" checked={form.confirmed} onChange={(e) => setForm({ ...form, confirmed: e.target.checked })} />
        <span>Already agreed — count it as a sale now</span>
      </label>

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="record-foot">
        <span>Total <strong>{fmt(total)}</strong></span>
        <button type="submit" className="btn btn-accent" disabled={busy === "record-sale"}>{busy === "record-sale" ? "Saving…" : form.confirmed ? "Save sale" : "Save as new order"}</button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- Activity
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function Activity({ changes, busy, act, canUndo }: { changes: Change[]; busy: string; act: Act; canUndo: boolean }) {
  const next = changes.find((c) => !c.undone);
  const days: { day: string; rows: Change[] }[] = [];
  for (const c of changes) {
    const day = dayOf(c.created_at);
    if (days[days.length - 1]?.day !== day) days.push({ day, rows: [] });
    days[days.length - 1].rows.push(c);
  }
  return (
    <section aria-label="Activity">
      <div className="admin-head">
        <h1>Activity</h1>
      </div>
      <p className="muted">Every change to the store, newest first, from WhatsApp and from this panel.</p>
      {canUndo && next && (
        <div className="undo-card">
          <div>
            <strong>Latest: {next.action}</strong>
            <p className="muted">Undo reverses the latest change. Press again to go further back.</p>
          </div>
          <button type="button" className="btn btn-ink" disabled={busy === "undo"} onClick={() => act({ type: "undo" }, "undo")}>{busy === "undo" ? "Undoing…" : "Undo latest"}</button>
        </div>
      )}
      {changes.length ? days.map((d) => (
        <Fragment key={d.day}>
          <h2 className="activity-day">{d.day}</h2>
          <ul className="activity">
            {d.rows.map((c) => (
              <li key={c.id} className={c.undone ? "is-undone" : ""}>
                <span className="activity-dot" aria-hidden="true" />
                <div>
                  <strong>{c.action}</strong>
                  <span className="muted">{c.who} · {clock(c.created_at)}{c.undone ? " · undone" : ""}</span>
                </div>
              </li>
            ))}
          </ul>
        </Fragment>
      )) : (
        <div className="empty"><p className="empty-title">No changes yet</p><p>Changes made by chat or here will show up in this list.</p></div>
      )}
    </section>
  );
}
