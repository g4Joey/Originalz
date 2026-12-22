import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";
import { overLimit, recordEvent, requirePermission, sameOrigin, type AdminSession } from "@/lib/auth";
import { aiReady, loadHistory, runAgent, saveTurns } from "@/lib/ai";
import { recentHistory, undoLast } from "@/lib/changes";
import { ownerSystemPrompt, ownerTools } from "@/lib/ownerTools";
import type { ChatChange, ChatEvent } from "@/lib/chatEvents";

export const runtime = "nodejs";
export const maxDuration = 60;

const ADMIN_HELP = `Here's what I can do:
- **Add an item:** attach photos and write e.g. "Samba OG, white/black, sizes 40-45, 1450, original"
- **Prices:** "Samba is now 1300", "Put Samba on sale for 1200", "End the Samba sale"
- **Stock:** "Samba is sold out", "Samba is back in stock", "Remove the cap"
- **Homepage:** "Feature the Ultraboost", "Hide the How to order section", "Banner: 20% off slides"
- **Orders:** "Show orders", "Confirm AB12CD"

Type **undo** to reverse the latest change, or **history** to see recent ones.`;

/** Extra rules for this screen; the WhatsApp assistant uses the same tools without them. */
const WEB_CHAT_RULES = `

You are in the website's admin chat, not WhatsApp. These replace the WhatsApp style rules above:
- The screen shows each change you make as a card with an Undo button, so don't repeat the details and don't mention "undo".
- An official photo awaiting approval is shown in the chat with its own yes/no buttons. Just ask if it's the same item.
- You may use **bold** and "- " lists. Keep it to a few short lines.
- When you ask a question that has 2-4 short likely answers, end with one last line in exactly this form, and the owner gets them as buttons: >> Answer one | Answer two`;

/** What went wrong, in words the owner can act on. */
function explain(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return "The AI key was refused. It needs replacing in the site's settings on Vercel.";
  if (e instanceof Anthropic.RateLimitError) return "The AI is busy right now. Wait a minute and try again.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach the AI. Try again in a moment.";
  if (e instanceof Anthropic.APIError && /credit balance/i.test(e.message)) return "The AI account is out of credit. Top it up in the Anthropic Console.";
  return "The AI couldn't answer that. Try again in a moment.";
}

async function latestChangeId(s: AdminSession): Promise<number> {
  const { data } = await db().from("change_log").select("id").eq("tenant_id", s.tenant.id).order("id", { ascending: false }).limit(1).maybeSingle();
  return Number(data?.id ?? 0);
}

/** The changes this admin made since `after`, read from the log (so the receipt is what really happened). */
async function changesSince(s: AdminSession, after: number): Promise<ChatChange[]> {
  const { data } = await db().from("change_log").select("id, action, table_name, row_id")
    .eq("tenant_id", s.tenant.id).eq("actor_phone", s.actor).gt("id", after).order("id").limit(20);
  const rows = (data ?? []) as { id: number; action: string; table_name: string; row_id: string }[];
  const ids = [...new Set(rows.filter((r) => r.table_name === "products").map((r) => r.row_id))];
  const { data: waiting } = ids.length
    ? await db().from("products").select("id, name, official_image_url, official_product_url, official_source")
        .eq("tenant_id", s.tenant.id).eq("official_status", "pending").in("id", ids)
    : { data: [] };
  return rows.map((r) => {
    const last = r.table_name === "products" && rows.findLast((x) => x.row_id === r.row_id) === r;
    const w = last ? (waiting ?? []).find((x) => x.id === r.row_id) : undefined;
    return {
      id: r.id,
      action: r.action,
      productId: r.table_name === "products" ? r.row_id : undefined,
      official: w?.official_image_url
        ? { name: w.name as string, image: w.official_image_url as string, link: (w.official_product_url as string) || "", source: (w.official_source as string) || "" }
        : undefined,
    };
  });
}

/** The owner's assistant inside /admin: same fixed tools, logging and undo as WhatsApp, streamed as it works. */
export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const s = await requirePermission("assistant");
  if ("error" in s) return NextResponse.json({ error: s.error }, { status: s.status });

  const body = await req.json().catch(() => ({}));
  const message = String(body.message ?? "").trim().slice(0, 1000);
  const uploadIds = (Array.isArray(body.uploadIds) ? body.uploadIds : []).map(Number).filter(Number.isInteger).slice(0, 6);
  const startedAt = Number.isFinite(Number(body.startedAt)) ? Math.max(0, Number(body.startedAt)) : 0;
  if (!message && !uploadIds.length) return NextResponse.json({ error: "Type a message or add a photo." }, { status: 400 });

  // Fixed commands are handled in code, never by the AI.
  const cmd = message.toLowerCase();
  if (!uploadIds.length) {
    if (cmd === "undo") return NextResponse.json({ reply: await undoLast(s.tenant, s.actor), changed: true });
    if (cmd === "history") return NextResponse.json({ reply: await recentHistory(s.tenant) });
    if (cmd === "help" || cmd === "menu") return NextResponse.json({ reply: ADMIN_HELP });
  }
  if (!aiReady()) return NextResponse.json({ error: "The AI isn't switched on yet.", code: "ai_off" }, { status: 503 });

  const key = `admin-chat:${s.admin.id}`;
  if (await overLimit([key], 40, 10)) return NextResponse.json({ error: "That's a lot of messages. Wait a few minutes and try again." }, { status: 429 });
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

  const [history, before] = await Promise.all([loadHistory(s.tenant.id, s.actor, "owner", 8, startedAt), latestChangeId(s)]);

  // One JSON object per line.
  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(out) {
      const send = (e: ChatEvent) => {
        try { out.enqueue(enc.encode(`${JSON.stringify(e)}\n`)); } catch { /* the browser stopped listening */ }
      };
      try {
        const reply = await runAgent({
          system: ownerSystemPrompt(s.tenant) + WEB_CHAT_RULES,
          tools: ownerTools({ tenant: s.tenant, actor: s.actor }),
          history,
          userText,
          images,
          signal: req.signal,
          on: {
            text: (delta) => send({ t: "text", delta }),
            tool: (name, state) => send({ t: "tool", name, state }),
          },
        });
        await saveTurns(s.tenant.id, s.actor, "owner", userText, reply);
        send({ t: "done", reply, changes: await changesSince(s, before) });
      } catch (e) {
        if (!req.signal.aborted) {
          console.error("admin chat failed", e);
          send({ t: "error", error: explain(e), changes: await changesSince(s, before).catch(() => []) });
        }
      } finally {
        try { out.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
