/**
 * Originalz logo: a "Z" seal with a rotating "100% authentic" ring, plus the wordmark.
 * Animations are CSS-only (see .logo rules in globals.css) and stop for reduced motion.
 * The emblem alone is also the favicon (app/icon.svg).
 */
export function LogoMark({ size = 44, spin = true }: { size?: number; spin?: boolean }) {
  return (
    <svg className={`logo-mark${spin ? " spin" : ""}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <path id="oz-ring" d="M60,60 m-47,0 a47,47 0 1,1 94,0 a47,47 0 1,1 -94,0" />
      </defs>
      <circle cx="60" cy="60" r="58" className="lm-bg" />
      <g className="lm-ring">
        <text className="lm-text">
          <textPath href="#oz-ring" startOffset="0">ORIGINALZ • 100% AUTHENTIC • ACCRA •</textPath>
        </text>
      </g>
      <circle cx="60" cy="60" r="34" className="lm-core" />
      {/* the Z, with an offset echo that shifts on hover */}
      <path className="lm-echo" d="M46 45 H76 L46 76 H76" />
      <path className="lm-z" d="M44 43 H74 L44 74 H74" pathLength={1} />
    </svg>
  );
}

export default function Logo({ name = "Originalz", compact = false }: { name?: string; compact?: boolean }) {
  // Split the last letter off so it can carry the accent ("ORIGINAL" + "Z").
  const upper = name.toUpperCase();
  const head = upper.slice(0, -1);
  const tail = upper.slice(-1);
  return (
    <span className="logo" aria-label={name}>
      <LogoMark />
      {!compact && (
        <span className="logo-word" aria-hidden="true">
          {head}
          <span className="logo-tail">{tail}</span>
        </span>
      )}
    </span>
  );
}
