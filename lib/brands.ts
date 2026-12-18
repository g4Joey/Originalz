/**
 * Official websites per brand. The search for official images and links is
 * restricted to these domains, so the system never pulls pictures from
 * resellers, fake-goods sites or random blogs. Add brands your clients sell.
 */
const BRANDS: Record<string, string[]> = {
  adidas: ["adidas.com", "adidas.co.uk"],
  nike: ["nike.com"],
  jordan: ["nike.com"],
  puma: ["puma.com", "eu.puma.com"],
  "new balance": ["newbalance.com", "newbalance.co.uk"],
  reebok: ["reebok.com"],
  converse: ["converse.com"],
  vans: ["vans.com"],
  asics: ["asics.com"],
  "under armour": ["underarmour.com"],
  fila: ["fila.com"],
  skechers: ["skechers.com"],
  timberland: ["timberland.com"],
  "dr. martens": ["drmartens.com"],
  "dr martens": ["drmartens.com"],
  crocs: ["crocs.com"],
  "the north face": ["thenorthface.com"],
  "levi's": ["levi.com"],
  levis: ["levi.com"],
  "tommy hilfiger": ["tommy.com"],
  "calvin klein": ["calvinklein.us", "calvinklein.co.uk"],
  "ralph lauren": ["ralphlauren.com"],
  lacoste: ["lacoste.com"],
  "hugo boss": ["hugoboss.com"],
  boss: ["hugoboss.com"],
  zara: ["zara.com"],
  "h&m": ["hm.com"],
  uniqlo: ["uniqlo.com"],
  gap: ["gap.com"],
  champion: ["champion.com"],
  carhartt: ["carhartt.com", "carhartt-wip.com"],
  "stone island": ["stoneisland.com"],
  gucci: ["gucci.com"],
  "louis vuitton": ["louisvuitton.com"],
  balenciaga: ["balenciaga.com"],
};

export function brandDomains(brand: string): string[] | null {
  const key = brand.trim().toLowerCase();
  return BRANDS[key] ?? null;
}

/** True if the URL's host is one of the brand's official domains (or a subdomain of one). */
export function isOfficialHost(url: URL, domains: string[]): boolean {
  const host = url.hostname.toLowerCase();
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

export const knownBrands = () => Object.keys(BRANDS);
