import { ImageResponse } from "next/og";

// iPhone/iPad home-screen icon. iOS ignores SVG icons and rounds the corners itself,
// so this is a full-bleed square PNG of the Z mark on the ink background.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
<rect width="120" height="120" fill="#0d0d0f"/>
<circle cx="60" cy="60" r="44" fill="none" stroke="#ff5a1f" stroke-width="3.5" stroke-dasharray="6 6"/>
<path d="M48 47 H76 L48 76 H76" fill="none" stroke="#ff5a1f" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".45"/>
<path d="M44 43 H72 L44 72 H72" fill="none" stroke="#f3f0ea" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>
</svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img width={180} height={180} alt="" src={`data:image/svg+xml;base64,${Buffer.from(mark).toString("base64")}`} />
    ),
    size,
  );
}
