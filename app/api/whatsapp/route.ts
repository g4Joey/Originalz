import { after, NextResponse, type NextRequest } from "next/server";
import { db, digits, getTenantByPhoneNumberId, isOwner, siteUrl, type Tenant } from "@/lib/db";
import { downloadMedia, sendText, verifySignature } from "@/lib/whatsapp";
import { loadHistory, runAgent, saveTurns } from "@/lib/ai";
import { ownerSystemPrompt, ownerTools, recentUploadUrls } from "@/lib/ownerTools";
import { saveOwnerPhoto } from "@/lib/uploads";
import { customerSystemPrompt, customerTools } from "@/lib/customerTools";
import { recentHistory, undoLast } from "@/lib/changes";

export const runtime = "nodejs";
export const maxDuration = 60;

const HELP = `👋 Update your store by WhatsApp:
• Send photo(s) of an item with a caption, e.g.
  "Adidas Samba, white/black, sizes 40-45, 950, original"
• "Change Samba price to 900"
• "Samba is sold out" / "Samba back in stock"
• "Add these photos to the cargo pants" (send photos first)
• "Put Samba on sale for 1200" / "end the Samba sale"
• "Feature the Samba on the homepage" / "hide the How to order section"
• "Put up a banner: 10% off all sneakers this weekend"
• "Turn on official brand images" (original items only — you approve each one)
• "Show orders" / "confirm AB12CD"

Commands: "undo" (reverse last change), "history" (recent changes).`;

/** Meta calls this once to verify the webhook URL. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  if (p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifySignature(raw, req.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Bad signature", { status: 401 });
  }

  const body = JSON.parse(raw);
  // Answer Meta at once and do the slow AI work afterwards, so Meta doesn't retry.
  after(async () => {
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value ?? {};
        for (const msg of value.messages ?? []) {
          try {
            await handleMessage(value.metadata?.phone_number_id, msg);
          } catch (e) {
            console.error("handleMessage failed", e);
          }
        }
      }
    }
  });
  return NextResponse.json({ ok: true });
}

async function handleMessage(phoneNumberId: string, msg: any) {
  // Ignore duplicate deliveries.
  const { error: dup } = await db().from("processed_messages").insert({ wa_message_id: msg.id });
  if (dup) return;

  const tenant = await getTenantByPhoneNumberId(phoneNumberId);
  if (!tenant) return console.warn("No tenant for phone_number_id", phoneNumberId);

  const from = digits(msg.from);
  const reply = async (text: string) => { await sendText(phoneNumberId, from, text); };

  if (await isOwner(tenant.id, from)) {
    await handleOwner(tenant, from, msg, reply);
  } else {
    await handleCustomer(tenant, from, msg, reply);
  }
}

async function handleOwner(tenant: Tenant, from: string, msg: any, reply: (t: string) => Promise<void>) {
  let userText = msg.type === "text" ? String(msg.text?.body ?? "") : "";

  if (msg.type === "image" && msg.image?.id) {
    const { buffer } = await downloadMedia(msg.image.id);
    try {
      await saveOwnerPhoto(tenant, from, buffer);
    } catch (e) {
      return reply(e instanceof Error ? e.message : "Sorry, I couldn't save that photo.");
    }

    const caption = String(msg.image.caption ?? "").trim();
    // Albums arrive as separate messages and usually only one has a caption.
    // Photos without a caption are just saved and wait for the item details.
    if (!caption) {
      return reply('📸 Photo saved. Send more photos, or the item details, e.g. "Adidas Samba, white, sizes 40-45, 950, original". To add to an existing item: "add these to <item name>".');
    }
    userText = `[Owner sent photo(s)] ${caption}`;
  }

  if (!userText.trim()) return reply('I can read text messages and photos. Send "help" for examples.');

  // Fixed commands are handled in code, never by the AI.
  const cmd = userText.trim().toLowerCase();
  if (cmd === "undo") return reply(await undoLast(tenant, from));
  if (cmd === "history") return reply(await recentHistory(tenant));
  if (cmd === "help" || cmd === "menu") return reply(HELP);

  const history = await loadHistory(tenant.id, from, "owner", 8);
  const answer = await runAgent({
    system: ownerSystemPrompt(tenant),
    tools: ownerTools({ tenant, actor: from }),
    history,
    userText,
    images: msg.type === "image" ? await recentUploadUrls(tenant.id, from) : [],
  });
  await saveTurns(tenant.id, from, "owner", userText, answer);
  await reply(answer);
}

async function handleCustomer(tenant: Tenant, from: string, msg: any, reply: (t: string) => Promise<void>) {
  // Basic plan: no AI for customers, just a polite pointer to the website.
  if (tenant.plan !== "pro") {
    return reply(`Thanks for messaging ${tenant.name}! 🙏 See what's in stock here: ${siteUrl(tenant)}\nWe'll reply as soon as we can.`);
  }
  const userText = msg.type === "text" ? String(msg.text?.body ?? "") : "";
  if (!userText.trim()) return reply("Thanks! I can only read text messages. How can I help?");

  const history = await loadHistory(tenant.id, from, "whatsapp", 10);
  const answer = await runAgent({
    system: customerSystemPrompt(tenant, "whatsapp"),
    tools: customerTools({ tenant, channel: "whatsapp", phone: from }),
    history,
    userText: userText.slice(0, 1000),
  });
  await saveTurns(tenant.id, from, "whatsapp", userText, answer);
  await reply(answer);
}
