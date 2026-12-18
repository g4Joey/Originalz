"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addToCart } from "@/lib/cart";
import { BagIcon, ChatIcon } from "./StoreHeader";

/**
 * Size picker + "Add to bag" (order on the site) + "Order on WhatsApp".
 * Sizes not in stock for this colour are shown crossed out. Buttons stay tappable:
 * without a size they explain what's missing instead of being silently disabled.
 * On phones a sticky bar keeps the price and the main button within thumb reach.
 */
export default function OrderPanel({
  slug, storeName, productId, productName, variantId, color, price, priceLabel, sizes, available, wa, productLink, image,
}: {
  slug: string; storeName: string; productId: string; productName: string; variantId: string; color: string;
  price: number; priceLabel: string; sizes: { size: string; available: boolean }[]; available: boolean;
  wa: string | null; productLink: string; image: string | null;
}) {
  const open = sizes.filter((s) => s.available);
  const needsSize = sizes.length > 1;
  const [size, setSize] = useState(sizes.length === 1 && open.length === 1 ? open[0].size : "");
  const [nudge, setNudge] = useState(false);
  const [added, setAdded] = useState(false);
  const sizesRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  const withColour = variantId !== "default" ? `${productLink}${productLink.includes("?") ? "&" : "?"}c=${encodeURIComponent(variantId)}` : productLink;
  const [link, setLink] = useState(withColour);

  // Make the shared link absolute even if PUBLIC_SITE_URL isn't set.
  useEffect(() => {
    if (!/^https?:/.test(withColour)) setLink(new URL(withColour, window.location.origin).toString());
  }, [withColour]);

  // Show the sticky bar only once the main buttons have scrolled out of view.
  useEffect(() => {
    const el = panelRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting), { rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const message = `Hi ${storeName}! I'd like to order:\n${productName}${color ? ` (${color})` : ""} — ${priceLabel}${size ? `\nSize: ${size}` : ""}\n${link}`;
  const href = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(message)}` : null;
  const askHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${storeName}! A question about ${productName}${color ? ` (${color})` : ""}: `)}` : null;

  /** Returns false (and points at the size picker) when a size is still needed. */
  function sizeReady(): boolean {
    if (!needsSize || size) return true;
    setNudge(true);
    sizesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    sizesRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus({ preventScroll: true });
    return false;
  }

  function addBag() {
    if (!sizeReady()) return;
    addToCart(slug, {
      productId, variantId, size: size || (sizes[0]?.size ?? ""), qty: 1,
      name: productName, color, image, price, href: `/${slug}/p/${productId}${variantId !== "default" ? `?c=${encodeURIComponent(variantId)}` : ""}`,
    });
    setAdded(true);
  }

  const MainButton = ({ className = "" }: { className?: string }) =>
    !available ? (
      askHref ? <a className={`btn btn-ink btn-lg ${className}`} href={askHref} target="_blank" rel="noopener noreferrer">Sold out · ask about restock</a> : null
    ) : (
      <button type="button" className={`btn btn-accent btn-lg ${className}`} onClick={addBag}>
        <BagIcon /> {needsSize && !size ? "Choose size" : "Add to bag"}
      </button>
    );

  return (
    <>
      {sizes.length > 0 && (
        <fieldset className={`sizes${nudge && !size ? " is-nudged" : ""}`}>
          <legend>
            Size {size && <span className="size-picked">· {size}</span>}
          </legend>
          <div className="size-grid" ref={sizesRef} role="radiogroup" aria-label="Size">
            {sizes.map((s) => (
              <button
                key={s.size}
                type="button"
                role="radio"
                aria-checked={size === s.size}
                aria-label={s.available ? s.size : `${s.size}, not in stock`}
                className={`size${s.available ? "" : " is-out"}`}
                disabled={!s.available}
                onClick={() => { setSize(s.size); setNudge(false); setAdded(false); }}
              >
                {s.size}
              </button>
            ))}
          </div>
          {available && sizes.some((s) => !s.available) && <p className="size-note">Crossed-out sizes aren&apos;t in stock in this colour.</p>}
          {nudge && !size && <p className="hint" role="alert">Pick your size first.</p>}
        </fieldset>
      )}

      <div className="order-actions" ref={panelRef}>
        <MainButton />
        {available && href && (
          <a
            className="btn btn-ghost btn-lg"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => { if (!sizeReady()) e.preventDefault(); }}
          >
            <ChatIcon /> Order on WhatsApp
          </a>
        )}
      </div>
      <p className="added-note" role="status" aria-live="polite">
        {added && (
          <>
            ✓ Added to your bag{size ? ` (size ${size})` : ""}. <Link href={`/${slug}/bag`}>View bag &amp; check out →</Link>
          </>
        )}
      </p>
      {available && askHref && (
        <p className="ask-line"><a href={askHref} target="_blank" rel="noopener noreferrer">Questions about fit or delivery? Ask us on WhatsApp</a></p>
      )}

      <div className={`order-bar${showBar ? " is-visible" : ""}`} aria-hidden={!showBar}>
        <div className="order-bar-info">
          <strong>{priceLabel}</strong>
          <span>{size ? `Size ${size}` : needsSize ? "Choose a size" : productName}</span>
        </div>
        {added ? (
          <Link className="btn btn-ink btn-block" href={`/${slug}/bag`} tabIndex={showBar ? 0 : -1}>View bag</Link>
        ) : (
          <MainButton className="btn-block" />
        )}
      </div>
    </>
  );
}
