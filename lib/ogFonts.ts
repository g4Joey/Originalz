// Inter for generated share images: the built-in font has no ₵ (cedi) and no bold.
// Fetched from Google Fonts once per server instance; falls back to the built-in font if offline.
type Weight = 500 | 800 | 900;
type OgFont = { name: string; data: ArrayBuffer; weight: Weight; style: "normal" };

let cache: Promise<OgFont[]> | null = null;

export function ogFonts(): Promise<OgFont[]> {
  cache ??= (async () => {
    try {
      // No browser User-Agent → Google serves TTF, which the image renderer can read (it can't read WOFF2).
      const css = await (await fetch("https://fonts.googleapis.com/css2?family=Inter:wght@500;800;900", { signal: AbortSignal.timeout(4000) })).text();
      const blocks = [...css.matchAll(/font-weight:\s*(\d+);[\s\S]*?src:\s*url\((https:[^)]+\.ttf)\)/g)];
      const fonts = await Promise.all(blocks.map(async ([, w, url]) => ({
        name: "Inter", weight: Number(w) as Weight, style: "normal" as const,
        data: await (await fetch(url, { signal: AbortSignal.timeout(4000) })).arrayBuffer(),
      })));
      return fonts;
    } catch {
      cache = null; // try again next time
      return [];
    }
  })();
  return cache;
}
