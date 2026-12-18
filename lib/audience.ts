/** Who an item is for. "unisex" items show under both Men and Women. */
export const AUDIENCES = ["men", "women", "kids", "unisex"] as const;
export type Audience = (typeof AUDIENCES)[number];
export type AudienceFilter = "men" | "women" | "kids";

export const AUDIENCE_FILTERS: { id: AudienceFilter; label: string }[] = [
  { id: "men", label: "Men" },
  { id: "women", label: "Women" },
  { id: "kids", label: "Kids" },
];

export const isAudience = (v: unknown): v is Audience => AUDIENCES.includes(v as Audience);
export const isAudienceFilter = (v: unknown): v is AudienceFilter => v === "men" || v === "women" || v === "kids";

/** Does an item belong under this Men / Women / Kids filter? */
export const forAudience = (a: Audience | string | undefined, f: AudienceFilter) =>
  f === "kids" ? a === "kids" : a === f || a === "unisex" || !a;
