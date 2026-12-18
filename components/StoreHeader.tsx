"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import { cartCount, useCart } from "@/lib/cart";

export function ChatIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" fill="currentColor" />
    </svg>
  );
}

export function BagIcon({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

/** Sticky header that tightens once the page scrolls. */
export default function StoreHeader({
  name, slug, waLink, links,
}: { name: string; slug: string; waLink: string | null; links: { href: string; label: string }[] }) {
  const [scrolled, setScrolled] = useState(false);
  const count = cartCount(useCart(slug));

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScrolled(window.scrollY > 24));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}`}>
      <div className="wrap header-row">
        <Link href={`/${slug}`} className="header-logo" aria-label={`${name} home`}>
          <Logo name={name} />
        </Link>
        <nav className="header-nav" aria-label="Main">
          {links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
        </nav>
        <div className="header-actions">
          {waLink && (
            <a className="btn btn-ghost btn-sm header-wa" href={waLink} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp us">
              <ChatIcon size={16} /> <span>WhatsApp us</span>
            </a>
          )}
          <Link className="btn btn-accent btn-sm header-bag" href={`/${slug}/bag`} aria-label={`Bag, ${count} item${count === 1 ? "" : "s"}`}>
            <BagIcon size={17} /> <span>Bag</span>
            {count > 0 && <span className="bag-count" aria-hidden="true">{count}</span>}
          </Link>
        </div>
      </div>
    </header>
  );
}
