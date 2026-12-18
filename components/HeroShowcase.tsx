"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CardData } from "@/lib/cards";
import ProductArt from "./ProductArt";
import Tilt from "./Tilt";

const INTERVAL_MS = 4500;
const fmt = (n: number, cur: string) => `${cur}${n.toLocaleString("en-GH", { maximumFractionDigits: 2 })}`;

/**
 * Hero card showing today's best deals (biggest discount first), inside a text ring that runs round the card.
 * Pauses while hovered or focused, and doesn't auto-rotate for people who prefer reduced motion.
 */
const RING_GAP = 18; // distance between card edge and the text ring
const RING_TEXT = "GENUINE • PROOF OF PURCHASE • ORIGINAL • ACCRA • BEST DEALS • ";

/** Rounded-rectangle path around a w×h card, drawn twice so the text can slide round it seamlessly. */
function ringPath(w: number, h: number) {
  const g = RING_GAP, r = 26 + g;
  const x0 = 0, y0 = 0, x1 = w + 2 * g, y1 = h + 2 * g;
  const loop = `L${x1 - r},${y0} A${r},${r} 0 0 1 ${x1},${y0 + r} L${x1},${y1 - r} A${r},${r} 0 0 1 ${x1 - r},${y1} L${x0 + r},${y1} A${r},${r} 0 0 1 ${x0},${y1 - r} L${x0},${y0 + r} A${r},${r} 0 0 1 ${x0 + r},${y0} `;
  const perimeter = 2 * (x1 - x0 - 2 * r) + 2 * (y1 - y0 - 2 * r) + 2 * Math.PI * r;
  return { d: `M${x0 + r},${y0} ${loop}${loop}`, perimeter, vw: x1, vh: y1 };
}

export default function HeroShowcase({ items, currency, mode }: { items: CardData[]; currency: string; mode: "deals" | "featured" }) {
  const [i, setI] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  // Measure the card so the ring hugs it at any screen width.
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (items.length < 2 || paused || still) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setI((k) => (k + 1) % items.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [items.length, paused, still]);

  if (!items.length) return null;
  const p = items[i % items.length];

  return (
    <div
      className="hero-stage"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="hero-card-wrap" ref={cardRef}>
      {size && (() => {
        const { d, perimeter, vw, vh } = ringPath(size.w, size.h);
        const reps = Math.max(1, Math.round(perimeter / (RING_TEXT.length * 9.5)));
        return (
          <svg className="hero-ring" aria-hidden="true" viewBox={`0 0 ${vw} ${vh}`} width={vw} height={vh} style={{ left: -RING_GAP, top: -RING_GAP, width: vw, height: vh }}>
            <defs><path id="hero-ring-path" d={d} /></defs>
            <text>
              <textPath href="#hero-ring-path" textLength={perimeter} lengthAdjust="spacing" startOffset="0">
                {RING_TEXT.repeat(reps)}
                {!still && <animate attributeName="startOffset" from="0" to={perimeter} dur="40s" repeatCount="indefinite" />}
              </textPath>
            </text>
          </svg>
        );
      })()}
      <Tilt className="hero-card" max={14}>
        <Link href={p.href} className="hero-card-link" aria-label={`Featured: ${p.name}, ${fmt(p.price, currency)}`}>
          <div className="hero-media" style={{ ["--tint" as string]: p.tint }}>
            {/* Every slide stays mounted so images are preloaded and cross-fade. */}
            {items.map((x, k) =>
              x.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={x.id}
                  className={`hero-slide art-float${k === i ? " is-on" : ""}`}
                  src={x.image.url}
                  alt={k === i ? x.name : ""}
                  aria-hidden={k !== i}
                  width={700}
                  height={700}
                  loading={k === 0 ? "eager" : "lazy"}
                />
              ) : (
                <div key={x.id} className={`hero-slide${k === i ? " is-on" : ""}`} aria-hidden={k !== i}>
                  <ProductArt kind={x.art} color={x.color} title={`${x.name} (illustration)`} />
                </div>
              ),
            )}
          </div>
          <div className="hero-card-info" key={p.id}>
            <span className="card-cat">{mode === "deals" ? (i === 0 ? "Today's best deal" : `Deal #${i + 1} today`) : p.featured ? "Featured" : "New in"}</span>
            <strong className="hero-name">{p.name}</strong>
            <span className="card-price">
              <span className={p.wasPrice ? "price-sale" : ""}>{fmt(p.price, currency)}</span>
              {p.wasPrice && <s className="price-was">{fmt(p.wasPrice, currency)}</s>}
            </span>
          </div>
          {p.percentOff > 0 && <span className="hero-stamp" key={`s-${p.id}`}>−{p.percentOff}%</span>}
        </Link>
      </Tilt>
      </div>
      {items.length > 1 && (
        <div className="hero-dots" role="group" aria-label="Choose featured item">
          {items.map((x, k) => (
            <button key={x.id} type="button" aria-label={x.name} aria-pressed={k === i} onClick={() => setI(k)} />
          ))}
        </div>
      )}
    </div>
  );
}
