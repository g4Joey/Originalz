import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { digits, getTenantBySlug, safeColor, textOn } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { normalizeSections, type SectionId } from "@/lib/sections";
import ChatWidget from "@/components/ChatWidget";
import StoreHeader from "@/components/StoreHeader";
import { LogoMark } from "@/components/Logo";

// Header links only point at sections that are switched on.
const NAV: { section: SectionId; anchor: string; label: string }[] = [
  { section: "shop", anchor: "?for=men#shop", label: "Men" },
  { section: "shop", anchor: "?for=women#shop", label: "Women" },
  { section: "shop", anchor: "?for=kids#shop", label: "Kids" },
  { section: "on_sale", anchor: "#sale", label: "Sale" },
  { section: "visit", anchor: "#visit", label: "Delivery" },
];

type Props = { children: ReactNode; params: Promise<{ slug: string }> };

/** Shell shared by a store's pages: accent colour, banner, header, footer, chat. */
export default async function StoreLayout({ children, params }: Props) {
  const tenant = await getTenantBySlug((await params).slug);
  if (!tenant) notFound();

  const accent = safeColor(tenant.theme_color);
  const wa = digits(tenant.whatsapp_display);
  const waLink = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${tenant.name}! `)}` : null;
  const year = new Date().getFullYear();
  const visible = new Set(normalizeSections(tenant.sections).filter((s) => s.visible).map((s) => s.id));

  return (
    <div className="store" style={{ ["--accent" as string]: accent, ["--on-accent" as string]: textOn(accent) }}>
      <a className="skip-link" href="#main">Skip to content</a>
      {demoEnabled() && <div className="demo-ribbon">Demo data · connect Supabase to go live</div>}
      {tenant.banner_active && tenant.banner_text && (
        <div className="banner" role="note"><span>{tenant.banner_text}</span></div>
      )}
      <StoreHeader
        name={tenant.name}
        slug={tenant.slug}
        waLink={waLink}
        links={NAV.filter((n) => visible.has(n.section)).map((n) => ({ href: `/${tenant.slug}${n.anchor}`, label: n.label }))}
      />
      <div id="main">{children}</div>
      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div className="footer-brand">
            <LogoMark size={56} />
            <div>
              <strong>{tenant.name}</strong>
              <p>{tenant.tagline}</p>
            </div>
          </div>
          <div className="footer-meta">
            <p>{tenant.address}{tenant.phone && <> · <a href={`tel:+${digits(tenant.phone)}`}>{tenant.phone}</a></>}</p>
            <p className="fine">
              © {year} {tenant.name}. Independent reseller, not affiliated with or endorsed by the brands we sell.
              Brand names are used only to describe genuine products.
            </p>
          </div>
        </div>
      </footer>
      {tenant.plan === "pro" && <ChatWidget slug={tenant.slug} name={tenant.name} />}
    </div>
  );
}
