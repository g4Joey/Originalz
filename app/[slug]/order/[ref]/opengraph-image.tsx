import { ImageResponse } from "next/og";
import { getTenantBySlug, money, safeColor } from "@/lib/db";
import { getPublicOrder } from "@/lib/orders";
import { demoEnabled } from "@/lib/demo";
import { ogFonts } from "@/lib/ogFonts";

// The card WhatsApp shows above an order message: store, order number, item photos, total.
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Order summary";

const INK = "#0d0d0f";
const PAPER = "#f3f0ea";

/** JPEG from the adidas CDN (the image renderer can't read WebP/AVIF). */
/** The store mark (same Z badge as the site header and home-screen icon). */
const MARK = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="58" fill="#1b1b1f"/><circle cx="60" cy="60" r="46" fill="none" stroke="#ff5a1f" stroke-width="4" stroke-dasharray="6 6"/><path d="M47 46 H77 L47 77 H77" fill="none" stroke="#ff5a1f" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" opacity=".45"/><path d="M43 42 H73 L43 73 H73" fill="none" stroke="#f3f0ea" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/></svg>`).toString("base64")}`;

const jpg = (url: string) => url.replace(/\/images\/w_\d+,f_auto,/, "/images/w_400,f_jpg,");

export default async function Image({ params }: { params: Promise<{ slug: string; ref: string }> }) {
  const { slug, ref } = await params;
  const t = demoEnabled() ? null : await getTenantBySlug(slug);
  const o = t ? await getPublicOrder(t, ref, 400) : null;
  const accent = safeColor(t?.theme_color ?? "");
  const store = (t?.name ?? "Order").toUpperCase();
  const opts = { ...size, fonts: await ogFonts() };

  if (!t || !o) {
    return new ImageResponse(
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: INK, color: PAPER, fontSize: 64, fontWeight: 800 }}>{store}</div>,
      opts,
    );
  }

  const count = o.lines.reduce((n, l) => n + l.qty, 0);
  const shown = o.lines.filter((l) => l.image).slice(0, 3);
  const more = o.lines.length - shown.length;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: INK, color: PAPER, padding: 56, fontFamily: "Inter" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 520 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={MARK} width={72} height={72} alt="" />
            <div style={{ fontSize: 34, fontWeight: 900, letterSpacing: 6 }}>{store}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: accent, letterSpacing: 8 }}>{o.status === "pending" ? "NEW ORDER" : o.status === "confirmed" ? "CONFIRMED ORDER" : "ORDER"}</div>
            <div style={{ display: "flex", fontSize: 124, fontWeight: 900, letterSpacing: 6, lineHeight: 1.05 }}>{o.ref}</div>
            <div style={{ display: "flex", fontSize: 32, fontWeight: 500, color: "#a9a59c", marginTop: 10 }}>
              {count} item{count === 1 ? "" : "s"} · {o.fulfilment}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", padding: "14px 26px", borderRadius: 999, background: accent, color: "#000", fontSize: 40, fontWeight: 900 }}>{money(o.total)}</div>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 500, color: "#a9a59c" }}>Tap to view</div>
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 18 }}>
          {shown.map((l, k) => (
            <div key={k} style={{ display: "flex", flexDirection: "column", width: shown.length === 1 ? 460 : shown.length === 2 ? 260 : 190, borderRadius: 28, overflow: "hidden", background: "#ffffff" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={jpg(l.image!)} alt="" width={shown.length === 1 ? 460 : shown.length === 2 ? 260 : 190} height={shown.length === 1 ? 460 : shown.length === 2 ? 260 : 190} style={{ objectFit: "cover" }} />
              <div style={{ display: "flex", padding: "12px 16px", fontSize: 22, fontWeight: 800, color: INK, whiteSpace: "nowrap", overflow: "hidden" }}>
                {l.qty}× {l.name.length > 16 ? `${l.name.slice(0, 15).trim()}…` : l.name}
              </div>
            </div>
          ))}
          {more > 0 && <div style={{ display: "flex", fontSize: 40, fontWeight: 900, color: accent }}>+{more}</div>}
        </div>
      </div>
    ),
    opts,
  );
}
