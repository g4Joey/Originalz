"use client";

import { useEffect, useRef, useState } from "react";

const TRIGGER = 72; // how far the indicator travels before letting go reloads
const MAX = 104;

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/**
 * Pull down to reload, for the iPhone home-screen app only: iOS gives it no refresh of its own.
 * Browsers (and Android's installed app) already have one, so there this does nothing.
 */
export default function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [loading, setLoading] = useState(false);
  const dist = useRef(0);

  useEffect(() => {
    if ((navigator as { standalone?: boolean }).standalone !== true) return;
    let start: { x: number; y: number } | null = null;
    let pulling = false;
    let busy = false;
    const edited = new Set<Field>();

    const set = (n: number) => { dist.current = n; setPull(n); };
    const stop = () => { start = null; pulling = false; set(0); };

    /** Only from the very top, and not inside a pop-up or a list that is itself scrolled down. */
    const canStart = (target: EventTarget | null) => {
      if (window.scrollY > 0 || !(target instanceof Element)) return false;
      if (target.closest(".sheet-scrim, .chat-panel, textarea, select, input[type=range]")) return false;
      for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) if (el.scrollTop > 0) return false;
      return true;
    };

    const onInput = (e: Event) => {
      const f = e.target as Field;
      if (f?.matches?.("input:not([type=search]), textarea, select")) edited.add(f);
    };
    const onStart = (e: TouchEvent) => {
      if (busy) return;
      if (e.touches.length !== 1 || !canStart(e.target)) return stop();
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onMove = (e: TouchEvent) => {
      if (!start || busy) return;
      if (e.touches.length !== 1) return stop();
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      if (!pulling) {
        if (Math.hypot(dx, dy) < 10) return;
        if (dy < Math.abs(dx) * 1.5) return stop(); // swiping a carousel, or scrolling
        pulling = true;
      }
      set(Math.max(0, Math.min(MAX, (dy - 10) * 0.5)));
    };
    const onEnd = () => {
      if (!start || busy) return;
      if (dist.current < TRIGGER) return stop();
      const unsaved = [...edited].some((f) => f.isConnected && f.value.trim() !== "");
      if (unsaved && !window.confirm("Refresh now? Anything you typed and haven't saved will be lost.")) return stop();
      busy = true;
      set(TRIGGER);
      setLoading(true);
      window.location.reload();
    };

    const passive = { passive: true } as const;
    document.addEventListener("input", onInput, true);
    document.addEventListener("touchstart", onStart, passive);
    document.addEventListener("touchmove", onMove, passive);
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", stop);
    return () => {
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", stop);
    };
  }, []);

  if (!pull && !loading) return null;
  const ready = pull >= TRIGGER;
  return (
    <div className={`ptr${ready ? " is-ready" : ""}${loading ? " is-loading" : ""}`} role="status"
      style={{ transform: `translate(-50%, ${pull}px)`, opacity: Math.min(1, pull / 40) }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        style={loading ? undefined : { transform: `rotate(${pull * 3}deg)` }}>
        <path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 3v4.5h-4.5" />
      </svg>
      <span className="sr-only">{loading ? "Refreshing" : ""}</span>
    </div>
  );
}
