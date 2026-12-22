import { revalidatePath } from "next/cache";
import { db, type Tenant } from "./db";
import { notifyDevelopers } from "./notify";

/**
 * Refresh the cached storefront: store page + all product pages.
 * With "layout", Next only matches the route pattern: "/originalz" + "layout" refreshes nothing.
 * This covers every store, which is cheap (pages rebuild on their next visit).
 */
export function refreshSite(_t: Tenant) {
  revalidatePath("/[slug]", "layout");
}

/** Record every edit with a before/after snapshot so it can be undone. */
export async function logChange(
  t: Tenant,
  actor: string,
  action: string,
  table: string,
  rowId: string,
  before: unknown,
  after: unknown,
) {
  await db().from("change_log").insert({
    tenant_id: t.id,
    actor_phone: actor,
    action,
    table_name: table,
    row_id: rowId,
    before: before ?? null,
    after: after ?? null,
  });
  await notifyDevelopers(t, actor, action);
}

/** Change kinds "undo" can reverse. Others (team, platform) are only recorded in Activity. */
const UNDOABLE = ["tenants", "hours", "products", "orders", "product_type_rename"];

/**
 * Reverse the most recent change that hasn't been undone yet.
 * Send "undo" several times to step further back.
 */
export async function undoLast(t: Tenant, actor = ""): Promise<string> {
  const { data: last } = await db()
    .from("change_log")
    .select("*")
    .eq("tenant_id", t.id)
    .eq("undone", false)
    .in("table_name", UNDOABLE)
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!last) return "Nothing to undo.";

  const table: string = last.table_name;
  const before = last.before as Record<string, unknown> | null;

  if (table === "tenants") {
    await db().from("tenants").update(before ?? {}).eq("id", t.id);
  } else if (table === "hours") {
    if (before) await db().from("hours").upsert(before);
    else await db().from("hours").delete().eq("tenant_id", t.id).eq("weekday", Number(last.row_id));
  } else if (table === "product_type_rename") {
    // before/after: { name, categories } — rename the items back and restore the type list.
    const b = before as { name: string; categories: unknown };
    const a = last.after as { name: string };
    await db().from("products").update({ category: b.name }).eq("tenant_id", t.id).eq("category", a.name);
    await db().from("tenants").update({ categories: b.categories }).eq("id", t.id);
  } else if (["products", "orders"].includes(table)) {
    if (before) await db().from(table).update(before).eq("id", last.row_id).eq("tenant_id", t.id);
    else await db().from(table).delete().eq("id", last.row_id).eq("tenant_id", t.id);
  } else {
    return "That change can't be undone automatically.";
  }

  await db().from("change_log").update({ undone: true }).eq("id", last.id);
  refreshSite(t);
  if (actor) await notifyDevelopers(t, actor, `undid: ${last.action}`);
  return `↩️ Undone: ${last.action}\nSend "undo" again to go back further.`;
}

export type ChangeRow = { id: number; actor_phone: string; action: string; undone: boolean; created_at: string };

export async function listChanges(t: Tenant, n = 40): Promise<ChangeRow[]> {
  const { data } = await db()
    .from("change_log")
    .select("id, actor_phone, action, undone, created_at")
    .eq("tenant_id", t.id)
    .order("id", { ascending: false })
    .limit(n);
  return (data ?? []) as ChangeRow[];
}

export async function recentHistory(t: Tenant, n = 8): Promise<string> {
  const { data } = await db()
    .from("change_log")
    .select("action, undone, created_at")
    .eq("tenant_id", t.id)
    .order("id", { ascending: false })
    .limit(n);
  if (!data?.length) return "No changes yet.";
  return (
    "Recent changes (newest first):\n" +
    data
      .map((c: { action: string; undone: boolean; created_at: string }) => {
        const when = new Date(c.created_at).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" });
        return `• ${c.action}${c.undone ? " (undone)" : ""} — ${when}`;
      })
      .join("\n")
  );
}
