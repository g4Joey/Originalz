import crypto from "crypto";

const GRAPH = () => `https://graph.facebook.com/${process.env.GRAPH_VERSION || "v21.0"}`;
const auth = () => ({ Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}` });

/** Verify Meta's X-Hub-Signature-256 header so nobody can fake webhook calls. */
export function verifySignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Send a plain text reply. Free-form text only works inside the 24-hour customer service window. */
export async function sendText(phoneNumberId: string, to: string, text: string): Promise<boolean> {
  const res = await fetch(`${GRAPH()}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { ...auth(), "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: text.slice(0, 4000), preview_url: true },
    }),
  });
  if (!res.ok) console.error("WhatsApp send failed", res.status, await res.text());
  return res.ok;
}

/**
 * Send an approved message template (works outside the 24-hour window).
 * `params` fill the template body's {{1}}, {{2}}, ... in order.
 */
export async function sendTemplate(phoneNumberId: string, to: string, name: string, lang: string, params: string[]): Promise<boolean> {
  const res = await fetch(`${GRAPH()}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { ...auth(), "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name,
        language: { code: lang },
        components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text: text.slice(0, 200) || "-" })) }],
      },
    }),
  });
  if (!res.ok) console.error("WhatsApp template send failed", res.status, await res.text());
  return res.ok;
}

/** Send an image by public URL with a caption. */
export async function sendImage(phoneNumberId: string, to: string, link: string, caption: string) {
  const res = await fetch(`${GRAPH()}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { ...auth(), "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "image",
      image: { link, caption: caption.slice(0, 1000) },
    }),
  });
  if (!res.ok) console.error("WhatsApp image send failed", res.status, await res.text());
}

/** Download an image the owner sent, so it can be stored in the gallery. */
export async function downloadMedia(mediaId: string): Promise<{ buffer: Buffer; mime: string }> {
  const meta = await fetch(`${GRAPH()}/${mediaId}`, { headers: auth() });
  if (!meta.ok) throw new Error(`Media lookup failed: ${meta.status}`);
  const { url, mime_type } = (await meta.json()) as { url: string; mime_type: string };
  const file = await fetch(url, { headers: auth() });
  if (!file.ok) throw new Error(`Media download failed: ${file.status}`);
  return { buffer: Buffer.from(await file.arrayBuffer()), mime: mime_type };
}
