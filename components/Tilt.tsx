"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * 3D tilt that follows the mouse or finger, with a moving glare.
 * - Only transform/opacity change (cheap on low-end phones), batched per animation frame.
 * - touch-action: pan-y keeps vertical scrolling working on phones.
 * - Turned off for users who ask for reduced motion.
 */
export default function Tilt({ children, className = "", max = 10 }: { children: ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const still = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    still.current = mq.matches;
    const onChange = () => (still.current = mq.matches);
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  function track(e: React.PointerEvent) {
    const el = ref.current;
    if (!el || still.current) return;
    const r = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${((0.5 - y) * max).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((x - 0.5) * max).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      el.dataset.active = e.pointerType === "mouse" ? "hover" : "touch";
    });
  }

  function reset() {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    delete el.dataset.active;
  }

  return (
    <div
      ref={ref}
      className={`tilt ${className}`}
      onPointerMove={track}
      onPointerDown={track}
      onPointerLeave={reset}
      onPointerCancel={reset}
      onPointerUp={(e) => e.pointerType !== "mouse" && reset()}
    >
      {children}
      <span className="tilt-glare" aria-hidden="true" />
    </div>
  );
}
