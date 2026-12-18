"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogoMark } from "../Logo";
import type { StoreRow } from "@/lib/platform";

const MODES = [
  { id: "off", label: "Own photos only" },
  { id: "link_only", label: "Own photos + brand link" },
  { id: "image_and_link", label: "Official brand photos + link" },
];

export default function PlatformApp({ me, stores }: { me: { name: string }; stores: StoreRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", plan: "basic", whatsapp: "", tagline: "", theme_color: "#111111" });
  const [slugTouched, setSlugTouched] = useState(false);

  async function post(url: string, body: Record<string, unknown>, key: string) {
    setBusy(key);
    setMsg(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { window.location.assign("/admin/login"); return null; }
      if (!res.ok) throw new Error(data.error || "That didn't work.");
      return data;
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "That didn't work.", error: true });
      return null;
    } finally {
      setBusy("");
    }
  }

  async function update(id: string, patch: Record<string, unknown>) {
    const data = await post("/api/platform/action", { type: "store_update", tenantId: id, ...patch }, `u-${id}`);
    if (data) { setMsg({ text: data.message }); router.refresh(); }
  }

  async function manage(id: string) {
    const data = await post("/api/platform/manage", { tenantId: id }, `m-${id}`);
    if (data) window.location.assign("/admin");
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    window.location.assign("/admin/login");
  }

  const autoSlug = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

  return (
    <div className="admin-shell platform">
      <header className="admin-top">
        <LogoMark size={36} spin={false} />
        <div className="admin-top-text">
          <strong>Platform</strong>
          <span>{me.name} · Platform admin</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
      </header>

      <main className="admin-main">
        <div className="admin-head"><h1>Stores <span className="muted">({stores.length})</span></h1></div>
        {msg && <p className={msg.error ? "form-error" : "form-ok"} role={msg.error ? "alert" : "status"}>{msg.text}</p>}

        {stores.length ? (
          <ul className="store-cards">
            {stores.map((s) => (
              <li key={s.id} className={`store-card${s.status === "suspended" ? " is-off" : ""}`}>
                <div className="store-card-top">
                  <div className="row-info">
                    <strong>{s.name}</strong>
                    <a className="muted" href={`/${s.slug}`} target="_blank" rel="noopener noreferrer">/{s.slug} ↗</a>
                  </div>
                  <button type="button" className="btn btn-accent btn-sm" disabled={!!busy} onClick={() => manage(s.id)}>Manage</button>
                </div>
                <dl className="store-stats">
                  <div><dt>Items live</dt><dd>{s.products}</dd></div>
                  <div><dt>New orders</dt><dd>{s.pendingOrders}</dd></div>
                  <div><dt>Orders (30 days)</dt><dd>{s.orders30}</dd></div>
                  <div><dt>Logins</dt><dd>{s.admins}</dd></div>
                </dl>
                <div className="store-controls">
                  <label className="ed-field"><span>Plan</span>
                    <select value={s.plan} disabled={!!busy} onChange={(e) => update(s.id, { plan: e.target.value })}>
                      <option value="basic">Basic: owner edits by WhatsApp</option>
                      <option value="pro">Pro: + AI customer assistant</option>
                    </select>
                  </label>
                  <label className="ed-field"><span>Brand photos</span>
                    <select value={s.official_media_mode} disabled={!!busy} onChange={(e) => update(s.id, { official_media_mode: e.target.value })}>
                      {MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                    </select>
                  </label>
                  <label className="ed-field"><span>Status</span>
                    <select value={s.status} disabled={!!busy} onChange={(e) => update(s.id, { status: e.target.value })}>
                      <option value="active">Live</option>
                      <option value="suspended">Paused (shop offline, owner can&apos;t log in)</option>
                    </select>
                  </label>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty"><p className="empty-title">No stores yet</p><p>Create the first one below.</p></div>
        )}

        <form className="ed-card" onSubmit={async (e) => {
          e.preventDefault();
          const data = await post("/api/platform/action", { type: "store_create", ...form }, "create");
          if (data) {
            setMsg({ text: data.message });
            setForm({ name: "", slug: "", plan: "basic", whatsapp: "", tagline: "", theme_color: "#111111" });
            setSlugTouched(false);
            router.refresh();
          }
        }}>
          <h2 className="ed-title">New store</h2>
          <label className="ed-field"><span>Store name</span>
            <input value={form.name} maxLength={60} required onChange={(e) => setForm({ ...form, name: e.target.value, slug: slugTouched ? form.slug : autoSlug(e.target.value) })} />
          </label>
          <label className="ed-field"><span>Web address</span>
            <input value={form.slug} maxLength={40} required onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: e.target.value.toLowerCase() }); }} placeholder="osu-threads" />
          </label>
          <label className="ed-field"><span>Owner&apos;s WhatsApp</span>
            <input value={form.whatsapp} inputMode="tel" onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="024 123 4567" />
          </label>
          <label className="ed-field"><span>Plan</span>
            <select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
              <option value="basic">Basic</option>
              <option value="pro">Pro</option>
            </select>
          </label>
          <label className="ed-field ed-wide"><span>Tagline</span>
            <input value={form.tagline} maxLength={120} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
          </label>
          <label className="ed-field ed-color"><span>Brand colour</span>
            <input type="color" value={form.theme_color} onChange={(e) => setForm({ ...form, theme_color: e.target.value })} />
          </label>
          <p className="muted small ed-wide">The WhatsApp number is allowed to edit the store. Hours start as Mon–Sat 9–19, Sun 12–17. Then press Manage to add products and a login for the owner under Team.</p>
          <div className="ed-wide"><button type="submit" className="btn btn-accent" disabled={busy === "create" || !form.name.trim() || !form.slug.trim()}>{busy === "create" ? "Creating…" : "Create store"}</button></div>
        </form>
      </main>
    </div>
  );
}
