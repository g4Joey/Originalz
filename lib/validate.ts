// Input checks shared by the AI tools. Anything that fails throws, and the AI
// sees the error message and asks the owner/customer to fix it.

export const text = (v: unknown, field: string, max: number, required = true): string => {
  const s = typeof v === "string" ? v.trim() : "";
  if (required && !s) throw new Error(`${field} is required`);
  if (s.length > max) throw new Error(`${field} is too long (max ${max} characters)`);
  return s;
};

export const price = (v: unknown): number => {
  const n = Number(String(v).replace(/[^\d.]/g, ""));
  if (!Number.isFinite(n) || n < 0 || n > 1000000) throw new Error("Price must be a number between 0 and 1,000,000");
  return Math.round(n * 100) / 100;
};

export const hhmm = (v: unknown, field: string): string => {
  const s = String(v ?? "").trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw new Error(`${field} must be HH:MM (24-hour), e.g. 09:00`);
  return s;
};

/** Sizes like ["40","41"] or "S, M, L" → clean array. */
export const list = (v: unknown, field: string, maxItems = 30, maxLen = 12): string[] => {
  const raw = Array.isArray(v) ? v : typeof v === "string" ? v.split(/[,;/|]/) : [];
  const out = raw.map((x) => String(x).trim()).filter(Boolean);
  if (out.length > maxItems) throw new Error(`Too many ${field} (max ${maxItems})`);
  for (const x of out) if (x.length > maxLen) throw new Error(`"${x}" is too long for ${field}`);
  return Array.from(new Set(out));
};

export const httpsUrl = (v: unknown): URL => {
  let u: URL;
  try {
    u = new URL(String(v).trim());
  } catch {
    throw new Error("That isn't a valid link");
  }
  if (u.protocol !== "https:") throw new Error("Link must start with https://");
  return u;
};

/** Minutes to add to UTC to get the business's local time (BUSINESS_TZ_OFFSET, e.g. "+00:00" for Ghana). */
function tzOffsetMinutes(): number {
  const off = process.env.BUSINESS_TZ_OFFSET || "+00:00";
  const m = /^([+-])(\d{2}):(\d{2})$/.exec(off);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

/** Today's weekday (0 = Sunday) in the business's time zone, not the server's. */
export const businessWeekday = (now = Date.now()) => new Date(now + tzOffsetMinutes() * 60000).getUTCDay();

/** Start of the current month in the business's time zone, as a UTC timestamp. */
export function businessMonthStart(now = Date.now()): number {
  const off = tzOffsetMinutes() * 60000;
  const local = new Date(now + off);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - off;
}

export function fmtTime(iso: string) {
  const local = new Date(new Date(iso).getTime() + tzOffsetMinutes() * 60000);
  return local.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
}
