/**
 * The homepage sections. Which ones show, and in what order, comes from
 * tenants.sections (lib/sections.ts) — the owner changes it by chat or in /admin.
 */
import Link from "next/link";
import type { CardData } from "@/lib/cards";
import type { ArtKind } from "@/lib/catalog";
import { WEEKDAYS, type Hours, type Tenant } from "@/lib/db";
import { businessWeekday } from "@/lib/validate";
import ProductArt from "./ProductArt";
import ProductCard from "./ProductCard";
import Tilt from "./Tilt";
import HeroShowcase from "./HeroShowcase";
import { ChatIcon } from "./StoreHeader";

type Ctx = { tenant: Tenant; currency: string; waLink: string | null };
const fmt = (n: number, cur: string) => `${cur}${n.toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;

export function Hero({ ctx, featured, heroMode, words, headline }: { ctx: Ctx; featured: CardData[]; heroMode: "deals" | "featured"; words: string[]; headline: [string, string, string] }) {
  const { tenant, currency, waLink } = ctx;
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-grain" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow eyebrow-light">
            <span className="dot" aria-hidden="true" /> {tenant.address || "Accra"} · New stock weekly
          </p>
          <h1 id="hero-title" className="hero-title">
            <span className="line">{headline[0]}</span>
            <span className="line line-outline">{headline[1]}</span>
            <span className="line line-accent">{headline[2]}</span>
          </h1>
          <p className="hero-sub">{tenant.tagline}</p>
          <div className="cta-row">
            <a className="btn btn-accent btn-lg" href="#shop">Shop the drop</a>
            {waLink && (
              <a className="btn btn-ghost-light btn-lg" href={waLink} target="_blank" rel="noopener noreferrer">
                <ChatIcon /> Ask for your size
              </a>
            )}
          </div>
        </div>

        {featured.length > 0 && <HeroShowcase items={featured} currency={currency} mode={heroMode} />}
      </div>

      {words.length > 0 && (
        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[0, 1].map((k) => (
              <span key={k} className="marquee-group">
                {words.map((w) => <span key={`${k}-${w}`}>{w} <i>✦</i></span>)}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/** Big Men / Women / Kids tiles. Each links to the shop filtered for that group. */
export function Audiences({ ctx, tiles }: { ctx: Ctx; tiles: { id: string; label: string; count: number; image: string | null }[] }) {
  const shown = tiles.filter((t) => t.count > 0);
  if (shown.length < 2) return null;
  return (
    <section className="section section-tight" aria-labelledby="aud-title">
      <div className="wrap">
        <h2 id="aud-title" className="sr-only">Shop by who it&apos;s for</h2>
        <div className="aud-grid">
          {shown.map((t) => (
            <Tilt key={t.id} className="aud-tile" max={6}>
              <a href={`/${ctx.tenant.slug}?for=${t.id}#shop`} className="aud-link">
                {t.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.image} alt="" loading="lazy" decoding="async" width={600} height={600} />
                )}
                <span className="aud-label">
                  <strong>{t.label}</strong>
                  <span>{t.count} items<span className="aud-more"> · Shop now →</span></span>
                </span>
              </a>
            </Tilt>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Categories({ ctx, cats }: { ctx: Ctx; cats: { name: string; count: number; art: ArtKind; color: string; image: string | null }[] }) {
  if (cats.length < 2) return null;
  return (
    <section className="section" aria-labelledby="cats-title">
      <div className="wrap">
        <div className="section-head">
          <h2 id="cats-title" className="section-title">Shop by category</h2>
        </div>
        <div className="cat-grid">
          {cats.map((c) => (
            <Tilt key={c.name} className="cat-tile" max={8}>
              <a href={`/${ctx.tenant.slug}?cat=${encodeURIComponent(c.name)}#shop`} className="cat-link">
                <span className={`cat-art${c.image ? " has-photo" : ""}`}>
                  {c.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt="" loading="lazy" decoding="async" width={300} height={300} />
                  ) : (
                    <ProductArt kind={c.art} color={c.color} title="" />
                  )}
                </span>
                <span className="cat-name">{c.name}</span>
                <span className="cat-count">{c.count} {c.count === 1 ? "item" : "items"}</span>
              </a>
            </Tilt>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Rail({ ctx, id, title, kicker, items, dark = false, seeAll = "#shop" }: {
  ctx: Ctx; id: string; title: string; kicker?: string; items: CardData[]; dark?: boolean; seeAll?: string;
}) {
  if (!items.length) return null;
  return (
    <section className={`section${dark ? " section-dark" : ""}`} id={id} aria-labelledby={`${id}-title`}>
      <div className="wrap">
        <div className="section-head">
          <div>
            {kicker && <p className={`eyebrow${dark ? " eyebrow-light" : ""}`}>{kicker}</p>}
            <h2 id={`${id}-title`} className="section-title">{title}</h2>
          </div>
          <a href={seeAll} className="link-arrow">See all <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <div className="rail" role="list">
        {items.map((p) => (
          <div role="listitem" key={p.id} className="rail-item">
            <ProductCard p={p} currency={ctx.currency} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function Authenticity({ ctx }: { ctx: Ctx }) {
  const points = [
    { n: "01", t: "Bought from official retail", d: "Every item comes from official adidas stores and authorised retailers in Ghana." },
    { n: "02", t: "Proof on request", d: "Ask and we'll show you the receipt or proof of purchase before you pay." },
    { n: "03", t: "Real photos of the real item", d: "Photos labelled “our photo” show exactly what you'll receive." },
  ];
  return (
    <section className="section section-trust" aria-labelledby="trust-title">
      <div className="wrap trust-grid">
        <div className="trust-seal" aria-hidden="true">
          <svg viewBox="0 0 200 200">
            <defs><path id="seal-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs>
            <circle cx="100" cy="100" r="96" className="seal-bg" />
            <g className="seal-ring"><text className="seal-text"><textPath href="#seal-path">100% ORIGINAL • 100% ORIGINAL • 100% ORIGINAL •</textPath></text></g>
            <path className="seal-check" d="M70 102 L92 124 L134 80" pathLength={1} />
          </svg>
        </div>
        <div>
          <p className="eyebrow">The {ctx.tenant.name} promise</p>
          <h2 id="trust-title" className="section-title">Originals only. Never fakes.</h2>
          <ol className="trust-list">
            {points.map((p) => (
              <li key={p.n}>
                <span className="trust-n">{p.n}</span>
                <div><strong>{p.t}</strong><p>{p.d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function HowToOrder({ ctx }: { ctx: Ctx }) {
  const steps = [
    { t: "Pick your item", d: "Tap any product to see sizes, colours and real photos." },
    { t: "Choose your size", d: "Select your size and tap “Order on WhatsApp”." },
    { t: "We confirm & deliver", d: ctx.tenant.delivery_info || "We confirm availability, then deliver or arrange pickup." },
  ];
  return (
    <section className="section" id="how" aria-labelledby="how-title">
      <div className="wrap">
        <div className="section-head"><h2 id="how-title" className="section-title">How to order</h2></div>
        <ol className="steps">
          {steps.map((s, k) => (
            <li key={s.t} className="step reveal">
              <span className="step-n" aria-hidden="true">{k + 1}</span>
              <strong>{s.t}</strong>
              <p>{s.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Visit({ ctx, hours }: { ctx: Ctx; hours: Hours[] }) {
  const { tenant, waLink } = ctx;
  const order = [1, 2, 3, 4, 5, 6, 0];
  const today = businessWeekday();
  return (
    <section className="section section-dark" id="visit" aria-labelledby="visit-title">
      <div className="wrap visit-grid">
        <div>
          <p className="eyebrow eyebrow-light">Delivery & contact</p>
          <h2 id="visit-title" className="section-title">We deliver across Ghana.</h2>
          {tenant.delivery_info && <p className="visit-lead">{tenant.delivery_info}</p>}
          <p className="visit-about">{tenant.about}</p>
          {waLink && (
            <a className="btn btn-accent btn-lg" href={waLink} target="_blank" rel="noopener noreferrer">
              <ChatIcon /> Chat with us
            </a>
          )}
        </div>
        {hours.length > 0 && (
          <div>
            <h3 className="hours-title">Order hours</h3>
            <table className="hours">
              <tbody>
                {order.map((wd) => {
                  const row = hours.find((h) => h.weekday === wd);
                  const day = WEEKDAYS[wd][0].toUpperCase() + WEEKDAYS[wd].slice(1);
                  return (
                    <tr key={wd} className={wd === today ? "is-today" : ""}>
                      <th scope="row">{day}{wd === today && <span className="today-tag">Today</span>}</th>
                      <td>{!row || row.closed ? "Closed" : `${row.open_time} – ${row.close_time}`}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
