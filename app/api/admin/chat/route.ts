import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { overLimit, recordEvent, requirePermission, sameOrigin } from "@/lib/auth";
import { loadHistory, runAgent, saveTurns } from "@/lib/ai";
import { recentHistory, undoLast } from "@/lib/changes";
import { ownerSystemPrompt, ownerTools } from "@/lib/ownerTools";

export const runtime = "nodejs";
export const maxDuration = 60;

const ADMIN_HELP = `Here's what I can do:
• Add an item: attach photos and write e.g. "Samba OG, white/black, sizes 40-45, 1450, original"
• "Samba is now 1300" · "Put Samba on sale for 1200" · "End the Samba sale"
• "Samba is sold out" / "back in stock" · "Remove the cap" (hides it)
• "Feature the Ultraboost" · "Hide the How to order section"
• "Banner: 20% off slides this weekend" · "Show orders" · "Confirm AB12CD"
Commands: "undo", "history".`;

/** The owner's assistant inside /admin: same fixed tools, logging and undo as WhatsApp. */
export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const s = await requirePermission("assistant");
  if ("error" in s) return NextResponse.json({ error: s.error }, { status: s.status });

  const body = await req.json().catch(() => ({}));
  const message = String(body.message ?? "").trim().slice(0, 1000);
  const uploadIds = (Array.isArray(body.uploadIds) ? body.uploadIds : []).map(Number).filter(Number.isInteger).slice(0, 6);
  if (!message && !uploadIds.length) return NextResponse.json({ error: "Type a message or add a photo." }, { status: 400 });

  // Fixed commands are handled in code, never by the AI.
  const cmd = message.toLowerCase();
  if (!uploadIds.length) {
    if (cmd === "undo") return NextResponse.json({ reply: await undoLast(s.tenant, s.actor), changed: true });
    if (cmd === "history") return NextResponse.json({ reply: await recentHistory(s.tenant) });
    if (cmd === "help" || cmd === "menu") return NextResponse.json({ reply: ADMIN_HELP });
  }

  const key = `admin-chat:${s.admin.id}`;
  if (await overLimit([key], 40, 10)) return NextResponse.json({ error: "That's a lot of messages — wait a few minutes." }, { status: 429 });
  await recordEvent([key]);

  // Only this admin's own unused uploads can be shown to the AI.
  let images: string[] = [];
  if (uploadIds.length) {
    const { data } = await db().from("owner_uploads").select("url").eq("tenant_id", s.tenant.id).eq("phone", s.actor).eq("used", false).in("id", uploadIds);
    images = (data ?? []).map((r: { url: string }) => r.url);
  }
  const userText = images.length
    ? `[Owner sent ${images.length} photo(s)] ${message || "(no caption: identify the item from the photos and ask for anything missing, like the price and sizes)"}`
    : message;

  const history = await loadHistory(s.tenant.id, s.actor, "owner", 8);
  const reply = await runAgent({
    system: ownerSystemPrompt(s.tenant),
    tools: ownerTools({ tenant: s.tenant, actor: s.actor }),
    history,
    userText,
    images,
  });
  await saveTurns(s.tenant.id, s.actor, "owner", userText, reply);
  return NextResponse.json({ reply, changed: true });
}
