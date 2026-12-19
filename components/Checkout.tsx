"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cartCount, cartTotal, clearCart, lineKey, MAX_QTY, setQty, removeLine, useCart, type CartLine } from "@/lib/cart";
import { normalizePhone } from "@/lib/phone";
import { BagIcon, ChatIcon } from "./StoreHeader";

type Placed = { ref: string; total: number; lines: { name: string; color: string; size: string; qty: number; price: number }[]; demo: boolean; link?: string; waText?: string };

export default function Checkout({ slug, storeName, currency, wa, deliveryInfo, address, demo }: {
  slug: string; storeName: string; currency: string; wa: string | null; deliveryInfo: string; address: string; demo: boolean;
}) {
  const lines = useCart(slug);
  const [ready, setReady] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", fulfilment: "delivery" as "delivery" | "pickup", area: "", address: "", note: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const fmt = (n: number) => `${currency}${n.toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;

  // Came from "Order on WhatsApp": same checkout (so the order is saved), then WhatsApp opens with it.
  const [viaWa, setViaWa] = useState(false);
  useEffect(() => {
    setReady(true);
    setViaWa(!!wa && new URLSearchParams(window.location.search).get("via") === "whatsapp");
  }, [wa]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: "" }));
  };

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = "Please enter your name.";
    if (!normalizePhone(form.phone)) e.phone = "Enter a phone number we can reach on WhatsApp, e.g. 024 123 4567.";
    if (form.fulfilment === "delivery" && form.area.trim().length < 2) e.area = "Which area should we deliver to?";
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`co-${first}`)?.focus();
    return !first;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (sending || !validate()) return;
    setSending(true);
    setFailure(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          items: lines.map((l) => ({ productId: l.productId, variantId: l.variantId, size: l.size, qty: l.qty })),
          name: form.name, phone: form.phone, fulfilment: form.fulfilment, area: form.area, address: form.address, note: form.note, website: form.website,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFailure(data.error || "We couldn't place your order. Please try again, or order on WhatsApp.");
        return;
      }
      setPlaced(data as Placed);
      clearCart(slug);
      window.scrollTo({ top: 0, behavior: "smooth" });
      // The order is saved; now hand it to WhatsApp (the success screen stays as a fallback).
      if (viaWa && wa && !data.demo && data.waText) window.location.href = `https://wa.me/${wa}?text=${encodeURIComponent(data.waText)}`;
    } catch {
      setFailure("You seem to be offline. Check your connection and try again. Your bag is saved.");
    } finally {
      setSending(false);
    }
  }

  // ----- order placed -----
  if (placed) {
    const summary = placed.lines.map((l) => `• ${l.qty}× ${l.name} (${l.color}${l.size ? `, size ${l.size}` : ""}) — ${fmt(l.price * l.qty)}`).join("\n");
    // Live orders come with a ready message that opens with the order's link (WhatsApp shows it as an order card).
    const msg = placed.waText ?? `Hi ${storeName}! I just placed order ${placed.ref} on your website:\n${summary}\nTotal: ${fmt(placed.total)}\nName: ${form.name}\n${form.fulfilment === "delivery" ? `Deliver to: ${form.area}${form.address ? `, ${form.address}` : ""}` : "I'll pick up"}`;
    return (
      <section className="placed" aria-labelledby="placed-title">
        <div className="placed-mark" aria-hidden="true">✓</div>
        <h1 id="placed-title">Order received</h1>
        <p className="placed-ref">Reference <strong>{placed.ref}</strong></p>
        <p className="muted">
          {placed.demo
            ? "This is the demo store, so nothing was sent. On the live site the shop gets your order straight away."
            : `${storeName} will confirm availability and delivery on WhatsApp (${form.phone}). You pay by Mobile Money or cash once it's confirmed.`}
        </p>
        <ul className="placed-lines">
          {placed.lines.map((l, k) => (
            <li key={k}><span>{l.qty}× {l.name} <em>{l.color}{l.size ? ` · ${l.size}` : ""}</em></span><strong>{fmt(l.price * l.qty)}</strong></li>
          ))}
          <li className="placed-total"><span>Total</span><strong>{fmt(placed.total)}</strong></li>
        </ul>
        <div className="placed-actions">
          {wa && (
            <a className="btn btn-accent btn-lg" href={`https://wa.me/${wa}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">
              <ChatIcon /> Send to {storeName} on WhatsApp
            </a>
          )}
          <Link className="btn btn-ghost btn-lg" href={`/${slug}`}>Keep shopping</Link>
        </div>
        <p className="fine">Sending it on WhatsApp is optional, but it gets you a faster reply.</p>
      </section>
    );
  }

  if (!ready) return <div className="bag-skeleton" aria-busy="true" aria-label="Loading your bag" />;

  // ----- empty -----
  if (!lines.length) {
    return (
      <section className="bag-empty">
        <BagIcon size={44} />
        <h1>Your bag is empty</h1>
        <p className="muted">Pick a pair, choose your size and tap “Add to bag”.</p>
        <Link className="btn btn-accent btn-lg" href={`/${slug}#shop`}>Shop now</Link>
      </section>
    );
  }

  const total = cartTotal(lines);
  return (
    <div className="bag-grid">
      <section aria-labelledby="bag-title">
        <h1 id="bag-title" className="bag-title">Your bag <span className="muted">({cartCount(lines)})</span></h1>
        <ul className="bag-lines">
          {lines.map((l) => <BagLine key={lineKey(l)} l={l} slug={slug} fmt={fmt} />)}
        </ul>
      </section>

      <form className="checkout" onSubmit={submit} noValidate aria-labelledby="co-title">
        <h2 id="co-title">Your details</h2>
        {viaWa
          ? <p className="co-wa-note"><ChatIcon /> Fill this in once. We save your order, then WhatsApp opens with it ready to send.</p>
          : <p className="muted small">No account or card needed. We confirm on WhatsApp, then you pay by Mobile Money or cash.</p>}

        <Field id="name" label="Full name" error={errors.name}>
          <input id="co-name" autoComplete="name" value={form.name} onChange={set("name")} maxLength={60} aria-invalid={!!errors.name} aria-describedby={errors.name ? "co-name-err" : undefined} />
        </Field>
        <Field id="phone" label="WhatsApp number" error={errors.phone}>
          <input id="co-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="024 123 4567" value={form.phone} onChange={set("phone")} maxLength={20} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "co-phone-err" : undefined} />
        </Field>

        <fieldset className="co-choice">
          <legend>How do you want it?</legend>
          {(["delivery", "pickup"] as const).map((f) => (
            <label key={f} className={`choice${form.fulfilment === f ? " is-on" : ""}`}>
              <input type="radio" name="fulfilment" value={f} checked={form.fulfilment === f} onChange={() => setForm((x) => ({ ...x, fulfilment: f }))} />
              <span>
                <strong>{f === "delivery" ? "Delivery" : "Pick up"}</strong>
                <small>{f === "delivery" ? deliveryInfo || "Fee confirmed on WhatsApp" : address || "We'll send the location"}</small>
              </span>
            </label>
          ))}
        </fieldset>

        {form.fulfilment === "delivery" && (
          <>
            <Field id="area" label="Area / town" error={errors.area}>
              <input id="co-area" autoComplete="address-level2" placeholder="e.g. East Legon, Accra" value={form.area} onChange={set("area")} maxLength={80} aria-invalid={!!errors.area} aria-describedby={errors.area ? "co-area-err" : undefined} />
            </Field>
            <Field id="address" label="Street, landmark or GhanaPost GPS (optional)">
              <input id="co-address" autoComplete="street-address" value={form.address} onChange={set("address")} maxLength={200} />
            </Field>
          </>
        )}
        <Field id="note" label="Anything else? (optional)">
          <textarea id="co-note" rows={2} value={form.note} onChange={set("note")} maxLength={300} />
        </Field>
        {/* Honeypot: hidden from people, bots fill it in. */}
        <div className="hp" aria-hidden="true">
          <label>Website <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} /></label>
        </div>

        <div className="co-total"><span>Total</span><strong>{fmt(total)}</strong></div>
        <p className="fine">Delivery fee, if any, is confirmed with you before you pay.</p>
        {failure && <p className="form-error" role="alert">{failure}</p>}
        <button type="submit" className="btn btn-accent btn-lg btn-block" disabled={sending} aria-busy={sending}>
          {viaWa && <ChatIcon />} {sending ? (viaWa ? "Saving order…" : "Placing order…") : viaWa ? `Send order on WhatsApp · ${fmt(total)}` : `Place order · ${fmt(total)}`}
        </button>
        {demo && <p className="fine">Demo store: orders aren&apos;t sent anywhere.</p>}
      </form>
    </div>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className={`co-field${error ? " has-error" : ""}`}>
      <label htmlFor={`co-${id}`}>{label}</label>
      {children}
      {error && <p className="field-error" id={`co-${id}-err`}>{error}</p>}
    </div>
  );
}

function BagLine({ l, slug, fmt }: { l: CartLine; slug: string; fmt: (n: number) => string }) {
  const k = lineKey(l);
  return (
    <li className="bag-line">
      <Link href={l.href} className="bag-thumb" tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {l.image ? <img src={l.image} alt="" width={96} height={96} /> : <BagIcon size={28} />}
      </Link>
      <div className="bag-info">
        <Link href={l.href} className="bag-name">{l.name}</Link>
        <span className="muted small">{l.color}{l.size ? ` · Size ${l.size}` : ""}</span>
        <div className="qty" role="group" aria-label={`Quantity of ${l.name}`}>
          <button type="button" onClick={() => setQty(slug, k, l.qty - 1)} aria-label="One less">−</button>
          <span aria-live="polite">{l.qty}</span>
          <button type="button" onClick={() => setQty(slug, k, l.qty + 1)} disabled={l.qty >= MAX_QTY} aria-label="One more">+</button>
        </div>
      </div>
      <div className="bag-right">
        <strong>{fmt(l.price * l.qty)}</strong>
        <button type="button" className="link-btn" onClick={() => removeLine(slug, k)}>Remove</button>
      </div>
    </li>
  );
}
