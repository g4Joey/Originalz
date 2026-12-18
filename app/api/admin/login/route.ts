import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  clearEvents, clientIp, LOGIN_LIMIT, makeSessionValue, normalizeEmail, overLimit, recordEvent,
  sameOrigin, SESSION_COOKIE, sessionCookieOptions, verifyPassword,
} from "@/lib/auth";

export const runtime = "nodejs";

// A real hash of a random password, so unknown emails take as long as wrong passwords.
const DUMMY_HASH = "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + "A".repeat(86) + "==";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  if (!process.env.SUPABASE_URL || !process.env.SESSION_SECRET) {
    return NextResponse.json({ error: "Admin isn't set up yet: add Supabase and SESSION_SECRET to the environment." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body.email);
  const password = String(body.password ?? "").slice(0, 200);
  if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });

  const keys = [`login:email:${email}`, `login:ip:${await clientIp()}`];
  if (await overLimit(keys, LOGIN_LIMIT.max, LOGIN_LIMIT.windowMin)) {
    return NextResponse.json({ error: `Too many attempts. Try again in ${LOGIN_LIMIT.windowMin} minutes.` }, { status: 429 });
  }

  const { data: admin } = await db().from("admins").select("id, password_hash, session_version, role, tenant_id, tenants(status)").eq("email", email).maybeSingle();
  const ok = verifyPassword(password, admin?.password_hash ?? DUMMY_HASH) && !!admin;
  if (!ok) {
    await recordEvent(keys);
    return NextResponse.json({ error: "That email and password don't match." }, { status: 401 });
  }
  await clearEvents(keys[0]);
  // Owners and staff of a suspended store can't log in (checked again on every request).
  const store = admin.tenants as { status?: string } | { status?: string }[] | null;
  const status = Array.isArray(store) ? store[0]?.status : store?.status;
  if (admin.role !== "superadmin" && status === "suspended") {
    return NextResponse.json({ error: "This store is paused. Contact your website provider." }, { status: 403 });
  }
  const next = admin.role === "superadmin" && !admin.tenant_id ? "/platform" : "/admin";
  const res = NextResponse.json({ ok: true, next });
  res.cookies.set(SESSION_COOKIE, makeSessionValue(admin), sessionCookieOptions);
  return res;
}
