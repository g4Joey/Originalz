import { db, type Tenant } from "./db";
import { sendText } from "./whatsapp";

/**
 * Tell the superadmin(s) about a change made by someone else.
 * WhatsApp only works if the platform admin messaged the store number in the last 24 hours
 * (otherwise Meta needs an approved template), so the /admin Activity page is the
 * reliable record. Never throws: a failed alert must not undo a successful edit.
 */
export async function notifyDevelopers(t: Tenant, actor: string, action: string) {
  try {
    if (!t.wa_phone_number_id || !process.env.WHATSAPP_TOKEN) return;
    // Superadmins (the platform owner) hear about every change in every store.
    const { data } = await db().from("admins").select("phone, name").eq("role", "superadmin").not("phone", "is", null);
    const { data: who } = await db().from("admins").select("name").eq("tenant_id", t.id).eq("phone", actor).maybeSingle();
    const by = who?.name || (actor.startsWith("admin:") ? "an admin" : `+${actor}`);
    for (const dev of data ?? []) {
      if (!dev.phone || dev.phone === actor) continue;
      await sendText(t.wa_phone_number_id, dev.phone, `🛍️ ${t.name}: ${by} — ${action}\nReply "undo" to reverse the latest change.`);
    }
  } catch (e) {
    console.error("notifyDevelopers failed", e);
  }
}
