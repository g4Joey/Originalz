/** Ghana-friendly phone check: 0XXXXXXXXX, 233XXXXXXXXX or +233 XX XXX XXXX (spaces/dashes allowed) → digits with country code. */
export function normalizePhone(raw: string): string | null {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 10 && d.startsWith("0")) d = `233${d.slice(1)}`;
  if (d.length === 9) d = `233${d}`;
  return /^\d{11,15}$/.test(d) ? d : null;
}
