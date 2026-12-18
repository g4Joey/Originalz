/**
 * Product types ("categories") per store, in display order, stored in tenants.categories.
 * Types used by products but missing from the saved list are added (visible) so nothing disappears by accident.
 * A hidden type hides its items from the shop too.
 */
import { CATEGORY_ORDER } from "./catalog";

export type CategorySetting = { name: string; visible: boolean };

export const MAX_CATEGORIES = 40;
export const cleanCategoryName = (v: unknown): string => {
  const s = typeof v === "string" ? v.normalize("NFKC").replace(/\s+/g, " ").trim() : "";
  if (!s) throw new Error("Give the product type a name.");
  if (s.length > 40) throw new Error("Product type names can be at most 40 characters.");
  if (!/^[\p{L}\p{N} &'()\/+.-]+$/u.test(s)) throw new Error("Use letters, numbers and spaces for product types.");
  return s;
};

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Saved list + types in use → full ordered list. Unknown/broken entries are dropped. */
export function normalizeCategories(saved: unknown, inUse: string[] = []): CategorySetting[] {
  const out: CategorySetting[] = [];
  for (const c of Array.isArray(saved) ? saved : []) {
    const name = c && typeof c === "object" && typeof (c as CategorySetting).name === "string" ? (c as CategorySetting).name.trim() : "";
    if (name && !out.some((o) => same(o.name, name))) out.push({ name, visible: (c as CategorySetting).visible !== false });
  }
  // Types in use but not saved yet: in the standard order first, then the rest alphabetically.
  const missing = [...new Set(inUse.map((s) => s.trim()).filter(Boolean))].filter((n) => !out.some((o) => same(o.name, n)));
  missing.sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a), ib = CATEGORY_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
  for (const name of missing) out.push({ name, visible: true });
  return out.slice(0, MAX_CATEGORIES);
}

export const hiddenCategories = (saved: unknown): Set<string> =>
  new Set(normalizeCategories(saved).filter((c) => !c.visible).map((c) => c.name.toLowerCase()));

/** Sort a list of type names by the store's order. */
export function sortByStoreOrder(names: string[], saved: unknown): string[] {
  const order = normalizeCategories(saved, names).map((c) => c.name.toLowerCase());
  return [...names].sort((a, b) => order.indexOf(a.toLowerCase()) - order.indexOf(b.toLowerCase()));
}

export function moveCategory(list: CategorySetting[], name: string, move: "up" | "down"): CategorySetting[] {
  const next = [...list];
  const i = next.findIndex((c) => same(c.name, name));
  if (i < 0) return next;
  const j = move === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= next.length) return next;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
