"use client";

import { useState } from "react";
import type { Act, EditorData, EditorVariant, HourRow, Settings, Team, TypeRow } from "./types";

const AUDIENCE_OPTIONS = [
  { id: "unisex", label: "Everyone (men + women)" },
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
  { id: "kids", label: "Kids" },
];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const splitList = (s: string) => [...new Set(s.split(/[,;/|]/).map((x) => x.trim()).filter(Boolean))];

export function Switch({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden="true"><span className="switch-knob" /></span>
      <span className="switch-label">{label}</span>
    </label>
  );
}

// ================================================================ Product editor
const blankVariant = (): EditorVariant => ({ color: "", code: "", sizes: [], inStock: true, images: [] });
export const blankProduct = (category = ""): EditorData => ({
  name: "", brand: "adidas", category, audience: "unisex", price: 0, wasPrice: null, description: "",
  isOriginal: true, featured: false, visible: true, inStock: true, sizes: [], variants: [blankVariant()],
});

export function ProductEditor({ initial, types, brands, currency, act, onClose }: {
  initial: EditorData; types: TypeRow[]; brands: string[]; currency: string; act: Act; onClose: () => void;
}) {
  const [p, setP] = useState<EditorData>(initial);
  const [sizesText, setSizesText] = useState(initial.sizes.join(", "));
  const [priceText, setPriceText] = useState(initial.price ? String(initial.price) : "");
  const [wasText, setWasText] = useState(initial.wasPrice != null ? String(initial.wasPrice) : "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");
  const isNew = !initial.id;
  const sizes = splitList(sizesText);

  const set = <K extends keyof EditorData>(k: K, v: EditorData[K]) => setP((x) => ({ ...x, [k]: v }));
  const setV = (i: number, patch: Partial<EditorVariant>) =>
    setP((x) => ({ ...x, variants: x.variants.map((v, k) => (k === i ? { ...v, ...patch } : v)) }));
  const moveV = (i: number, d: -1 | 1) =>
    setP((x) => {
      const vs = [...x.variants];
      const j = i + d;
      if (j < 0 || j >= vs.length) return x;
      [vs[i], vs[j]] = [vs[j], vs[i]];
      return { ...x, variants: vs };
    });

  async function upload(i: number, files: FileList | null) {
    if (!files) return;
    setError("");
    for (const file of Array.from(files).slice(0, 10)) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setError("Photos must be JPG, PNG or WEBP."); continue; }
      if (file.size > 8 * 1024 * 1024) { setError("Each photo can be at most 8 MB."); continue; }
      setUploading((n) => n + 1);
      try {
        const fd = new FormData();
        fd.append("photo", file);
        const res = await fetch("/api/admin/upload?for=editor", { method: "POST", body: fd });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) return window.location.assign("/admin/login");
        if (!res.ok) throw new Error(data.error || "Upload failed");
        setP((x) => ({ ...x, variants: x.variants.map((v, k) => (k === i ? { ...v, images: [...v.images, { url: data.url, official: false }] } : v)) }));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const body: EditorData = {
      ...p,
      price: Number(priceText.replace(/[^\d.]/g, "")),
      wasPrice: wasText.trim() ? Number(wasText.replace(/[^\d.]/g, "")) : null,
      sizes,
      variants: p.variants.map((v) => ({ ...v, sizes: sizes.length ? v.sizes.filter((s) => sizes.includes(s)) : [] })),
    };
    if (!body.name.trim()) return setError("Give the item a name.");
    if (!body.category.trim()) return setError("Choose a product type.");
    if (!(body.price > 0)) return setError("Enter the price.");
    if (body.variants.some((v) => !v.color.trim())) return setError("Every colour needs a name, e.g. White / Black.");
    setSaving(true);
    const r = await act({ type: "product_save", product: body }, "product_save");
    setSaving(false);
    if (r.ok) onClose();
  }

  return (
    <form className="editor" onSubmit={save} noValidate>
      <div className="admin-head">
        <h1>{isNew ? "Add product" : "Edit product"}</h1>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
      </div>

      <fieldset className="ed-card">
        <legend className="ed-title">Basics</legend>
        <label className="ed-field ed-wide"><span>Name</span>
          <input value={p.name} maxLength={120} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Samba OG" required />
        </label>
        <label className="ed-field"><span>Brand</span>
          <input value={p.brand} maxLength={60} list="ed-brands" onChange={(e) => set("brand", e.target.value)} />
          <datalist id="ed-brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
        </label>
        <label className="ed-field"><span>Product type</span>
          <input value={p.category} maxLength={40} list="ed-types" onChange={(e) => set("category", e.target.value)} placeholder="e.g. Sneakers" required />
          <datalist id="ed-types">{types.map((t) => <option key={t.name} value={t.name} />)}</datalist>
        </label>
        <label className="ed-field"><span>For</span>
          <select value={p.audience} onChange={(e) => set("audience", e.target.value)}>
            {AUDIENCE_OPTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
        <label className="ed-field"><span>Price ({currency})</span>
          <input inputMode="decimal" value={priceText} onChange={(e) => setPriceText(e.target.value)} placeholder="1450" required />
        </label>
        <label className="ed-field"><span>Was ({currency}) <em>only if on sale</em></span>
          <input inputMode="decimal" value={wasText} onChange={(e) => setWasText(e.target.value)} placeholder="Leave empty" />
        </label>
        <label className="ed-field ed-wide"><span>Sizes (full range, comma separated)</span>
          <input value={sizesText} onChange={(e) => setSizesText(e.target.value)} placeholder="40, 41, 42, 43 or S, M, L" />
        </label>
        <label className="ed-field ed-wide"><span>Description</span>
          <textarea value={p.description} maxLength={800} rows={4} onChange={(e) => set("description", e.target.value)} />
        </label>
        <div className="ed-switches ed-wide">
          <Switch label="Genuine / original item" on={p.isOriginal} onChange={(v) => set("isOriginal", v)} />
          <Switch label="In stock" on={p.inStock} onChange={(v) => set("inStock", v)} />
          <Switch label="On the site" on={p.visible} onChange={(v) => set("visible", v)} />
          <Switch label="Featured" on={p.featured} onChange={(v) => set("featured", v)} />
        </div>
      </fieldset>

      {p.variants.map((v, i) => (
        <fieldset key={i} className="ed-card">
          <legend className="ed-title">Colour {i + 1}{i === 0 ? " (main)" : ""}</legend>
          <label className="ed-field"><span>Colour name</span>
            <input value={v.color} maxLength={60} onChange={(e) => setV(i, { color: e.target.value })} placeholder="e.g. Cloud White / Core Black" />
          </label>
          <label className="ed-field"><span>Article code <em>optional</em></span>
            <input value={v.code} maxLength={16} onChange={(e) => setV(i, { code: e.target.value.toUpperCase() })} placeholder="e.g. B75806" />
          </label>
          {sizes.length > 0 && (
            <div className="ed-wide">
              <span className="ed-label">Sizes in stock for this colour</span>
              <div className="ed-sizes" role="group" aria-label={`Sizes in stock, colour ${i + 1}`}>
                {sizes.map((s) => {
                  const on = v.sizes.includes(s);
                  return (
                    <button key={s} type="button" className={`ed-size${on ? " is-on" : ""}`} aria-pressed={on}
                      onClick={() => setV(i, { sizes: on ? v.sizes.filter((x) => x !== s) : [...v.sizes, s] })}>{s}</button>
                  );
                })}
                <button type="button" className="ed-link" onClick={() => setV(i, { sizes: v.sizes.length === sizes.length ? [] : [...sizes] })}>
                  {v.sizes.length === sizes.length ? "None" : "All"}
                </button>
              </div>
            </div>
          )}
          <div className="ed-wide">
            <span className="ed-label">Photos (first one is the main photo)</span>
            <div className="ed-photos">
              {v.images.map((im, k) => (
                <figure key={im.url} className="ed-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.url} alt={`Photo ${k + 1}`} />
                  {im.official && <figcaption>Official</figcaption>}
                  <div className="ed-photo-tools">
                    {k > 0 && <button type="button" aria-label="Make this the main photo" title="Make main"
                      onClick={() => setV(i, { images: [im, ...v.images.filter((_, j) => j !== k)] })}>★</button>}
                    <button type="button" aria-label="Remove photo" onClick={() => setV(i, { images: v.images.filter((_, j) => j !== k) })}>✕</button>
                  </div>
                </figure>
              ))}
              <label className="ed-add-photo">
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { void upload(i, e.target.files); e.target.value = ""; }} />
                <span aria-hidden="true">＋</span> Add photos
              </label>
            </div>
            {p.isOriginal && <OfficialImageInput onAdd={(url) => setV(i, { images: [...v.images, { url, official: true }] })} brand={p.brand} />}
          </div>
          <div className="ed-row-actions ed-wide">
            <Switch label="This colour in stock" on={v.inStock} onChange={(val) => setV(i, { inStock: val })} />
            <span className="ed-spacer" />
            <button type="button" className="icon-btn" aria-label="Move colour up" disabled={i === 0} onClick={() => moveV(i, -1)}>↑</button>
            <button type="button" className="icon-btn" aria-label="Move colour down" disabled={i === p.variants.length - 1} onClick={() => moveV(i, 1)}>↓</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={p.variants.length === 1}
              onClick={() => setP((x) => ({ ...x, variants: x.variants.filter((_, k) => k !== i) }))}>Remove colour</button>
          </div>
        </fieldset>
      ))}
      <button type="button" className="btn btn-ghost" disabled={p.variants.length >= 20}
        onClick={() => setP((x) => ({ ...x, variants: [...x.variants, { ...blankVariant(), sizes: [...sizes] }] }))}>＋ Add another colour</button>

      <div className="ed-savebar">
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-accent btn-lg" disabled={saving || uploading > 0}>
          {uploading ? "Uploading photos…" : saving ? "Saving…" : isNew ? "Add to shop" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function OfficialImageInput({ onAdd, brand }: { onAdd: (url: string) => void; brand: string }) {
  const [url, setUrl] = useState("");
  return (
    <div className="ed-official">
      <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder={`Paste an official ${brand || "brand"} image link (https://…)`} aria-label="Official image link" />
      <button type="button" className="btn btn-ghost btn-sm" disabled={!/^https:\/\/\S+$/.test(url.trim())} onClick={() => { onAdd(url.trim()); setUrl(""); }}>Add</button>
    </div>
  );
}

// ================================================================ Product types
export function Types({ types, busy, act }: { types: TypeRow[]; busy: string; act: Act }) {
  const [name, setName] = useState("");
  const [renaming, setRenaming] = useState<{ from: string; to: string } | null>(null);
  return (
    <section aria-label="Product types">
      <div className="admin-head"><h1>Product types</h1></div>
      <p className="muted">The groups your items are sorted into (Sneakers, Hoodies…). Their order here is the order in the shop. Hiding a type hides its items too.</p>
      <form className="inline-form" onSubmit={async (e) => { e.preventDefault(); const r = await act({ type: "type_add", name }, "type_add"); if (r.ok) setName(""); }}>
        <label className="sr-only" htmlFor="new-type">New product type</label>
        <input id="new-type" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="New type, e.g. Caps" />
        <button type="submit" className="btn btn-accent btn-sm" disabled={!name.trim() || busy === "type_add"}>Add</button>
      </form>
      {types.length ? (
        <ol className="section-rows">
          {types.map((t, k) => (
            <li key={t.name} className={`section-row${t.visible ? "" : " is-off"}`}>
              <span className="section-n">{k + 1}</span>
              <div className="row-info">
                {renaming?.from === t.name ? (
                  <form className="inline-form" onSubmit={async (e) => { e.preventDefault(); const r = await act({ type: "type_rename", name: t.name, newName: renaming.to }, `tr-${t.name}`); if (r.ok) setRenaming(null); }}>
                    <label className="sr-only" htmlFor={`rn-${k}`}>New name for {t.name}</label>
                    <input id={`rn-${k}`} value={renaming.to} maxLength={40} autoFocus onChange={(e) => setRenaming({ from: t.name, to: e.target.value })} />
                    <button type="submit" className="btn btn-accent btn-sm" disabled={!renaming.to.trim()}>Save</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRenaming(null)}>Cancel</button>
                  </form>
                ) : (
                  <>
                    <strong>{t.name}</strong>
                    <span className="muted">{t.count} item{t.count === 1 ? "" : "s"}{t.visible ? "" : " · hidden from the shop"}</span>
                  </>
                )}
              </div>
              <div className="row-actions">
                <button type="button" className="icon-btn" aria-label={`Move ${t.name} up`} disabled={k === 0 || !!busy} onClick={() => act({ type: "type_move", name: t.name, move: "up" }, `tm-${t.name}`)}>↑</button>
                <button type="button" className="icon-btn" aria-label={`Move ${t.name} down`} disabled={k === types.length - 1 || !!busy} onClick={() => act({ type: "type_move", name: t.name, move: "down" }, `tm-${t.name}`)}>↓</button>
                <Switch label="Show" on={t.visible} disabled={busy === `tv-${t.name}`} onChange={(v) => act({ type: "type_visible", name: t.name, visible: v }, `tv-${t.name}`)} />
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRenaming({ from: t.name, to: t.name })}>Rename</button>
                <button type="button" className="btn-quiet-danger" disabled={t.count > 0 || !!busy} title={t.count ? "Move or delete its items first" : undefined}
                  onClick={() => act({ type: "type_delete", name: t.name }, `td-${t.name}`)}>Delete</button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="empty"><p className="empty-title">No product types yet</p><p>Add one above, or just type a new one when you add an item.</p></div>
      )}
    </section>
  );
}

// ================================================================ Settings
export function SettingsPanel({ settings, hours, act }: { settings: Settings | null; hours: HourRow[]; act: Act }) {
  return (
    <section aria-label="Settings" className="settings">
      <div className="admin-head"><h1>Settings</h1></div>
      {settings && <StoreInfo initial={settings} act={act} />}
      {settings && <HoursForm initial={hours} act={act} />}
      <PasswordForm />
    </section>
  );
}

function StoreInfo({ initial, act }: { initial: Settings; act: Act }) {
  const [s, setS] = useState(initial);
  const [saving, setSaving] = useState(false);
  const f = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setS((x) => ({ ...x, [k]: e.target.value }));
  return (
    <form className="ed-card" onSubmit={async (e) => { e.preventDefault(); setSaving(true); await act({ type: "settings_save", settings: s }, "settings"); setSaving(false); }}>
      <h2 className="ed-title">Store details</h2>
      <label className="ed-field"><span>Store name</span><input value={s.name} maxLength={60} onChange={f("name")} required /></label>
      <label className="ed-field"><span>Tagline</span><input value={s.tagline} maxLength={120} onChange={f("tagline")} /></label>
      <label className="ed-field"><span>WhatsApp number (customers)</span><input value={s.whatsapp_display} inputMode="tel" onChange={f("whatsapp_display")} placeholder="020 052 6969" /></label>
      <label className="ed-field"><span>Phone (shown on site)</span><input value={s.phone} maxLength={30} inputMode="tel" onChange={f("phone")} /></label>
      <label className="ed-field ed-wide"><span>Address</span><input value={s.address} maxLength={160} onChange={f("address")} /></label>
      <label className="ed-field ed-wide"><span>Delivery info</span><input value={s.delivery_info} maxLength={200} onChange={f("delivery_info")} placeholder="Delivery in Accra GH₵30 · Pickup in Osu" /></label>
      <label className="ed-field ed-wide"><span>About the store</span><textarea value={s.about} maxLength={600} rows={3} onChange={f("about")} /></label>
      <label className="ed-field ed-wide"><span>Banner text</span><input value={s.banner_text} maxLength={120} onChange={f("banner_text")} placeholder="e.g. 20% off slides this weekend" /></label>
      <div className="ed-switches">
        <Switch label="Show banner" on={s.banner_active} onChange={(v) => setS((x) => ({ ...x, banner_active: v }))} />
      </div>
      <label className="ed-field ed-color"><span>Brand colour</span>
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(s.theme_color) ? s.theme_color : "#111111"} onChange={f("theme_color")} />
      </label>
      <div className="ed-wide"><button type="submit" className="btn btn-accent" disabled={saving}>{saving ? "Saving…" : "Save details"}</button></div>
    </form>
  );
}

function HoursForm({ initial, act }: { initial: HourRow[]; act: Act }) {
  const [h, setH] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (i: number, patch: Partial<HourRow>) => setH((x) => x.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  return (
    <form className="ed-card" onSubmit={async (e) => { e.preventDefault(); setSaving(true); await act({ type: "hours_save", hours: h }, "hours"); setSaving(false); }}>
      <h2 className="ed-title">Opening hours</h2>
      <div className="hours-rows ed-wide">
        {order.map((wd) => {
          const i = h.findIndex((r) => r.weekday === wd);
          const r = h[i];
          return (
            <div key={wd} className={`hours-row${r.closed ? " is-closed" : ""}`}>
              <strong>{DAYS[wd]}</strong>
              <Switch label={r.closed ? "Closed" : "Open"} on={!r.closed} onChange={(v) => set(i, { closed: !v })} />
              {!r.closed && (
                <span className="hours-times">
                  <input type="time" aria-label={`${DAYS[wd]} opening time`} value={r.open_time} onChange={(e) => set(i, { open_time: e.target.value })} />
                  <span aria-hidden="true">–</span>
                  <input type="time" aria-label={`${DAYS[wd]} closing time`} value={r.close_time} onChange={(e) => set(i, { close_time: e.target.value })} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="ed-wide"><button type="submit" className="btn btn-accent" disabled={saving}>{saving ? "Saving…" : "Save hours"}</button></div>
    </form>
  );
}

function PasswordForm() {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (next.length < 10) return setMsg({ text: "Use at least 10 characters.", error: true });
    setSaving(true);
    try {
      const res = await fetch("/api/admin/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: cur, next }) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) return window.location.assign("/admin/login");
      if (!res.ok) throw new Error(data.error || "Couldn't change it.");
      setMsg({ text: data.message });
      setCur(""); setNext("");
    } catch (err) {
      setMsg({ text: err instanceof Error ? err.message : "Couldn't change it.", error: true });
    } finally {
      setSaving(false);
    }
  }
  return (
    <form className="ed-card" onSubmit={submit}>
      <h2 className="ed-title">My password</h2>
      <label className="ed-field"><span>Current password</span><input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required /></label>
      <label className="ed-field"><span>New password (10+ characters)</span><input type="password" autoComplete="new-password" minLength={10} value={next} onChange={(e) => setNext(e.target.value)} required /></label>
      {msg && <p className={`ed-wide ${msg.error ? "form-error" : "form-ok"}`} role={msg.error ? "alert" : "status"}>{msg.text}</p>}
      <div className="ed-wide"><button type="submit" className="btn btn-ink" disabled={saving || !cur || !next}>{saving ? "Changing…" : "Change password"}</button></div>
    </form>
  );
}

// ================================================================ Team
const ROLE_LABEL: Record<string, string> = { owner: "Owner: everything", staff: "Staff: products and orders", superadmin: "Platform admin" };

export function TeamPanel({ team, meId, busy, act }: { team: Team; meId: string; busy: string; act: Act }) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "staff" });
  const [secret, setSecret] = useState<{ who: string; email?: string; password: string } | null>(null);
  const [num, setNum] = useState({ phone: "", name: "" });

  return (
    <section aria-label="Team" className="settings">
      <div className="admin-head"><h1>Team</h1></div>

      {secret && (
        <div className="secret-box" role="status">
          <strong>Temporary password for {secret.who}</strong>
          {secret.email && <span>Login: {secret.email}</span>}
          <code>{secret.password}</code>
          <span className="muted small">Shown once. Send it to them privately; they should change it under Settings.</span>
          <div className="row-actions-plain">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void navigator.clipboard?.writeText(secret.password)}>Copy</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSecret(null)}>Done</button>
          </div>
        </div>
      )}

      <div className="ed-card">
        <h2 className="ed-title">Website logins</h2>
        <ul className="team-list ed-wide">
          {team.admins.map((a) => (
            <li key={a.id}>
              <div className="row-info">
                <strong>{a.name}{a.id === meId ? " (you)" : ""}</strong>
                <span className="muted">{a.email} · {ROLE_LABEL[a.role] ?? a.role}</span>
              </div>
              {a.role !== "superadmin" && (
                <div className="row-actions-plain">
                  <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy}
                    onClick={async () => { const r = await act({ type: "admin_reset", adminId: a.id }, `ar-${a.id}`); if (r.ok && r.data?.password) setSecret({ who: a.name, email: a.email, password: String(r.data.password) }); }}>Reset password</button>
                  {a.id !== meId && <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => act({ type: "admin_remove", adminId: a.id }, `ad-${a.id}`)}>Remove</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
        <form className="team-add ed-wide" onSubmit={async (e) => {
          e.preventDefault();
          const r = await act({ type: "admin_add", ...form }, "admin_add");
          if (r.ok && r.data?.password) { setSecret({ who: form.name, email: String(r.data.email ?? form.email), password: String(r.data.password) }); setForm({ name: "", email: "", phone: "", role: "staff" }); }
        }}>
          <span className="ed-label">Add someone</span>
          <label className="ed-field"><span>Name</span><input value={form.name} maxLength={60} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label className="ed-field"><span>Email</span><input placeholder="name@example.com" type="email" value={form.email} maxLength={200} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
          <label className="ed-field"><span>WhatsApp number <em>(optional)</em></span><input placeholder="024 123 4567" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="ed-field"><span>What they can do</span><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="staff">Staff: products and orders</option>
            <option value="owner">Owner: everything</option>
          </select></label>
          <button type="submit" className="btn btn-accent btn-sm" disabled={!form.name.trim() || !form.email.trim() || busy === "admin_add"}>Add login</button>
        </form>
      </div>

      <div className="ed-card">
        <h2 className="ed-title">WhatsApp editors</h2>
        <p className="muted small ed-wide">Only these numbers can change the store by messaging the store&apos;s WhatsApp number.</p>
        <ul className="team-list ed-wide">
          {team.numbers.map((n) => (
            <li key={n.phone}>
              <div className="row-info"><strong>+{n.phone}</strong><span className="muted">{n.name || "—"}</span></div>
              <div className="row-actions-plain">
                <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => act({ type: "number_remove", phone: n.phone }, `nr-${n.phone}`)}>Remove</button>
              </div>
            </li>
          ))}
          {!team.numbers.length && <li className="muted">No numbers yet.</li>}
        </ul>
        <form className="team-add ed-wide" onSubmit={async (e) => { e.preventDefault(); const r = await act({ type: "number_add", ...num }, "number_add"); if (r.ok) setNum({ phone: "", name: "" }); }}>
          <span className="ed-label">Add a number</span>
          <label className="ed-field"><span>WhatsApp number</span><input placeholder="e.g. 024 123 4567" inputMode="tel" value={num.phone} onChange={(e) => setNum({ ...num, phone: e.target.value })} required /></label>
          <label className="ed-field"><span>Name <em>(optional)</em></span><input value={num.name} maxLength={60} onChange={(e) => setNum({ ...num, name: e.target.value })} /></label>
          <button type="submit" className="btn btn-accent btn-sm" disabled={!num.phone.trim() || busy === "number_add"}>Add number</button>
        </form>
      </div>
    </section>
  );
}
