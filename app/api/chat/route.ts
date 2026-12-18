import { NextResponse, type NextRequest } from "next/server";
import { db, getTenantBySlug } from "@/lib/db";
import { demoEnabled } from "@/lib/demo";
import { clientIp, overLimit, recordEvent } from "@/lib/auth";
import { loadHistory, runAgent, saveTurns } from "@/lib/ai";
import { customerSystemPrompt, customerTools } from "@/lib/customerTools";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Website chat widget endpoint (Pro plan). Same customer assistant as WhatsApp. */
export async function POST(req: NextRequest) {
  let body: { slug?: string; sessionId?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const slug = String(body.slug ?? "");
  const sessionId = String(body.sessionId ?? "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 64);
  const message = String(body.message ?? "").trim().slice(0, 1000);
  if (!slug || !sessionId || !message) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const tenant = await getTenantBySlug(slug);
  if (!tenant) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (demoEnabled()) {
    return NextResponse.json({ reply: "This is a preview of the store. The assistant switches on once the store is connected. Meanwhile, tap “WhatsApp us” at the top, or add items to your bag and check out." });
  }
  if (tenant.plan !== "pro") return NextResponse.json({ error: "Chat not enabled" }, { status: 403 });

  const phone = `web:${sessionId}`;

  // Simple rate limit: 8 messages per minute per chat session.
  const { count } = await db()
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", tenant.id)
    .eq("phone", phone)
    .eq("role", "user")
    .gte("created_at", new Date(Date.now() - 60000).toISOString());
  if ((count ?? 0) >= 8) {
    return NextResponse.json({ reply: "You're sending messages quickly — please wait a moment." }, { status: 429 });
  }
  // Per-IP cap across all sessions (new session ids don't get around it). Uses the platform's IP, not a client header.
  const ipKey = `chat:ip:${await clientIp()}`;
  if (await overLimit([ipKey], 40, 10)) {
    return NextResponse.json({ reply: "Lots of messages from your network right now — please try again in a few minutes, or message us on WhatsApp." }, { status: 429 });
  }
  await recordEvent([ipKey]);

  const history = await loadHistory(tenant.id, phone, "web", 10);
  const reply = await runAgent({
    system: customerSystemPrompt(tenant, "web"),
    tools: customerTools({ tenant, channel: "web" }),
    history,
    userText: message,
  });
  await saveTurns(tenant.id, phone, "web", message, reply);
  return NextResponse.json({ reply });
}
