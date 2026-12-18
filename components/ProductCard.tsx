import Link from "next/link";
import type { CardData } from "@/lib/cards";
import ProductArt from "./ProductArt";
import Tilt from "./Tilt";

import { swatch } from "@/lib/catalog";

const dotColor = (c: string) => swatch(c);
const fmt = (n: number, cur: string) => `${cur}${n.toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;

export default function ProductCard({ p, currency, priority = false }: { p: CardData; currency: string; priority?: boolean }) {
  return (
    <Tilt className={`card${p.inStock ? "" : " is-soldout"}`}>
      <Link href={p.href} className="card-link" aria-label={`${p.name}, ${fmt(p.price, currency)}${p.inStock ? "" : ", sold out"}`}>
        <div className="card-media" style={{ ["--tint" as string]: p.tint }}>
          {p.image ? (
            <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="art-float card-img"
              src={p.image.url}
              alt={`${p.name}${p.color ? ` in ${p.color}` : ""}`}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              width={600}
              height={600}
            />
            {p.hoverImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="card-img card-img-alt" src={p.hoverImage} alt="" aria-hidden="true" loading="lazy" decoding="async" width={600} height={600} />
            )}
            </>
          ) : (
            <ProductArt kind={p.art} color={p.color} title={`${p.name} (illustration)`} />
          )}
          <div className="card-badges">
            {!p.inStock && <span className="badge badge-ink">Sold out</span>}
            {p.inStock && p.percentOff > 0 && <span className="badge badge-accent">−{p.percentOff}%</span>}
            {p.inStock && p.isOriginal && <span className="badge badge-paper">✓ Original</span>}
          </div>
        </div>
        <div className="card-body">
          <span className="card-cat">{p.category}</span>
          <strong className="card-name">{p.name}</strong>
          <span className="card-color">
            {p.colors.length > 1 ? (
              <>
                <span className="card-dots" aria-hidden="true">
                  {p.colors.slice(0, 4).map((c) => <span key={c.id} className="card-dot" style={{ background: dotColor(c.color) }} />)}
                </span>
                {p.colors.length} colours
              </>
            ) : p.color}
          </span>
          <span className="card-price">
            <span className={p.wasPrice ? "price-sale" : ""}>{fmt(p.price, currency)}</span>
            {p.wasPrice && <s className="price-was">{fmt(p.wasPrice, currency)}</s>}
          </span>
        </div>
      </Link>
    </Tilt>
  );
}
