/** What /api/admin/chat streams to the Assistant screen, one JSON object per line. Shared by both sides. */
export type ChatChange = {
  id: number; // change_log id
  action: string;
  productId?: string;
  /** An official brand photo waiting for the owner's yes or no. */
  official?: { name: string; image: string; link: string; source: string };
};

export type ChatEvent =
  | { t: "text"; delta: string }
  | { t: "tool"; name: string; state: "start" | "ok" | "error" }
  | { t: "done"; reply: string; changes: ChatChange[] }
  | { t: "error"; error: string; changes: ChatChange[] };

/** Splits off the quick replies the assistant may end with (">> Yes | No"). Also hides one that's still being written. */
export function splitReplies(raw: string): { text: string; replies: string[] } {
  const at = raw.search(/(^|\n)[ \t]*>>[^\n]*\s*$/);
  if (at < 0) return { text: raw.trim(), replies: [] };
  const replies = raw.slice(at).replace(/^\s*>>/, "").split("|").map((x) => x.trim()).filter((x) => x && x.length <= 60).slice(0, 4);
  return { text: raw.slice(0, at).trim(), replies };
}

/** Saved user messages carry a note for the AI about photos; show it as a photo count instead. */
export function readUserText(raw: string): { text: string; photoCount: number } {
  const m = /^\[Owner sent (\d+)? ?photo\(s\)\] ?/.exec(raw);
  if (!m) return { text: raw, photoCount: 0 };
  const rest = raw.slice(m[0].length);
  return { text: rest.startsWith("(no caption:") ? "" : rest, photoCount: Number(m[1] ?? 1) };
}
