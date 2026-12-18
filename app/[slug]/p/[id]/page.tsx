import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  digits, getTenantBySlug, getVisibleProduct, listVisibleProducts, money, productImages, productUrl, showOfficialLink,
  type Product, type Tenant,
} from "@/lib/db";
import { toCard } from "@/lib/cards";
import ProductView, { type ViewVariant } from "@/components/ProductView";
import { availableSizes, productAvailable, sized, variantAvailable, variantImages, variantsOf } from "@/lib/variants";
import { Rail } from "@/components/StoreSections";

export const revalidate = 3600;
// Pages are built on first visit, then served from cache until an edit refreshes them.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string; id: string }> };

async function load(slug: string, id: string): Promise<{ tenant: Tenant; product: Product } | null> {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) return null;
  const product = await getVisibleProduct(tenant, id);
  return product ? { tenant, product } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const r = await load(slug, id);
  if (!r) return { title: "Item not found" };
  const { tenant: t, product: p } = r;
  const img = productImages(t, p)[0];
  const title = `${p.name}${p.color ? ` – ${p.color}` : ""} – ${money(p.price)} | ${t.name}`;
  const description = (p.description || `${p.brand} ${p.name} at ${t.name}. ${t.delivery_info}`).slice(0, 160);
  // Open Graph: the photo + price show when the link is shared on WhatsApp.
  return {
    title,
    description,
    alternates: { canonical: `/${t.slug}/p/${p.id}` },
    openGraph: { title, description, images: img ? [img.url] : undefined, type: "website", siteName: t.name },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug, id } = await params;
  const r = await load(slug, id);
  if (!r) notFound();
  const { tenant, product: p } = r;

  const currency = process.env.CURRENCY_SYMBOL || "GH₵";
  const card = toCard(tenant, p);
  const wa = digits(tenant.whatsapp_display) || null;
  const related = (await listVisibleProducts(tenant))
    .filter((x) => x.id !== p.id && productAvailable(x))
    .map((x) => toCard(tenant, x))
    .sort((a, b) => Number(b.category === card.category) - Number(a.category === card.category))
    .slice(0, 8);

  const views: ViewVariant[] = variantsOf(p).map((v) => {
    const open = new Set(availableSizes(p, v));
    const imgs = variantImages(tenant, p, v);
    return {
      id: v.id,
      color: v.color,
      code: v.code,
      images: imgs.map((im) => ({ url: sized(im.url, 1000), label: im.label })),
      thumb: imgs[0] ? sized(imgs[0].url, 160) : null,
      sizes: (p.sizes ?? []).map((size) => ({ size, available: open.has(size) })),
      available: variantAvailable(p, v),
    };
  });

  return (
    <main className="product-page">
      <div className="wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href={`/${tenant.slug}`}>Home</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/${tenant.slug}?cat=${encodeURIComponent(card.category)}#shop`}>{card.category}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{p.name}</span>
        </nav>

        <ProductView
          slug={tenant.slug}
          storeName={tenant.name}
          wa={wa}
          productId={p.id}
          name={p.name}
          brand={p.brand}
          price={Number(p.price)}
          priceLabel={money(p.price)}
          wasLabel={card.wasPrice ? money(card.wasPrice) : null}
          percentOff={card.percentOff}
          isOriginal={p.is_original}
          art={card.art}
          tint={card.tint}
          productLink={productUrl(tenant, p)}
          variants={views}
        >
          {p.description && <p className="product-desc">{p.description}</p>}

          <dl className="specs">
            <div><dt>Category</dt><dd>{card.category}</dd></div>
            {tenant.delivery_info && <div><dt>Delivery</dt><dd>{tenant.delivery_info}</dd></div>}
            <div><dt>Payment</dt><dd>Mobile Money or cash, after we confirm your order</dd></div>
          </dl>

          {showOfficialLink(tenant, p) && (
            <p className="official">
              <a href={p.official_product_url!} target="_blank" rel="noopener noreferrer nofollow">
                View this item on {p.official_source} ↗
              </a>
              <span>Compare with the official product page. Prices there may differ.</span>
            </p>
          )}
        </ProductView>
      </div>

      <Rail ctx={{ tenant, currency, waLink: null }} id="related" kicker="You might also like" title={`More from ${tenant.name}`} items={related} seeAll={`/${tenant.slug}#shop`} />
    </main>
  );
}
