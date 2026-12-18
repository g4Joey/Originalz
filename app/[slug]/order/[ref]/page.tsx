import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenantBySlug, money } from "@/lib/db";
import { getPublicOrder } from "@/lib/orders";
import { demoEnabled } from "@/lib/demo";

// Each order's own page. Shared on WhatsApp it shows as a branded order card (see opengraph-image.tsx).
// Shows items, total and status only: never the customer's name, phone or address.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string; ref: string }> };

const STATUS: Record<string, { label: string; note: string }> = {
  pending: { label: "Waiting for the shop", note: "The shop will confirm availability and delivery on WhatsApp." },
  confirmed: { label: "Confirmed", note: "The shop has confirmed this order." },
  cancelled: { label: "Cancelled", note: "This order was cancelled." },
};

async function load(slug: string, ref: string) {
  if (demoEnabled()) return null;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) return null;
  const order = await getPublicOrder(tenant, ref);
  return order ? { tenant, order } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, ref } = await params;
  const r = await load(slug, ref);
  if (!r) return { title: "Order not found", robots: { index: false } };
  const { tenant: t, order: o } = r;
  const count = o.lines.reduce((n, l) => n + l.qty, 0);
  const title = `${t.name} order ${o.ref}`;
  const description = `${count} item${count === 1 ? "" : "s"} · ${money(o.total)} · ${o.lines.map((l) => l.name).join(", ")}`.slice(0, 160);
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, type: "website" } };
}

export default async function OrderPage({ params }: Props) {
  const { slug, ref } = await params;
  const r = await load(slug, ref);
  if (!r) notFound();
  const { tenant: t, order: o } = r;
  const status = STATUS[o.status] ?? STATUS.pending;
  const count = o.lines.reduce((n, l) => n + l.qty, 0);
  const when = new Date(o.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

  return (
    <main className="wrap order-page">
      <article className="receipt" aria-labelledby="order-title">
        <header className="receipt-head">
          <p className="eyebrow">{t.name} · Order</p>
          <h1 id="order-title" className="receipt-ref">{o.ref}</h1>
          <p className={`receipt-status is-${o.status}`}><span aria-hidden="true" />{status.label}</p>
          <p className="muted small">{when} · {o.fulfilment} · {count} item{count === 1 ? "" : "s"}</p>
        </header>

        <ul className="receipt-lines">
          {o.lines.map((l, k) => (
            <li key={k}>
              <span className="receipt-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {l.image ? <img src={l.image} alt="" loading="lazy" /> : <span aria-hidden="true">👟</span>}
              </span>
              <span className="receipt-item">
                {l.product_id ? <Link href={`/${t.slug}/p/${l.product_id}`}><strong>{l.name}</strong></Link> : <strong>{l.name}</strong>}
                <span className="muted">{[l.color, l.size && `Size ${l.size}`].filter(Boolean).join(" · ")}</span>
                <span className="muted">Qty {l.qty} × {money(l.price)}</span>
              </span>
              <strong className="receipt-price">{money(l.price * l.qty)}</strong>
            </li>
          ))}
        </ul>

        <div className="receipt-total"><span>Total</span><strong>{money(o.total)}</strong></div>
        <p className="muted small receipt-note">{status.note} Payment by Mobile Money or cash once it&apos;s confirmed.</p>

        <div className="receipt-actions">
          <Link className="btn btn-accent btn-lg" href={`/${t.slug}`}>Shop {t.name}</Link>
          <a className="btn btn-ghost btn-lg" href={`/admin?order=${o.ref}`}>Shop staff: open in admin</a>
        </div>
      </article>
    </main>
  );
}
