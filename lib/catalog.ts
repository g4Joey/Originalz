/** Product categories and the placeholder illustration used for each one. */

export type ArtKind =
  | "sneaker" | "runner" | "slide" | "boot" | "jacket" | "hoodie" | "tee" | "jersey"
  | "pants" | "shorts" | "cap" | "bag" | "socks";

/** Suggested categories, in the order they appear on the site. Others are allowed and go last. */
export const CATEGORY_ORDER = [
  "Sneakers", "Running", "Basketball", "Slides", "Football boots", "Tracksuits", "Jackets", "Hoodies",
  "T-shirts", "Jerseys", "Pants", "Shorts", "Caps", "Bags", "Socks",
];

const RULES: [RegExp, ArtKind][] = [
  [/slide|adilette|sandal|slipper/i, "slide"],
  [/boot|predator|copa|\bfg\b|\bsg\b|cleat/i, "boot"],
  [/ultraboost|run|adizero|supernova|solar|boost/i, "runner"],
  [/sneaker|shoe|samba|gazelle|campus|superstar|stan smith|spezial|forum/i, "sneaker"],
  [/hood/i, "hoodie"],
  [/jersey|kit/i, "jersey"],
  [/track ?top|jacket|windbreaker|firebird|tracksuit/i, "jacket"],
  [/tee|t-shirt|shirt|top/i, "tee"],
  [/short/i, "shorts"],
  [/pant|trouser|jogger|tiro/i, "pants"],
  [/cap|hat|bucket/i, "cap"],
  [/bag|backpack|duffel|pouch/i, "bag"],
  [/sock/i, "socks"],
];

export function artKind(category: string, name = ""): ArtKind {
  for (const [re, kind] of RULES) if (re.test(name)) return kind;
  for (const [re, kind] of RULES) if (re.test(category)) return kind;
  return "sneaker";
}

export function sortCategories(cats: string[]): string[] {
  const rank = (c: string) => {
    const i = CATEGORY_ORDER.findIndex((x) => x.toLowerCase() === c.toLowerCase());
    return i < 0 ? 999 : i;
  };
  return [...cats].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A readable colour swatch for a colour name like "Cloud White / Core Black" (first colour wins). */
export function swatch(color: string): string {
  const c = (color.split("/")[0] || "").toLowerCase();
  const map: [RegExp, string][] = [
    [/lime|volt|neon|lemon/, "#c8f03c"], [/mint|aquamarine/, "#7fd6c2"], [/green/, "#1f6b4a"], [/navy|ink|indigo/, "#1d2a4d"],
    [/blue|royal|sky/, "#2f5fd0"], [/maroon|burgundy|ruby/, "#6e1f2b"], [/red|scarlet/, "#c8202f"], [/mauve/, "#9b7bb8"], [/pink/, "#f2a7c3"], [/orange/, "#ff7a2f"], [/yellow|gold/, "#f2c230"],
    [/purple|violet/, "#6b4bb8"], [/brown|gum|tan|earth|khaki|coffee/, "#a4703f"], [/beige|cream|sand|off.?white|wonder|alumina|linen|chalk/, "#e9dfcc"],
    [/grey|gray|silver|metallic/, "#9a9aa0"], [/black/, "#16161a"], [/white/, "#f6f6f4"],
  ];
  for (const [re, hex] of map) if (re.test(c)) return hex;
  return "#d8d4cc";
}
