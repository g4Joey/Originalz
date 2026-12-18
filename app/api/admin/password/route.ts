import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  getAdmin, hashPassword, makeSessionValue, overLimit, recordEvent, sameOrigin, SESSION_COOKIE, sessionCookieOptions, verifyPassword,
} from "@/lib/auth";

export const runtime = "nodejs";

/** Change my own password. Logs this account out on every other device. */
export async function POST(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
  const me = await getAdmin();
  if (!me) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const key = `password:${me.id}`;
  if (await overLimit([key], 5, 15)) return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });

  const body = await req.json().catch(() => ({}));
  const current = String(body.current ?? "").slice(0, 200);
  const next = String(body.next ?? "").slice(0, 200);
  if (next.length < 10) return NextResponse.json({ error: "Use at least 10 characters for the new password." }, { status: 400 });
  if (next === current) return NextResponse.json({ error: "The new password must be different." }, { status: 400 });

  const { data: row } = await db().from("admins").select("password_hash, session_version").eq("id", me.id).maybeSingle();
  if (!row || !verifyPassword(current, row.password_hash)) {
    await recordEvent([key]);
    return NextResponse.json({ error: "Your current password isn't right." }, { status: 400 });
  }
  const version = row.session_version + 1;
  const { error } = await db().from("admins").update({ password_hash: hashPassword(next), session_version: version }).eq("id", me.id);
  if (error) return NextResponse.json({ error: "Couldn't change it. Try again." }, { status: 500 });

  const res = NextResponse.json({ ok: true, message: "Password changed. Other devices have been logged out." });
  res.cookies.set(SESSION_COOKIE, makeSessionValue({ id: me.id, session_version: version }), sessionCookieOptions);
  return res;
}
