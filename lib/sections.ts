/**
 * Homepage sections the owner can show, hide and reorder (by chat or in /admin).
 * The list of sections is FIXED here: the owner chooses which appear and in what
 * order, never what code they contain.
 */
export const SECTION_DEFS = [
  { id: "hero", label: "Hero", hint: "Big opening banner with a featured item" },
  { id: "audiences", label: "Men / Women / Kids", hint: "Three big tiles to shop by who it's for" },
  { id: "categories", label: "Shop by category", hint: "Tiles for each product type" },
  { id: "new_in", label: "New in", hint: "The latest items, in a swipeable row" },
  { id: "on_sale", label: "On sale", hint: "Items with a crossed-out price" },
  { id: "shop", label: "All products", hint: "The full catalogue with filters" },
  { id: "authenticity", label: "100% original promise", hint: "Why customers can trust you" },
  { id: "how_to_order", label: "How to order", hint: "Three steps to ordering on WhatsApp" },
  { id: "visit", label: "Delivery & hours", hint: "Delivery info, opening hours, contact" },
] as const;

export type SectionId = (typeof SECTION_DEFS)[number]["id"];
export type SectionSetting = { id: SectionId; visible: boolean };

export const SECTION_IDS = SECTION_DEFS.map((s) => s.id) as SectionId[];
export const isSectionId = (v: unknown): v is SectionId => SECTION_IDS.includes(v as SectionId);
export const sectionLabel = (id: SectionId) => SECTION_DEFS.find((s) => s.id === id)?.label ?? id;

/** Saved settings → the full ordered list. Unknown ids are dropped; new sections are added, visible. */
export function normalizeSections(raw: unknown): SectionSetting[] {
  const saved = Array.isArray(raw) ? raw : [];
  const out: SectionSetting[] = [];
  for (const s of saved) {
    if (s && typeof s === "object" && isSectionId((s as SectionSetting).id) && !out.some((o) => o.id === (s as SectionSetting).id)) {
      out.push({ id: (s as SectionSetting).id, visible: (s as SectionSetting).visible !== false });
    }
  }
  // Sections added after the owner saved their order go in their default place, not at the end.
  SECTION_IDS.forEach((id, k) => {
    if (out.some((o) => o.id === id)) return;
    const prev = SECTION_IDS.slice(0, k).reverse().find((p) => out.some((o) => o.id === p));
    const at = prev ? out.findIndex((o) => o.id === prev) + 1 : 0;
    out.splice(at, 0, { id, visible: true });
  });
  return out;
}

export function moveSection(list: SectionSetting[], id: SectionId, move: "up" | "down" | "top" | "bottom"): SectionSetting[] {
  const next = [...list];
  const i = next.findIndex((s) => s.id === id);
  if (i < 0) return next;
  const [item] = next.splice(i, 1);
  const to = move === "top" ? 0 : move === "bottom" ? next.length : move === "up" ? Math.max(0, i - 1) : Math.min(next.length, i + 1);
  next.splice(to, 0, item);
  return next;
}
