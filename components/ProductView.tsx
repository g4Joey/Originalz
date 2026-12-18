"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { ArtKind } from "@/lib/catalog";
import Gallery from "./Gallery";
import OrderPanel from "./OrderPanel";

export type ViewVariant = {
  id: string;
  color: string;
  code: string;
  images: { url: string; label: string }[];
  thumb: string | null;
  sizes: { size: string; available: boolean }[];
  available: boolean;
};

/** Product page body: photos + colour picker + size picker + bag/WhatsApp buttons. */
export default function ProductView(props: {
  slug: string; storeName: string; wa: string | null; productId: string; name: string; brand: string;
  price: number; priceLabel: string; wasLabel: string | null; percentOff: number; isOriginal: boolean;
  art: ArtKind; tint: string; productLink: string; variants: ViewVariant[]; children?: ReactNode;
}) {
  const { variants } = props;
  const first = variants.find((v) => v.available) ?? variants[0];
  const [vid, setVid] = useState(first.id);
  const v = variants.find((x) => x.id === vid) ?? first;

  // The colour comes from ?c= (cards link straight to a colour). Read after load so the page stays cacheable.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (c && variants.some((x) => x.id === c)) setVid(c);
  }, [variants]);

  function pick(id: string) {
    setVid(id);
    if (variants.length > 1) {
      const u = new URL(window.location.href);
      u.searchParams.set("c", id);
      window.history.replaceState(null, "", u);
    }
  }

  return (
    <div className="product-grid">
      <Gallery key={v.id} name={`${props.name} (${v.color})`} images={v.images} art={props.art} color={v.color} tint={props.tint} />

      <div className="product-info">
        {props.brand && <p className="eyebrow">{props.brand}</p>}
        <h1 className="product-title">{props.name}</h1>
        {v.color && <p className="product-color">{v.color}{v.code && <span className="product-code"> · {v.code}</span>}</p>}

        <p className="product-price">
          <span className={props.wasLabel ? "price-sale" : ""}>{props.priceLabel}</span>
          {props.wasLabel && <s className="price-was">{props.wasLabel}</s>}
          {props.percentOff > 0 && <span className="badge badge-accent">Save {props.percentOff}%</span>}
        </p>

        <div className="trust-chips">
          {props.isOriginal && <span className="trust-chip">✓ 100% original · proof on request</span>}
          {!v.available && <span className="trust-chip trust-chip-ink">Sold out in this colour</span>}
        </div>

        {variants.length > 1 && (
          <fieldset className="colors">
            <legend>Colour <span className="size-picked">· {v.color}</span></legend>
            <div className="color-grid" role="radiogroup" aria-label="Colour">
              {variants.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={x.id === v.id}
                  aria-label={`${x.color}${x.available ? "" : " (sold out)"}`}
                  title={x.color}
                  className={`color-opt${x.available ? "" : " is-out"}`}
                  onClick={() => pick(x.id)}
                >
                  {x.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={x.thumb} alt="" width={72} height={72} loading="lazy" />
                  ) : (
                    <span className="color-fallback">{x.color.split("/")[0]}</span>
                  )}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <OrderPanel
          key={v.id}
          slug={props.slug}
          storeName={props.storeName}
          productId={props.productId}
          productName={props.name}
          variantId={v.id}
          color={v.color}
          price={props.price}
          priceLabel={props.priceLabel}
          sizes={v.sizes}
          available={v.available}
          wa={props.wa}
          productLink={props.productLink}
          image={v.thumb}
        />

        {props.children}
      </div>
    </div>
  );
}
