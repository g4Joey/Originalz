/**
 * One-tap actions from the /admin panel. Same rules as the AI tools: a fixed list,
 * validated input, every store change logged with before/after (so "undo" works),
 * and each action checks the admin's role first.
 */
import { db, digits, money, safeColor, type Hours, type Product, type Tenant } from "./db";
import { can, hashPassword, normalizeEmail, type AdminSession, type Permission, type Role } from "./auth";
import { logChange, refreshSite, undoLast } from "./changes";
import { setOrderStatus, updateProduct, updateTenant } from "./ownerTools";
import { isSectionId, moveSection, normalizeSections, sectionLabel } from "./sections";
import { cleanCategoryName, MAX_CATEGORIES, moveCategory, normalizeCategories } from "./categories";
import { deleteProductForever, saveProduct } from "./productEditor";
import { hhmm, price as parsePrice, text } from "./validate";
import { findVariant } from "./variants";
import { newRef } from "./orders";
import { normalizePhone } from "./phone";
import { randomBytes } from "node:crypto";

type A = Record<string, unknown> & { type?: string };

/** Which permission each action needs. Anything not listed is refused. */
const NEEDS: Record<string, Permission> = {
  set_stock: "products", set_price: "products", set_visible: "products", set_featured: "products", product_save: "products", product_delete_forever: "products",
  order_status: "orders", order_add: "orders",
  section_visible: "homepage", section_move: "homepage",
  type_add: "types", type_rename: "types", type_visible: "types", type_move: "types", type_delete: "types",
  settings_save: "settings", hours_save: "settings", undo: "settings",
  admin_add: "team", admin_remove: "team", admin_reset: "team", number_add: "team", number_remove: "team",
};

async function productById(s: AdminSession, id: unknown): Promise<Product> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Unknown item");
  const { data } = await db().from("products").select("*").eq("tenant_id", s.tenant.id).eq("id", id).maybeSingle();
  if (!data) throw new Error("Unknown item");
  return data as Product;
}

async function typesInUse(t: Tenant): Promise<string[]> {
  const { data } = await db().from("products").select("category").eq("tenant_id", t.id).limit(2000);
  return [...new Set((data ?? []).map((r: { category: string }) => r.category).filter(Boolean))];
}

/** Team changes aren't undoable (passwords!), but they're recorded in Activity and the superadmin is told. */
const logTeam = (s: AdminSession, action: string, rowId: string) =>
  logChange(s.tenant, s.actor, action, "team", rowId, null, null);

const tempPassword = () => randomBytes(9).toString("base64url"); // 12 characters

export async function runAdminAction(s: AdminSession, a: A): Promise<{ message: string; data?: unknown }> {
  const need = a?.type ? NEEDS[a.type] : undefined;
  if (!need) throw new Error("Unknown action");
  if (!can(s.admin, need)) throw new Error("Your account can't do that. Ask the store owner.");
  const ctx = { tenant: s.tenant, actor: s.actor };
  const t = s.tenant;
  const ok = (message: string, data?: unknown) => ({ message, data });

  switch (a.type) {
    // ----- products -----
    case "set_stock": {
      const p = await productById(s, a.productId);
      const inStock = Boolean(a.inStock);
      await updateProduct(ctx, p, { in_stock: inStock }, `${p.name} ${inStock ? "back in stock" : "sold out"}`);
      return ok(`${p.name} is now ${inStock ? "in stock" : "sold out"}.`);
    }
    case "set_price": {
      const p = await productById(s, a.productId);
      const now = parsePrice(a.price);
      if (!(now > 0)) throw new Error("Enter the new price.");
      const was = a.wasPrice == null || a.wasPrice === "" ? null : parsePrice(a.wasPrice);
      if (was !== null && was <= now) throw new Error(`A sale price must be lower than the old price (${money(was)}).`);
      if (now === Number(p.price) && was === (p.compare_at_price == null ? null : Number(p.compare_at_price))) return ok("Nothing changed.");
      await updateProduct(ctx, p, { price: now, compare_at_price: was },
        was !== null ? `${p.name} on sale: ${money(was)} → ${money(now)}` : `${p.name} price: ${money(Number(p.price))} → ${money(now)}`);
      return ok(was !== null ? `${p.name} is on sale for ${money(now)} (was ${money(was)}).` : `${p.name} is now ${money(now)}.`);
    }
    case "set_visible": {
      const p = await productById(s, a.productId);
      const visible = Boolean(a.visible);
      await updateProduct(ctx, p, { visible }, `${visible ? "Restored" : "Removed"} ${p.name}`);
      return ok(visible ? `${p.name} is back in the shop.` : `${p.name} was removed from the shop. Find it under Removed to bring it back.`);
    }
    case "set_featured": {
      const p = await productById(s, a.productId);
      const featured = Boolean(a.featured);
      await updateProduct(ctx, p, { featured }, `${featured ? "Featured" : "Unfeatured"} ${p.name}`);
      return ok(`${p.name} is ${featured ? "now" : "no longer"} featured.`);
    }
    case "product_save": {
      const r = await saveProduct(ctx, a.product);
      return ok(r.message, { id: r.id });
    }
    case "product_delete_forever": {
      if (s.admin.role !== "superadmin") throw new Error("Only the platform admin can delete items permanently. Remove it instead.");
      if (a.confirm !== "DELETE") throw new Error("Type DELETE to confirm.");
      return ok(await deleteProductForever(ctx, a.productId));
    }

    // ----- orders -----
    case "order_status": {
      if (typeof a.orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(a.orderId)) throw new Error("Unknown order");
      if (a.status !== "confirmed" && a.status !== "cancelled") throw new Error("Unknown status");
      const { data } = await db().from("orders").select("*").eq("tenant_id", t.id).eq("id", a.orderId).maybeSingle();
      if (!data) throw new Error("Unknown order");
      return ok(await setOrderStatus(ctx, data, a.status));
    }
    case "order_add":
      return ok(await recordOrder(s, a));

    // ----- homepage -----
    case "section_visible":
    case "section_move": {
      if (!isSectionId(a.section)) throw new Error("Unknown section");
      const before = normalizeSections(t.sections);
      let next = before;
      let what: string;
      if (a.type === "section_visible") {
        next = before.map((x) => (x.id === a.section ? { ...x, visible: Boolean(a.visible) } : x));
        what = a.visible ? "shown" : "hidden";
      } else {
        if (a.move !== "up" && a.move !== "down") throw new Error("Unknown move");
        next = moveSection(before, a.section, a.move);
        what = `moved ${a.move}`;
      }
      await updateTenant(ctx, { sections: next }, `Section "${sectionLabel(a.section)}" ${what}`);
      return ok(`"${sectionLabel(a.section)}" ${what}.`);
    }

    // ----- product types -----
    case "type_add": {
      const name = cleanCategoryName(a.name);
      const list = normalizeCategories(t.categories, await typesInUse(t));
      if (list.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw new Error(`"${name}" already exists.`);
      if (list.length >= MAX_CATEGORIES) throw new Error(`At most ${MAX_CATEGORIES} product types.`);
      await updateTenant(ctx, { categories: [...list, { name, visible: true }] }, `Added product type "${name}"`);
      return ok(`Added "${name}". Pick it when you add or edit an item.`);
    }
    case "type_rename": {
      const from = cleanCategoryName(a.name);
      const to = cleanCategoryName(a.newName);
      const list = normalizeCategories(t.categories, await typesInUse(t));
      const cur = list.find((c) => c.name.toLowerCase() === from.toLowerCase());
      if (!cur) throw new Error(`No product type "${from}".`);
      if (list.some((c) => c !== cur && c.name.toLowerCase() === to.toLowerCase())) throw new Error(`"${to}" already exists.`);
      const next = list.map((c) => (c === cur ? { ...c, name: to } : c));
      await db().from("products").update({ category: to }).eq("tenant_id", t.id).eq("category", cur.name);
      await db().from("tenants").update({ categories: next }).eq("id", t.id);
      await logChange(t, s.actor, `Renamed product type "${cur.name}" → "${to}"`, "product_type_rename", t.id,
        { name: cur.name, categories: t.categories ?? [] }, { name: to, categories: next });
      refreshSite(t);
      return ok(`Renamed to "${to}". Items in it moved too.`);
    }
    case "type_visible": {
      const name = cleanCategoryName(a.name);
      const list = normalizeCategories(t.categories, await typesInUse(t));
      if (!list.some((c) => c.name.toLowerCase() === name.toLowerCase())) throw new Error(`No product type "${name}".`);
      const visible = Boolean(a.visible);
      await updateTenant(ctx, { categories: list.map((c) => (c.name.toLowerCase() === name.toLowerCase() ? { ...c, visible } : c)) },
        `${visible ? "Showed" : "Hid"} product type "${name}"`);
      return ok(visible ? `"${name}" and its items are back in the shop.` : `"${name}" and its items are hidden from the shop.`);
    }
    case "type_move": {
      const name = cleanCategoryName(a.name);
      if (a.move !== "up" && a.move !== "down") throw new Error("Unknown move");
      const list = normalizeCategories(t.categories, await typesInUse(t));
      await updateTenant(ctx, { categories: moveCategory(list, name, a.move) }, `Moved product type "${name}" ${a.move}`);
      return ok(`Moved "${name}" ${a.move}.`);
    }
    case "type_delete": {
      const name = cleanCategoryName(a.name);
      const { count } = await db().from("products").select("id", { count: "exact", head: true }).eq("tenant_id", t.id).eq("category", name);
      if (count) throw new Error(`"${name}" still has ${count} item(s). Move them to another type first, or hide the type instead.`);
      const list = normalizeCategories(t.categories, await typesInUse(t));
      await updateTenant(ctx, { categories: list.filter((c) => c.name.toLowerCase() !== name.toLowerCase()) }, `Deleted product type "${name}"`);
      return ok(`Deleted "${name}".`);
    }

    // ----- store settings -----
    case "settings_save": {
      const v = (a.settings ?? {}) as Record<string, unknown>;
      const wa = v.whatsapp_display ? normalizePhone(String(v.whatsapp_display)) : "";
      if (v.whatsapp_display && !wa) throw new Error("The WhatsApp number doesn't look right. Use e.g. 024 123 4567.");
      const patch: Partial<Tenant> = {
        name: text(v.name, "Store name", 60),
        tagline: text(v.tagline, "Tagline", 120, false),
        about: text(v.about, "About", 600, false),
        address: text(v.address, "Address", 160, false),
        phone: text(v.phone, "Phone", 30, false),
        whatsapp_display: wa || "",
        delivery_info: text(v.delivery_info, "Delivery info", 200, false),
        banner_text: text(v.banner_text, "Banner", 120, false),
        banner_active: v.banner_active === true,
        theme_color: safeColor(String(v.theme_color ?? ""), t.theme_color),
      };
      if (patch.banner_active && !patch.banner_text) throw new Error("Write the banner text, or switch the banner off.");
      const changed = (Object.keys(patch) as (keyof Tenant)[]).filter((k) => patch[k] !== t[k]);
      if (!changed.length) return ok("Nothing changed.");
      const only = Object.fromEntries(changed.map((k) => [k, patch[k]])) as Partial<Tenant>;
      await updateTenant(ctx, only, `Updated store settings (${changed.join(", ")})`);
      return ok("Store settings saved.");
    }
    case "hours_save": {
      const rows = Array.isArray(a.hours) ? a.hours : [];
      if (rows.length !== 7) throw new Error("Send all 7 days.");
      const { data: current } = await db().from("hours").select("*").eq("tenant_id", t.id);
      let n = 0;
      for (const r of rows as Record<string, unknown>[]) {
        const weekday = Number(r.weekday);
        if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw new Error("Bad day");
        const closed = r.closed === true;
        const open_time = closed ? "09:00" : hhmm(r.open_time, "Opening time");
        const close_time = closed ? "18:00" : hhmm(r.close_time, "Closing time");
        if (!closed && close_time <= open_time) throw new Error("Closing time must be after opening time.");
        const before = ((current ?? []) as Hours[]).find((h) => h.weekday === weekday) ?? null;
        if (before && before.closed === closed && (closed || (before.open_time === open_time && before.close_time === close_time))) continue;
        const next = { tenant_id: t.id, weekday, open_time, close_time, closed };
        await db().from("hours").upsert(next);
        const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][weekday];
        await logChange(t, s.actor, `Hours for ${day}: ${closed ? "closed" : `${open_time}–${close_time}`}`, "hours", String(weekday), before, next);
        n++;
      }
      if (n) refreshSite(t);
      return ok(n ? "Opening hours saved." : "Nothing changed.");
    }
    case "undo":
      return ok(await undoLast(t, s.actor));

    // ----- team -----
    case "admin_add": {
      const role = a.role as Role;
      if (role !== "owner" && role !== "staff") throw new Error("Role must be owner or staff.");
      const email = normalizeEmail(a.email);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("That email doesn't look right.");
      const name = text(a.name, "Name", 60);
      const phone = a.phone ? normalizePhone(String(a.phone)) : null;
      if (a.phone && !phone) throw new Error("That phone number doesn't look right.");
      const { data: exists } = await db().from("admins").select("id").eq("email", email).maybeSingle();
      if (exists) throw new Error("Someone already has a login with that email.");
      const password = tempPassword();
      const { data, error } = await db().from("admins")
        .insert({ tenant_id: t.id, name, email, phone, role, password_hash: hashPassword(password) }).select("id").single();
      if (error) throw new Error("Couldn't add that person.");
      await logTeam(s, `Added ${role} ${name} (${email})`, data.id);
      return ok(`Added ${name}. Give them the temporary password below; they can change it under Settings.`, { email, password });
    }
    case "admin_remove":
    case "admin_reset": {
      if (typeof a.adminId !== "string" || !/^[0-9a-f-]{36}$/i.test(a.adminId)) throw new Error("Unknown person");
      const { data: target } = await db().from("admins").select("id, name, role, tenant_id, session_version").eq("id", a.adminId).maybeSingle();
      if (!target || target.tenant_id !== t.id) throw new Error("Unknown person");
      if (target.role === "superadmin") throw new Error("Platform admins are managed outside the store.");
      if (a.type === "admin_remove") {
        if (target.id === s.admin.id) throw new Error("You can't remove yourself.");
        if (target.role === "owner") {
          const { count } = await db().from("admins").select("id", { count: "exact", head: true }).eq("tenant_id", t.id).eq("role", "owner");
          if ((count ?? 0) <= 1) throw new Error("A store needs at least one owner.");
        }
        await db().from("admins").delete().eq("id", target.id);
        await logTeam(s, `Removed ${target.role} ${target.name}`, target.id);
        return ok(`${target.name} can no longer log in.`);
      }
      const password = tempPassword();
      await db().from("admins").update({ password_hash: hashPassword(password), session_version: target.session_version + 1 }).eq("id", target.id);
      await logTeam(s, `Reset password for ${target.name}`, target.id);
      return ok(`New temporary password for ${target.name}. They've been logged out everywhere.`, { password });
    }
    case "number_add": {
      const phone = normalizePhone(String(a.phone ?? ""));
      if (!phone) throw new Error("That number doesn't look right. Use e.g. 024 123 4567.");
      const name = text(a.name, "Name", 60, false);
      const { error } = await db().from("owner_numbers").upsert({ tenant_id: t.id, phone, name });
      if (error) throw new Error("Couldn't add that number.");
      await logTeam(s, `Allowed +${phone}${name ? ` (${name})` : ""} to edit the store on WhatsApp`, phone);
      return ok(`+${phone} can now update the store by WhatsApp.`);
    }
    case "number_remove": {
      const phone = digits(String(a.phone ?? ""));
      if (!phone) throw new Error("Unknown number");
      await db().from("owner_numbers").delete().eq("tenant_id", t.id).eq("phone", phone);
      await logTeam(s, `Removed WhatsApp editing for +${phone}`, phone);
      return ok(`+${phone} can no longer edit the store on WhatsApp.`);
    }
    default:
      throw new Error("Unknown action");
  }
}

// ---------------------------------------------------------------- orders taken on WhatsApp or in the shop

const MAX_RECORD_LINES = 20;

/**
 * Records a sale the shop agreed outside the website (a WhatsApp chat, the shop counter),
 * so it counts in Orders and the sales totals. The owner may enter the agreed price.
 * Logged as an insert, so "undo" deletes it again.
 */
async function recordOrder(s: AdminSession, a: A): Promise<string> {
  const t = s.tenant;
  const raw = Array.isArray(a.lines) ? a.lines.slice(0, MAX_RECORD_LINES + 1) : [];
  if (!raw.length) throw new Error("Add at least one item.");
  if (raw.length > MAX_RECORD_LINES) throw new Error(`At most ${MAX_RECORD_LINES} items per order.`);

  const lines: { product_id: string; variant_id: string; name: string; color: string; size: string; qty: number; price: number }[] = [];
  for (const it of raw as Record<string, unknown>[]) {
    const p = await productById(s, it?.productId);
    const v = findVariant(p, typeof it?.variantId === "string" ? it.variantId : "") ?? null;
    if (!v) throw new Error(`${p.name}: pick a colour.`);
    const size = text(it?.size, "Size", 12, false);
    if ((p.sizes ?? []).length && !p.sizes.includes(size)) throw new Error(`${p.name}: pick a size.`);
    const qty = Math.floor(Number(it?.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > 20) throw new Error("Quantity must be between 1 and 20.");
    const unit = parsePrice(it?.price);
    lines.push({ product_id: p.id, variant_id: v.id, name: p.name, color: v.color, size, qty, price: unit });
  }
  const total = Math.round(lines.reduce((n, l) => n + l.price * l.qty, 0) * 100) / 100;

  const inShop = a.source === "shop";
  const name = text(a.name, "Customer name", 60, false) || (inShop ? "Shop customer" : "WhatsApp customer");
  const phoneRaw = text(a.phone, "Phone", 30, false);
  const phone = phoneRaw ? normalizePhone(phoneRaw) : "";
  if (phone === null) throw new Error("Enter the customer's number like 024 123 4567, or leave it empty.");
  const fulfilment = a.fulfilment === "delivery" ? "delivery" : "pickup";
  const area = fulfilment === "delivery" ? text(a.area, "Area", 80, false) : "";
  const note = text(a.note, "Note", 300, false);
  const status = a.confirmed === false ? "pending" : "confirmed";

  let row: Record<string, unknown> | null = null;
  for (let attempt = 0; attempt < 4 && !row; attempt++) {
    const first = lines[0];
    const candidate = {
      tenant_id: t.id, ref: newRef(), items: lines, total,
      product_id: first.product_id, size: first.size, color: first.color, qty: Math.min(first.qty, 20),
      customer_name: name, customer_phone: phone, channel: "whatsapp", fulfilment, delivery_area: area,
      notes: [inShop ? "Sold in the shop" : "", note].filter(Boolean).join(" · "), status,
    };
    const { data, error } = await db().from("orders").insert(candidate).select("*").single();
    if (!error) row = data;
    else if (!/duplicate|unique/i.test(error.message)) throw new Error("Couldn't save the order.");
  }
  if (!row) throw new Error("Couldn't save the order. Try again.");
  await logChange(t, s.actor, `Recorded order ${row.ref} (${inShop ? "shop" : "WhatsApp"})`, "orders", String(row.id), null, row);
  return `Order ${row.ref} recorded${status === "confirmed" ? " as a sale" : ""}.`;
}
