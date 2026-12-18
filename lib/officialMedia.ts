/**
 * Finds the official product page + image for an ORIGINAL branded item.
 *
 * 1. Claude's web search tool searches ONLY the brand's official domains.
 * 2. Our server opens that page and reads its og:image (the brand's own product photo).
 * 3. Nothing goes live yet: the owner gets the image on WhatsApp and must reply "yes".
 */
import { ai } from "./ai";
import { brandDomains, isOfficialHost } from "./brands";
import { httpsUrl } from "./validate";

export type OfficialMatch = { productUrl: string; imageUrl: string; title: string; source: string };

export async function findOfficialMatch(p: { brand: string; name: string; color: string }): Promise<OfficialMatch> {
  const domains = brandDomains(p.brand);
  if (!domains) {
    throw new Error(`I don't have an official site saved for brand "${p.brand || "unknown"}". Ask the owner to send the official product link instead.`);
  }

  const res = await ai().messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    max_tokens: 1024,
    // Server-side web search, limited to the brand's own websites.
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 3, allowed_domains: domains } as any],
    messages: [
      {
        role: "user",
        content:
          `Find the official product page for this item on ${domains.join(" or ")}:\n` +
          `Brand: ${p.brand}\nModel: ${p.name}\nColour: ${p.color || "any"}\n\n` +
          `Prefer the page for the same colourway. Use only URLs that appeared in your search results.\n` +
          `Reply with ONLY JSON: {"product_url": "https://...", "title": "...", "colour": "..."} ` +
          `or {"product_url": null} if you can't find it.`,
      },
    ],
  });

  const textOut = res.content
    .filter((b: any) => b.type === "text")
    .map((b: any) => b.text)
    .join("\n");
  const json = textOut.slice(textOut.indexOf("{"), textOut.lastIndexOf("}") + 1);
  let found: { product_url?: string | null; title?: string };
  try {
    found = JSON.parse(json);
  } catch {
    throw new Error("Couldn't find a matching official product page.");
  }
  if (!found.product_url) throw new Error(`No matching product found on ${domains[0]}.`);

  const pageUrl = httpsUrl(found.product_url);
  if (!isOfficialHost(pageUrl, domains)) throw new Error("The match wasn't on the brand's official site, so I ignored it.");

  return {
    productUrl: pageUrl.toString(),
    imageUrl: await readOgImage(pageUrl),
    title: found.title || p.name,
    source: pageUrl.hostname.replace(/^www\./, ""),
  };
}

/** Owner pasted an official link themselves: read its product image. */
export async function matchFromLink(link: string, brand: string): Promise<OfficialMatch> {
  const url = httpsUrl(link);
  const domains = brandDomains(brand);
  if (domains && !isOfficialHost(url, domains)) {
    throw new Error(`That link isn't on ${brand}'s official site (${domains.join(", ")}).`);
  }
  return { productUrl: url.toString(), imageUrl: await readOgImage(url), title: "", source: url.hostname.replace(/^www\./, "") };
}

/** Read the page's Open Graph image (what the brand itself uses for sharing the product). */
async function readOgImage(page: URL): Promise<string> {
  let html = "";
  try {
    const res = await fetch(page, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; StoreAssistant/1.0)", Accept: "text/html" },
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    });
    if (res.ok) html = (await res.text()).slice(0, 600000);
  } catch {
    /* fall through */
  }
  const m =
    html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
    html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
  if (!m) {
    throw new Error(
      `Found the product page (${page.toString()}) but couldn't read its image — the site may block automated visits. ` +
        `The link can still be used: approve it as link-only, or ask the owner to send a direct image link.`,
    );
  }
  const img = new URL(m[1].replace(/&amp;/g, "&"), page);
  if (img.protocol !== "https:") throw new Error("Official image isn't served over https.");
  return img.toString();
}
