/**
 * Placeholder illustrations for products without photos. Original artwork, no brand
 * logos or trademarked stripes: replaced automatically once the owner sends real photos.
 * Colours come from the product's colour name (first colour = main, second = accent).
 */
import { swatch, type ArtKind } from "@/lib/catalog";

const INK = "#141416";

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("")}`;
}

function palette(color: string) {
  const [a, b] = color.split("/").map((s) => s.trim());
  const main = swatch(a || "white");
  // One colour named → tonal details; two colours → the second one is the accent colour.
  const isDark = parseInt(main.slice(1, 3), 16) < 90;
  let second = b ? swatch(b) : shade(main, isDark ? 0.22 : -0.3);
  if (second === main) second = shade(main, isDark ? 0.22 : -0.3);
  const gum = /gum/i.test(color) ? "#b07a42" : "#f4f2ec";
  return { main, second, gum, dark: shade(main, -0.12) };
}

const S = { stroke: INK, strokeWidth: 3.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Sneaker({ c, runner = false, boot = false }: { c: ReturnType<typeof palette>; runner?: boolean; boot?: boolean }) {
  // Low-profile side view, toe to the right. Runners sit on a thicker, wavy sole.
  const lift = runner ? -12 : 0;
  return (
    <g>
      {boot && [86, 132, 190, 250, 306].map((x) => <rect key={x} x={x} y={290} width={16} height={18} rx={3} fill={c.second} {...S} />)}
      <path
        d={runner ? "M48 256 Q44 302 86 302 L330 300 Q366 298 360 256 Z" : "M50 266 Q48 294 80 294 L336 294 Q362 292 358 266 Z"}
        fill={runner ? "#f7f7f5" : c.gum} {...S}
      />
      {runner && <path d="M66 284 Q108 272 150 286 T232 286 T326 280" fill="none" stroke={c.second} strokeWidth={5} strokeLinecap="round" />}
      <g transform={`translate(0 ${lift})`}>
        {/* upper */}
        <path d="M62 268 L60 228 Q60 204 84 198 L128 190 Q152 186 168 197 L214 222 Q250 232 298 236 Q352 242 358 268 Z" fill={c.main} {...S} />
        {/* collar */}
        <path d="M84 200 Q126 214 166 198" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        {/* heel counter */}
        <path d="M60 228 Q60 206 82 199 L98 196 L102 264 L62 266 Z" fill={c.second} {...S} />
        {/* toe overlay */}
        <path d="M282 236 Q348 242 356 266 L300 266 Q296 248 282 236 Z" fill={c.dark} {...S} />
        {/* one sweeping side overlay (no stripes) */}
        <path d="M112 260 Q182 212 266 232 Q234 246 222 264 Z" fill={c.second} {...S} />
        {/* stitching */}
        <path d="M104 252 Q200 240 300 252" fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="5 6" opacity={0.5} />
        {/* tongue + laces */}
        <path d="M152 193 Q158 176 180 178 L186 202 Z" fill={c.second} {...S} />
        {[0, 1, 2, 3].map((k) => (
          <g key={k}>
            <circle cx={172 + k * 14} cy={202 + k * 6.5} r={2.8} fill={INK} />
            <path d={`M${166 + k * 14} ${210 + k * 6.5} L${180 + k * 14} ${196 + k * 6.5}`} stroke="#fafafa" strokeWidth={4.5} strokeLinecap="round" />
          </g>
        ))}
      </g>
    </g>
  );
}

function Slide({ c }: { c: ReturnType<typeof palette> }) {
  return (
    <g>
      <path d="M58 262 Q50 240 82 236 L326 226 Q360 228 358 254 Q356 282 322 284 L92 292 Q60 292 58 262 Z" fill={c.second} {...S} />
      <path d="M70 254 L326 240" stroke={INK} strokeWidth={1.6} strokeDasharray="5 6" opacity={0.5} />
      <path d="M112 244 Q118 150 206 144 Q290 148 292 236 L254 238 Q250 186 204 184 Q158 186 152 244 Z" fill={c.main} {...S} />
      <path d="M150 196 Q204 170 258 194" fill="none" stroke={INK} strokeWidth={2} opacity={0.35} />
    </g>
  );
}

function Top({ c, kind }: { c: ReturnType<typeof palette>; kind: "jacket" | "hoodie" | "tee" | "jersey" }) {
  const long = kind === "jacket" || kind === "hoodie";
  return (
    <g>
      {kind === "hoodie" && <path d="M150 104 Q140 40 200 36 Q260 40 250 104 Z" fill={c.dark} {...S} />}
      {long ? (
        <>
          <path d="M130 108 L84 136 L62 300 L104 308 L134 182 Z" fill={c.main} {...S} />
          <path d="M270 108 L316 136 L338 300 L296 308 L266 182 Z" fill={c.main} {...S} />
          <path d="M62 300 L104 308 L101 322 L59 314 Z" fill={c.second} {...S} />
          <path d="M338 300 L296 308 L299 322 L341 314 Z" fill={c.second} {...S} />
        </>
      ) : (
        <>
          <path d="M130 106 L76 140 L98 190 L134 172 Z" fill={c.main} {...S} />
          <path d="M270 106 L324 140 L302 190 L266 172 Z" fill={c.main} {...S} />
        </>
      )}
      <path d="M130 106 L170 90 Q200 104 230 90 L270 106 L268 326 L132 326 Z" fill={c.main} {...S} />
      <path d="M132 312 L268 312 L268 326 L132 326 Z" fill={c.second} {...S} />
      {kind === "jacket" && (
        <>
          <path d="M168 90 L172 64 L228 64 L232 90 Q200 104 168 90 Z" fill={c.second} {...S} />
          <path d="M200 96 L200 312" stroke={INK} strokeWidth={3} />
          <rect x={194} y={128} width={12} height={20} rx={3} fill="#d9d9d9" stroke={INK} strokeWidth={2} />
          <path d="M136 180 Q118 240 108 300" stroke={c.second} strokeWidth={7} fill="none" />
          <path d="M264 180 Q282 240 292 300" stroke={c.second} strokeWidth={7} fill="none" />
        </>
      )}
      {kind === "hoodie" && (
        <>
          <path d="M170 92 Q200 124 230 92" fill="none" {...S} />
          <path d="M188 110 L184 168 M212 110 L216 168" stroke={c.second} strokeWidth={4} strokeLinecap="round" />
          <path d="M150 238 L250 238 L262 300 L138 300 Z" fill={c.dark} {...S} />
        </>
      )}
      {kind === "tee" && <path d="M170 90 Q200 116 230 90" fill="none" stroke={c.second} strokeWidth={7} strokeLinecap="round" />}
      {kind === "jersey" && (
        <>
          <path d="M170 90 L200 130 L230 90" fill="none" stroke={c.second} strokeWidth={8} strokeLinejoin="round" />
          <path d="M228 150 L252 150 L252 170 Q240 182 228 170 Z" fill={c.second} {...S} />
          <path d="M76 140 L98 190" stroke={c.second} strokeWidth={7} />
          <path d="M324 140 L302 190" stroke={c.second} strokeWidth={7} />
        </>
      )}
    </g>
  );
}

function Bottoms({ c, short = false }: { c: ReturnType<typeof palette>; short?: boolean }) {
  return short ? (
    <g>
      <path d="M118 120 L282 120 L304 268 L214 280 L200 196 L186 280 L96 268 Z" fill={c.main} {...S} />
      <rect x={118} y={112} width={164} height={22} rx={4} fill={c.dark} {...S} />
      <path d="M110 150 L100 262" stroke={c.second} strokeWidth={7} />
      <path d="M290 150 L300 262" stroke={c.second} strokeWidth={7} />
      <path d="M196 134 L190 160 M204 134 L210 160" stroke="#f4f4f4" strokeWidth={3} strokeLinecap="round" />
    </g>
  ) : (
    <g>
      <path d="M138 70 L262 70 L276 330 L220 332 L200 150 L180 332 L124 330 Z" fill={c.main} {...S} />
      <rect x={138} y={62} width={124} height={22} rx={4} fill={c.dark} {...S} />
      <path d="M134 100 L124 316" stroke={c.second} strokeWidth={6} />
      <path d="M266 100 L276 316" stroke={c.second} strokeWidth={6} />
      <path d="M124 316 L180 318 M220 318 L276 316" stroke={INK} strokeWidth={3} />
      <path d="M196 84 L190 112 M204 84 L210 112" stroke="#f4f4f4" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

function Cap({ c }: { c: ReturnType<typeof palette> }) {
  return (
    <g>
      <path d="M262 226 Q348 222 366 254 Q300 262 240 244 Z" fill={c.dark} {...S} />
      <path d="M84 238 Q88 126 196 120 Q300 126 296 238 Z" fill={c.main} {...S} />
      <path d="M196 120 Q170 170 170 238 M196 120 Q240 170 250 236" fill="none" stroke={INK} strokeWidth={1.8} opacity={0.5} />
      <circle cx={196} cy={119} r={7} fill={c.second} {...S} />
      <path d="M84 238 Q190 252 296 238" fill="none" {...S} />
      <path d="M150 190 L204 178" stroke={c.second} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

function Bag({ c }: { c: ReturnType<typeof palette> }) {
  return (
    <g>
      <path d="M140 150 Q150 84 200 84 Q250 84 260 150" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
      <path d="M140 150 Q150 84 200 84 Q250 84 260 150" fill="none" stroke={c.second} strokeWidth={5} strokeLinecap="round" />
      <path d="M74 176 Q74 150 100 150 L300 150 Q326 150 326 176 L334 290 Q334 306 316 306 L84 306 Q66 306 66 290 Z" fill={c.main} {...S} />
      <path d="M80 172 L320 172" stroke={INK} strokeWidth={2.4} strokeDasharray="3 4" />
      <path d="M100 210 L300 210 L304 276 L96 276 Z" fill={c.dark} {...S} />
      <rect x={176} y={228} width={48} height={22} rx={4} fill={c.second} {...S} />
    </g>
  );
}

function Socks({ c }: { c: ReturnType<typeof palette> }) {
  const sock = (dx: number, fill: string) => (
    <g transform={`translate(${dx} 0)`}>
      <path d="M120 70 L180 70 L182 226 Q186 262 222 272 L250 280 Q274 290 266 312 Q258 330 232 326 L150 312 Q112 304 116 262 Z" fill={fill} {...S} />
      <rect x={120} y={66} width={60} height={26} rx={4} fill={c.second} {...S} />
    </g>
  );
  return <g>{sock(-36, c.main)}{sock(40, c.dark)}</g>;
}

export default function ProductArt({ kind, color, title }: { kind: ArtKind; color: string; title?: string }) {
  const c = palette(color);
  return (
    <svg className="product-art" viewBox="0 0 400 400" role="img" aria-label={title ?? `${kind} illustration`}>
      <ellipse className="art-shadow" cx="208" cy="342" rx="150" ry="16" fill="#000" opacity="0.14" />
      <g className="art-float">
        {kind === "sneaker" && <Sneaker c={c} />}
        {kind === "runner" && <Sneaker c={c} runner />}
        {kind === "boot" && <Sneaker c={c} boot />}
        {kind === "slide" && <Slide c={c} />}
        {(kind === "jacket" || kind === "hoodie" || kind === "tee" || kind === "jersey") && <Top c={c} kind={kind} />}
        {kind === "pants" && <Bottoms c={c} />}
        {kind === "shorts" && <Bottoms c={c} short />}
        {kind === "cap" && <Cap c={c} />}
        {kind === "bag" && <Bag c={c} />}
        {kind === "socks" && <Socks c={c} />}
      </g>
    </svg>
  );
}
