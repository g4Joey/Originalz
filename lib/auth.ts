/**
 * Admin panel login. Server-only.
 * - Passwords: scrypt with a random salt (Node's crypto, no extra dependency).
 * - Session: HttpOnly cookie "<adminId>.<version>.<expiry>.<hmac>", signed with SESSION_SECRET,
 *   compared in constant time. Bumping admins.session_version logs that admin out everywhere.
 * - Failed logins are rate-limited per email and per IP.
 */
import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { db, digits, type Tenant } from "./db";

export const SESSION_COOKIE = "oz_admin";
/** Superadmins only: which store /admin is working on (a tenant id; checked on every request). */
export const STORE_COOKIE = "oz_store";
const SESSION_DAYS = 7;
const MAX_FAILS = 5;
const FAIL_WINDOW_MIN = 15;

export type Role = "superadmin" | "owner" | "staff";
export type Admin = {
  id: string;
  tenant_id: string | null; // null only for superadmins
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  session_version: number;
};

export type AdminSession = { admin: Admin; tenant: Tenant; actor: string };

/** What each role may do in /admin. Superadmins can do everything, in every store. */
export type Permission = "assistant" | "products" | "orders" | "homepage" | "settings" | "team" | "types";
const ROLE_PERMS: Record<Role, Permission[]> = {
  superadmin: ["assistant", "products", "orders", "homepage", "settings", "team", "types"],
  owner: ["assistant", "products", "orders", "homepage", "settings", "team", "types"],
  staff: ["products", "orders"],
};
export const can = (a: Pick<Admin, "role">, p: Permission) => (ROLE_PERMS[a.role] ?? []).includes(p);
export const permissionsFor = (a: Pick<Admin, "role">): Permission[] => ROLE_PERMS[a.role] ?? [];

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ random characters)");
  return s;
}

// ---------- passwords ----------
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password.normalize("NFKC"), salt, 64);
  return `scrypt$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltB64, hashB64] = stored.split("$");
  if (scheme !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const got = crypto.scryptSync(password.normalize("NFKC"), Buffer.from(saltB64, "base64"), expected.length);
  return crypto.timingSafeEqual(got, expected);
}

/** Emails are compared after the same normalisation they were stored with. */
export const normalizeEmail = (e: unknown) => String(e ?? "").normalize("NFKC").trim().toLowerCase().slice(0, 200);

// ---------- session cookie ----------
const sign = (payload: string) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url");

export function makeSessionValue(a: Pick<Admin, "id" | "session_version">): string {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const payload = `${a.id}.${a.session_version}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

function readSessionValue(v: string | undefined): { id: string; version: number } | null {
  if (!v) return null;
  const parts = v.split(".");
  if (parts.length !== 4) return null;
  const [id, version, exp, sig] = parts;
  const expected = Buffer.from(sign(`${id}.${version}.${exp}`));
  const got = Buffer.from(sig);
  if (got.length !== expected.length || !crypto.timingSafeEqual(got, expected)) return null;
  if (!/^[0-9a-f-]{36}$/i.test(id) || Number(exp) < Date.now()) return null;
  return { id, version: Number(version) };
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 86400,
};

/** The logged-in admin (any role), or null. Re-checks the database so removed admins lose access at once. */
export async function getAdmin(): Promise<Admin | null> {
  if (!process.env.SUPABASE_URL || !process.env.SESSION_SECRET) return null;
  const s = readSessionValue((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const { data: admin } = await db().from("admins").select("id, tenant_id, name, email, phone, role, session_version").eq("id", s.id).maybeSingle();
  if (!admin || admin.session_version !== s.version) return null;
  return admin as Admin;
}

/**
 * The logged-in admin plus the store they're working on, or null.
 * Owners and staff always get their own store (and none while it's suspended).
 * Superadmins get the store picked in /platform (STORE_COOKIE), else their home store, else the first store.
 */
export async function getSession(): Promise<AdminSession | null> {
  const admin = await getAdmin();
  if (!admin) return null;
  let tenant: Tenant | null = null;
  if (admin.role === "superadmin") {
    const picked = (await cookies()).get(STORE_COOKIE)?.value;
    for (const id of [picked, admin.tenant_id]) {
      if (!id || !/^[0-9a-f-]{36}$/i.test(id)) continue;
      const { data } = await db().from("tenants").select("*").eq("id", id).maybeSingle();
      if (data) { tenant = data as Tenant; break; }
    }
    if (!tenant) {
      const { data } = await db().from("tenants").select("*").order("created_at").limit(1).maybeSingle();
      tenant = (data as Tenant) ?? null;
    }
  } else if (admin.tenant_id) {
    const { data } = await db().from("tenants").select("*").eq("id", admin.tenant_id).maybeSingle();
    tenant = (data as Tenant) ?? null;
    if (tenant?.status === "suspended") return null;
  }
  if (!tenant) return null;
  return { admin, tenant, actor: actorFor(admin) };
}

/** For API routes: the session if the admin may do `p`, else a reason. */
export async function requirePermission(p: Permission): Promise<AdminSession | { error: string; status: number }> {
  const s = await getSession();
  if (!s) return { error: "Please log in again.", status: 401 };
  if (!can(s.admin, p)) return { error: "Your account can't do that. Ask the store owner.", status: 403 };
  return s;
}

/** Web edits are logged under the admin's WhatsApp number when known, so both channels share history and uploads. */
export const actorFor = (a: Pick<Admin, "id" | "phone">) => (a.phone ? digits(a.phone) : `admin:${a.id}`);

// ---------- request helpers ----------
/** The client IP as seen by the hosting platform (clients can't forge x-real-ip on Vercel). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",").pop() || "unknown").trim().slice(0, 64);
}

/** Blocks cross-site POSTs to admin APIs (on top of SameSite cookies). */
export async function sameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === h.get("host");
  } catch {
    return false;
  }
}

// ---------- rate limits (rate_events table) ----------
/** True if any key already has `max` events in the last `windowMin` minutes. */
export async function overLimit(keys: string[], max: number, windowMin: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMin * 60000).toISOString();
  for (const key of keys) {
    const { count } = await db().from("rate_events").select("id", { count: "exact", head: true }).eq("key", key).gte("created_at", since);
    if ((count ?? 0) >= max) return true;
  }
  return false;
}

export async function recordEvent(keys: string[]) {
  await db().from("rate_events").insert(keys.map((key) => ({ key })));
}

export async function clearEvents(key: string) {
  await db().from("rate_events").delete().eq("key", key);
}

export const LOGIN_LIMIT = { max: MAX_FAILS, windowMin: FAIL_WINDOW_MIN };
