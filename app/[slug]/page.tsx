import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { digits, getHours, getTenantBySlug, listVisibleProducts } from "@/lib/db";
import { byStockThenNew, toCard, type CardData } from "@/lib/cards";
import { artKind } from "@/lib/catalog";
import { sortByStoreOrder } from "@/lib/categories";
import { normalizeSections, type SectionId } from "@/lib/sections";
import ShopGrid from "@/components/ShopGrid";
import { AUDIENCE_FILTERS, forAudience } from "@/lib/audience";
import { Audiences, Authenticity, Categories, Hero, HowToOrder, Rail, Visit } from "@/components/StoreSections";

// Cached, and refreshed instantly whenever the owner makes an edit (revalidatePath).
export const revalidate = 3600;
// Pages are built on first visit, then served from cache until an edit refreshes them.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTenantBySlug((await params).slug);
  if (!t) return {};
  const title = `${t.name} — ${t.tagline}`;
  return {
    title,
    description: t.about.slice(0, 160),
    alternates: { canonical: `/${t.slug}` },
    openGraph: { title, description: t.about.slice(0, 160), type: "website", siteName: t.name },
  };
}

export default async function StorePage({ params }: Props) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const [products, hours] = await Promise.all([listVisibleProducts(tenant), getHours(tenant)]);
  const currency = process.env.CURRENCY_SYMBOL || "GH₵";
  const wa = digits(tenant.whatsapp_display);
  const ctx = { tenant, currency, waLink: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${tenant.name}! `)}` : null };

  const cards: CardData[] = products.map((p) => toCard(tenant, p)).sort(byStockThenNew);
  const inStock = cards.filter((c) => c.inStock);
  // Hero: today's best deals, biggest discount first. With no sales running, the featured items instead.
  const deals = inStock.filter((c) => c.percentOff > 0 && c.image).sort((a, b) => b.percentOff - a.percentOff || a.price - b.price).slice(0, 3);
  const heroMode: "deals" | "featured" = deals.length ? "deals" : "featured";
  const featured = deals.length ? deals : inStock.filter((c) => c.image).sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 3);
  const categories = sortByStoreOrder([...new Set(cards.map((c) => c.category))], tenant.categories);
  const catTiles = categories.map((name) => {
    const inCat = cards.filter((c) => c.category === name);
    const first = inCat.find((c) => c.inStock && c.image) ?? inCat.find((c) => c.image) ?? inCat[0];
    return { name, count: inCat.length, art: artKind(name, first.name), color: first.color, image: first.image?.url ?? null };
  });
  // Men / Women / Kids tiles: the photo comes from an item made just for that group (model shots look best).
  const audTiles = AUDIENCE_FILTERS.map((a) => {
    const list = cards.filter((c) => forAudience(c.audience, a.id));
    const own = list.filter((c) => c.audience === a.id && c.inStock && c.image);
    const pick = own.find((c) => /_model/i.test(c.image!.url)) ?? own[0] ?? list.find((c) => c.image);
    return { id: a.id, label: a.label, count: list.length, image: pick?.image?.url ?? null };
  });
  const newIn = [...inStock].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
  const sale = inStock.filter((c) => c.percentOff > 0).sort((a, b) => b.percentOff - a.percentOff);
  const mostlyOriginal = cards.length > 0 && cards.filter((c) => c.isOriginal).length / cards.length >= 0.5;
  const headline: [string, string, string] = mostlyOriginal ? ["100%", "Original.", "Zero fakes."] : ["Fresh", "fits,", "every week."];
  const marqueeWords = [...new Set(cards.slice(0, 14).map((c) => c.name.split(" ").slice(0, 2).join(" ")))];

  const render: Record<SectionId, () => React.ReactNode> = {
    hero: () => <Hero ctx={ctx} featured={featured} heroMode={heroMode} words={marqueeWords} headline={headline} />,
    audiences: () => <Audiences ctx={ctx} tiles={audTiles} />,
    categories: () => <Categories ctx={ctx} cats={catTiles} />,
    new_in: () => <Rail ctx={ctx} id="new" kicker="Just landed" title="New in" items={newIn} />,
    on_sale: () => <Rail ctx={ctx} id="sale" kicker="Limited sizes" title="On sale now" items={sale} dark />,
    shop: () => (
      <section className="section" id="shop" aria-labelledby="shop-title">
        <div className="wrap">
          <div className="section-head"><h2 id="shop-title" className="section-title">Shop all</h2></div>
          {cards.length ? (
            <Suspense fallback={<div className="grid">{cards.slice(0, 8).map((c) => <div key={c.id} className="skeleton-card" />)}</div>}>
              <ShopGrid items={cards} categories={categories} currency={currency} />
            </Suspense>
          ) : (
            <div className="empty">
              <p className="empty-title">New stock is on its way</p>
              <p>We&apos;re adding our first items now. Message us on WhatsApp and we&apos;ll tell you the moment your size lands.</p>
            </div>
          )}
        </div>
      </section>
    ),
    authenticity: () => <Authenticity ctx={ctx} />,
    how_to_order: () => <HowToOrder ctx={ctx} />,
    visit: () => <Visit ctx={ctx} hours={hours} />,
  };

  return (
    <main>
      {normalizeSections(tenant.sections)
        .filter((s) => s.visible)
        .map((s) => <div key={s.id} data-section={s.id}>{render[s.id]()}</div>)}
    </main>
  );
}
