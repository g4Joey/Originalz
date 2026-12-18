"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CardData } from "@/lib/cards";
import ProductCard from "./ProductCard";
import { AUDIENCE_FILTERS, forAudience, isAudienceFilter } from "@/lib/audience";

// Everyday words → what we call things, so "shoes" or "trainers" finds sneakers.
const SYNONYMS: Record<string, string[]> = {
  shoe: ["sneakers", "running", "football boots", "shoe"], shoes: ["sneakers", "running", "football boots", "shoe"],
  trainers: ["sneakers", "running"], kicks: ["sneakers"], sneaker: ["sneakers"],
  slide: ["slides"], slippers: ["slides"], sandals: ["slides"], boots: ["football boots"],
  tracksuit: ["tracksuits", "track"], jacket: ["track top", "tracksuits", "jacket"], trousers: ["pants"], joggers: ["pants"],
  tee: ["t-shirt"], tshirt: ["t-shirt"], shirt: ["t-shirt", "jersey"], jersey: ["jersey", "jerseys"], hat: ["cap"],
  socks: ["socks"], bag: ["bag", "duffel"],
};
// "men" is inside "women", so who-it's-for words use the audience field instead of text matching.
const WHO: Record<string, "men" | "women" | "kids"> = {
  men: "men", mens: "men", man: "men", male: "men", women: "women", womens: "women", woman: "women", ladies: "women", female: "women",
  kids: "kids", kid: "kids", children: "kids", child: "kids", boys: "kids", girls: "kids", junior: "kids",
};

/** Every word must match somewhere (name, colours, category, who it's for). */
function matches(p: CardData, words: string[]) {
  const hay = `${p.name} ${p.brand} ${p.category} ${p.colors.map((c) => c.color).join(" ")}`.toLowerCase();
  return words.every((w) => (WHO[w] ? forAudience(p.audience, WHO[w]) : hay.includes(w)) || (SYNONYMS[w] ?? []).some((s) => hay.includes(s)));
}

type Sort = "featured" | "new" | "low" | "high";
const SORTS: { id: Sort; label: string }[] = [
  { id: "featured", label: "Recommended" },
  { id: "new", label: "Newest" },
  { id: "low", label: "Price: low to high" },
  { id: "high", label: "Price: high to low" },
];

/**
 * The full catalogue with category chips, search and sort.
 * Filters live in the URL (?cat=&sort=), so "back" from a product returns to the same view.
 */
export default function ShopGrid({ items, categories, currency }: { items: CardData[]; categories: string[]; currency: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const cat = params.get("cat") ?? "";
  const forParam = params.get("for");
  const aud = isAudienceFilter(forParam) ? forParam : null;
  const sort = (SORTS.some((s) => s.id === params.get("sort")) ? params.get("sort") : "featured") as Sort;
  const [q, setQ] = useState("");

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}#shop`, { scroll: false });
  }

  const shown = useMemo(() => {
    const words = q.normalize("NFKC").toLowerCase().slice(0, 60).replace(/[^\p{L}\p{N}\s/-]/gu, " ").split(/\s+/).filter(Boolean);
    const list = items.filter((p) => (!aud || forAudience(p.audience, aud)) && (!cat || p.category === cat) && (!words.length || matches(p, words)));
    const sorters: Record<Sort, (a: CardData, b: CardData) => number> = {
      featured: (a, b) => Number(b.inStock) - Number(a.inStock) || Number(b.featured) - Number(a.featured) || b.percentOff - a.percentOff,
      new: (a, b) => b.createdAt.localeCompare(a.createdAt),
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
    };
    return [...list].sort(sorters[sort]);
  }, [items, cat, aud, q, sort]);
  const inAud = aud ? items.filter((p) => forAudience(p.audience, aud)) : items;

  return (
    <div className="shop">
      <div className="shop-tools">
        <div className="aud-seg" role="group" aria-label="Shop for">
          <button type="button" aria-pressed={!aud} onClick={() => setParam("for", "")}>Everyone</button>
          {AUDIENCE_FILTERS.map((a) => (
            <button key={a.id} type="button" aria-pressed={aud === a.id} onClick={() => setParam("for", aud === a.id ? "" : a.id)}>{a.label}</button>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Filter by category">
          <button type="button" className="chip" aria-pressed={!cat} onClick={() => setParam("cat", "")}>
            All <span className="chip-count">{inAud.length}</span>
          </button>
          {categories.filter((c) => inAud.some((p) => p.category === c)).map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setParam("cat", cat === c ? "" : c)}>
              {c} <span className="chip-count">{inAud.filter((p) => p.category === c).length}</span>
            </button>
          ))}
        </div>
        <div className="shop-row">
          <label className="field field-search">
            <span className="sr-only">Search products</span>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setQ(""); }}
              placeholder="Search Samba, slides, black, size…"
              maxLength={60}
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Search products"
            />
            {q && (
              <button type="button" className="search-clear" onClick={() => setQ("")} aria-label="Clear search">×</button>
            )}
          </label>
          <label className="field field-sort">
            <span className="sr-only">Sort products</span>
            <select value={sort} onChange={(e) => setParam("sort", e.target.value === "featured" ? "" : e.target.value)}>
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      <p className="shop-count" aria-live="polite">
        {shown.length} {shown.length === 1 ? "item" : "items"}{aud ? ` for ${AUDIENCE_FILTERS.find((a) => a.id === aud)!.label.toLowerCase()}` : ""}{cat ? ` in ${cat}` : ""}{q.trim() ? ` matching “${q.trim()}”` : ""}
      </p>

      {shown.length ? (
        <div className="grid">
          {shown.map((p, k) => <ProductCard key={p.id} p={p} currency={currency} priority={k < 4} />)}
        </div>
      ) : (
        <div className="empty">
          <p className="empty-title">Nothing here yet</p>
          <p>
            No {cat ? cat.toLowerCase() : "items"}{q.trim() ? ` matching “${q.trim()}”` : ""} right now. New stock lands every week —
            message us and we&apos;ll tell you when your size arrives.
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => { setQ(""); router.replace(`${pathname}#shop`, { scroll: false }); }}>
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
