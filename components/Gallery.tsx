"use client";

import { useRef, useState } from "react";
import type { ArtKind } from "@/lib/catalog";
import ProductArt from "./ProductArt";

/**
 * Product photos with zoom: on a mouse, the photo magnifies around the pointer while hovering;
 * on touch, tap to zoom in, drag to look around, tap again to zoom out.
 * Each photo keeps its honest label (official image vs our own photo).
 */
export default function Gallery({ name, images, art, color, tint }: {
  name: string; images: { url: string; label: string }[]; art: ArtKind; color: string; tint: string;
}) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const current = images[Math.min(i, images.length - 1)];

  function aim(e: React.PointerEvent) {
    const el = stage.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
    el.style.setProperty("--zx", `${x}%`);
    el.style.setProperty("--zy", `${y}%`);
  }

  function show(k: number) {
    setI(k);
    setZoom(false);
  }

  return (
    <div className="gallery">
      <div
        ref={stage}
        className={`gallery-stage zoomable${zoom ? " is-zoomed" : ""}`}
        style={{ ["--tint" as string]: tint }}
        onPointerEnter={(e) => { if (e.pointerType === "mouse" && current) { aim(e); setZoom(true); } }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") setZoom(false); }}
        onPointerDown={() => { moved.current = false; }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || zoom) aim(e);
          if (e.pointerType !== "mouse") moved.current = true;
        }}
        onPointerUp={(e) => {
          if (e.pointerType === "mouse" || !current || moved.current) return;
          aim(e);
          setZoom((z) => !z);
        }}
      >
        <div className="gallery-media">
          {current ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={current.url}
              className="gallery-img fade-in"
              src={current.url}
              alt={`${name} — ${current.label}`}
              width={1000}
              height={1000}
              draggable={false}
            />
          ) : (
            <ProductArt kind={art} color={color} title={`${name} (illustration)`} />
          )}
        </div>
        {current && !zoom && <span className="zoom-hint" aria-hidden="true">Hover or tap to zoom</span>}
      </div>
      <p className="gallery-label">{current ? current.label : "Illustration · real photos coming soon"}</p>
      {images.length > 1 && (
        <div className="thumbs" role="group" aria-label="Choose photo">
          {images.map((img, k) => (
            <button key={img.url} type="button" className="thumb" aria-pressed={k === i} aria-label={`Photo ${k + 1} of ${images.length}: ${img.label}`} onClick={() => show(k)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url.replace("/w_1000,", "/w_160,")} alt="" loading="lazy" width={120} height={120} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
